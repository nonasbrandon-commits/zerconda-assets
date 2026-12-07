# Remove beard shadow baked into the skin textures so facial hair is controlled
# only by the game (stubble/beard shading + strands). Low frequencies inside the
# beard area are rebuilt from the surrounding cheek skin; fine pore detail stays.
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, grey_dilation
mask_path, src, out = sys.argv[1:4]
img = np.asarray(Image.open(src).convert('RGB'), np.float32) / 255
H, W = img.shape[:2]
m = np.asarray(Image.open(mask_path).convert('RGB').resize((W, H), Image.BILINEAR), np.float32)[..., 0] / 255
m = gaussian_filter(grey_dilation(m, size=(25, 25)), 10); m = np.clip(m * 1.3, 0, 1)
# keep the lips (B channel of scalp-mask.webp)
lipm = np.asarray(Image.open(mask_path.replace('beard-mask', 'scalp-mask')).convert('RGB').resize((W, H), Image.BILINEAR), np.float32)[..., 2] / 255
lipm = gaussian_filter(grey_dilation(lipm, size=(15, 15)), 5)
m = m * (1 - np.clip(lipm * 2, 0, 1))
keep = 1 - m
low = np.stack([gaussian_filter(img[..., c] * keep, 45) / np.maximum(gaussian_filter(keep, 45), 1e-3) for c in range(3)], -1)
high = img - np.stack([gaussian_filter(img[..., c], 3) for c in range(3)], -1)
res = img * (1 - m[..., None]) + (low + 0.6 * high) * m[..., None]
Image.fromarray((np.clip(res, 0, 1) * 255).astype(np.uint8)).save(out, quality=90)
print('cleaned', src)
