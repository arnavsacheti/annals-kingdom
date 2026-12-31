# Phase 3: summarch-scales.jpg: the print (z5 tiles) around Summarch with the chart's coast (artWater edges) traced at three placements.
import json
from PIL import Image, ImageDraw, ImageFont
R = '/tmp/claude-0/s/848456082722/scratchpad/wt-a3/maps-site/tiles/5/'
O = '/tmp/claude-0/s/848456082722/scratchpad/sumscale/'
I = json.load(open(O + 'inputs.json')); S = json.load(open(O + 'sweep.json'))
row = {r['s']: r for r in S['rows']}
best = S['best']['held']; mid_target = (1.0 + best) / 2
cands = sorted(row, key=lambda s: (round(abs(s - mid_target), 6), -s))   # a tie goes to the s nearer today's 1.00
mid = cands[0]
T = S['today']
cases = [
    ('s 1.00  today (record centre E +0.875, S -0.133)', T['box'], T['a2p']['rms'], T['p2a']['rms']),
    ('s %.2f  midway, ring-held (centre E %+d, S %+d)' % (mid, row[mid]['held']['dx'], row[mid]['held']['dy']), row[mid]['held']['box'], row[mid]['held']['a2p']['rms'], row[mid]['held']['p2a']['rms']),
    ('s %.2f  best ring-held (centre E %+d, S %+d)' % (best, row[best]['held']['dx'], row[best]['held']['dy']), row[best]['held']['box'], row[best]['held']['a2p']['rms'], row[best]['held']['p2a']['rms']),
]
PW, K, M, G, HEAD, FOOT = 520, 8, 8, 8, 50, 46
CX, CY = 542.0, 47.0
X0, Y0 = CX - PW / K / 2, CY - PW / K / 2   # 65 atlas px across
def print_crop():
    zx0, zy0, n = int(X0 * 2) - 2, max(0, int(Y0 * 2) - 2), int(PW / K * 2) + 6
    big = Image.new('RGB', (n, n), (198, 178, 128))
    for tx in range(zx0 // 256, (zx0 + n) // 256 + 1):
        for ty in range(zy0 // 256, (zy0 + n) // 256 + 1):
            try: t = Image.open(R + '%d/%d.jpg' % (tx, ty)).convert('RGB')
            except FileNotFoundError: continue
            big.paste(t, (tx * 256 - zx0, ty * 256 - zy0))
    up = big.resize((n * K // 2, n * K // 2), Image.LANCZOS)
    ox, oy = int(round((X0 - zx0 / 2) * K)), int(round((Y0 - zy0 / 2) * K))
    return up.crop((ox, oy, ox + PW, oy + PW))
base = print_crop()
f_b = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
f_r = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13)
W = M * 2 + PW * 3 + G * 2; H = M * 2 + HEAD + PW + FOOT
im = Image.new('RGB', (W, H), (244, 236, 216)); d = ImageDraw.Draw(im)
scr = lambda x, y, ox, oy: (ox + (x - X0) * K, oy + (y - Y0) * K)
ring = I['ring']
for k, (title, box, a2p, p2a) in enumerate(cases):
    ox, oy = M + k * (PW + G), M + HEAD
    im.paste(base, (ox, oy))
    d.rectangle([ox, oy, ox + PW - 1, oy + PW - 1], outline=(43, 33, 24))
    for u, v in I['dump']['coast']:
        x, y = scr(box[0] + u * (box[2] - box[0]), box[1] + v * (box[3] - box[1]), ox, oy)
        d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=(214, 0, 40))
    b0, b1 = scr(box[0], box[1], ox, oy), scr(box[2], box[3], ox, oy)
    d.rectangle([b0[0], b0[1], b1[0], b1[1]], outline=(214, 0, 40), width=1)
    c = scr((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, ox, oy)
    d.line([c[0] - 6, c[1], c[0] + 6, c[1]], fill=(214, 0, 40), width=2); d.line([c[0], c[1] - 6, c[0], c[1] + 6], fill=(214, 0, 40), width=2)
    r0, r1 = scr(ring[0] - 5, ring[1] - 5, ox, oy), scr(ring[0] + 5, ring[1] + 5, ox, oy)
    d.ellipse([r0[0], r0[1], r1[0], r1[1]], outline=(0, 70, 200), width=2)
    d.text((ox + 2, M + 2), title, font=f_b, fill=(43, 33, 24))
    d.text((ox + 2, M + 24), 'coast rms  chart->print %.2f   print->chart %.2f  (atlas px)' % (a2p, p2a), font=f_r, fill=(43, 33, 24))
cap = ['Print: atlas z5 tiles, 65 atlas px across, north up. Red: the chart\'s coast (edges of its painted water, i.e. both banks of its river) placed in the chart box (thin red frame, + = chart centre).',
       'Blue circle: ring-hold disc, r 5 atlas px about the printed double ring at (542, 50). No sea in Summarch\'s print window: the print shore compared is the printed river ink (the solid black line).']
for i, t in enumerate(cap): d.text((M, M + HEAD + PW + 8 + i * 18), t, font=f_r, fill=(43, 33, 24))
im.save(O + 'summarch-scales.jpg', quality=88)
print('panels', [c[0] for c in cases], 'size', im.size, 'mid', mid)
