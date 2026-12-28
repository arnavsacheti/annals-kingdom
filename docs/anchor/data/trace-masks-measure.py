# Regenerates docs/anchor/data/trace-masks.json (hand-reviewed 2026-12-28) from the two DM chart mosaics.
# Deterministic: numpy + PIL only, no randomness, fixed iteration order.
# usage: python3 -I docs/anchor/data/trace-masks-measure.py <repo root> <out dir>   (out dir outside the repo; compare, never overwrite in place)
# writes <out>/trace-masks.json, <out>/measure-log.json, <out>/overlay-epeshu.jpg, <out>/overlay-summarch.jpg,
#        <out>/badges.jpg
import sys, os, json, hashlib, math, collections
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT, OUT = sys.argv[1], sys.argv[2]
NANG = 720
ANG = np.arange(NANG) * (2 * math.pi / NANG)
MARGIN_DISC = {'Epēshu': 9.5, 'Summarch': 6.0}   # chart px past the fitted disc edge (alpha 0.5), then r rounded up to 0.5 px: covers the cream ring (central review 2026-12-28)
MARGIN_BOX = 2      # chart px added on each side of the legend frame's outer edge (alpha 0.5), then floor/ceil
RUN_MIN = 400       # a legend frame side is a straight axis-aligned run of frame colour >= this many px
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
FONTB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

CITIES = [
  dict(key='epeshu', city='Epēshu', w=3914, h=4200,
       sha='50c35539b55eee4116e4879ee8077da611eda454cca34fa463d6a54e0722a69a',
       disc=(45, 61, 76),        # navy badge fill (median of the outer disc annulus over the 19 discs)
       halo=(253, 245, 201),     # cream ring round each disc
       frame=(45, 61, 76),       # legend frame is the badge navy
       rexp=46.0, k=8, compass=None),
  dict(key='summarch', city='Summarch', w=4245, h=3951,
       sha='c5557e3dc171d8f19a54f09721725f4f5c461ddd426589811f1130e440278954',
       disc=(76, 89, 80),        # the chart's single dark ink
       halo=(255, 241, 199),
       frame=(76, 89, 80),
       rexp=59.6, k=13,
       compass=(3350, 3000, 4245, 3951)),  # search window only: the budget's wall-rule box grown 50 px left, 100 px up
]

def mosaic(c):
  # dm-chart-vector-budget.json scripts["mosaic.py"]: z3 tiles pasted at (x*256, y*256), cropped to w x h
  w, h = c['w'], c['h']
  M = Image.new('RGB', ((w + 255) // 256 * 256, (h + 255) // 256 * 256), (255, 0, 255))
  d = os.path.join(ROOT, 'maps-site', 'charts', c['key'], '3')
  for x in sorted(os.listdir(d), key=int):
    for f in sorted(os.listdir(os.path.join(d, x)), key=lambda s: int(s.split('.')[0])):
      M.paste(Image.open(os.path.join(d, x, f)).convert('RGB'), (int(x) * 256, int(f.split('.')[0]) * 256))
  M = M.crop((0, 0, w, h))
  a = np.asarray(M).copy()
  return M, a, hashlib.sha256(a.tobytes()).hexdigest()

def boxfill(mask, k):
  S = np.zeros((mask.shape[0] + 1, mask.shape[1] + 1), np.int32)
  S[1:, 1:] = mask.astype(np.int32).cumsum(0).cumsum(1)
  H, W = mask.shape; n = 2 * k + 1
  out = np.zeros(mask.shape, np.float32)
  out[k:H - k, k:W - k] = (S[n:, n:] - S[:-n, n:] - S[n:, :-n] + S[:-n, :-n]) / float(n * n)
  return out

def components(mask):
  ys, xs = np.nonzero(mask); pts = set(zip(ys.tolist(), xs.tolist())); seen = set(); out = []
  for p in sorted(pts):
    if p in seen: continue
    q = collections.deque([p]); seen.add(p); comp = []
    while q:
      y, x = q.popleft(); comp.append((y, x))
      for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
          n = (y + dy, x + dx)
          if n in pts and n not in seen: seen.add(n); q.append(n)
    out.append(comp)
  return out

def bilinear(img, xs, ys):
  # continuous chart coords: pixel (i, j) covers [i, i+1) x [j, j+1), its centre is (i+0.5, j+0.5)
  x = xs - 0.5; y = ys - 0.5
  x0 = np.clip(np.floor(x).astype(int), 0, img.shape[1] - 2); y0 = np.clip(np.floor(y).astype(int), 0, img.shape[0] - 2)
  fx = np.clip(x - x0, 0, 1); fy = np.clip(y - y0, 0, 1)
  if img.ndim == 3: fx = fx[:, None]; fy = fy[:, None]
  return (img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) +
          img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy)

def alpha_img(a, Cd, Ch):
  # 1 at the disc/frame colour, 0 at the colour beside it: projection on the segment between them
  v = np.asarray(Cd, np.float64) - np.asarray(Ch, np.float64)
  return np.clip(((np.asarray(a, np.float64) - np.asarray(Ch, np.float64)) @ v) / (v @ v), 0, 1)

def kasa(px, py):
  A = np.stack([px, py, np.ones_like(px)], 1); b = px * px + py * py
  s = np.linalg.lstsq(A, b, rcond=None)[0]
  cx, cy = s[0] / 2, s[1] / 2
  return cx, cy, math.sqrt(s[2] + cx * cx + cy * cy)

def detect_discs(a, c):
  near = np.sqrt(((a.astype(np.float32) - np.asarray(c['disc'], np.float32)) ** 2).sum(-1)) < 40
  cand = boxfill(near, c['k']) >= 0.97       # a (2k+1)^2 window wholly of disc colour: wider than any stroke
  H4, W4 = cand.shape[0] // 4, cand.shape[1] // 4
  c4 = cand[:H4 * 4, :W4 * 4].reshape(H4, 4, W4, 4).any((1, 3))
  pieces = []
  for comp in components(c4):
    ys = np.array([p[0] for p in comp]) * 4; xs = np.array([p[1] for p in comp]) * 4
    pieces.append([int(xs.min()), int(ys.min()), int(xs.max()) + 4, int(ys.max()) + 4])
  groups = []   # the numeral splits a disc's interior into pieces: merge pieces closer than 1.6 disc radii
  for p in pieces:
    pc = ((p[0] + p[2]) / 2, (p[1] + p[3]) / 2)
    for g in groups:
      gc = ((g[0] + g[2]) / 2, (g[1] + g[3]) / 2)
      if abs(pc[0] - gc[0]) < 1.6 * c['rexp'] and abs(pc[1] - gc[1]) < 1.6 * c['rexp']:
        g[0] = min(g[0], p[0]); g[1] = min(g[1], p[1]); g[2] = max(g[2], p[2]); g[3] = max(g[3], p[3]); break
    else:
      groups.append(list(p))
  return [((g[0] + g[2]) / 2, (g[1] + g[3]) / 2) for g in groups]

def fit_disc(a, cx, cy, c):
  # rays from 0.8 R (clear of the numeral) to 1.2 R; edge = first alpha 0.5 down-crossing followed by >= 1 px of halo
  H, W = a.shape[:2]; R = c['rexp']
  rs = np.arange(0.80 * R, 1.20 * R, 0.05)
  for it in range(20):
    PX = cx + np.outer(np.cos(ANG), rs); PY = cy + np.outer(np.sin(ANG), rs)
    ok = ((PX > 1) & (PY > 1) & (PX < W - 1) & (PY < H - 1)).all(1)
    prof = alpha_img(bilinear(a, PX.ravel(), PY.ravel()), c['disc'], c['halo']).reshape(PX.shape)
    ex, ey = [], []
    for i in range(NANG):
      if not ok[i]: continue
      p = prof[i]
      for j in range(len(p) - 21):
        if p[j] >= 0.5 > p[j + 1] and (p[j + 1:j + 21] < 0.5).all():
          r = rs[j] + (p[j] - 0.5) / (p[j] - p[j + 1]) * 0.05
          ex.append(cx + math.cos(ANG[i]) * r); ey.append(cy + math.sin(ANG[i]) * r); break
    ex = np.array(ex); ey = np.array(ey)
    if len(ex) < NANG // 2: return None
    ncx, ncy, nR = kasa(ex, ey)
    for _ in range(3):
      res = np.hypot(ex - ncx, ey - ncy) - nR
      keep = np.abs(res - np.median(res)) < 1.0
      ncx, ncy, nR = kasa(ex[keep], ey[keep])
    res = np.hypot(ex[keep] - ncx, ey[keep] - ncy) - nR
    done = max(abs(ncx - cx), abs(ncy - cy), abs(nR - R)) < 1e-4
    cx, cy, R = ncx, ncy, nR
    rs = np.arange(0.80 * R, 1.20 * R, 0.05)
    if done: break
  return dict(cx=cx, cy=cy, R=R, raysValid=int(ok.sum()), raysEdge=int(len(ex)), raysKept=int(keep.sum()),
              rmsResid=float(np.sqrt((res ** 2).mean())), maxAbsResid=float(np.abs(res).max()), iters=it + 1)

def rim_and_halo(a, f, c):
  # rim: per ray, distance past the fitted edge until alpha < 0.05 (anti-aliasing + JPEG ringing of the disc)
  # halo: per ray, radius where the colour leaves the cream ring (RGB distance > 40); median over rays
  H, W = a.shape[:2]; cx, cy, R = f['cx'], f['cy'], f['R']
  rs = np.arange(R - 1, R + 30, 0.05)
  PX = cx + np.outer(np.cos(ANG), rs); PY = cy + np.outer(np.sin(ANG), rs)
  ok = ((PX > 1) & (PY > 1) & (PX < W - 1) & (PY < H - 1)).all(1)
  rgb = bilinear(a, PX.ravel(), PY.ravel()).reshape(PX.shape + (3,))
  al = alpha_img(rgb, c['disc'], c['halo'])
  dh = np.sqrt(((rgb - np.asarray(c['halo'], np.float64)) ** 2).sum(-1))
  rim, halo = [], []
  for i in range(NANG):
    if not ok[i]: continue
    j0 = int(np.argmax(rs >= R))
    j = j0 + int(np.argmax(al[i, j0:] < 0.05)); rim.append(rs[j] - R)
    jh = j + int(np.argmax(dh[i, j:] > 40)); halo.append(rs[jh] if dh[i, jh] > 40 else rs[-1])
  rim = np.array(rim)
  return dict(rimMax=float(rim.max()), rimP99=float(np.percentile(rim, 99)), rimMedian=float(np.median(rim)),
              haloMedian=float(np.median(halo)), haloP05=float(np.percentile(halo, 5)))

def coverage(a, cx, cy, r, c, R):
  # pixels whose centre lies outside the mask but within R+4 and still read as disc colour (alpha >= 0.1): must be 0
  x0 = int(cx - R - 6); y0 = int(cy - R - 6); x1 = int(cx + R + 7); y1 = int(cy + R + 7)
  x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, a.shape[1]), min(y1, a.shape[0])
  yy, xx = np.mgrid[y0:y1, x0:x1] + 0.5
  d = np.hypot(xx - cx, yy - cy)
  sub = a[y0:y1, x0:x1].astype(np.float64); Cd = np.asarray(c['disc'], np.float64); Ch = np.asarray(c['halo'], np.float64)
  al = alpha_img(sub, Cd, Ch)
  # only disc/ring blends count: colour within 25 RGB of the disc-to-ring segment (a neighbouring roof or wall is not the disc)
  al = np.where(np.sqrt(((sub - (Ch + al[..., None] * (Cd - Ch))) ** 2).sum(-1)) < 25, al, 0)
  # (r, R+3]: inside the cream ring of every badge; (r, R+4]: reaches the ring's outer edge on Summarch (neighbour ink)
  return int(((d > r) & (d <= R + 3) & (al >= 0.1)).sum()), int(((d > r) & (d <= R + 4) & (al >= 0.1)).sum())

def longest_runs(m):
  out = np.zeros(m.shape[0], np.int32)
  for i in range(m.shape[0]):
    row = np.concatenate(([0], m[i].astype(np.int8), [0])); d = np.diff(row)
    s = np.nonzero(d == 1)[0]; e = np.nonzero(d == -1)[0]
    if len(s): out[i] = int((e - s).max())
  return out

def frame_box(a, c, exclude):
  # exclude: (cx, cy, rad) discs blanked before the run search
  near = np.sqrt(((a.astype(np.float32) - np.asarray(c['frame'], np.float32)) ** 2).sum(-1)) < 30
  for cx, cy, rad in exclude:
    y0, y1 = int(max(cy - rad, 0)), int(min(cy + rad + 1, a.shape[0])); x0, x1 = int(max(cx - rad, 0)), int(min(cx + rad + 1, a.shape[1]))
    near[y0:y1, x0:x1] = False
  rows = np.nonzero(longest_runs(near) >= RUN_MIN)[0]; cols = np.nonzero(longest_runs(near.T) >= RUN_MIN)[0]
  ya, yb, xa, xb = int(rows.min()), int(rows.max()), int(cols.min()), int(cols.max())
  A = a.astype(np.float64); H, W = a.shape[:2]
  Lh, Lw = yb - ya, xb - xa
  my0, my1 = int(ya + 0.1 * Lh), int(yb - 0.1 * Lh); mx0, mx1 = int(xa + 0.1 * Lw), int(xb - 0.1 * Lw)
  sides = {}
  # (name, approx index, outward step, profile extractor)
  for name, base, step, horiz in (('x0', xa, -1, True), ('x1', xb, 1, True), ('y0', ya, -1, False), ('y1', yb, 1, False)):
    lim = (W if horiz else H)
    idx = [base + step * t for t in range(-40, 41) if 0 <= base + step * t < lim]
    P = np.stack([A[my0:my1, i] if horiz else A[i, mx0:mx1] for i in idx], 1)   # (along, outward, 3)
    p = np.median(P, 0)
    Co = np.median(p[-10:], 0)
    al = alpha_img(p, c['frame'], Co)
    js = np.nonzero(al >= 0.5)[0]; j = int(js.max())
    if j + 1 < len(p):
      t = (al[j] - 0.5) / (al[j] - al[j + 1])
      edge = idx[j] + 0.5 + step * t
    else:
      edge = idx[j] + (1.0 if step > 0 else 0.0)
    sides[name] = dict(edge=edge, outsideRGB=[int(round(v)) for v in Co], runIndex=base)
  ex0, ex1, ey0, ey1 = sides['x0']['edge'], sides['x1']['edge'], sides['y0']['edge'], sides['y1']['edge']
  box = dict(x0=max(0, math.floor(ex0 - MARGIN_BOX)), y0=max(0, math.floor(ey0 - MARGIN_BOX)),
             x1=min(W, math.ceil(ex1 + MARGIN_BOX)), y1=min(H, math.ceil(ey1 + MARGIN_BOX)))
  return box, dict(frameOuterEdges=[round(ex0, 2), round(ey0, 2), round(ex1, 2), round(ey1, 2)],
                   runApprox=[xa, ya, xb, yb], sides=sides)

def compass_box(a, c):
  # Summarch compass rose: everything in the budget's compass window that is neither cream ground nor field
  # (ink arms, tan arms, ring, "N"); tight bbox of the largest 8-connected cluster of such pixels at 1/4 scale
  x0, y0, x1, y1 = c['compass']
  sub = a[y0:y1, x0:x1].astype(np.float32)
  dg = np.sqrt(((sub - np.array([255, 241, 199], np.float32)) ** 2).sum(-1))
  df = np.sqrt(((sub - np.array([205, 201, 166], np.float32)) ** 2).sum(-1))
  m = (dg > 45) & (df > 30)
  h4, w4 = m.shape[0] // 4, m.shape[1] // 4
  m4 = m[:h4 * 4, :w4 * 4].reshape(h4, 4, w4, 4).sum((1, 3)) >= 2
  comps = sorted(components(m4), key=lambda q: (-len(q), q[0]))
  big = [p for q in comps if len(q) >= 40 for p in q]     # the rose and its separate "N"
  ys = np.array([p[0] for p in big]); xs = np.array([p[1] for p in big])
  # refine at full res: tight bbox of m pixels inside the coarse bbox grown by 8 px
  bx0, by0, bx1, by1 = xs.min() * 4 - 8, ys.min() * 4 - 8, xs.max() * 4 + 12, ys.max() * 4 + 12
  bx0, by0 = max(bx0, 0), max(by0, 0)
  mm = m[by0:by1, bx0:bx1]
  yy, xx = np.nonzero(mm)
  tx0, ty0, tx1, ty1 = int(xx.min() + bx0 + x0), int(yy.min() + by0 + y0), int(xx.max() + 1 + bx0 + x0), int(yy.max() + 1 + by0 + y0)
  H, W = a.shape[:2]
  return dict(x0=max(0, tx0 - MARGIN_BOX), y0=max(0, ty0 - MARGIN_BOX), x1=min(W, tx1 + MARGIN_BOX), y1=min(H, ty1 + MARGIN_BOX)), \
         dict(tight=[tx0, ty0, tx1, ty1], clustersKept=[[len(q), [min(p[1] for p in q) * 4 + x0, min(p[0] for p in q) * 4 + y0, max(p[1] for p in q) * 4 + 4 + x0, max(p[0] for p in q) * 4 + 4 + y0]] for q in comps if len(q) >= 40],
              clustersDropped=[len(q) for q in comps if len(q) < 40][:10])

def r1(v, q=0.1):
  return round(round(v / q) * q, 2)

def main():
  pois = json.load(open(os.path.join(ROOT, 'maps-site', 'data', 'chart-pois.json')))
  log = {}; doc = collections.OrderedDict()
  doc['note'] = None
  views = {}
  for c in CITIES:
    M, a, sha = mosaic(c)
    assert sha == c['sha'], (c['key'], 'mosaic sha differs from dm-chart-vector-budget.json', sha)
    H, W = a.shape[:2]
    seeds = detect_discs(a, c)
    accepted, rejected = [], []
    for sx, sy in seeds:
      f = fit_disc(a, sx, sy, c)
      good = (f is not None and f['raysKept'] >= 0.9 * f['raysValid'] and f['rmsResid'] < 0.35
              and abs(f['R'] - c['rexp']) < 0.1 * c['rexp'])
      (accepted if good else rejected).append(dict(seed=[sx, sy], fit=f))
    hints = pois[c['city']]
    badges = []
    for e in accepted:
      f = e['fit']
      dists = [math.hypot(p['x'] - f['cx'], p['y'] - f['cy']) for p in hints]
      k = int(np.argmin(dists)); p = hints[k]
      rh = rim_and_halo(a, f, c)
      r = math.ceil((f['R'] + MARGIN_DISC[c['city']]) * 2) / 2
      cx, cy = r1(f['cx']), r1(f['cy'])
      cov, covBeyond = coverage(a, cx, cy, r, c, f['R'])
      badges.append(dict(n=p['n'], poi=p['name'], cx=cx, cy=cy, r=r, r_fit=round(f['R'], 2),
                         _log=dict(fit={k2: (round(v, 4) if isinstance(v, float) else v) for k2, v in f.items()},
                                   rimHalo={k2: round(v, 3) for k2, v in rh.items()},
                                   hintXY=[p['x'], p['y']], hintDist=round(dists[k], 2),
                                   secondHintDist=round(sorted(dists)[1], 2),
                                   disc_colour_px_outside_mask_to_fit_plus_3=cov, disc_colour_px_outside_mask_to_fit_plus_4=covBeyond)))
    badges.sort(key=lambda b: b['n'])
    ns = [b['n'] for b in badges]
    assert len(set(ns)) == len(ns), (c['key'], 'two discs map to one POI', ns)
    excl = [(b['cx'], b['cy'], b['r'] + 12) for b in badges]
    legend, legLog = frame_box(a, c, excl)
    entry = collections.OrderedDict()
    entry['city'] = c['city']
    entry['chart'] = 'maps-site/charts/%s/3/{x}/{y}.jpg' % c['key']
    entry['size'] = [W, H]
    entry['mosaicPixelSha256'] = sha
    entry['legend'] = legend
    if c['compass']:
      comp, compLog = compass_box(a, c)
      entry['compass'] = comp
    else:
      compLog = None
    entry['badges'] = [{k2: v for k2, v in b.items() if k2 != '_log'} for b in badges]
    doc[c['key']] = entry
    log[c['key']] = dict(seeds=len(seeds), accepted=len(accepted),
                         rejected=[dict(seed=[round(v, 1) for v in e['seed']],
                                        fit=None if e['fit'] is None else {k2: (round(v, 3) if isinstance(v, float) else v) for k2, v in e['fit'].items()})
                                   for e in rejected],
                         badges=[dict(n=b['n'], **b['_log']) for b in badges],
                         legend=legLog, compass=compLog,
                         poisInFile=len(hints), poisMatched=len(set(ns)),
                         poisUnmatched=[p['n'] for p in hints if p['n'] not in ns])
    views[c['key']] = (M, a, entry)
  doc['note'] = (
    'Hand-reviewed by the central session 2026-12-28 (overlays and badge crops). Masks for tools/anchor-trace.js (Anchor 7t, read only) and the POI footprint map of '
    'Anchor 8 (A8-U2). Coordinates are chart px of the z3 mosaic named by chart (tiles pasted at (x*256, y*256), '
    'cropped to size; pixel sha256 = mosaicPixelSha256, as in dm-chart-vector-budget.json inputs): origin top-left, '
    'x right, y down; pixel (i, j) covers [i, i+1) x [j, j+1), centre (i+0.5, j+0.5). A badge masks every pixel whose '
    'centre lies within r of (cx, cy). r = r_fit + %.1f px (Epēshu) or + %.1f px (Summarch), rounded up to 0.5 px; r_fit is the alpha-0.5 edge of the '
    'disc fill against its cream ring, least-squares circle over 720 rays (cx, cy to 0.1 px); the margin covers the '
    'anti-aliased rim and the cream ring round each disc (Epēshu to ~r_fit + 7.7, Summarch to ~r_fit + 4.6, haloMedian in '
    'measure-log.json), so in-filling leaves no halo; in Summarch it reaches ~1.4 px into the ink that abuts the ring. r_fit is informational. legend and compass mask pixel '
    'columns x0..x1-1 and rows y0..y1-1: the frame outer edge (alpha 0.5 against the colour outside it, median along '
    'the side) plus %d px, floored/ceiled. n is the numeral printed on the badge (read by eye on badges.jpg) and poi '
    'the name of the entry with that n in maps-site/data/chart-pois.json[city]. compass (Summarch only) is outside '
    'the plan\'s mask list (badges + legend); it is the box the budget\'s wall rule uses, measured to include the N, kept on review. '
    'Measured by measure.py (numpy + PIL).' % (MARGIN_DISC['Epēshu'], MARGIN_DISC['Summarch'], MARGIN_BOX))
  def jsnum(o):   # JSON.stringify(obj, null, 1) form: integral floats print as integers
    if isinstance(o, float) and o == int(o): return int(o)
    if isinstance(o, dict): return {k: jsnum(v) for k, v in o.items()}
    if isinstance(o, list): return [jsnum(v) for v in o]
    return o
  out = jsnum({k: v for k, v in doc.items()})
  s = json.dumps(out, indent=1, ensure_ascii=False) + '\n'
  open(os.path.join(OUT, 'trace-masks.json'), 'w', encoding='utf-8').write(s)
  log['trace-masks.json sha256'] = hashlib.sha256(s.encode('utf-8')).hexdigest()
  json.dump(log, open(os.path.join(OUT, 'measure-log.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
  render(views)
  print(json.dumps({k: dict(badges=len(v['badges']), legend=v['legend'], compass=v.get('compass')) for k, v in out.items() if k != 'note'}, ensure_ascii=False))
  print('sha256', log['trace-masks.json sha256'])

def render(views):
  for key, (M, a, e) in views.items():
    s = 2000.0 / M.width
    im = M.resize((round(M.width * s), round(M.height * s)), Image.LANCZOS)
    d = ImageDraw.Draw(im); fnt = ImageFont.truetype(FONTB, 15)
    L = e['legend']; d.rectangle([L['x0'] * s, L['y0'] * s, L['x1'] * s, L['y1'] * s], outline=(255, 0, 0), width=3)
    d.text((L['x0'] * s + 4, L['y1'] * s + 4), 'legend mask', font=fnt, fill=(255, 0, 0), stroke_width=2, stroke_fill=(255, 255, 255))
    if 'compass' in e:
      C = e['compass']; d.rectangle([C['x0'] * s, C['y0'] * s, C['x1'] * s, C['y1'] * s], outline=(255, 128, 0), width=3)
      d.text((C['x0'] * s + 4, C['y0'] * s - 20), 'compass box', font=fnt, fill=(255, 128, 0), stroke_width=2, stroke_fill=(255, 255, 255))
    for b in e['badges']:
      x, y, r = b['cx'] * s, b['cy'] * s, b['r'] * s
      d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 0, 0), width=2)
      lab = '%d → %s' % (b['n'], b['poi']); tw = d.textlength(lab, font=fnt)
      tx = x + r + 3 if x + r + 3 + tw < im.width else x - r - 3 - tw
      d.text((tx, y - 9), lab, font=fnt, fill=(200, 0, 0), stroke_width=2, stroke_fill=(255, 255, 255))
    im.save(os.path.join(OUT, 'overlay-%s.jpg' % key), quality=88)
  # contact sheet: every badge at full resolution (shown 2x nearest), mask circle red, fitted edge yellow
  cells = []; half = 84; Z = 2
  for key, (M, a, e) in views.items():
    for b in e['badges']:
      x0, y0 = int(round(b['cx'])) - half, int(round(b['cy'])) - half
      crop = Image.new('RGB', (2 * half, 2 * half), (255, 0, 255))
      crop.paste(M.crop((max(x0, 0), max(y0, 0), min(x0 + 2 * half, M.width), min(y0 + 2 * half, M.height))), (max(-x0, 0), max(-y0, 0)))
      big = crop.resize((2 * half * Z, 2 * half * Z), Image.NEAREST); d = ImageDraw.Draw(big)
      cx, cy = (b['cx'] - x0) * Z, (b['cy'] - y0) * Z
      for rad, col, wd in ((b['r_fit'], (255, 230, 0), 1), (b['r'], (255, 0, 0), 2)):
        d.ellipse([cx - rad * Z, cy - rad * Z, cx + rad * Z, cy + rad * Z], outline=col, width=wd)
      cells.append((e['city'], b, big))
  cols = 7; cw, ch = 2 * half * Z + 6, 2 * half * Z + 62
  rows = (len(cells) + cols - 1) // cols
  sheet = Image.new('RGB', (cols * cw, rows * ch + 34), (255, 255, 255)); d = ImageDraw.Draw(sheet)
  f1 = ImageFont.truetype(FONTB, 16); f2 = ImageFont.truetype(FONT, 13)
  d.text((8, 9), 'trace-masks draft: badge crops %dx%d chart px shown 2x (nearest). red = mask circle r (pixels with centre inside are masked), yellow = fitted disc edge r_fit (alpha 0.5)' % (2 * half, 2 * half), font=f2, fill=(0, 0, 0))
  for i, (city, b, big) in enumerate(cells):
    x, y = (i % cols) * cw, (i // cols) * ch + 34
    sheet.paste(big, (x, y))
    d.text((x + 4, y + 2 * half * Z + 2), '%s badge %d →' % (city, b['n']), font=f1, fill=(0, 0, 0))
    d.text((x + 4, y + 2 * half * Z + 21), b['poi'], font=f1, fill=(150, 0, 0))
    d.text((x + 4, y + 2 * half * Z + 41), 'c=(%.1f, %.1f) r=%.1f r_fit=%.2f' % (b['cx'], b['cy'], b['r'], b['r_fit']), font=f2, fill=(60, 60, 60))
  sheet.save(os.path.join(OUT, 'badges.jpg'), quality=90)

if __name__ == '__main__':
  main()
