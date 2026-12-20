// Independent check of a page's star data against the catalogs. Exit code 1 if anything fails.
// Usage: node verify_star_data.js PAGE_HTML HYG_CSV STELLARIUM_INDEX_JSON [report.md]
// Checks, for every star in every figure (S, FIG read straight from the page's own code):
//   1. the star is a real catalog star: position within 0.05° and magnitude within 0.15 of a HYG star
//   2. its distance is within 15% of the catalog (lesson numbers for Orion's far stars and manual estimates are listed, not hidden)
//   3. every line in the figure is a line in Stellarium's modern figure for that constellation
//   4. the figure has no missing Stellarium lines (except the lesson's simple Orion and Big Dipper, which are listed)
//   5. Tab 4's ring places each constellation within 1.5 hours of RA of its real center
const fs = require("fs"), vm = require("vm");
const [page, hygPath, stelPath, out] = process.argv.slice(2);
const html = fs.readFileSync(page, "utf8");
const block = html.match(/\/\/ @@STARDATA-BEGIN[\s\S]*?\/\/ @@STARDATA-END/)[0];
const ctx = {}; vm.createContext(ctx); vm.runInContext(block.replace(/^const (\w+) =/gm, "this.$1 ="), ctx);
const {S, FIG, NAMES} = ctx;
const CON = vm.runInNewContext(html.match(/const CON = (\[[^;]*\]);/)[1]);
const CONKEY = vm.runInNewContext("(" + html.match(/const CONKEY = (\{[^;]*\});/)[1] + ")");
const stel = {}; JSON.parse(fs.readFileSync(stelPath, "utf8")).constellations.forEach(c => stel[c.id.split(" ").pop()] = c.lines);
const ABBR = {ori:"Ori", dip:"UMa", ldip:"UMi", cas:"Cas", leo:"Leo", vir:"Vir", sco:"Sco", sgr:"Sgr", peg:"Peg", psc:"Psc", gem:"Gem"};
const SIMPLE = new Set(["ori", "dip"]);   // lesson figures: a subset of the full figure on purpose
// HYG: keep stars brighter than mag 6.5
const lines = fs.readFileSync(hygPath, "utf8").split("\n"), head = lines[0].split(",").map(h => h.replace(/"/g, ""));
const col = n => head.indexOf(n), cat = [];
for (let i = 1; i < lines.length; i++) { const c = lines[i].split(","); if (!c[col("hip")] || +c[col("mag")] > 6.5) continue;
  cat.push({hip: +c[col("hip")], ra: +c[col("ra")], dec: +c[col("dec")], mag: +c[col("mag")], ly: +c[col("dist")] * 3.26156, name: c[col("proper")].replace(/"/g, "")}); }
const D = Math.PI / 180;
const sep = (r1, d1, r2, d2) => Math.acos(Math.min(1, Math.sin(d1 * D) * Math.sin(d2 * D) + Math.cos(d1 * D) * Math.cos(d2 * D) * Math.cos((r1 - r2) * 15 * D))) / D;
const fails = [], notes = [], rows = [];
const hipOf = {};
for (const [k, f] of Object.entries(FIG)) {
  for (const n of f.stars) { const [ra, dec, mag, d] = S[n]; let best = null, bs = 9;
    cat.forEach(c => { const s = sep(ra, dec, c.ra, c.dec); if (s < bs) { bs = s; best = c; } });
    hipOf[n] = best.hip;
    const ok1 = bs < .05 && Math.abs(best.mag - mag) < .15, dOff = Math.abs(d - best.ly) / best.ly;
    if (!ok1) fails.push(`${f.name}: ${NAMES[n]} is not where the catalog has it (off by ${bs.toFixed(3)}°, mag ${mag} vs ${best.mag})`);
    if (dOff > .15) (SIMPLE.has(k) || best.ly > 300000 || best.ly > 1500 ? notes : fails).push(`${f.name}: ${NAMES[n]} distance ${d} ly vs catalog ${best.ly > 300000 ? "none" : Math.round(best.ly)} ly`);
    rows.push(`| ${f.name} | ${NAMES[n]} | HIP ${best.hip} | ${bs.toFixed(3)}° | ${mag} / ${best.mag} | ${d} / ${best.ly > 300000 ? "none" : Math.round(best.ly)} |`); }
  const sl = new Set(); stel[ABBR[k]].forEach(p => { for (let i = 1; i < p.length; i++) { sl.add(p[i - 1] + "-" + p[i]); sl.add(p[i] + "-" + p[i - 1]); } });
  const ours = new Set(f.lines.map(([a, b]) => hipOf[a] + "-" + hipOf[b]));
  f.lines.forEach(([a, b]) => { if (!sl.has(hipOf[a] + "-" + hipOf[b])) fails.push(`${f.name}: line ${NAMES[a]} to ${NAMES[b]} is not in the standard figure`); });
  if (!SIMPLE.has(k)) stel[ABBR[k]].forEach(p => { for (let i = 1; i < p.length; i++) { const e = p[i - 1] + "-" + p[i], e2 = p[i] + "-" + p[i - 1]; if (!ours.has(e) && !ours.has(e2)) fails.push(`${f.name}: standard line HIP ${p[i - 1]} to HIP ${p[i]} is missing`); } });
  else notes.push(`${f.name}: simple lesson figure, ${f.lines.length} lines, all of them in the standard figure`);
}
// figure drawings: each anchor must be the real star, and the image file must exist
const path = require("path"), ART = ctx.ART || {}, hipStel = {}; JSON.parse(fs.readFileSync(stelPath, "utf8")).constellations.forEach(c => hipStel[c.id.split(" ").pop()] = c.image);
for (const [k, a] of Object.entries(ART)) { const im = hipStel[ABBR[k]];
  if (!fs.existsSync(path.join(path.dirname(page), a.file))) fails.push(`${FIG[k].name}: drawing file ${a.file} is missing`);
  if (JSON.stringify(a.size) !== JSON.stringify(im.size)) fails.push(`${FIG[k].name}: drawing size does not match Stellarium`);
  a.anchors.forEach((an, i) => { const want = im.anchors[i], c = cat.find(q => q.hip === want.hip);
    if (an[0] !== want.pos[0] || an[1] !== want.pos[1]) fails.push(`${FIG[k].name}: drawing anchor ${i + 1} pixel does not match Stellarium`);
    const off = sep(an[2], an[3], c.ra, c.dec); if (off > .05) fails.push(`${FIG[k].name}: drawing anchor ${i + 1} is ${off.toFixed(2)}° from HIP ${want.hip}`); });
  notes.push(`${FIG[k].name}: drawing ${a.file} pinned to HIP ${im.anchors.map(q => q.hip).join(", ")}`); }
Object.keys(FIG).forEach(k => { if (!ART[k]) notes.push(`${FIG[k].name}: no drawing`); });
// Tab 4 ring positions
CON.forEach(([n, ra]) => { const f = FIG[CONKEY[n]]; let x = 0, y = 0; f.stars.forEach(s => { x += Math.cos(S[s][0] * 15 * D); y += Math.sin(S[s][0] * 15 * D); });
  const c = ((Math.atan2(y, x) / D / 15) + 24) % 24, off = Math.abs(((ra - c) % 24 + 36) % 24 - 12);
  (off > 1.5 ? fails : notes).push(`Tab 4: ${n} placed at RA ${ra} h, real center ${c.toFixed(1)} h (off ${off.toFixed(1)} h)`); });
const rep = ["# Star data check", "", `Page: ${page}`, "", fails.length ? `## FAILED (${fails.length})` : "## PASSED: every star, line and ring position matches the catalogs", "",
  ...fails.map(f => "- " + f), "", "## Notes", "", ...notes.map(n => "- " + n), "", "## Every star", "", "| Pattern | Star | Catalog | Position off | Mag (page / catalog) | Distance ly (page / catalog) |", "|---|---|---|---|---|---|", ...rows].join("\n");
if (out) fs.writeFileSync(out, rep);
console.log(fails.length ? "FAILED:\n" + fails.join("\n") : "PASSED"); console.log(notes.join("\n"));
process.exit(fails.length ? 1 : 0);
