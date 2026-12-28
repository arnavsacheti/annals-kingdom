#!/usr/bin/env python3
"""Traced-roads tool: ring detector (chains, graph and eval stages are added later).

  trace-roads.py rings [--write | --check | --out FILE] [--root DIR]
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

EXIT_OK, EXIT_DIFF, EXIT_ERR, EXIT_VERSIONS = 0, 1, 2, 3

PYTHON_PIN = '3.13'
REQUIREMENTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'trace-roads.requirements.txt')

TILE_DIR = 'maps-site/tiles/4'
RINGS_FILE = 'docs/roads/rings.json'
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


def grey_of(rgb):
    """OpenCV's own grey conversion, via an in-memory PNG (the lab read its PNG with cv2)."""
    import cv2
    import numpy as np
    buf = io.BytesIO()
    rgb.save(buf, format='PNG', compress_level=1)
    g = cv2.imdecode(np.frombuffer(buf.getvalue(), np.uint8), cv2.IMREAD_GRAYSCALE)
    return g.astype(np.float64)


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
    path = os.path.join(root, RINGS_FILE)
    if not os.path.isfile(path):
        raise Usage('no committed record: ' + RINGS_FILE)
    text = read_file(path).decode('utf-8')
    old = json.loads(text)
    # tiles first: a tile change is reported without running the detector
    now = tiles_digest(root)
    if old['_meta'].get('tiles_sha256') != now:
        emit({'pass': False, 'differs': ['tiles_sha256'],
              'tiles_sha256': {'committed': old['_meta'].get('tiles_sha256'), 'fresh': now}})
        return EXIT_DIFF
    meta, rings = build_rings(root)
    differs = [k for k in meta if dumps(old['_meta'].get(k)) != dumps(meta[k])]
    if dumps(old.get('rings')) != dumps(rings):
        differs.append('rings')
    if not differs and text != record_text(meta, rings):
        differs.append('bytes')
    emit(dict({'pass': not differs, 'differs': differs}, **counts(rings)))
    return EXIT_DIFF if differs else EXIT_OK


def run_rings(args):
    if args.lab_out:
        raise Usage('--lab-out is not used by rings')
    if args.check:
        return check_rings(args.root)
    meta, rings = build_rings(args.root)
    text = record_text(meta, rings)
    target = os.path.join(args.root, RINGS_FILE) if args.write else args.out
    if target:
        write_text(target, text)
        emit(dict({'pass': True}, **counts(rings)))
    else:
        sys.stdout.buffer.write(text.encode('utf-8'))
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
    raise Usage('stage not built yet: ' + args.command)


if __name__ == '__main__':
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as e:  # exit 1 is reserved for "differs"
        print('error: %s: %s' % (type(e).__name__, e), file=sys.stderr)
        sys.exit(EXIT_ERR)
