"""Draw each constellation straight from the catalogs (HYG positions + Stellarium modern lines), north up and
east to the left as seen in the sky, next to screenshots of the page, so a person can compare them by eye.
Usage: python3 reference_sheet.py HYG_CSV STELLARIUM_INDEX_JSON SHOT_DIR OUT_PNG
SHOT_DIR holds page screenshots named <key>.png (Tab 1, seen from Earth)."""
import csv, json, math, sys, os
from PIL import Image, ImageDraw, ImageFont
hyg_path, stel_path, shots, out = sys.argv[1:5]
ABBR = [("ori","Ori","Orion"),("dip","UMa","Big Dipper"),("ldip","UMi","Little Dipper"),("cas","Cas","Cassiopeia"),("leo","Leo","Leo"),("vir","Vir","Virgo"),
        ("sco","Sco","Scorpius"),("sgr","Sgr","Sagittarius"),("peg","Peg","Pegasus"),("psc","Psc","Pisces"),("gem","Gem","Gemini")]
stel = {c["id"].split()[-1]: c["lines"] for c in json.load(open(stel_path))["constellations"]}
need = set(h for _, a, _ in ABBR for l in stel[a] for h in l)
hyg = {int(r["hip"]): r for r in csv.DictReader(open(hyg_path)) if r["hip"] and int(r["hip"]) in need}
try: font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 20)
except Exception: font = ImageFont.load_default()
W, H = 600, 440
def ref(abbr, title, only=None):
    im = Image.new("RGB", (W, H), "#0B1B2B"); d = ImageDraw.Draw(im); lines = stel[abbr]
    hs = sorted(set(h for l in lines for h in l))
    v = {h: (math.cos(math.radians(float(hyg[h]["dec"]))) * math.cos(math.radians(float(hyg[h]["ra"]) * 15)),
             math.cos(math.radians(float(hyg[h]["dec"]))) * math.sin(math.radians(float(hyg[h]["ra"]) * 15)), math.sin(math.radians(float(hyg[h]["dec"])))) for h in hs}
    c = [sum(x[i] for x in v.values()) for i in range(3)]; n = math.sqrt(sum(q * q for q in c)); c = [q / n for q in c]
    eh = math.hypot(c[0], c[1]); e = (-c[1] / eh, c[0] / eh, 0); no = (c[1] * e[2] - c[2] * e[1], c[2] * e[0] - c[0] * e[2], c[0] * e[1] - c[1] * e[0])
    p = {}
    for h, x in v.items(): z = sum(x[i] * c[i] for i in range(3)); p[h] = (-sum(x[i] * e[i] for i in range(3)) / z, sum(x[i] * no[i] for i in range(3)) / z)
    xs = [q[0] for q in p.values()]; ys = [q[1] for q in p.values()]; span = max(max(xs) - min(xs), max(ys) - min(ys)); k = 340 / span
    mx, my = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    P = lambda h: (W / 2 + (p[h][0] - mx) * k, H / 2 + 15 - (p[h][1] - my) * k)
    for l in lines:
        for a, b in zip(l, l[1:]): d.line([P(a), P(b)], fill="#6EC1E4", width=2)
    for h in hs:
        x, y = P(h); r = max(2, 6 - float(hyg[h]["mag"]) * 1.1); d.ellipse([x - r, y - r, x + r, y + r], fill="white")
    d.text((W / 2, 22), title + " (catalog reference)", fill="#D9F2E6", font=font, anchor="mm")
    return im
rows = []
for key, abbr, title in ABBR:
    a = ref(abbr, title); b = Image.open(os.path.join(shots, key + ".png")).convert("RGB").resize((W, H))
    row = Image.new("RGB", (W * 2 + 20, H), "white"); row.paste(a, (0, 0)); row.paste(b, (W + 20, 0)); rows.append(row)
sheet = Image.new("RGB", (W * 2 + 20, len(rows) * (H + 20)), "white")
for i, r in enumerate(rows): sheet.paste(r, (0, i * (H + 20)))
sheet.save(out); print("saved", out)
