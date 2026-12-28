# Trial pass 2 (buildings only): rings near a badge disc keep their DP-0 trace, so no simplified edge cuts into a disc.
import sys, os, json
import numpy as np
REPO, BDIR, OUT, KEY = sys.argv[1:5]
sys.path.insert(0, BDIR)
from trace import label4, crack_rings, dp_ring, raster, iou, area
from scipy import ndimage as ndi
B = json.load(open(os.path.join(REPO, 'docs/anchor/dm-chart-vector-budget.json')))
MK = json.load(open(os.path.join(REPO, 'docs/anchor/data/trace-masks.json')))
CITY = {'ep': 'Epēshu', 'su': 'Summarch'}[KEY]; MKC = MK['epeshu' if KEY == 'ep' else 'summarch']
W, H = MKC['size']
def lab(rgb):
  c = rgb / 255.0; c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
  M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
  xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
  f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
  return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
PAL = B['semanticClasses'][CITY]['centroidsRGB']; names = list(PAL); ci = {n: i for i, n in enumerate(names)}
CL = lab(np.array([PAL[n] for n in names], np.float32))
def classify(im):
  im = im.astype(np.float32); L = np.empty(im.shape[:2], np.uint8)
  for y in range(0, im.shape[0], 256):
    l = lab(im[y:y + 256]); d = np.sqrt(((l[..., None, :] - CL) ** 2).sum(-1)); L[y:y + 256] = d.argmin(-1)
  return L
A = np.load(os.path.join(OUT, KEY + '_mosaic.npy'))
yy, xx = np.mgrid[0:H, 0:W]; disc = np.zeros((H, W), bool)
for b in MKC['badges']: disc |= (xx + 0.5 - b['cx']) ** 2 + (yy + 0.5 - b['cy']) ** 2 <= b['r'] ** 2
lg = MKC['legend']; box = np.zeros((H, W), bool); box[lg['y0']:lg['y1'], lg['x0']:lg['x1']] = True
_, (iy, ix) = ndi.distance_transform_edt(disc | box, return_indices=True)
L = classify(A[iy, ix]); L[disc & (L == ci['roof'])] = ci['ground']
raw = L == ci['roof']
lb, n = label4(raw); a = np.bincount(lb.ravel())[1:]; keep = np.zeros(n + 1, bool); keep[1:] = a >= 6; lb = label4(keep[lb])[0]
R = crack_rings(lb)
near = ndi.binary_dilation(disc, iterations=3)
nearlab = set(int(v) for v in np.unique(lb[near]) if v)
res = {'city': CITY, 'labels_near_disc': len(nearlab)}
for eps in (0, 0.5, 1, 2):
  F = {}; drop = 0; zero = 0
  for l, r in R:
    s = r if l in nearlab else dp_ring(r, eps)
    if len(s) < 3 or abs(area(s)) < 1e-9: drop += 1; continue
    F.setdefault(l, []).append(s)
  for l in F: F[l].sort(key=lambda r: -abs(area(r)))
  rr = raster(F, lb.shape)
  res[str(eps)] = {'polygons': len(F), 'vertices': sum(len(r) for rs in F.values() for r in rs), 'dropped': drop,
    'iouVsTracedMask': round(iou(rr, lb > 0), 4), 'iouVsRawClassMask': round(iou(rr, raw), 4), 'building_px_in_badge_discs': int((rr & disc).sum())}
  print(KEY, eps, res[str(eps)], flush=True)
json.dump(res, open(os.path.join(OUT, KEY + '_trial2.json'), 'w'), indent=1, ensure_ascii=False)
