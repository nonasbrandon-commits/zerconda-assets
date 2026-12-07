# Beard-shadow mask in the shared body's UV layout (flipY=false: v=0 is the top row).
# R = whole beard area, G = moustache, B = goatee, A = scalp (head hair). Values come from distance to
# the strand roots planted on the body.
import json,sys,numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, grey_dilation, grey_closing
from PIL import Image
d=json.load(open(sys.argv[1])); out=sys.argv[2]; S=1024
P=np.array(d['pos']).reshape(-1,3); P=P/(np.ptp(P[:,1])/1.78)  # quantized units -> metres
UV=np.array(d['uv']).reshape(-1,2); I=np.array(d['index']).reshape(-1,3)
def field(names,inner=.0025,outer=.009):
  roots=np.unique(np.concatenate([np.array(d['zm_strands_'+n],int) for n in names]))
  dist,_=cKDTree(P[roots]).query(P)
  t=np.clip((outer-dist)/(outer-inner),0,1); return t*t*(3-2*t)
# Scalp from a drawn hairline (front, temples, around the ears, nape).
def scalp_field():
  brow=np.array(d['zm_strands_wild_eyebrow'],int); browY=P[brow,1].mean(); browZ=P[brow,2].mean()
  head=P[:,1]>browY-0.12
  c=np.array([0,P[head&(P[:,1]>browY+0.05),1].mean(),P[head&(P[:,1]>browY+0.05),2].mean()])
  dx=P[:,0]-c[0]; dz=P[:,2]-c[2]; a=np.degrees(np.abs(np.arctan2(dx,dz)))  # 0 = front
  # hairline height above the brows by angle around the head
  ang=np.array([0,30,55,75,95,120,150,180]); hy=np.array([.052,.050,.036,.022,.010,-.030,-.075,-.085])
  line=browY+np.interp(a,ang,hy)
  t=np.clip((P[:,1]-(line-.002))/.006,0,1); t=t*t*(3-2*t)  # a crisp, barber-edged hairline
  r=np.hypot(dx,dz); band=(P[:,1]>browY-.06)&(P[:,1]<browY+.03)
  rr=np.median(r[head&(P[:,1]>browY+.02)&(P[:,1]<browY+.05)])
  ear=band&(r>rr+.008)&(a>60)&(a<130)
  t[ear]=0; t[~head]=0
  return t
def fade_field():
  # skin fade: the scalp paint thins out toward the ears and the nape
  brow=np.array(d['zm_strands_wild_eyebrow'],int); browY=P[brow,1].mean()
  t=np.clip((P[:,1]-(browY-.045))/.085,0,1); t=t*t*(3-2*t)
  return scalp_field()*(.12+.88*t)
def sides_field():
  # fade on the back and sides only: the cut itself covers the front hairline
  brow=np.array(d['zm_strands_wild_eyebrow'],int); browY=P[brow,1].mean()
  head=P[:,1]>browY-0.12
  c=np.array([0,P[head&(P[:,1]>browY+0.05),1].mean(),P[head&(P[:,1]>browY+0.05),2].mean()])
  a=np.degrees(np.abs(np.arctan2(P[:,0]-c[0],P[:,2]-c[2])))
  t=np.clip((a-40)/30,0,1)
  return fade_field()*t*t*(3-2*t)
def lips_field():
  mo=np.array(d['zm_strands_wild_moustache'],int); cy=P[mo,1].mean()-.013
  band=(np.abs(P[:,1]-cy)<.03)&(np.abs(P[:,0])<.05); front=P[band,2].max()
  e=(P[:,0]/.025)**2+((P[:,1]-cy)/.0095)**2
  t=np.clip((1.0-e)*3,0,1); t[P[:,2]<front-.02]=0
  return np.minimum(t,1)
F=np.stack([field(['wild_thick_beard','wild_thick_moustache','wild_beard','wild_moustache']),
            field(['wild_moustache','wild_thick_moustache']),
            field(['goatee']),
            scalp_field(),
            field(['wild_eyebrow','wild_thick_eyebrow'],.0015,.0055),
            lips_field(),
            fade_field(),
            sides_field()],1)
img=np.zeros((S,S,8),np.float32)
tris=I[(F[I].max(axis=(1,2))>0)]
for a,b,c in tris:
  pts=UV[[a,b,c]]*S; x0,y0=np.floor(pts.min(0)).astype(int); x1,y1=np.ceil(pts.max(0)).astype(int)
  xs,ys=np.meshgrid(np.arange(max(x0,0),min(x1+1,S)),np.arange(max(y0,0),min(y1+1,S)))
  px=xs+.5; py=ys+.5
  (ax,ay),(bx,by),(cx,cy)=pts; den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
  if abs(den)<1e-9: continue
  w0=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/den; w1=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/den; w2=1-w0-w1
  m=(w0>=-.02)&(w1>=-.02)&(w2>=-.02)
  val=w0[...,None]*F[a]+w1[...,None]*F[b]+w2[...,None]*F[c]
  img[ys[m],xs[m]]=np.maximum(img[ys[m],xs[m]],val[m])
for ch in range(8):
  wide=ch in (3,6,7)  # scalp and fade: pad well past the UV seam at the back of the head
  img[...,ch]=grey_dilation(img[...,ch],size=(15,15) if wide else (5,5))
  img[...,ch]=gaussian_filter(img[...,ch],1.6)
  if wide: img[...,ch]=grey_dilation(img[...,ch],size=(7,7))
Image.fromarray((np.clip(img[...,:3],0,1)*255).astype(np.uint8)).save(out,quality=92)
# The scalp goes in its own greyscale image: browsers may drop colour where alpha is 0.
Image.fromarray((np.clip(np.stack([img[...,3],img[...,4],img[...,5]],-1),0,1)*255).astype(np.uint8)).save(out.replace('beard-mask','scalp-mask'),quality=92)  # R scalp, G brows, B lips
Image.fromarray((np.clip(np.stack([img[...,6],img[...,7],img[...,7]*0],-1),0,1)*255).astype(np.uint8)).save(out.replace('beard-mask','fade-mask'),quality=92)  # R fade, G back-and-sides fade
print('triangles',len(tris),'coverage px',(img[...,0]>.05).sum())
