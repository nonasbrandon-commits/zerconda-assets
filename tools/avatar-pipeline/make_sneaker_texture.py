# Procedural sneaker texture (original artwork, CC0). Layout (flipY=false, v down):
#   x in [0, .75): upper, u = profile position (bottom-outer .. top centre .375 .. bottom), v = heel(0) -> toe(1)
#   x in [.75, 1): sole, same idea for the sole profile.
import numpy as np, sys
from PIL import Image, ImageFilter
W=H=1024; rng=np.random.default_rng(7)
out=sys.argv[1]
y,x=np.mgrid[0:H,0:W]; u=(x+.5)/W; v=(y+.5)/H
img=np.zeros((H,W,3),np.float32)
noise=np.asarray(Image.fromarray((rng.random((H//2,W//2))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(1.2)),np.float32)/255-.5
grain=np.asarray(Image.fromarray((rng.random((H,W))*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7)),np.float32)/255-.5
upper=u<.75; U=u/.75   # 0..1 around the upper profile, top centre at .5
leather=np.array([.86,.86,.85])
img[upper]=leather
top=np.abs(U-.5)  # distance from the top centre line
# heel counter and toe cap panels (slightly greyer leather)
panel=((v<.13)&(top<.42)) | ((v>.84)&(top<.30))
img[upper&panel]*=.90
# side overlay band, curving from the heel up to the lace line
band_centre=.33+.12*np.clip((v-.25)/.45,0,1)
side=(np.abs(top-band_centre)<.045)&(v>.22)&(v<.74)
img[upper&side]=np.array([.84,.84,.83])
# collar lining where the ankle leaves the shoe
lining=(v<.36)&(top<.20)
img[upper&lining]=np.array([.84,.84,.83])
collar=(v<.38)&(np.abs(top-.21)<.025)
img[upper&collar]=np.array([.90,.90,.89])
# tongue and laces
tongue=(v>=.36)&(v<.80)&(top<.085)
img[upper&tongue]=np.array([.82,.82,.83])
for i in range(7):
    c=.41+i*.055
    bar=(np.abs(v-c)<.010)&(top<.075)&(v<.79)
    img[upper&bar]=np.array([.97,.97,.96])
    shade=(np.abs(v-c-.013)<.004)&(top<.075)&(v<.79)
    img[upper&shade]*=.78
    for s in (-1,1):
        hole=((U-.5-s*.082)**2/ .00012+(v-c)**2/.00004)<1
        ring=((U-.5-s*.082)**2/ .00028+(v-c)**2/.0001)<1
        img[upper&ring]=np.array([.72,.73,.75])   # silver eyelet
        img[upper&hole]=np.array([.30,.30,.32])
# stitching: dashed lines along panel edges
def stitch(mask):
    dash=((np.floor(v*220)+np.floor(U*160))%2==0)
    img[upper&mask&dash]*=.82
stitch((np.abs(v-.13)<.0025)&(top<.42)); stitch((np.abs(v-.84)<.0025)&(top<.30))
stitch(np.abs(top-band_centre-.05)<.002); stitch(np.abs(top-band_centre+.05)<.002)
stitch((np.abs(top-.47)<.002))
edge=top>.455
img[upper&edge]*=.62   # shadow line where the upper meets the sole
# brown suede heel tab across the back of the collar
tab=(v<.10)&(top>.12)&(top<.40)
img[upper&tab]=np.array([.48,.31,.19])+ (grain[upper&tab]*.06)[:,None]
img[upper]+=(noise[upper]*.035+grain[upper]*.03)[:,None]
# sole: rubber side wall with a grey midline, dark tread underneath
S=(u-.75)/.25; sole=~upper
sv=np.abs(S-.5)   # 0 at the side top edge centre ... .5 at the bottom
img[sole]=np.array([.93,.92,.89])
mid=(np.abs(sv-.18)<.03)
img[sole&mid]=np.array([.80,.80,.79])
bottom=sv>.34
img[sole&bottom]=np.array([.62,.45,.29])   # gum outsole
tread=bottom&((np.floor(v*90)%2)==0)
img[sole&tread]=np.array([.50,.35,.22])
# the sole's top (sv near 0) is hidden under the upper except at the toe; keep it plain

img[sole]+=(grain[sole]*.04)[:,None]
im=Image.fromarray((np.clip(img,0,1)*255).astype(np.uint8))
im.save(out,quality=90)
print('wrote',out)
