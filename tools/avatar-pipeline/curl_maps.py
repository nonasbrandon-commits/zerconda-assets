import numpy as np
from PIL import Image
N=512; rng=np.random.default_rng(5)
H=np.zeros((N,N),np.float32); A=np.zeros((N,N),np.float32)  # height, strand-angle id
yy,xx=np.mgrid[-14:15,-14:15].astype(np.float32)
def stamp(cx,cy,h0,rad,w,phase,turns,tilt,sq):
    # a coil seen from above: points along a spiral loop drawn as a tube
    global H
    for t in np.linspace(0,1,int(18*turns)):
        a=phase+t*turns*2*np.pi
        r=rad*(.55+.45*t)
        px=cx+np.cos(a)*r+tilt[0]*t*rad; py=cy+np.sin(a)*r*sq+tilt[1]*t*rad
        z=h0+ .35*np.sin(a)  # front of loop higher than back
        ix,iy=int(round(px)),int(round(py))
        d=np.sqrt((xx+ix-px)**2+(yy+iy-py)**2)
        tube=np.sqrt(np.clip(1-(d/w)**2,0,1))*w*.6+z
        tube[d>w]=-9
        X=(np.arange(-14,15)+ix)%N; Y=(np.arange(-14,15)+iy)%N
        sub=H[np.ix_(Y,X)]; H[np.ix_(Y,X)]=np.maximum(sub,tube)
for i in range(5200):
    stamp(rng.random()*N,rng.random()*N,rng.random()*3.2,2.6+rng.random()*3.2,1.25+rng.random()*.6,rng.random()*6.28,1.3+rng.random()*1.1,rng.normal(0,.6,2),.65+rng.random()*.3)
H=np.maximum(H,-1)
from scipy.ndimage import gaussian_filter
Hs=gaussian_filter(H,.6,mode='wrap')
gx=(np.roll(Hs,-1,1)-np.roll(Hs,1,1))*.5; gy=(np.roll(Hs,-1,0)-np.roll(Hs,1,0))*.5
s=1.6; n=np.dstack([-gx*s,-gy*s,np.ones_like(H)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
Image.fromarray(((n*.5+.5)*255).astype(np.uint8)).save('gen/curl_normal.png')
ao=np.clip((Hs-gaussian_filter(Hs,6,mode='wrap'))*.35+.62,0,1)   # cavities dark
lo=np.clip((Hs+1)/5,0,1)
alb=np.clip(.35+.65*ao*(.45+.55*lo),0,1)
alb*= .9+.2*gaussian_filter(rng.random((N,N)),2,mode='wrap')
Image.fromarray((np.clip(alb,0,1)*255).astype(np.uint8)).save('gen/curl_ao.png')
print(alb.mean())
