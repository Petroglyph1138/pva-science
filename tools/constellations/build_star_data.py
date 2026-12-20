"""Rebuild the Ch20 L4 star data (S, NAMES, FIG) from real catalogs.

Sources (both free to use):
  - HYG star database v4.1 (astronexus/HYG-Database, CC BY-SA 4.0): position, magnitude, distance
  - Stellarium "modern" sky culture (Stellarium/stellarium skycultures/modern/index.json, GPL): constellation lines

Usage:
  python3 build_star_data.py HYG_CSV STELLARIUM_INDEX_JSON PAGE_HTML

It rewrites the block between "// @@STARDATA-BEGIN" and "// @@STARDATA-END" in PAGE_HTML.
Orion and the Big Dipper keep the lesson's simple figures and rounded distances (they match the lesson video);
their positions still come from the catalog. Every other pattern is the full Stellarium modern figure.
Run verify_star_data.js afterwards.
"""
import csv, json, math, re, sys

hyg_path, stel_path, page_path = sys.argv[1:4]
GREEK = {"Alp":"Alpha","Bet":"Beta","Gam":"Gamma","Del":"Delta","Eps":"Epsilon","Zet":"Zeta","Eta":"Eta","The":"Theta","Iot":"Iota","Kap":"Kappa",
         "Lam":"Lambda","Mu":"Mu","Nu":"Nu","Xi":"Xi","Omi":"Omicron","Pi":"Pi","Rho":"Rho","Sig":"Sigma","Tau":"Tau","Ups":"Upsilon","Phi":"Phi",
         "Chi":"Chi","Psi":"Psi","Ome":"Omega"}
CON_SHORT = {"UMa":"UMa","UMi":"UMi"}
STEL = {"ldip":"UMi", "cas":"Cas", "leo":"Leo", "vir":"Vir", "sco":"Sco", "sgr":"Sgr", "peg":"Peg", "psc":"Psc", "gem":"Gem"}
NAMES_EN = {"ori":"Orion", "dip":"Big Dipper", "ldip":"Little Dipper", "cas":"Cassiopeia", "leo":"Leo", "vir":"Virgo", "sco":"Scorpius",
            "sgr":"Sagittarius", "peg":"Pegasus", "psc":"Pisces", "gem":"Gemini"}
# Lesson figures kept as they are (names = keys already in the page)
KEEP = {
 "ori": {"stars":["Meissa","Betelgeuse","Bellatrix","Mintaka","Alnilam","Alnitak","Saiph","Rigel"],
         "lines":[["Meissa","Betelgeuse"],["Meissa","Bellatrix"],["Betelgeuse","Alnitak"],["Bellatrix","Mintaka"],["Mintaka","Alnilam"],["Alnilam","Alnitak"],["Alnitak","Saiph"],["Mintaka","Rigel"]],
         "dist":{"Betelgeuse":550,"Bellatrix":250,"Rigel":860,"Saiph":650,"Alnitak":1260,"Alnilam":1340,"Mintaka":1200,"Meissa":1320}},
 "dip": {"stars":["Dubhe","Merak","Phecda","Megrez","Alioth","Mizar","Alkaid"],
         "lines":[["Alkaid","Mizar"],["Mizar","Alioth"],["Alioth","Megrez"],["Megrez","Dubhe"],["Dubhe","Merak"],["Merak","Phecda"],["Phecda","Megrez"]],
         "dist":{"Dubhe":124,"Merak":79,"Phecda":84,"Megrez":81,"Alioth":81,"Mizar":78,"Alkaid":104}},
}
KEEP_HIP = {"Meissa":26207,"Betelgeuse":27989,"Bellatrix":25336,"Mintaka":25930,"Alnilam":26311,"Alnitak":26727,"Saiph":27366,"Rigel":24436,
            "Dubhe":54061,"Merak":53910,"Phecda":58001,"Megrez":59774,"Alioth":62956,"Mizar":65378,"Alkaid":67301}

stel = {c["id"].split()[-1]: c for c in json.load(open(stel_path))["constellations"]}
ARTCON = {"ori":"Ori", "dip":"UMa", "ldip":"UMi", "cas":"Cas", "leo":"Leo", "vir":"Vir", "sco":"Sco", "sgr":"Sgr", "peg":"Peg", "psc":"Psc", "gem":"Gem"}
ARTCON = {"ori":"Ori", "dip":"UMa", "ldip":"UMi", "cas":"Cas", "leo":"Leo", "vir":"Vir", "sco":"Sco", "sgr":"Sgr", "peg":"Peg", "psc":"Psc", "gem":"Gem"}
need = set(KEEP_HIP.values())
for ab in ARTCON.values(): need |= set(a["hip"] for a in stel[ab]["image"]["anchors"])
for k, ab in STEL.items():
    for l in stel[ab]["lines"]: need |= set(l)
hyg = {}
for r in csv.DictReader(open(hyg_path)):
    if r["hip"] and int(r["hip"]) in need: hyg[int(r["hip"])] = r
missing = need - set(hyg)
if missing: sys.exit("not in HYG: %s" % sorted(missing))

page = open(page_path).read()
old = re.search(r"// @@STARDATA-BEGIN.*?// @@STARDATA-END", page, re.S)
if not old: sys.exit("markers not found")
# keep the page's existing keys for stars it already had (tabs 2 and 3 use them), matched by position
oldS = dict((m.group(1), (float(m.group(2)), float(m.group(3)))) for m in re.finditer(r"(\w+):\[\s*([-\d.]+),\s*([-\d.]+),", old.group(0)))
def sep(ra1, d1, ra2, d2):
    a1, a2, b1, b2 = ra1 * 15 * math.pi / 180, ra2 * 15 * math.pi / 180, d1 * math.pi / 180, d2 * math.pi / 180
    c = math.sin(b1) * math.sin(b2) + math.cos(b1) * math.cos(b2) * math.cos(a1 - a2); return math.degrees(math.acos(max(-1, min(1, c))))
key_of = {v: k for k, v in KEEP_HIP.items()}
for k, (ra, de) in oldS.items():
    if k in KEEP_HIP: continue
    best = min(hyg.values(), key=lambda r: sep(ra, de, float(r["ra"]), float(r["dec"])))
    if sep(ra, de, float(best["ra"]), float(best["dec"])) < .1 and float(best["mag"]) < 5.5: key_of.setdefault(int(best["hip"]), k)

def disp(r):
    if r["proper"]: return r["proper"]
    con = r["con"]
    if r["bayer"]: g = r["bayer"].split("-")[0]; return GREEK.get(g, g) + " " + con
    if r["flam"]: return r["flam"] + " " + con
    return "HIP " + r["hip"]
def make_key(r):
    if int(r["hip"]) in key_of: return key_of[int(r["hip"])]
    base = re.sub(r"[^A-Za-z0-9]", "", r["proper"]) if r["proper"] else (r["bayer"].replace("-", "") if r["bayer"] else "F" + r["flam"]) + r["con"]
    k = base; i = 2
    while k in key_of.values(): k = base + str(i); i += 1
    key_of[int(r["hip"])] = k; return k
# stars with no usable parallax in HYG: rounded literature estimate (marked "rough" in the page)
MANUAL_LY = {89341: 3000}   # Polis (Mu Sgr): member of the distant Sgr OB1 group, roughly 3,000 ly
def ly(r):
    if int(r["hip"]) in MANUAL_LY: return MANUAL_LY[int(r["hip"])]
    pc = float(r["dist"]); v = pc * 3.26156
    if pc <= 0 or pc >= 100000: return None
    digits = 2; mag = 10 ** (int(math.floor(math.log10(v))) - digits + 1); return int(round(v / mag) * mag)

S, NAMES, FIG, order = {}, {}, {}, ["ori","dip","ldip","cas","leo","vir","sco","sgr","peg","psc","gem"]
for k in order:
    if k in KEEP:
        f = KEEP[k]; stars = f["stars"]; lines = f["lines"]
        for n in stars:
            r = hyg[KEEP_HIP[n]]; S[n] = [round(float(r["ra"]), 4), round(float(r["dec"]), 3), round(float(r["mag"]), 2), f["dist"][n]]; NAMES[n] = n
    else:
        lines, stars = [], []
        for poly in stel[STEL[k]]["lines"]:
            for a, b in zip(poly, poly[1:]):
                ka, kb = make_key(hyg[a]), make_key(hyg[b])
                if [ka, kb] not in lines and [kb, ka] not in lines: lines.append([ka, kb])
                for h, kk in ((a, ka), (b, kb)):
                    if kk not in stars: stars.append(kk)
                    r = hyg[h]; d = ly(r)
                    if d is None: sys.exit("no distance for HIP %d" % h)
                    S[kk] = [round(float(r["ra"]), 4), round(float(r["dec"]), 3), round(float(r["mag"]), 2), d]; NAMES[kk] = disp(r)
    FIG[k] = {"name": NAMES_EN[k], "stars": stars, "lines": lines}

# stars the other tabs use that are not in any figure stay as they were
for k, (ra, de) in oldS.items():
    if k not in S:
        m = re.search(r"\b" + k + r":\[([^\]]*)\]", old.group(0)); vals = [float(x) for x in m.group(1).split(",")]
        S[k] = vals; NAMES[k] = k
# figure drawings (Stellarium, Free Art License): each pinned to three real stars [pixel x, pixel y, RA h, Dec deg]
ART = {}
for k, ab in ARTCON.items():
    im = stel[ab]["image"]
    ART[k] = {"file": "art/" + im["file"].split("/")[-1], "size": im["size"],
              "anchors": [[a["pos"][0], a["pos"][1], round(float(hyg[a["hip"]]["ra"]), 5), round(float(hyg[a["hip"]]["dec"]), 4)] for a in im["anchors"]]}
js = ["// @@STARDATA-BEGIN (made by tools/constellations/build_star_data.py from the HYG v4.1 catalog and Stellarium's modern figures; check with verify_star_data.js)",
      "// RA (hours), Dec (degrees), magnitude, distance (light-years, rounded)",
      "const S = {" + ",\n  ".join("%s:%s" % (k, json.dumps(v)) for k, v in S.items()) + "};",
      "const NAMES = " + json.dumps(NAMES, ensure_ascii=False) + ";",
      "const FIG = {\n  " + ",\n  ".join("%s:%s" % (k, json.dumps(v)) for k, v in FIG.items()) + "};",
      "const ART = {\n  " + ",\n  ".join("%s:%s" % (k, json.dumps(v)) for k, v in ART.items()) + "};",
      "// @@STARDATA-END"]
page = page[:old.start()] + "\n".join(js) + page[old.end():]
open(page_path, "w").write(page)
print("stars:", len(S), "figures:", {k: (len(v["stars"]), len(v["lines"])) for k, v in FIG.items()})
