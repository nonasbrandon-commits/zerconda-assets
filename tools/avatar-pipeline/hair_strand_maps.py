import numpy as np, sys
from PIL import Image
from scipy.ndimage import gaussian_filter
N=512
def bake(name, count, length, width, angle_sd, wave, seed, stubble=False):
    rng=np.random.default_rng(seed); H=np.full((N,N),-1.0,np.float32)
    for i in range(count):
        x,y=rng.random()*N,rng.random()*N
        L=length*(.6+.8*rng.random()); a=rng.normal(0,angle_sd)
        w=width*(.7+.6*rng.random()); h0=rng.random()*1.5
        steps=max(2,int(L*1.5)); ph=rng.random()*6.28
        for t in np.linspace(0,1,steps):
            px=x+np.sin(a)*L*t+wave*np.sin(ph+t*6); py=y+np.cos(a)*L*t
            ix,iy=int(px),int(py); r=int(w)+1
            for dy in range(-r,r+1):
                for dx in range(-r,r+1):
                    d=np.hypot(ix+dx-px,iy+dy-py)
                    if d<w:
                        X,Y=(ix+dx)%N,(iy+dy)%N
                        z=h0+np.sqrt(1-(d/w)**2)*w*.5 + (0 if not stubble else 0)
                        if z>H[Y,X]:H[Y,X]=z
    Hs=gaussian_filter(H,.5,mode='wrap')
    gx=(np.roll(Hs,-1,1)-np.roll(Hs,1,1))*.5; gy=(np.roll(Hs,-1,0)-np.roll(Hs,1,0))*.5
    n=np.dstack([-gx*1.4,-gy*1.4,np.ones_like(H)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    Image.fromarray(((n*.5+.5)*255).astype(np.uint8)).save(f'zerconda-assets/world-v5-upgrade/assets/hair-{name}-normal-v1.webp',quality=92)
    ao=np.clip((Hs-gaussian_filter(Hs,5,mode='wrap'))*.3+.65,0,1)
    alb=np.clip(.4+.6*ao,0,1)*(.9+.2*gaussian_filter(rng.random((N,N)),3,mode='wrap'))
    if stubble: alb=np.where(H>-1,alb,1.0)  # skin between short hairs keeps the colour coming from the paint
    Image.fromarray((np.clip(alb,0,1)*255).astype(np.uint8)).convert('RGB').save(f'zerconda-assets/world-v5-upgrade/assets/hair-{name}-shade-v1.webp',quality=90)
    print(name)
which=sys.argv[1]
if which=='combed': bake('combed',5200,34,1.3,.12,1.2,3)
if which=='messy': bake('messy',5200,22,1.4,.55,2.0,4)
if which=='stubble': bake('stubble',9000,5,1.0,.8,0,5)
