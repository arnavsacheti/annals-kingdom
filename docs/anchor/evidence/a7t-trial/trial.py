# Throwaway trial tracer for the A7t-U1 rehearsal: the budget's own method (dm-chart-vector-budget.json scripts
# mosaic/cls/trace/run) plus the reviewed badge/legend mask of docs/anchor/data/trace-masks.json, in-filled before classing.
# usage: python -I trial.py <repo> <budget scripts dir> <out dir> <ep|su>
import sys, os, json, hashlib
import numpy as np
from PIL import Image
REPO, BDIR, OUT, KEY = sys.argv[1:5]
sys.path.insert(0, BDIR)
from trace import label4, crack_rings, features, raster, iou, area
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
res = {'city': CITY}
# decode (PIL) as the budget's mosaic.py / trace-masks-measure.py
M = Image.new('RGB', ((W + 255) // 256 * 256, (H + 255) // 256 * 256), (255, 0, 255))
d = os.path.join(REPO, 'maps-site', 'charts', 'epeshu' if KEY == 'ep' else 'summarch', '3')
for x in sorted(os.listdir(d), key=int):
  for f in sorted(os.listdir(os.path.join(d, x)), key=lambda s: int(s.split('.')[0])):
    M.paste(Image.open(os.path.join(d, x, f)).convert('RGB'), (int(x) * 256, int(f.split('.')[0]) * 256))
A = np.asarray(M.crop((0, 0, W, H))).copy()
sha = hashlib.sha256(A.tobytes()).hexdigest(); res['mosaic_sha'] = sha; res['mosaic_sha_match'] = sha == B['inputs'][CITY]['mosaicPixelSha256']
np.save(os.path.join(OUT, KEY + '_mosaic.npy'), A)
# decode anchors on the unmasked classification (the state the budget measured)
L0 = classify(A)
fr0 = {n: float((L0 == i).mean()) * 100 for i, n in enumerate(names)}
res['fractions_unmasked'] = {n: round(v, 3) for n, v in fr0.items()}
res['class_fraction_delta_unmasked'] = round(max(abs(fr0[n] - B['semanticClasses'][CITY]['pixelFractionPct'][n]) for n in names), 4)
rl, rn = label4(L0 == ci['roof']); ra = np.bincount(rl.ravel())[1:]
bc0 = int((ra >= 6).sum()); ref = B['buildingCount'][CITY]['conn4']['6']
res['building_count_unmasked'] = bc0; res['building_count_rel_delta_unmasked'] = round(abs(bc0 - ref) / ref * 100, 4)
# the reviewed mask: badge discs (pixel centre within r) and the legend box, in-filled by the nearest unmasked pixel
yy, xx = np.mgrid[0:H, 0:W]; disc = np.zeros((H, W), bool)
for b in MKC['badges']: disc |= (xx + 0.5 - b['cx']) ** 2 + (yy + 0.5 - b['cy']) ** 2 <= b['r'] ** 2
lg = MKC['legend']; box = np.zeros((H, W), bool); box[lg['y0']:lg['y1'], lg['x0']:lg['x1']] = True
mask = disc | box
_, (iy, ix) = ndi.distance_transform_edt(mask, return_indices=True)
Af = A[iy, ix]
L = classify(Af)
L[disc & (L == ci['roof'])] = ci['ground']   # no roof inside a badge disc
fr1 = {n: float((L == i).mean()) * 100 for i, n in enumerate(names)}
res['fractions_masked'] = {n: round(v, 3) for n, v in fr1.items()}
res['class_fraction_delta_masked'] = round(max(abs(fr1[n] - B['semanticClasses'][CITY]['pixelFractionPct'][n]) for n in names), 4)
rl1, _ = label4(L == ci['roof']); ra1 = np.bincount(rl1.ravel())[1:]; bc1 = int((ra1 >= 6).sum())
res['building_count_masked'] = bc1; res['building_count_rel_delta_masked'] = round(abs(bc1 - ref) / ref * 100, 4)
EIGHT = np.ones((3, 3))
def comps(m, minA=1):
  lb, n = label4(m)
  if n == 0: return lb
  a = np.bincount(lb.ravel())[1:]; keep = np.zeros(n + 1, bool); keep[1:] = a >= minA
  return label4(keep[lb])[0]
def fillsmall(m, maxA):
  lb, n = label4(~m); a = np.bincount(lb.ravel()); small = a < maxA; small[0] = False
  bl = np.unique(np.concatenate([lb[0], lb[-1], lb[:, 0], lb[:, -1]])); small[bl] = False
  return m | small[lb]
if KEY == 'ep':
  raw = {'building': L == ci['roof'], 'water': L == ci['sea']}
  raw0 = {'building': L0 == ci['roof'], 'water': L0 == ci['sea']}
else:
  raw = {'building': L == ci['roof'], 'water': L == ci['river']}
  raw0 = {'building': L0 == ci['roof'], 'water': L0 == ci['river']}
  legend = (40, 40, 1165, 1645); compass = (3400, 3100, 4245, 3951)   # the budget's wall-rule boxes
  ink = L == ci['ink']; e = ndi.distance_transform_edt(ink)
  op = (ndi.distance_transform_edt(~(e >= 4.0)) < 4.01) & ink
  lb, n = ndi.label(op, structure=EIGHT); idx = np.arange(1, n + 1)
  ar = ndi.sum(op, lb, idx); mx = ndi.maximum(e, lb, idx); sl = ndi.find_objects(lb)
  inbox = lambda s, b: s[1].start >= b[0] and s[0].start >= b[1] and s[1].stop <= b[2] and s[0].stop <= b[3]
  kinds = ['none'] + ['speck' if ar[k] < 150 else 'legendTitleText' if inbox(sl[k], legend) else 'compassRose' if inbox(sl[k], compass) else 'badgeDisc' if mx[k] >= 20 else 'wall' for k in range(n)]
  kk = np.array(kinds); raw['wall'] = kk[lb] == 'wall'; raw0['wall'] = raw['wall']
  res['wall_kinds'] = {k: kinds.count(k) for k in sorted(set(kinds))}
MINA = {'building': 6, 'water': 5000, 'wall': 150}
per = {}; zero = 0; badge_bpx = {}; foot = None
for c, m in raw.items():
  mm = fillsmall(m, 500) if c == 'water' else m
  lb = comps(mm, MINA[c]); R = crack_rings(lb); per[c] = {}
  for eps in (0.5, 1, 2):
    F, drop = features(lb, R, eps)
    zero += sum(1 for rs in F.values() for r in rs if len(r) < 3 or abs(area(r)) < 1e-9)
    rr = raster(F, lb.shape)
    per[c][str(eps)] = {'polygons': len(F), 'vertices': sum(len(r) for rs in F.values() for r in rs), 'dropped': drop,
      'iouVsTracedMask': round(iou(rr, lb > 0), 4), 'iouVsRawClassMask': round(iou(rr, raw[c]), 4), 'iouVsRawClassMask_unmasked': round(iou(rr, raw0[c]), 4)}
    if c == 'building':
      badge_bpx[str(eps)] = int((rr & disc).sum())
      if eps == 1:   # POI footprint: the building polygon nearest each badge centre
        cen = {l: np.array(rs[0]).mean(0) for l, rs in F.items()}
        ls = np.array(sorted(cen)); P = np.array([cen[l] for l in ls])
        foot = [int(ls[np.argmin(((P - [b['cx'], b['cy']]) ** 2).sum(1))]) if len(ls) else None for b in MKC['badges']]
  print(KEY, c, per[c], flush=True)
res['perClass'] = per; res['zero_area_polygons'] = zero; res['building_px_in_badge_discs'] = badge_bpx
res['pois_with_footprint'] = sum(1 for f in foot if f is not None); res['badges'] = len(MKC['badges'])
json.dump(res, open(os.path.join(OUT, KEY + '_trial.json'), 'w'), indent=1, ensure_ascii=False)
print(json.dumps(res, ensure_ascii=False))
