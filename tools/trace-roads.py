#!/usr/bin/env python3
"""Traced-roads tool: census ring detector, dot-road chain finder, road graph and their counters.

  trace-roads.py rings [--write | --check | --out FILE] [--root DIR]
  trace-roads.py chains [--lab-out DIR] [--root DIR]
  trace-roads.py graph [--write | --check | --out FILE] [--root DIR]
  trace-roads.py all (--write | --check) [--root DIR]
  trace-roads.py eval [--root DIR]
  trace-roads.py --versions | --self-test

Exit 0 pass, 1 differs/fails, 2 usage/error, 3 versions differ from the pins.
Run with -I -B, from a venv outside the repo built from trace-roads.requirements.txt.
Coordinates are continuous atlas px (pixel index + 0.5), y down.
"""
import argparse
import hashlib
import importlib.metadata
import io
import json
import os
import sys
import unicodedata

EXIT_OK, EXIT_DIFF, EXIT_ERR, EXIT_VERSIONS = 0, 1, 2, 3

PYTHON_PIN = '3.13'
REQUIREMENTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'trace-roads.requirements.txt')

TILE_DIR = 'maps-site/tiles/4'
RINGS_FILE = 'docs/roads/rings.json'
CENSUS_FILE = 'docs/roads/census.json'
ROADS_FILE = 'maps-site/data/traced-roads.json'
MATCHED_FILE = 'docs/research/roads-lab/m-matched/chains.json'
MORPH_FILE = 'docs/research/roads-lab/m-morph/chains.json'
EAST_WEST_FILE = 'docs/research/roads-lab/plan/named-ways-pre-a6.json'
TOOL_NAME = 'tools/trace-roads.py'
TILE_PX = 256
TILES_X, TILES_Y = 18, 9
CROP_W, CROP_H = 4390, 2188

FRAME = 'continuous atlas px (pixel index + 0.5), the frame maps-site/data and Leaflet unproject use; y down'

# The census calibration (docs/research/roads-lab/census/calibration.json), frozen. Never re-fitted here.
# template_*: the matching glyph; fit_*: the per-candidate least-squares model.
CAL = {
    'plain': {'template_r_in': 1.93, 'template_r_out': 4.0, 'template_sigma': 0.37, 'mask_r': 4.9,
              'fit_sigma': 0.38, 'ink_r': 2.96, 'gap_r': 0.5, 'outer_r': 5.2, 'size': 12},
    'double': {'template_dot_r': 1.9, 'template_r_in': 2.98, 'template_r_out': 5.0, 'template_sigma': 0.37,
               'mask_r': 5.9, 'fit_sigma': 0.38, 'ink_r': 3.99, 'gap_r': 2.45, 'outer_r': 6.2, 'size': 14},
}
PHASES = [(a, b) for a in (0, .25, .5, .75) for b in (0, .25, .5, .75)]
PAD = 16


class Usage(Exception):
    pass


# ---------------------------------------------------------------- pins

def read_pins():
    pins = {}
    with open(REQUIREMENTS, encoding='utf-8') as f:
        for line in f:
            line = line.split('#')[0].strip()
            if line:
                name, ver = line.split('==')
                pins[name.strip()] = ver.strip()
    return pins


def installed_versions(pins):
    got = {'python': '%d.%d' % sys.version_info[:2]}
    for name in pins:
        try:
            got[name] = importlib.metadata.version(name)
        except importlib.metadata.PackageNotFoundError:
            got[name] = None
    return got


def version_report():
    pins = dict(python=PYTHON_PIN, **read_pins())
    got = installed_versions(read_pins())
    differs = [k for k in pins if pins[k] != got.get(k)]
    return {'pass': not differs, 'pins': pins, 'installed': got, 'differs': differs}


# ---------------------------------------------------------------- raster

def sha256(data):
    return hashlib.sha256(data).hexdigest()


def read_file(path):
    with open(path, 'rb') as f:
        return f.read()


def tile_paths(root):
    """Repo-relative posix paths of the z4 jpgs, sorted."""
    base = os.path.join(root, TILE_DIR)
    if not os.path.isdir(base):
        raise Usage('no tile folder: ' + TILE_DIR)
    out = []
    for x in os.listdir(base):
        col = os.path.join(base, x)
        if os.path.isdir(col):
            out += ['%s/%s/%s' % (TILE_DIR, x, n) for n in os.listdir(col) if n.endswith('.jpg')]
    return sorted(out)


def tiles_digest(root):
    lines = ''.join('%s\0%s\n' % (p, sha256(read_file(os.path.join(root, p)))) for p in tile_paths(root))
    return sha256(lines.encode('utf-8'))


def stitch(root):
    """The z4 grid is top-left anchored; the atlas is its top-left CROP_W x CROP_H."""
    from PIL import Image
    want = sorted('%s/%d/%d.jpg' % (TILE_DIR, x, y) for x in range(TILES_X) for y in range(TILES_Y))
    have = tile_paths(root)
    if have != want:
        raise Usage('expected the %d z4 tiles %dx%d, found %d' % (len(want), TILES_X, TILES_Y, len(have)))
    out = Image.new('RGB', (TILES_X * TILE_PX, TILES_Y * TILE_PX))
    for p in have:
        parts = p.split('/')
        x, y = int(parts[-2]), int(parts[-1][:-4])
        with Image.open(os.path.join(root, p)) as im:
            if im.size != (TILE_PX, TILE_PX):
                raise Usage('tile size %s: %s' % (im.size, p))
            out.paste(im.convert('RGB'), (x * TILE_PX, y * TILE_PX))
    return out.crop((0, 0, CROP_W, CROP_H))


def png_of(rgb):
    """The raster as PNG bytes in memory: cv2 then decodes exactly what it would read from a PNG file."""
    import numpy as np
    buf = io.BytesIO()
    rgb.save(buf, format='PNG', compress_level=1)
    return np.frombuffer(buf.getvalue(), np.uint8)


def grey_of(rgb):
    """OpenCV's own grey conversion from the PNG decoder, which is not that of cvtColor."""
    import cv2
    import numpy as np
    return cv2.imdecode(png_of(rgb), cv2.IMREAD_GRAYSCALE).astype(np.float64)


# ---------------------------------------------------------------- detector

def disc_profile(kind, ox, oy, ss=8):
    """Ink coverage of the calibrated glyph, centre at (size/2+ox, size/2+oy) in continuous px."""
    import cv2
    import numpy as np
    c_ = CAL[kind]
    size, sigma = c_['size'], c_['template_sigma']
    n = size * ss
    yy, xx = (np.mgrid[0:n, 0:n] + 0.5) / ss
    r = np.hypot(xx - size / 2 - ox, yy - size / 2 - oy)
    ring = (r >= c_['template_r_in']) & (r < c_['template_r_out'])
    c = ring if kind == 'plain' else ((r < c_['template_dot_r']) | ring)
    c = cv2.GaussianBlur(c.astype(np.float64), (0, 0), sigma * ss)
    c = c.reshape(size, ss, size, ss).mean((1, 3))
    py, px = np.mgrid[0:size, 0:size] + 0.5
    rr = np.hypot(px - size / 2 - ox, py - size / 2 - oy)
    return c, rr


def candidates(g):
    """Recall-first search: masked NCC with the calibrated glyphs (16 subpixel phases), then a robust
    model fit and angular ink/paper tests per candidate, one candidate per place."""
    import cv2
    import numpy as np
    from scipy.ndimage import maximum_filter
    from scipy.optimize import least_squares
    from scipy.signal import fftconvolve
    from scipy.special import erf

    H, W = g.shape
    gp = np.pad(g, PAD, mode='edge')
    gp2 = gp * gp

    def masked_ncc(t, w):
        sw = w.sum()
        t0 = t - (w * t).sum() / sw
        tn = np.sqrt((w * t0 * t0).sum())
        num = fftconvolve(gp, (w * t0)[::-1, ::-1], 'valid')
        s1 = fftconvolve(gp, w[::-1, ::-1], 'valid')
        s2 = fftconvolve(gp2, w[::-1, ::-1], 'valid')
        var = np.maximum(s2 - s1 * s1 / sw, 0)
        return np.where(var > sw * 25, num / (np.sqrt(var) * tn + 1e-9), 0)

    best = {}
    for kind in ('plain', 'double'):
        h = CAL[kind]['size'] // 2
        B = np.full((H, W), -1.0)
        O = np.zeros((H, W), int)
        for i, (ox, oy) in enumerate(PHASES):
            c, rr = disc_profile(kind, ox, oy)
            w = (rr <= CAL[kind]['mask_r']).astype(float)
            m = masked_ncc(-c, w)
            # index (row,col) -> centre at continuous (col+ox, row+oy)
            m = m[PAD - h:PAD - h + H, PAD - h:PAD - h + W]
            u = m > B
            B[u] = m[u]
            O[u] = i
        best[kind] = (B, O)

    def band(r, a, b, s):
        return 0.5 * (erf((r - a) / (s * 2 ** .5)) - erf((r - b) / (s * 2 ** .5)))

    def fit(x, y, kind):
        c_ = CAL[kind]
        h = 7
        ix, iy = int(round(x)), int(round(y))
        P = gp[iy - h + PAD:iy + h + PAD, ix - h + PAD:ix + h + PAD]
        yy, xx = np.mgrid[iy - h:iy + h, ix - h:ix + h] + 0.5
        w = (np.hypot(xx - x, yy - y) <= c_['mask_r'])
        X, Y, V = xx[w], yy[w], P[w]

        def model(p):
            cx, cy, pap, A = p
            r = np.hypot(X - cx, Y - cy)
            s = c_['fit_sigma']
            if kind == 'plain':
                c = band(r, c_['template_r_in'], c_['template_r_out'], s)
            else:
                c = np.clip(band(r, -c_['template_dot_r'], c_['template_dot_r'], s)
                            + band(r, c_['template_r_in'], c_['template_r_out'], s), 0, 1)
            return pap - A * c

        o = least_squares(lambda p: model(p) - V, [x, y, np.percentile(V, 90), 120],
                          bounds=([x - .8, y - .8, 40, 10], [x + .8, y + .8, 270, 260]),
                          loss='soft_l1', f_scale=14)
        return (o.x, float(np.corrcoef(model(o.x), V)[0, 1]),
                float(np.median(np.abs(model(o.x) - V)) / max(o.x[3], 1)))

    g32 = g.astype(np.float32)

    def radial(cx, cy, r, n):
        a = np.linspace(0, 2 * np.pi, n, endpoint=False)
        mx = (cx + r * np.cos(a) - 0.5).astype(np.float32)[None]
        my = (cy + r * np.sin(a) - 0.5).astype(np.float32)[None]
        return cv2.remap(g32, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]

    cands = []
    for kind, (B, O) in best.items():
        c_ = CAL[kind]
        pk = (B == maximum_filter(B, 7)) & (B >= 0.45)
        for y, x in zip(*np.nonzero(pk)):
            ox, oy = PHASES[O[y, x]]
            s = float(B[y, x])
            (cx, cy, pap, A), corr, mad = fit(x + ox, y + oy, kind)
            ink = radial(cx, cy, c_['ink_r'], 48)
            gap = radial(cx, cy, c_['gap_r'], 24)
            out = radial(cx, cy, c_['outer_r'], 48)
            mid = pap - A / 2
            cands.append(dict(
                x=round(float(cx), 2), y=round(float(cy), 2), kind=kind, ncc=round(s, 3), fit=round(corr, 3),
                mad=round(mad, 3), ink_frac=round(float((ink < mid).mean()), 3),
                gap_frac=round(float((gap > mid).mean()), 3), outer_dark=round(float((out < mid).mean()), 3),
                paper=round(float(pap), 1), amp=round(float(A), 1),
                ink_std=round(float(np.std(np.minimum(ink, mid + 10)) / max(A, 1)), 3)))
    # one candidate per place: keep the better of plain/double
    cands.sort(key=lambda c: -c['ncc'])
    keep = []
    for c in cands:
        if all(np.hypot(c['x'] - k['x'], c['y'] - k['y']) > 5 for k in keep):
            keep.append(c)
    return keep


def num(v):
    """Whole floats as ints, so JSON.stringify and Python's compact dump give the same text."""
    return int(v) if v == int(v) else v


def detect_rings(g):
    """Ring ink that is uniform is a glyph (the next class up is letters and islets)."""
    rings = [c for c in candidates(g)
             if c['ink_std'] < 0.06 and c['ink_frac'] >= 0.9 and c['gap_frac'] >= 0.7]
    rings.sort(key=lambda c: (c['y'], c['x']))
    return [dict(id=f'r{i+1:03d}', x=num(c['x']), y=num(c['y']),
                 kind='double' if c['kind'] == 'double' else 'ring',
                 score=num(c['ncc']), fit=num(c['fit']), ink_std=num(c['ink_std']))
            for i, c in enumerate(rings)]


# ---------------------------------------------------------------- record

def dumps(v):
    return json.dumps(v, ensure_ascii=False, separators=(',', ':'), allow_nan=False)


def record_text(meta, rings):
    """Compact JSON, one ring per line."""
    return '{"_meta":%s,\n"rings":[\n%s\n]}\n' % (dumps(meta), ',\n'.join(dumps(r) for r in rings))


def build_rings(root):
    rgb = stitch(root)
    meta = {
        'frame': FRAME,
        'tiles_sha256': tiles_digest(root),
        'raster_sha256': sha256(rgb.tobytes()),
        'requirements_sha256': sha256(read_file(REQUIREMENTS)),
        'versions': installed_versions(read_pins()),
        'calibration': CAL,
    }
    rings = detect_rings(grey_of(rgb))
    return meta, rings


def counts(rings):
    double = sum(r['kind'] == 'double' for r in rings)
    return {'rings': len(rings), 'double': double, 'plain': len(rings) - double}


def emit(obj):
    print(dumps(obj))


def write_text(path, text):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def check_rings(root):
    """(report, exit code) of the committed ring record against a fresh run."""
    path = os.path.join(root, RINGS_FILE)
    if not os.path.isfile(path):
        raise Usage('no committed record: ' + RINGS_FILE)
    text = read_file(path).decode('utf-8')
    old = json.loads(text)
    # tiles first: a tile change is reported without running the detector
    now = tiles_digest(root)
    if old['_meta'].get('tiles_sha256') != now:
        return ({'pass': False, 'differs': ['tiles_sha256'],
                 'tiles_sha256': {'committed': old['_meta'].get('tiles_sha256'), 'fresh': now}}, EXIT_DIFF)
    meta, rings = build_rings(root)
    differs = [k for k in meta if dumps(old['_meta'].get(k)) != dumps(meta[k])]
    if dumps(old.get('rings')) != dumps(rings):
        differs.append('rings')
    if not differs and text != record_text(meta, rings):
        differs.append('bytes')
    return (dict({'pass': not differs, 'differs': differs}, **counts(rings)), EXIT_DIFF if differs else EXIT_OK)


def run_rings(args):
    if args.lab_out:
        raise Usage('--lab-out is not used by rings')
    if args.check:
        report, code = check_rings(args.root)
        emit(report)
        return code
    meta, rings = build_rings(args.root)
    text = record_text(meta, rings)
    target = os.path.join(args.root, RINGS_FILE) if args.write else args.out
    if target:
        write_text(target, text)
        emit(dict({'pass': True}, **counts(rings)))
    else:
        sys.stdout.buffer.write(text.encode('utf-8'))
    return EXIT_OK


# ---------------------------------------------------------------- road chains
# A port of the research lab's dot-spacing tracer (docs/research/roads-lab/scripts: rings.py, sp_detect.py,
# sp_chain.py, sp_link.py, sp_solid.py, sp_eval.py). Its chains.json must stay byte-identical, so operation
# order, dtypes, sort kinds and set iteration are the lab's; do not tidy them without re-checking the sha.

UP = 3                                  # upsample factor of the dot-depth raster
STEP_LO, STEP_HI, MAXTURN = 3.3, 4.7, 50.0


def town_rings(g):
    """The tracer's own ring set (empirical templates), separate from the census detector above."""
    import cv2
    import numpy as np
    pad = 24
    gp = cv2.copyMakeBorder(g, pad, pad, pad, pad, cv2.BORDER_REPLICATE)

    def synth(size, radii, ss=8):
        n = size * ss
        yy, xx = np.mgrid[0:n, 0:n]
        r = np.hypot(xx - (n - 1) / 2, yy - (n - 1) / 2) / ss
        im = np.full((n, n), 200., np.float32)
        for r0, r1 in radii:
            im[(r >= r0) & (r < r1)] = 20
        return cv2.GaussianBlur(cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA), (0, 0), 0.6)

    def ncc(t):
        h = t.shape[0] // 2
        m = cv2.matchTemplate(gp, t.astype(np.float32), cv2.TM_CCOEFF_NORMED)
        off = pad - h
        return m[off:off + g.shape[0], off:off + g.shape[1]]

    def parabola(a, b, c):
        d = a - 2 * b + c
        return 0.0 if d == 0 else float(np.clip(0.5 * (a - c) / d, -.5, .5))

    def subpixel(m, x, y):
        if 0 < x < m.shape[1] - 1 and 0 < y < m.shape[0] - 1:
            return (x + parabola(m[y, x - 1], m[y, x], m[y, x + 1]),
                    y + parabola(m[y - 1, x], m[y, x], m[y + 1, x]))
        return float(x), float(y)

    def peaks(m, thr, rad=4):
        mx = cv2.dilate(m, np.ones((2 * rad + 1, 2 * rad + 1)))
        ys, xs = np.nonzero((m >= thr) & (m == mx))
        return [(int(x), int(y), float(m[y, x])) for x, y in zip(xs, ys)]

    def sym(t):
        v = [np.rot90(f, k) for f in (t, t[:, ::-1]) for k in range(4)]
        return np.mean(v, 0)

    def radial(cx, cy, r, n=32):
        a = np.linspace(0, 2 * np.pi, n, endpoint=False)
        mx = (cx + r * np.cos(a)).astype(np.float32)[None]
        my = (cy + r * np.sin(a)).astype(np.float32)[None]
        return cv2.remap(g, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)[0]

    def check(cx, cy, kind):
        # ink on the whole circle, paper in the gap (index coords)
        ring, gap = (3.2, 1.0) if kind == 'plain' else (4.2, 2.5)
        ink = radial(cx, cy, ring)
        paper = radial(cx, cy, gap, 16)
        contrast = float(np.median(paper) - np.median(ink))
        mid = (np.median(paper) + np.median(ink)) / 2
        return float((ink < mid).mean()), float((paper > mid).mean()), contrast

    def empirical(t, thr, kind):
        m = ncc(t)
        h = t.shape[0] // 2
        acc = []
        for x, y, s in peaks(m, thr):
            sx, sy = subpixel(m, x, y)
            fi, fg, c = check(sx, sy, kind)
            if not (fi >= 0.95 and fg >= 0.9 and c >= 80):
                continue
            if h + 2 < x < g.shape[1] - h - 2 and h + 2 < y < g.shape[0] - h - 2:
                acc.append(cv2.getRectSubPix(g, t.shape[::-1], (sx, sy)))
        return sym(np.median(acc, 0)).astype(np.float32)

    plain = empirical(synth(13, [(2.3, 4.3)]), 0.65, 'plain')
    double = empirical(synth(15, [(0, 1.7), (3.2, 5.1)]), 0.65, 'double')
    rings = []
    for kind, t in (('plain', plain), ('double', double)):
        m = ncc(t)
        for x, y, s in peaks(m, 0.45):
            sx, sy = subpixel(m, x, y)
            fi, fg, c = check(sx, sy, kind)
            if (s >= 0.60 and fi >= 0.9 and fg >= 0.85 and c >= 50) or (s >= 0.45 and fi >= 0.97 and fg >= 0.9
                                                                        and c >= 90):
                rings.append(dict(x=round(sx + 0.5, 2), y=round(sy + 0.5, 2), kind=kind, score=round(s, 3),
                                  ink=round(fi, 2), gap=round(fg, 2), contrast=round(c, 1)))

    # shape of the enclosed paper hole (8x cubic upsample): rejects the letters o/d/g/R/P and islets
    def hole(r):
        p = cv2.getRectSubPix(g, (15, 15), (r['x'] - 0.5, r['y'] - 0.5))
        b = cv2.resize(p, None, fx=8, fy=8, interpolation=cv2.INTER_CUBIC)
        c = b.shape[0] // 2
        yy, xx = np.mgrid[0:b.shape[0], 0:b.shape[1]]
        rr = np.hypot(xx - c, yy - c) / 8
        ink = np.median(b[(rr > 2.8) & (rr < 3.6)]) if r['kind'] == 'plain' else np.median(b[(rr > 3.8) & (rr < 4.6)])
        pap = np.median(b[rr < 1.2]) if r['kind'] == 'plain' else np.median(b[(rr > 2.2) & (rr < 2.7)])
        light = (b > (ink + pap) / 2).astype(np.uint8)
        n, lab = cv2.connectedComponents(light, connectivity=4)
        if r['kind'] == 'plain':
            k = lab[c, c]
        else:
            v = lab[(rr > 2.0) & (rr < 2.9)]
            v = v[v > 0]
            k = np.bincount(v).argmax() if len(v) else 0
        if k == 0:
            return None
        m = (lab == k).astype(np.uint8)
        leak = bool(m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any())
        if r['kind'] == 'double':   # fill the centre dot so the gap annulus reads as a disc
            cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
            m = np.zeros_like(m)
            cv2.drawContours(m, cs, -1, 1, -1)
        M = cv2.moments(m, True)
        if M['m00'] == 0:
            return None
        a, bb, cc = M['mu20'] / M['m00'], M['mu11'] / M['m00'], M['mu02'] / M['m00']
        t = np.sqrt(4 * bb * bb + (a - cc) ** 2)
        asp = float(np.sqrt((a + cc + t) / (a + cc - t)))
        cx, cy = M['m10'] / M['m00'], M['m01'] / M['m00']
        return dict(d=float(2 * np.sqrt(M['m00'] / np.pi) / 8), asp=asp, leak=leak,
                    off=float(np.hypot(cx - c, cy - c) / 8))

    def round_hole(r):
        h = hole(r)
        if not h or h['leak'] or h['off'] > (0.6 if r['kind'] == 'plain' else 1.0):
            return False
        if r['kind'] == 'plain':
            return 3.2 <= h['d'] <= 3.8 and h['asp'] <= 1.15
        return 5.2 <= h['d'] <= 6.7 and h['asp'] <= 1.23

    rings = [r for r in rings if round_hole(r)]
    rings.sort(key=lambda r: -r['score'])
    keep = []
    for r in rings:
        if all(np.hypot(r['x'] - k['x'], r['y'] - k['y']) > 6 for k in keep):
            keep.append(r)
    return keep


def dot_candidates(bgr):
    """Loose dark blobs on a 3x cubic upsample, with per-candidate features; also the ink depth raster."""
    import cv2
    import numpy as np
    from scipy.spatial import cKDTree
    L = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    U = cv2.resize(L, None, fx=UP, fy=UP, interpolation=cv2.INTER_CUBIC)
    # local paper level: closing wider than a dot and a line, then smoothed
    bg = cv2.morphologyEx(U, cv2.MORPH_CLOSE,
                          cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (6 * UP + 1, 6 * UP + 1)))
    bg = cv2.GaussianBlur(bg, (0, 0), 1.0 * UP)
    depth = np.clip(bg.astype(np.int16) - U.astype(np.int16), 0, 255).astype(np.uint8)

    cands = []
    for T in (70, 100, 130):
        n, lab, st, cen = cv2.connectedComponentsWithStats((depth > T).astype(np.uint8), connectivity=8)
        w, h, a = st[:, 2] / UP, st[:, 3] / UP, st[:, 4] / UP ** 2
        ok = (a >= 1.4) & (a <= 8.0) & (w <= 4.0) & (h <= 4.0)
        ok[0] = False
        for i in np.nonzero(ok)[0]:
            x0, y0, bw, bh, ar = st[i]
            m = lab[y0:y0 + bh, x0:x0 + bw] == i
            wt = depth[y0:y0 + bh, x0:x0 + bw].astype(np.float32) * m
            yy, xx = np.mgrid[y0:y0 + bh, x0:x0 + bw]
            s = wt.sum()
            cx = (wt * xx).sum() / s
            cy = (wt * yy).sum() / s
            mxx = (wt * (xx - cx) ** 2).sum() / s + 1 / 12
            myy = (wt * (yy - cy) ** 2).sum() / s + 1 / 12
            mxy = (wt * (xx - cx) * (yy - cy)).sum() / s
            t = np.sqrt(4 * mxy ** 2 + (mxx - myy) ** 2)
            elong = float(np.sqrt((mxx + myy + t) / max(mxx + myy - t, 1e-6)))
            hull = cv2.convexHull(cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL,
                                                   cv2.CHAIN_APPROX_NONE)[0][0])
            fill = m.sum() / max(cv2.contourArea(hull) + 0.5 * cv2.arcLength(hull, True) + 1, 1)
            cands.append(dict(x=float((cx + 0.5) / UP), y=float((cy + 0.5) / UP), T=T,
                              d=float(2 * np.sqrt(ar / np.pi) / UP), elong=elong, fill=float(min(fill, 1)),
                              peak=int(wt.max())))
    # merge the threshold passes: keep the roundest version of each blob
    P = np.array([[c['x'], c['y']] for c in cands])
    tree = cKDTree(P)
    score = np.array([abs(c['d'] - 2.15) + 0.6 * (c['elong'] - 1) for c in cands])
    used = np.zeros(len(cands), bool)
    keep = []
    for i in np.argsort(score):
        if used[i]:
            continue
        keep.append(cands[i])
        for j in tree.query_ball_point(P[i], 2.0):
            used[j] = True
    # ring isolation: how much of a circle of radius 2.2 px around the blob is inked
    a = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    X = np.array([[c['x'], c['y']] for c in keep])
    mx = ((X[:, 0, None] + 2.2 * np.cos(a)) * UP - 0.5).astype(np.float32)
    my = ((X[:, 1, None] + 2.2 * np.sin(a)) * UP - 0.5).astype(np.float32)
    if len(keep) < 32000:
        val = cv2.remap(depth, mx, my, cv2.INTER_LINEAR)
    else:   # cv2.remap limits a map side to 32767
        val = np.vstack([cv2.remap(depth, mx[k:k + 30000], my[k:k + 30000], cv2.INTER_LINEAR)
                         for k in range(0, len(keep), 30000)])
    for c, v in zip(keep, val):
        c['arc'] = float((v > 0.45 * c['peak']).mean())
    # letter mask: ink components of glyph size (larger than a dot, smaller than a coast or river)
    n, lab, st, _ = cv2.connectedComponentsWithStats((depth > 90).astype(np.uint8), connectivity=8)
    m = np.maximum(st[:, 2], st[:, 3]) / UP
    glyph = (m >= 5.0) & (m <= 45)
    glyph[0] = False
    gm = glyph[lab].astype(np.uint8)
    dist = cv2.distanceTransform(1 - gm, cv2.DIST_L2, 5) / UP
    for c in keep:
        c['glyph_d'] = float(dist[min(int(c['y'] * UP), dist.shape[0] - 1), min(int(c['x'] * UP), dist.shape[1] - 1)])
    return depth, keep


def depth_at(depth, q):
    import numpy as np
    ix = np.clip((q[:, 0] * UP).astype(int), 0, depth.shape[1] - 1)
    iy = np.clip((q[:, 1] * UP).astype(int), 0, depth.shape[0] - 1)
    return depth[iy, ix]


def spacing_chains(depth, allc):
    """Spacing-first chaining of the gated dots: the gated set and the regular runs (seeds, then stubs)."""
    import numpy as np
    from scipy.spatial import cKDTree
    # loose dot gate (hand-picked dots: d 1.88-2.44, elong<=1.21, fill>=0.91, arc<=0.04, peak>=161)
    C = [c for c in allc if 1.6 <= c['d'] <= 2.9 and c['elong'] <= 1.6 and c['fill'] >= 0.8 and c['arc'] <= 0.25
         and c['peak'] >= 100]
    P = np.array([[c['x'], c['y']] for c in C])
    N = len(P)
    peak = np.array([c['peak'] for c in C], float)
    nt = np.array([c['glyph_d'] < 2.0 for c in C])
    tree = cKDTree(P)
    pairs = np.array(sorted(tree.query_pairs(STEP_HI)))
    d = np.hypot(*(P[pairs[:, 0]] - P[pairs[:, 1]]).T)
    pairs = pairs[d >= STEP_LO]
    d = d[d >= STEP_LO]
    # paper must separate two dots: a solid line has no such gap
    mid = np.zeros(len(pairs))
    for f in (0.45, 0.5, 0.55):
        mid = np.maximum(mid, depth_at(depth, P[pairs[:, 0]] * (1 - f) + P[pairs[:, 1]] * f).astype(float))
    paper = mid < 0.45 * np.minimum(peak[pairs[:, 0]], peak[pairs[:, 1]])
    pairs = pairs[paper]
    d = d[paper]
    adj = [[] for _ in range(N)]
    for (a, b), l in zip(pairs, d):
        adj[a].append((b, l))
        adj[b].append((a, l))

    def turn(a, b, c):
        u = P[b] - P[a]
        v = P[c] - P[b]
        return abs(np.degrees(np.arctan2(u[0] * v[1] - u[1] * v[0], u @ v)))

    def cont(a, b):
        # best straight continuation beyond b coming from a
        best = None
        for c, l in adj[b]:
            if c == a:
                continue
            t = turn(a, b, c)
            if t <= MAXTURN:
                s = t / 15 + abs(l - 4.0) / 0.3
                if best is None or s < best:
                    best = s
        return best

    cost = []
    for (a, b), l in zip(pairs, d):
        x = cont(a, b)
        y = cont(b, a)
        cost.append(abs(l - 4.0) / 0.3 + (min(x, 8) if x is not None else 8) + (min(y, 8) if y is not None else 8))
    par = list(range(N))

    def find(i):
        while par[i] != i:
            par[i] = par[par[i]]
            i = par[i]
        return i

    G = [[] for _ in range(N)]
    for k in np.argsort(cost, kind='stable'):
        a, b = pairs[k]
        if len(G[a]) >= 2 or len(G[b]) >= 2 or find(a) == find(b):
            continue
        if G[a] and turn(G[a][0], a, b) > MAXTURN:
            continue
        if G[b] and turn(a, b, G[b][0]) > MAXTURN:
            continue
        G[a].append(b)
        G[b].append(a)
        par[find(a)] = find(b)
    seen = np.zeros(N, bool)
    paths = []
    for i in range(N):
        if seen[i] or len(G[i]) != 1:
            continue
        path = [i]
        seen[i] = True
        prev = -1
        cur = i
        while True:
            nx = [j for j in G[cur] if j != prev]
            if not nx:
                break
            prev, cur = cur, nx[0]
            path.append(cur)
            seen[cur] = True
        paths.append([int(j) for j in path])

    def regular(p):
        q = P[p]
        st = np.hypot(*np.diff(q, axis=0).T)
        v = np.diff(q, axis=0)
        ang = np.arctan2(v[:, 1], v[:, 0])
        tr = np.abs((np.degrees(np.diff(ang)) + 180) % 360 - 180)
        u = v / st[:, None]
        coh = [np.hypot(*u[i:i + 6].mean(0)) for i in range(max(1, len(u) - 5))]
        return (3.75 <= float(np.median(st)) <= 4.25 and float(st.std()) <= 0.30
                and (float(np.median(tr)) if len(tr) else 0.) <= 32 and float(np.median(coh)) >= 0.75
                and float(nt[p].mean()) <= 0.5)

    reg = [regular(p) for p in paths]
    seed = [p for p, r in zip(paths, reg) if len(p) >= 6 and r]
    stub = [p for p, r in zip(paths, reg) if 3 <= len(p) < 6 and r]
    return C, seed + stub


def unit(v):
    import numpy as np
    l = np.linalg.norm(v)
    return v / l if l else v


def angle(u, v):
    import numpy as np
    return float(np.degrees(np.arccos(np.clip(unit(u) @ unit(v), -1, 1))))


def occluder(depth, p, q):
    """(share of the gap with ink beside it, longest run of ink along it in px): a label covering, or a line."""
    import numpy as np
    L = np.linalg.norm(q - p)
    n = int(L * 3)
    f = np.linspace(0, 1, n)[:, None]
    line = p + (q - p) * f
    m = (depth_at(depth, line) > 90) & (np.minimum(f[:, 0], 1 - f[:, 0]) * L > 2.5)
    run = best = 0
    for v in m:
        run = run + 1 if v else 0
        best = max(best, run)
    # ink within 4 px either side of the gap line
    nrm = np.array([-(q - p)[1], (q - p)[0]]) / L
    band = np.zeros(n, bool)
    for o in np.arange(-4, 4.1, 0.7):
        band |= depth_at(depth, line + nrm * o) > 90
    inner = np.minimum(f[:, 0], 1 - f[:, 0]) * L > 3.5
    return (band[inner].mean() if inner.any() else 0.0), best / 3.0


def link_chains(depth, C, runs, ringset):
    """Grow and join chain ends, connect through town rings, bridge label gaps, mark T junctions."""
    import numpy as np
    from scipy.spatial import cKDTree
    P = np.array([[c['x'], c['y']] for c in C])
    peak = np.array([c['peak'] for c in C], float)
    rings = np.array([[r['x'], r['y']] for r in ringset])
    tree = cKDTree(P)
    # a chain is a list of nodes: ('d',candidate index) | ('r',ring index) | ('j',candidate index of another chain)
    paths = [[('d', i) for i in p] for p in runs]

    def xy(n):
        return rings[n[1]] if n[0] == 'r' else P[n[1]]

    def paper_between(i, j):
        q = np.array([P[i] * (1 - f) + P[j] * f for f in (.45, .5, .55)])
        return depth_at(depth, q).max() < 0.45 * min(peak[i], peak[j])

    def tangent(p, back):   # outward unit vector at the end (back=number of nodes looked back)
        return unit(xy(p[-1]) - xy(p[max(0, len(p) - 1 - back)]))

    # A: grow and join at dot-step distance (tight wiggles the first pass cut)
    for EXT, JOIN in ((70, 85), (115, 115)):
        changed = True
        while changed:
            changed = False
            used = {n[1] for p in paths for n in p}
            ends = {}
            for k, p in enumerate(paths):
                ends[p[0][1]] = (k, 0)
                ends[p[-1][1]] = (k, 1)
            for k in range(len(paths)):
                for side in (0, 1):
                    p = paths[k]
                    if p is None:
                        continue
                    q = p if side else p[::-1]
                    e = q[-1][1]
                    t = tangent(q, 2)
                    best = None
                    for j in tree.query_ball_point(P[e], 5.0):
                        v = P[j] - P[e]
                        l = np.linalg.norm(v)
                        if j == e or l < 3.0 or not paper_between(e, j):
                            continue
                        a = angle(t, v)
                        if j not in used:
                            if a <= EXT and (best is None or a < best[0]):
                                best = (a, j, None)
                        elif j in ends:
                            k2, s2 = ends[j]
                            p2 = paths[k2]
                            if k2 == k or p2 is None or p2[-1 if s2 else 0][1] != j:
                                continue
                            q2 = p2 if s2 else p2[::-1]
                            a2 = angle(tangent(q2, 2), -v)
                            if max(a, a2) <= JOIN and (best is None or a < best[0]):
                                best = (a, j, k2)
                    if best is None:
                        continue
                    _, j, k2 = best
                    if k2 is None:
                        paths[k] = q + [('d', j)]
                        used.add(j)
                    else:
                        p2 = paths[k2]
                        q2 = p2 if p2[0][1] == j else p2[::-1]
                        paths[k] = q + q2
                        paths[k2] = None
                        ends.pop(j, None)
                        ends[paths[k][-1][1]] = (k, 1)
                        ends[paths[k][0][1]] = (k, 0)
                    changed = True
            paths = [p for p in paths if p is not None]

    def merge(k1, s1, k2, s2, mid):
        a = paths[k1] if s1 else paths[k1][::-1]
        b = paths[k2][::-1] if s2 else paths[k2]
        paths[k1] = a + mid + b
        paths[k2] = None

    def free_ends():
        out = []
        for k, p in enumerate(paths):
            if p is None:
                continue
            for s in (0, 1):
                q = p if s else p[::-1]
                if q[-1][0] == 'd':
                    out.append((k, s, xy(q[-1]), tangent(q, 4)))
        return out

    def bridge(Lmax):
        nonlocal paths
        while True:
            fe = free_ends()
            best = None
            if not fe:
                break
            T = cKDTree(np.array([e[2] for e in fe]))
            for i, j in T.query_pairs(Lmax):
                a, b = fe[i], fe[j]
                if a[0] == b[0]:
                    continue
                v = b[2] - a[2]
                L = np.linalg.norm(v)
                m = max(angle(a[3], v), angle(b[3], -v))
                if L < 1 or m > 100:
                    continue
                occ, run = occluder(depth, a[2], b[2])
                # short breaks may bend; long ones need alignment, or a label covering most of the way
                mutual = all(min(np.linalg.norm(e[2] - x[2]) for e in fe if e[0] != x[0]) > L - 0.01 for x in (a, b))
                if not ((L <= 14 and m <= 70) or (L <= 14 and m <= 100 and mutual) or (L <= 16 and m <= 60)
                        or (L <= 45 and m <= 35) or (occ >= 0.6 and m <= 55)):
                    continue
                if run >= 12:
                    continue                      # ink running along the gap = a solid line, not a cover
                if L > 14 and occ < 0.15:
                    continue                      # a long break with nothing on top of it is a real break
                cost = L / 45 + m / 35
                if best is None or cost < best[0]:
                    best = (cost, a, b)
            if not best:
                break
            _, a, b = best
            v = b[2] - a[2]
            f = np.clip(((rings - a[2]) @ v) / (v @ v), 0, 1)
            off = np.linalg.norm(rings - (a[2] + v * f[:, None]), axis=1)
            r = int(off.argmin())
            merge(a[0], a[1], b[0], b[1], [('r', r)] if off[r] <= 8 else [])
            paths = [p for p in paths if p is not None]

    # B: town rings. An end within 16 px (measured end-to-ring distances peak at 6-8 px) that heads into the ring
    bridge(16.0)

    def town(p, t):
        d = np.hypot(*(rings - p).T)
        for r in np.argsort(d):
            if d[r] > 30:
                break
            a = angle(t, rings[r] - p)
            if d[r] <= 9 or (d[r] <= 16 and a <= 70) or (a <= 45 and occluder(depth, p, rings[r])[0] >= 0.3):
                return int(r)
        return None

    atring = {}
    for k, s, p, t in free_ends():
        r = town(p, t)
        if r is not None:
            atring.setdefault(r, []).append(p)
    for r, lst in atring.items():
        while True:
            here = [e for e in free_ends() if any(np.allclose(e[2], q) for q in lst)]
            best = None
            two = len(here) == 2
            for i, a in enumerate(here):
                for b in here[i + 1:]:
                    if a[0] == b[0]:
                        continue
                    dev = angle(a[3], -b[3])
                    if dev <= (140 if two else 75) and (best is None or dev < best[0]):
                        best = (dev, a, b)
            if not best:
                break
            _, a, b = best
            merge(a[0], a[1], b[0], b[1], [('r', r)])
    paths = [p for p in paths if p is not None]
    # C: gaps under labels, letters and river strokes
    bridge(60.0)
    # ends that stop at a town take its ring centre
    for k, s, p, t in free_ends():
        r = town(p, t)
        if r is not None:
            paths[k] = paths[k] + [('r', r)] if s else [('r', r)] + paths[k]

    def nd(p):
        return sum(n[0] == 'd' for n in p)

    paths = [p for p in paths if nd(p) >= 5]   # keep chains with enough dots
    # D: T junctions, a free end that stops beside another chain's dot
    owner = {n[1]: k for k, p in enumerate(paths) for n in p if n[0] == 'd'}
    done = []
    for k, s, p, t in free_ends():
        best = None
        for j in tree.query_ball_point(p, 9.0):
            if owner.get(j, k) == k:
                continue
            v = P[j] - p
            l = np.linalg.norm(v)
            if angle(t, v) <= 60 and (best is None or l < best[0]):
                best = (l, j)
        if not best:     # junction hidden under a label
            for j in tree.query_ball_point(p, 25.0):
                if owner.get(j, k) == k:
                    continue
                v = P[j] - p
                l = np.linalg.norm(v)
                if angle(t, v) <= 60 and occluder(depth, p, P[j])[0] >= 0.3 and (best is None or l < best[0]):
                    best = (l, j)
        # mirror of a junction already made
        if best and any(np.linalg.norm(p - q) < 1 and np.linalg.norm(P[best[1]] - e) < 1 for e, q in done):
            best = None
        if best and np.linalg.norm(P[best[1]] - p) < 0.5:
            best = None
        if best:
            done.append((p, P[best[1]]))
            paths[k] = paths[k] + [('j', best[1])] if s else [('j', best[1])] + paths[k]
    # last: an end still open, 22 px or less from a town with a label over most of the way, goes in
    for k, s, p, t in free_ends():
        d = np.hypot(*(rings - p).T)
        r = int(d.argmin())
        if d[r] <= 22 and occluder(depth, p, rings[r])[0] >= 0.5:
            paths[k] = paths[k] + [('r', r)] if s else [('r', r)] + paths[k]

    def strip(p):   # a junction node that repeats a neighbour is not a second point
        out = [p[0]]
        for n in p[1:]:
            if np.linalg.norm(xy(n) - xy(out[-1])) > 0.5:
                out.append(n)
        return out

    while True:
        ends = [(k, s, xy(p[-1] if s else p[0])) for k, p in enumerate(paths) if p is not None for s in (0, 1)]
        hit = None
        for k, s, q in ends:
            same = [e for e in ends if np.linalg.norm(e[2] - q) < 0.5]
            if len(same) == 2 and same[0][0] != same[1][0]:
                hit = same
                break
        if not hit:
            break
        (k1, s1, _), (k2, s2, _) = hit
        merge(k1, s1, k2, s2, [])
        paths = [p for p in paths if p is not None]
    paths = [strip(p) for p in paths]
    paths.sort(key=lambda p: -nd(p))
    chains = []
    for c, p in enumerate(paths):
        q = np.array([xy(n) for n in p])
        st = np.hypot(*np.diff(q, axis=0).T)
        step = [s for s, a, b in zip(st, p, p[1:]) if a[0] == 'd' and b[0] == 'd' and s <= 5.0]
        v = np.diff(q, axis=0) / st[:, None]
        coh = float(np.median([np.hypot(*v[i:i + 6].mean(0)) for i in range(max(1, len(v) - 5))]))
        chains.append(dict(
            id=f'sp{c+1:03d}', pts=np.round(q, 2).tolist(), n_dots=len({n[1] for n in p if n[0] == 'd'}),
            mean_spacing=round(float(np.mean(step)), 3), length_px=round(float(st.sum()), 1),
            dot_run_px=round(float(sum(step)), 1), coherence=round(coh, 3),
            via_rings=[np.round(rings[n[1]], 1).tolist() for n in p if n[0] == 'r']))
    return chains


def solid_contact(depth, chains):
    """(share of chain length, longest run in px) on ink components longer than 45 px: coasts, rivers, graticule."""
    import cv2
    import numpy as np
    n, lab, st, _ = cv2.connectedComponentsWithStats((depth > 90).astype(np.uint8), connectivity=8)
    big = (np.maximum(st[:, 2], st[:, 3]) > 45 * UP)
    big[0] = False
    on = tot = longest = 0
    for c in chains:
        q = np.array(c['pts'])
        run = 0
        for a, b in zip(q[:-1], q[1:]):
            m = max(1, int(np.linalg.norm(b - a) * 3))
            for p in a + (b - a) * (np.arange(m) / m)[:, None]:
                h = bool(big[lab[min(int(p[1] * UP), lab.shape[0] - 1), min(int(p[0] * UP), lab.shape[1] - 1)]])
                step = np.linalg.norm(b - a) / m
                tot += step
                on += step * h
                run = run + step if h else 0
                longest = max(longest, run)
    return float(on / tot), float(longest)


def recall_counters(C, chains):
    """(runs of 4+ unchained gated dots at road pitch, spikes over 130 degrees in chain order)."""
    import numpy as np
    from scipy.spatial import cKDTree
    spikes = 0
    for c in chains:
        v = np.diff(np.array(c['pts']), axis=0)
        v /= np.linalg.norm(v, axis=1)[:, None]
        spikes += int(((v[:-1] * v[1:]).sum(1) < -0.64).sum())
    P = np.array([[c['x'], c['y']] for c in C])
    used = cKDTree(np.vstack([np.array(c['pts']) for c in chains])).query(P)[0] < 0.05
    U = P[~used]
    par = list(range(len(U)))

    def find(i):
        while par[i] != i:
            par[i] = par[par[i]]
            i = par[i]
        return i

    for a, b in cKDTree(U).query_pairs(4.5):
        if np.linalg.norm(U[a] - U[b]) >= 3.4:
            par[find(a)] = find(b)
    size = {}
    for i in range(len(U)):
        size[find(i)] = size.get(find(i), 0) + 1
    return sum(n >= 4 for n in size.values()), spikes


def build_chains(root, rgb=None):
    import cv2
    import numpy as np
    png = png_of(stitch(root) if rgb is None else rgb)
    rings = town_rings(cv2.imdecode(png, cv2.IMREAD_GRAYSCALE).astype(np.float32))
    depth, cands = dot_candidates(cv2.imdecode(png, cv2.IMREAD_COLOR))
    C, runs = spacing_chains(depth, cands)
    return {'rings': rings, 'depth': depth, 'dots': C, 'chains': link_chains(depth, C, runs, rings)}


def run_chains(args):
    if args.write or args.check or args.out:
        raise Usage('--write, --check and --out are not used by chains')
    got = build_chains(args.root)
    if args.lab_out:
        # the lab's own serialisation (json defaults, no final newline), so the files compare byte for byte
        write_text(os.path.join(args.lab_out, 'rings.json'), json.dumps(got['rings']))
        write_text(os.path.join(args.lab_out, 'chains.json'), json.dumps(got['chains']))
    chains = got['chains']
    emit({'pass': True, 'chains': len(chains), 'dots': sum(c['n_dots'] for c in chains),
          'length_px': round(sum(c['length_px'] for c in chains), 1), 'rings': len(got['rings'])})
    return EXIT_OK


# ---------------------------------------------------------------- road graph
# The F11 file, a port of the research lab's graph_size.py and coast_cut.py. Frozen inputs only: the committed
# ring and census records, the two lab cross-check chain sets and the pre-Anchor-6 copy of the named ways.

GRAPH_FRAME = 'top-origin atlas px, continuous (index+0.5), 0..4390 x 0..2188'
DP_PX = 0.5                 # Douglas-Peucker; 1.0 could push the coast road past 6 px from the hand line
VIA_RING_PX = 6             # a via ring must lie this close to the chain that names it
NODE_RING_PX = 0.5          # a chain point this close to a census ring is that ring's node
END_ROUND_PX = 5            # junction and map-edge nodes are named by their coordinates rounded to this
BRIDGE_MIN_PX = 6           # every raw step longer than this is listed
RING_BRIDGE_PX = 10         # a listed step into a ring no longer than this is the ring glyph's own gap
LABEL_OCC = 0.3             # otherwise: this share of ink beside the gap is lettering
COAST_ENDS = ((1216.0, 1453.5), (1760.0, 1659.0))
COAST_CHAIN = SUN_CHAIN = 'sp001'
EAST_WEST_CHAIN = 'sp005'
SUN_NAME = 'Road that Walks with the Sun'
EAST_WEST_NAME = 'The East-West Road'
SUN_STRETCHES = (('original', 'Dr\u0101m\u016bz', 'Cyrikon'), ('imperial', 'Cyrikon', 'Nub-Nefer'))
SUPERSEDES_SHA256 = '7c2d9474a5986e3e1d77b84dea869b4fe20e63fd61452ad736bb412f330ba766'   # the 46-polyline file


def fold(name):
    plain = ''.join(ch for ch in unicodedata.normalize('NFD', name.lower()) if unicodedata.category(ch) != 'Mn')
    return plain.replace(' ', '-')


def simplify(seg):
    """(written points at 1 decimal, their indices in seg). approxPolyDP keeps a subset of its input."""
    import cv2
    import numpy as np
    f = np.asarray(seg, np.float32)
    q = cv2.approxPolyDP(f.reshape(-1, 1, 2), DP_PX, False).reshape(-1, 2)
    idx = [0]
    for pt in q[1:-1]:
        j = idx[-1] + 1
        while not (f[j] == pt).all():
            j += 1
        idx.append(j)
    idx.append(len(f) - 1)
    if not ((f[0] == q[0]).all() and (f[-1] == q[-1]).all()):
        raise ValueError('simplification moved an end point')
    return [[round(float(x), 1), round(float(y), 1)] for x, y in q], idx


def bridge_cause(depth, p, q, at_ring):
    import numpy as np
    if at_ring and np.linalg.norm(q - p) <= RING_BRIDGE_PX:
        return 'ring'
    return 'label' if occluder(depth, p, q)[0] >= LABEL_OCC else 'gap'


def split_chains(depth, chains, rings, names):
    """Edges split at the via rings: (nodes by id, edges by chain in chain order)."""
    import numpy as np
    ring_xy = np.array([[r['x'], r['y']] for r in rings], float)

    def ring_at(p):
        d = np.hypot(*(ring_xy - p).T)
        j = int(d.argmin())
        return rings[j] if d[j] <= NODE_RING_PX else None

    def node_at(p):
        x, y = float(p[0]), float(p[1])
        r = ring_at(p)
        if r:
            nid, name, kind = r['id'], names[r['id']], r['kind']
        else:
            border = min(x, y, CROP_W - x, CROP_H - y) <= END_ROUND_PX
            nid = '%s%d_%d' % ('e' if border else 'j', round(x / END_ROUND_PX) * END_ROUND_PX,
                               round(y / END_ROUND_PX) * END_ROUND_PX)
            name, kind = nid, 'edge' if border else 'junction'
        return {'id': nid, 'name': name, 'x': round(x, 2), 'y': round(y, 2), 'kind': kind}

    nodes, by_chain = {}, {}
    for c in chains:
        P = np.array(c['pts'])
        cut = [0]
        for v in c['via_rings']:
            d = np.hypot(*(P - np.array(v)).T)
            if d.min() > VIA_RING_PX:
                raise ValueError('via ring off its chain: %s %s' % (c['id'], v))
            cut.append(int(d.argmin()))
        cut.append(len(P) - 1)
        cut = sorted(set(cut))
        edges = by_chain[c['id']] = []
        for a, b in zip(cut[:-1], cut[1:]):
            ends = [node_at(P[a]), node_at(P[b])]
            for n in ends:
                nodes[n['id']] = n
            seg = P[a:b + 1]
            st = np.hypot(*np.diff(seg, axis=0).T)
            pts, idx = simplify(seg)
            bridges = []
            for k, length in enumerate(st):
                if length > BRIDGE_MIN_PX:
                    i = next(i for i in range(len(idx) - 1) if idx[i] <= k < idx[i + 1])
                    at_ring = bool(ring_at(seg[k]) or ring_at(seg[k + 1]))
                    bridges.append([i, round(float(length), 1), bridge_cause(depth, seg[k], seg[k + 1], at_ring)])
            edges.append({'id': '~'.join(sorted(fold(n['name']) for n in ends)), 'a': ends[0]['id'],
                          'b': ends[1]['id'], 'cls': 'road', 'prov': 'trace',
                          'conf': round(float(st[st <= 5].sum() / max(st.sum(), 1e-9)), 3),
                          'pts': pts, 'bridges': bridges})
    return nodes, by_chain


def coast_cut(chain):
    """The chain between the projections of the two coast ends onto it (never a clip by x)."""
    import numpy as np
    P = np.array(chain['pts'])

    def project(q):
        best = None
        for j in range(len(P) - 1):
            a, b = P[j], P[j + 1]
            t = np.clip(np.dot(q - a, b - a) / max(1e-9, np.dot(b - a, b - a)), 0, 1)
            x = a + t * (b - a)
            d = np.linalg.norm(q - x)
            if best is None or d < best[0]:
                best = (d, j, x)
        return best

    west, east = (project(np.array(q)) for q in COAST_ENDS)
    return [np.round(west[2], 2).tolist()] + P[west[1] + 1:east[1] + 1].tolist() + [np.round(east[2], 2).tolist()]


def sun_stretches(edges, nodes):
    """The Sun Road's edges, in chain order, cut at Cyrikon's ring."""
    ends = [nodes[e['b']]['name'] for e in edges]
    cut = ends.index(SUN_STRETCHES[0][2]) + 1
    if nodes[edges[-1]['b']]['name'] != SUN_STRETCHES[1][2]:
        raise ValueError('the Sun Road does not end at ' + SUN_STRETCHES[1][2])
    return [{'id': sid, 'from': a, 'to': b, 'edges': [e['id'] for e in part]}
            for (sid, a, b), part in zip(SUN_STRETCHES, (edges[:cut], edges[cut:]))]


def resample(pts, step):
    import numpy as np
    p = np.asarray(pts, float)
    out = [p[0]]
    for a, b in zip(p[:-1], p[1:]):
        n = max(1, int(np.ceil(np.hypot(*(b - a)) / step)))
        out += [a + (b - a) * k / n for k in range(1, n + 1)]
    return np.array(out)


def point_segments(q, lines):
    """Distance of every point of q to the nearest segment of the polylines."""
    import numpy as np
    A = np.vstack([np.array(l, float)[:-1] for l in lines])
    V = np.vstack([np.diff(np.array(l, float), axis=0) for l in lines])
    vv = np.maximum((V * V).sum(1), 1e-12)
    out = []
    for k in range(0, len(q), 1000):
        w = q[k:k + 1000, None, :] - A[None]
        t = np.clip((w * V).sum(2) / vv, 0, 1)
        out.append(np.linalg.norm(w - V * t[:, :, None], axis=2).min(1))
    return np.concatenate(out)


def crosscheck(root, edges):
    """Share of each independent tracer's length (0.5 px samples) within 3 px of the written edges."""
    import numpy as np
    lines = [e['pts'] for e in edges]
    out, shas = {}, {}
    for key, rel in (('matched', MATCHED_FILE), ('morph', MORPH_FILE)):
        raw = read_file(os.path.join(root, rel))
        q = np.vstack([resample(c['pts'], 0.5) for c in json.loads(raw)])
        out[key + '_within3'] = round(float((point_segments(q, lines) <= 3).mean()), 3)
        shas[key + '_sha256'] = sha256(raw)
    return dict(out, **shas)


def east_west_audit(root, rgb, chains, routes):
    """Does the hand-drawn East-West Road follow long solid ink, and which traced route is it nearest to."""
    import cv2
    import numpy as np
    from scipy.spatial import cKDTree
    ways = json.loads(read_file(os.path.join(root, EAST_WEST_FILE)))
    s = resample(next(w for w in ways if w['name'] == EAST_WEST_NAME)['pts'], 2.0)
    g = cv2.imdecode(png_of(rgb), cv2.IMREAD_GRAYSCALE)
    n, lab, st, _ = cv2.connectedComponentsWithStats((g < 110).astype(np.uint8), 8)
    big = np.zeros(n, bool)
    big[1:] = np.maximum(st[1:, 2], st[1:, 3]) > 45
    dist = cv2.distanceTransform(1 - big[lab].astype(np.uint8), cv2.DIST_L2, 3)
    ix = np.clip(s.astype(int), 0, [g.shape[1] - 1, g.shape[0] - 1])
    network = cKDTree(np.vstack([resample(c['pts'], 1.0) for c in chains]))
    near = {rid: float(np.median(point_segments(s, [pts]))) for rid, pts in routes.items()}
    return {'solid_within3_share': round(float((dist[ix[:, 1], ix[:, 0]] <= 3).mean()), 3),
            'median_to_network_px': round(float(np.median(network.query(s)[0])), 1),
            'nearest_route': min(near, key=near.get)}


def unlisted_steps(chains, edges):
    """Raw-chain steps over BRIDGE_MIN_PX that no bridge list holds, scored on the raw chain."""
    import numpy as np
    listed = [(b[1], np.array(e['pts'][b[0]]), np.array(e['pts'][b[0] + 1])) for e in edges for b in e['bridges']]
    missing = 0
    for c in chains:
        P = np.array(c['pts'])
        for p, q in zip(P[:-1], P[1:]):
            length = np.linalg.norm(q - p)
            if length <= BRIDGE_MIN_PX:
                continue
            mid = (p + q) / 2
            for blen, a, b in listed:
                t = np.clip(np.dot(mid - a, b - a) / max(1e-9, np.dot(b - a, b - a)), 0, 1)
                if abs(blen - length) <= 0.5 and np.linalg.norm(mid - a - t * (b - a)) <= 1.5:
                    break
            else:
                missing += 1
    return missing


def eval_keys(got, edges):
    unchained, spikes = recall_counters(got['dots'], got['chains'])
    share, longest = solid_contact(got['depth'], got['chains'])
    return {'unchained_runs_ge4': unchained, 'reversals_over_130deg': spikes, 'solid_share': round(share, 4),
            'solid_longest_px': round(longest, 1), 'unlisted_raw_steps_over6': unlisted_steps(got['chains'], edges)}


def records(root):
    """The committed ring and census records the graph takes its node ids and names from."""
    out = []
    for rel in (RINGS_FILE, CENSUS_FILE):
        path = os.path.join(root, rel)
        if not os.path.isfile(path):
            raise Usage('no committed record: ' + rel)
        out.append(read_file(path))
    rings = json.loads(out[0])['rings']
    names = {r['ring']: r['name'] for r in json.loads(out[1])['rings']}
    return rings, names, sha256(out[1])


def trace(root):
    """(raster, chain stage, nodes by id, edges by chain, names sha, rings)."""
    rings, names, names_sha = records(root)
    rgb = stitch(root)
    got = build_chains(root, rgb)
    nodes, by_chain = split_chains(got['depth'], got['chains'], rings, names)
    return rgb, got, nodes, by_chain, names_sha, rings


def build_graph(root):
    rgb, got, nodes, by_chain, names_sha, rings = trace(root)
    chains = got['chains']
    by_id = {c['id']: c for c in chains}
    edges = sorted((e for part in by_chain.values() for e in part), key=lambda e: e['id'])
    coast = coast_cut(by_id[COAST_CHAIN])
    routes = [
        {'id': 'coast_road', 'edges': [], 'pts': simplify(coast)[0]},
        {'id': 'sun_road', 'name': SUN_NAME, 'edges': [e['id'] for e in by_chain[SUN_CHAIN]],
         'stretches': sun_stretches(by_chain[SUN_CHAIN], nodes)},
        {'id': 'east_west_road', 'name': EAST_WEST_NAME, 'edges': [e['id'] for e in by_chain[EAST_WEST_CHAIN]]},
    ]
    total = sum(c['length_px'] for c in chains)
    meta = {
        'frame': GRAPH_FRAME,
        'source': {'tiles': TILE_DIR, 'tiles_sha256': tiles_digest(root), 'raster_sha256': sha256(rgb.tobytes())},
        'tool': TOOL_NAME,
        'tool_sha256': sha256(read_file(os.path.abspath(__file__))),
        'requirements_sha256': sha256(read_file(REQUIREMENTS)),
        'versions': installed_versions(read_pins()),
        'rings': {'file': RINGS_FILE, 'sha256': sha256(dumps(rings).encode('utf-8'))},
        'names': {'file': CENSUS_FILE, 'sha256': names_sha},
        'params': {'dp_px': DP_PX, 'via_ring_px': VIA_RING_PX, 'node_ring_px': NODE_RING_PX,
                   'end_round_px': END_ROUND_PX, 'bridge_list_min_px': BRIDGE_MIN_PX,
                   'ring_bridge_px': RING_BRIDGE_PX, 'label_occ': LABEL_OCC, 'step_px': [STEP_LO, STEP_HI],
                   'max_turn_deg': MAXTURN, 'coast_ends': COAST_ENDS},
        'counts': {'nodes': len(nodes), 'ring_nodes': sum(n['kind'] in ('ring', 'double') for n in nodes.values()),
                   'edges': len(edges), 'bridges': sum(len(e['bridges']) for e in edges),
                   'dots': sum(c['n_dots'] for c in chains), 'length_px': round(total, 1),
                   'observed_share': round(sum(c['dot_run_px'] for c in chains) / total, 3)},
        'eval': eval_keys(got, edges),
        'crosscheck': crosscheck(root, edges),
        'east_west_audit': east_west_audit(root, rgb, chains, {
            'coast_road': coast, 'sun_road': by_id[SUN_CHAIN]['pts'],
            'east_west_road': by_id[EAST_WEST_CHAIN]['pts']}),
        'supersedes': {'sha256': SUPERSEDES_SHA256},
    }
    return {'_meta': meta, 'nodes': [nodes[k] for k in sorted(nodes)], 'edges': edges, 'routes': routes}


def graph_text(doc):
    return dumps(doc) + '\n'


def graph_counts(doc, text):
    return {'nodes': len(doc['nodes']), 'edges': len(doc['edges']), 'bytes': len(text.encode('utf-8'))}


def check_graph(root):
    """(report, exit code) of the committed road file against a fresh run."""
    path = os.path.join(root, ROADS_FILE)
    if not os.path.isfile(path):
        raise Usage('no committed record: ' + ROADS_FILE)
    committed = read_file(path)
    old = json.loads(committed)
    doc = build_graph(root)
    text = graph_text(doc)
    differs = []
    if committed != text.encode('utf-8'):
        meta = old.get('_meta', {}) if isinstance(old, dict) else {}
        differs = ['_meta.' + k for k in doc['_meta'] if dumps(meta.get(k)) != dumps(doc['_meta'][k])]
        differs += [k for k in ('nodes', 'edges', 'routes')
                    if not isinstance(old, dict) or dumps(old.get(k)) != dumps(doc[k])]
        differs = differs or ['bytes']
    return (dict({'pass': not differs, 'differs': differs}, **graph_counts(doc, text)),
            EXIT_DIFF if differs else EXIT_OK)


def run_graph(args):
    if args.lab_out:
        raise Usage('--lab-out is not used by graph')
    if args.check:
        report, code = check_graph(args.root)
        emit(report)
        return code
    doc = build_graph(args.root)
    text = graph_text(doc)
    target = os.path.join(args.root, ROADS_FILE) if args.write else args.out
    if target:
        write_text(target, text)
        emit(dict({'pass': True}, **graph_counts(doc, text)))
    else:
        sys.stdout.buffer.write(text.encode('utf-8'))
    return EXIT_OK


def run_all(args):
    """rings, then graph (which reads the ring record the first stage wrote)."""
    if args.out or args.lab_out or not (args.write or args.check):
        raise Usage('all takes --write or --check')
    if args.check:
        rings, rings_code = check_rings(args.root)
        graph, graph_code = check_graph(args.root)
        emit({'pass': rings['pass'] and graph['pass'], 'rings': rings, 'graph': graph})
        return max(rings_code, graph_code)
    run_rings(args)
    return run_graph(args)


def run_eval(args):
    if args.write or args.check or args.out or args.lab_out:
        raise Usage('eval takes --root only')
    _, got, _, by_chain, _, _ = trace(args.root)
    emit(eval_keys(got, [e for part in by_chain.values() for e in part]))
    return EXIT_OK


# ---------------------------------------------------------------- self-test

def self_test():
    """Synthetic sheet: both glyphs at subpixel centres must be found, a filled square must not."""
    import numpy as np
    paper, ink, ss = 160.0, 4.0, 8
    g = np.full((96, 160), paper)
    want = [('ring', 30.25, 40.5), ('double', 90.75, 50.0)]
    for kind, x, y in want:
        k = 'double' if kind == 'double' else 'plain'
        size = CAL[k]['size']
        x0, y0 = int(x) - size // 2, int(y) - size // 2
        c, _ = disc_profile(k, x - int(x), y - int(y), ss)
        g[y0:y0 + size, x0:x0 + size] -= (paper - ink) * c
    g[60:70, 120:130] = ink
    got = detect_rings(np.round(g))
    keys = {
        'found': len(got) == len(want),
        'kinds': [r['kind'] for r in got] == [w[0] for w in want],
        'centres': len(got) == len(want) and all(
            abs(r['x'] - w[1]) <= 0.2 and abs(r['y'] - w[2]) <= 0.2 for r, w in zip(got, want)),
        'ids': [r['id'] for r in got] == ['r%03d' % (i + 1) for i in range(len(got))],
        'whole_numbers': dumps([num(2.0), num(2.5)]) == '[2,2.5]',
    }
    ok = all(keys.values())
    emit({'pass': ok, 'keys': keys, 'rings': got})
    return EXIT_OK if ok else EXIT_DIFF


# ---------------------------------------------------------------- cli

def parse(argv):
    p = argparse.ArgumentParser(prog='trace-roads.py', allow_abbrev=False)
    p.add_argument('command', nargs='?', choices=['rings', 'chains', 'graph', 'eval', 'all'])
    mode = p.add_mutually_exclusive_group()
    mode.add_argument('--write', action='store_true')
    mode.add_argument('--check', action='store_true')
    mode.add_argument('--out', metavar='FILE')
    p.add_argument('--root', metavar='DIR', default='.')
    p.add_argument('--lab-out', metavar='DIR')
    p.add_argument('--versions', action='store_true')
    p.add_argument('--self-test', action='store_true')
    args = p.parse_args(argv)
    if sum([args.command is not None, args.versions, args.self_test]) != 1:
        p.error('give exactly one of a subcommand, --versions or --self-test')
    return args


def main(argv):
    args = parse(argv)
    report = version_report()
    if args.versions:
        emit(report)
        return EXIT_OK if report['pass'] else EXIT_VERSIONS
    if not report['pass']:
        print('versions differ from the pins: ' + ', '.join(report['differs']), file=sys.stderr)
        return EXIT_VERSIONS
    if args.self_test:
        return self_test()
    if args.command == 'rings':
        return run_rings(args)
    if args.command == 'chains':
        return run_chains(args)
    if args.command == 'graph':
        return run_graph(args)
    if args.command == 'all':
        return run_all(args)
    return run_eval(args)


if __name__ == '__main__':
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as e:  # exit 1 is reserved for "differs"
        print('error: %s: %s' % (type(e).__name__, e), file=sys.stderr)
        sys.exit(EXIT_ERR)
