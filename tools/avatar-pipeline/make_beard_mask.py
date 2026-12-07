# Beard-shadow mask in the shared body's UV layout (flipY=false: v=0 is the top row).
# R = whole beard area, G = moustache, B = goatee. Values come from distance to
# the strand roots planted on the body.
import json,sys,numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, grey_dilation
from PIL import Image
d=json.load(open(sys.argv[1])); out=sys.argv[2]; S=1024
P=np.array(d['pos']).reshape(-1,3); P=P/(np.ptp(P[:,1])/1.78)  # quantized units -> metres
UV=np.array(d['uv']).reshape(-1,2); I=np.array(d['index']).reshape(-1,3)
def field(names,inner=.0025,outer=.009):
  roots=np.unique(np.concatenate([np.array(d['zm_strands_'+n],int) for n in names]))
  dist,_=cKDTree(P[roots]).query(P)
  t=np.clip((outer-dist)/(outer-inner),0,1); return t*t*(3-2*t)
F=np.stack([field(['wild_thick_beard','wild_thick_moustache','wild_beard','wild_moustache']),
            field(['wild_moustache','wild_thick_moustache']),
            field(['goatee'])],1)
img=np.zeros((S,S,3),np.float32)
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
for ch in range(3):
  img[...,ch]=grey_dilation(img[...,ch],size=(5,5))  # pad across UV seams
  img[...,ch]=gaussian_filter(img[...,ch],1.6)
Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8)).save(out,quality=92)
print('triangles',len(tris),'coverage px',(img[...,0]>.05).sum())
