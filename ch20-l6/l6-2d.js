// Ch20 L6 Galaxies and the Universe, rough 2D pass (2026-12-28). Plain canvas, no libraries, no outside requests.
// Nothing moves until a button is pressed. Drawing helpers follow Apps/Ch21_L2/doppler-2d.js.
"use strict";
const $ = (id) => document.getElementById(id);
const FONT = '"Segoe UI",Inter,Roboto,Arial,sans-serif', clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (p) => p * p * (3 - 2 * p), mix = (a, b, p) => a + (b - a) * p;
const GOLD = "#FFD43B", ORANGE = "#FF922B", PALE = "#C9D6E2", BLUE = "#74C0FC";
function rng(s){ return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function fit(c){ const r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width), h = Math.round(r.height);
  if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
  const g = c.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, w, h); return [g, w, h]; }
function text(g, s, x, y, o){ o = o || {}; g.font = `${o.b ? 700 : 500} ${o.s || 14}px ${FONT}`; g.textAlign = o.a || "left"; g.textBaseline = "alphabetic"; g.strokeStyle = "rgba(11,27,43,.85)"; g.lineWidth = 4; g.lineJoin = "round"; g.strokeText(s, x, y); g.fillStyle = o.c || "#E9F1F8"; g.fillText(s, x, y); }
const line = (g, x0, y0, x1, y1, col, w, dash) => { g.beginPath(); g.setLineDash(dash || []); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w || 1; g.stroke(); g.setLineDash([]); };
const disc = (g, x, y, r, col) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fillStyle = col; g.fill(); };
const ring = (g, x, y, r, col, w, dash) => { g.beginPath(); g.setLineDash(dash || []); g.arc(x, y, Math.max(0, r), 0, 7); g.strokeStyle = col; g.lineWidth = w || 1; g.stroke(); g.setLineDash([]); };
const glow = (g, x, y, r, col) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
const press = (box, v) => $(box).querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v) === String(v)));
const put = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; if (e.parentNode.classList.contains("readout")) e.parentNode.style.visibility = s ? "" : "hidden"; };
const num = (n) => n.toLocaleString("en-US");
const pick = (box, fn) => { $(box).onclick = (e) => { const b = e.target.closest("button"); if (b && !b.disabled) fn(b.dataset.v); }; };
function ruler(g, x0, x1, y, s){ line(g, x0, y, x1, y, "#fff", 2); line(g, x0, y - 6, x0, y + 6, "#fff", 2); line(g, x1, y - 6, x1, y + 6, "#fff", 2); text(g, s, (x0 + x1) / 2, y + 20, {a: "center", b: 1}); }
function photon(g, x, y, col){ glow(g, x, y, 22, col || "rgba(255,240,170,.9)"); disc(g, x, y, 4, "#fff"); }

// one animation at a time; it stops when its tab is hidden
let live = null;
function stop(){ live = null; }
function run(step){ live = step; let last = 0;
  const tick = (now) => { if (live !== step) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (step(dt) === false) { if (live === step) live = null; return; } requestAnimationFrame(tick); };
  requestAnimationFrame(tick); }

// ---------- the galaxy model: thousand light-years from the center. Radius 50, Sun 26 out, on an arm. ----------
const SUN = 26, SA = 2.2, WIND = 3.1;                             // Sun's distance, its angle on the page, how tightly arms wind
const armA = (r, k) => SA - WIND * Math.log(r / SUN) + k * Math.PI / 2;   // arms trail behind a clockwise turn
const GAL = (() => { const R = rng(7), g = () => (R() + R() + R() - 1.5) / 1.5, P = [];
  for (let i = 0; i < 5200; i++) { const r = 5 + 45 * Math.pow(R(), .8), k = Math.floor(R() * 4), on = R() < .82, a = on ? armA(r, k) + g() * .34 : R() * 6.283;
    P.push([Math.cos(a) * r, Math.sin(a) * r, g() * 1.1, on && R() < .45 ? "#A5CBFF" : "#E8EEF6", .35 + .65 * R()]); }
  for (let i = 0; i < 1700; i++) { const r = 8 * Math.pow(R(), .7), a = R() * 6.283; P.push([Math.cos(a) * r * 1.25, Math.sin(a) * r * .9, g() * 7.5 * (1 - r / 9), "#FFE3B0", .5 + .5 * R()]); }
  return P; })();
// draw it turned by "spin" and tipped by "tip" (0 = from above, 90 degrees = from the side)
function galaxy(g, cx, cy, s, spin, tip, dim){ const c = Math.cos(spin), n = Math.sin(spin), ct = Math.cos(tip), st = Math.sin(tip), z = Math.max(1, s / 5);
  g.save(); g.translate(cx, cy); g.save(); g.scale(1, Math.max(.16, ct)); glow(g, 0, 0, 50 * s, "rgba(120,150,200,.28)"); g.restore(); glow(g, 0, 0, 13 * s, "rgba(255,225,170,.85)");
  for (const p of GAL) { const x = p[0] * c - p[1] * n, y = p[0] * n + p[1] * c; g.globalAlpha = p[4] * (dim || 1); g.fillStyle = p[3]; g.fillRect(x * s, (y * ct - p[2] * st) * s, z, z); }
  g.globalAlpha = 1; g.restore(); }
const at = (r, a, spin, tip, s) => [Math.cos(a + spin) * r * s, Math.sin(a + spin) * r * Math.cos(tip) * s];
function sunDot(g, x, y, s){ glow(g, x, y, 16, "rgba(255,212,59,.9)"); disc(g, x, y, 5, GOLD); ring(g, x, y, 8, "#fff", 1.5); if (s) text(g, s, x + 13, y + 5, {b: 1, c: GOLD}); }

// ---------- Tab 1: the streak in the sky ----------
let v1 = null, a1 = 45, t1 = 0, tel1 = false; const seen1 = new Set();                      // angle of the look from the disk, in degrees; telescope opening 0 to 1
const SKY = (() => { const R = rng(21), g = () => (R() + R() + R() - 1.5) / 1.5, P = []; for (let i = 0; i < 9000; i++) P.push([R(), g() * 13, .1 + .3 * R(), 1]); for (let i = 0; i < 900; i++) P.push([R(), R() * 150 - 30, .5 + .5 * R(), 1 + R() * .9]); return P; })();
const FIELD = (() => { const R = rng(5); return Array.from({length: 420}, () => [R() * 2 - 1, R() * 2 - 1, .6 + 1.5 * R() * R(), ["#fff", "#CFE2FF", "#FFE2B8", "#FFC9A3"][Math.floor(R() * 4)]]); })();
const EDGE = (() => { const R = rng(3), g = () => (R() + R() + R() - 1.5) / 1.5; return Array.from({length: 2600}, (_, i) => i < 700 ? [g() * 9, g() * 6.5, 1] : [(R() * 2 - 1) * 50, g() * 2.6, 0]); })();
function draw1(){ const [g, w, h] = fit($("c1")), H = Math.round(h * .37); g.fillStyle = "#0B1B2B"; g.fillRect(0, 0, w, h);
  // from the side
  const s = Math.min(w / 116, H / 26), cx = w / 2, cy = H * .56, sx = cx - SUN * s, a = a1 * Math.PI / 180; glow(g, cx, cy, 11 * s, "rgba(255,225,170,.8)");
  const dx = Math.cos(a), dy = -Math.sin(a), len = Math.min(76 * s, a1 > 4 ? (cy - 24) / Math.sin(a) : 1e9); let hit = 0;
  for (const p of EDGE) { const x = cx + p[0] * s, y = cy + p[1] * s, u = (x - sx) * dx + (y - cy) * dy, off = Math.abs((x - sx) * dy - (y - cy) * dx), on = v1 && u > 3 && u < len && off < 4 + u * .03; if (on) hit++; g.globalAlpha = on ? 1 : .55; g.fillStyle = on ? GOLD : p[2] ? "#FFE3B0" : "#C7D8EE"; g.fillRect(x, y, on ? 2.4 : 1.6, on ? 2.4 : 1.6); } g.globalAlpha = 1;
  if (v1) { g.beginPath(); g.moveTo(sx, cy); const W1 = 4 + len * .03; g.lineTo(sx + dx * len - dy * W1, cy + dy * len + dx * W1); g.lineTo(sx + dx * len + dy * W1, cy + dy * len - dx * W1); g.closePath(); g.fillStyle = "rgba(255,212,59,.16)"; g.fill(); line(g, sx, cy, sx + dx * len, cy + dy * len, GOLD, 2, [6, 5]); }
  sunDot(g, sx, cy); text(g, "We are here", sx - 8, cy + 27, {a: "center", b: 1, c: GOLD}); text(g, "Our galaxy from the side", 12, 20, {b: 1}); text(g, "center", cx, cy + 9 * s + 6, {a: "center", s: 13, c: PALE});
  // what Noor sees: the sky slides as the look turns away from the disk
  g.save(); g.beginPath(); g.rect(0, H, w, h - H); g.clip(); const q = g.createLinearGradient(0, H, 0, h); q.addColorStop(0, "#050B16"); q.addColorStop(1, "#13243A"); g.fillStyle = q; g.fillRect(0, H, w, h - H);
  const k = (h - H) / 62, y0 = H + (h - H) * .4 + a1 * k, tilt = -.16; g.save(); g.translate(w / 2, y0); g.rotate(tilt); const band = g.createLinearGradient(0, -14 * k, 0, 14 * k); band.addColorStop(0, "rgba(200,215,240,0)"); band.addColorStop(.5, "rgba(214,224,244,.42)"); band.addColorStop(1, "rgba(200,215,240,0)"); g.fillStyle = band; g.fillRect(-w, -14 * k, 2 * w, 28 * k);
  for (const p of SKY) { const x = (p[0] - .5) * 1.3 * w, y = -p[1] * k; g.globalAlpha = p[2]; g.fillStyle = "#EAF1FB"; g.fillRect(x, y, p[3], p[3]); } g.globalAlpha = 1; g.restore();
  // campsite: hills, tent, Noor
  g.fillStyle = "#070D14"; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h - 26); g.quadraticCurveTo(w * .3, h - 48, w * .55, h - 24); g.quadraticCurveTo(w * .8, h - 6, w, h - 30); g.lineTo(w, h); g.fill();
  const tx = w * .2, ty = h - 32; g.fillStyle = "#C2612C"; g.beginPath(); g.moveTo(tx - 30, ty + 6); g.lineTo(tx, ty - 28); g.lineTo(tx + 32, ty + 6); g.fill(); g.fillStyle = "#FFD08A"; g.beginPath(); g.moveTo(tx - 7, ty + 6); g.lineTo(tx, ty - 18); g.lineTo(tx + 8, ty + 6); g.fill();
  const nx = w * .33, ny = h - 34; g.fillStyle = "#7B5EA7"; g.beginPath(); g.arc(nx, ny - 7, 7, Math.PI, 0); g.lineTo(nx + 8, ny + 10); g.lineTo(nx - 8, ny + 10); g.fill(); disc(g, nx, ny - 20, 6, "#B98262"); g.beginPath(); g.arc(nx - 1, ny - 21, 7, 2.2, 5.4); g.fillStyle = "#2A1B17"; g.fill();
  g.restore(); line(g, 0, H, w, H, "#5B7083", 2); text(g, "What Noor sees", 12, H + 22, {b: 1});
  if (t1 > 0) { const r = Math.min((h - H) * .4, w * .2) * ease(t1), X = w - (h - H) * .4 - 26, Y = H + (h - H) * .47, n = a1 < 20 ? FIELD.length : 48; g.save(); g.beginPath(); g.arc(X, Y, r, 0, 7); g.clip(); g.fillStyle = "#02060C"; g.fillRect(X - r, Y - r, 2 * r, 2 * r); const RR = Math.min((h - H) * .4, w * .2); for (let i = 0; i < n; i++) { const f = FIELD[i]; disc(g, X + f[0] * RR, Y + f[1] * RR, f[2], f[3]); } g.restore(); ring(g, X, Y, r, "#fff", 3); }
}
function say1(){ if (!v1) { put("r1", ""); put("s1", "Pick a direction. Watch the line in the top picture and the sky in the bottom one."); return; }
  if (live && !tel1) { put("r1", ""); put("s1", "Noor turns to look. Watch the yellow line..."); return; }
  const i = v1 === "in"; put("r1", i ? "Many, many stars on Noor's line" : "Only a few stars on Noor's line");
  put("s1", tel1 ? (i ? "The soft glow is really a huge number of stars, too far away for your eyes to split apart. The Milky Way has hundreds of billions." : "The telescope shows some more stars here, but far fewer than along the disk.")
    : seen1.size < 2 ? (i ? "A pale, cloudy streak! Now look out of the disk and compare." : "The sky looks dark here. Now look along the disk and compare.") : i ? "The streak is our own galaxy, seen from the inside. Try the telescope on it." : "Noor's line leaves the flat disk fast. Compare the yellow stars in both directions."); }
function look1(v){ v1 = v; tel1 = false; t1 = 0; press("look1", v); const a0 = a1, b = v === "in" ? 0 : 70; let q = 0; run((dt) => { q = Math.min(1, q + dt / 1.4); a1 = mix(a0, b, ease(q)); draw1(); if (q >= 1) { seen1.add(v); live = null; say1(); return false; } }); say1(); }
pick("look1", look1);
$("tel1").onclick = () => { if (!v1) { v1 = "in"; press("look1", "in"); } seen1.add(v1); a1 = v1 === "in" ? 0 : 70; tel1 = true; t1 = 0; say1(); run((dt) => { t1 = Math.min(1, t1 + dt / .8); draw1(); if (t1 >= 1) return false; }); };

// ---------- Tab 2: measuring with light ----------
const TRIPS = [["Once around Earth", "25,000", "about 1/7 of a second", "If light could bend around Earth, it would go around more than seven times in one second. Miles still work fine here."],
  ["Sun to Earth", "93,000,000", "about 8 minutes", "The sunlight you see today left the Sun about 8 minutes ago."],
  ["One light-year", "6,000,000,000,000", "1 year", "That is 6 trillion miles. A light-year is a distance: how far light goes in one year."],
  ["Across the Milky Way", "600,000,000,000,000,000", "about 100,000 years", "Count the zeros in the miles! How would you write this trip in light-years?"]];
let i2 = -1, p2 = 0, z2 = 1, old2 = -1; const got2 = new Set();
function scene2(g, w, h, i, p){ const cx = w / 2, cy = h * .45;
  if (i === 0) { const r = Math.min(w, h) * .25; glow(g, cx, cy, r * 1.5, "rgba(80,150,255,.35)"); disc(g, cx, cy, r, "#2B7FC4"); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.clip(); g.fillStyle = "#4C9A5B"; [[-.35, -.35, .42, .3], [.1, .25, .3, .42], [.55, -.2, .35, .3], [-.5, .5, .25, .2]].forEach(q => { g.beginPath(); g.ellipse(cx + q[0] * r, cy + q[1] * r, q[2] * r, q[3] * r, .5, 0, 7); g.fill(); }); g.restore(); const a = -Math.PI / 2 + p * 6.283, R = r + 16; ring(g, cx, cy, R, "rgba(255,255,255,.3)", 1.5, [4, 5]); g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, a); g.strokeStyle = GOLD; g.lineWidth = 3; g.stroke(); photon(g, cx + R * Math.cos(a), cy + R * Math.sin(a)); ruler(g, cx - r, cx + r, cy + r + 38, "Earth is about 8,000 miles wide"); }
  else if (i === 3) { const s = Math.min(w / 112, h / 122); galaxy(g, cx, cy, s, 0, 0); const x = cx - 50 * s + 100 * s * p; line(g, cx - 50 * s, cy, x, cy, GOLD, 3); photon(g, x, cy); ruler(g, cx - 50 * s, cx + 50 * s, Math.min(h - 32, cy + 52 * s), "100,000 light-years"); }
  else { const x0 = w * .12, x1 = w * .88, x = mix(x0, x1, p); for (let j = 0; j < 60; j++) { const f = FIELD[j]; disc(g, w / 2 + f[0] * w / 2, h / 2 + f[1] * h / 2, f[2] * .6, "rgba(255,255,255,.45)"); }
    if (i === 1) { glow(g, x0, cy, 70, "rgba(255,190,60,.8)"); disc(g, x0, cy, 26, "#FFC93C"); disc(g, x1, cy, 9, "#3E95DD"); text(g, "Sun", x0, cy - 40, {a: "center", b: 1}); text(g, "Earth", x1, cy - 22, {a: "center", b: 1}); }
    else { glow(g, x0, cy, 26, "rgba(255,190,60,.8)"); disc(g, x0, cy, 3, "#FFC93C"); text(g, "Our Sun", x0, cy - 24, {a: "center", b: 1}); text(g, "Empty space", w - 10, cy - 24, {a: "right", b: 1}); }
    line(g, x0, cy, x1, cy, "rgba(255,255,255,.3)", 1.5, [4, 5]); line(g, x0, cy, x, cy, GOLD, 3); photon(g, x, cy); ruler(g, x0, x1, cy + 62, i === 1 ? "93 million miles" : "1 light-year, about 6 trillion miles"); } }
function draw2(){ const [g, w, h] = fit($("c2")); g.fillStyle = "#0B1B2B"; g.fillRect(0, 0, w, h);
  if (i2 < 0) { text(g, "Pick a trip. Light leaves right away.", w / 2, h / 2, {a: "center", s: 17, b: 1}); return; }
  const lay = (i, s, al, p) => { if (i < 0 || al <= 0) return; g.save(); g.globalAlpha = al; g.translate(w / 2, h * .45); g.scale(s, s); g.translate(-w / 2, -h * .45); scene2(g, w, h, i, p); g.restore(); };
  if (z2 < 1) { const e = ease(z2), out = i2 > old2; lay(old2, out ? mix(1, .02, e) : mix(1, 3, e), 1 - e, 1); if (e > .4) lay(i2, out ? mix(2, 1, e) : mix(.4, 1, e), (e - .4) / .6, 0); return; }
  scene2(g, w, h, i2, p2); const p = p2, y = Math.round(p * 1000) * 100;
  text(g, i2 === 0 ? `${(p * .134).toFixed(2)} seconds` : i2 === 1 ? `${(p * 8.3).toFixed(1)} minutes` : i2 === 2 ? (p < 1 ? `${Math.floor(p * 12)} months` : "1 year") : `${num(y)} years`, 12, 26, {b: 1, s: 18}); text(g, i2 ? "Sped up" : "Slowed down", 12, 44, {s: 13, c: PALE}); }
function say2(){ $("tb2").innerHTML = TRIPS.map((t, i) => got2.has(i) ? `<tr><td>${t[0]}</td><td>${t[1]}</td><td>${t[2]}</td></tr>` : `<tr><td>${t[0]}</td><td>?</td><td>?</td></tr>`).join(""); put("s2", i2 < 0 ? "Try all four. Look at what happens to the miles." : p2 < 1 ? "Light is on its way..." : TRIPS[i2][3]); }
function trip2(v){ v = +v; old2 = i2 === v ? -1 : i2; i2 = v; p2 = 0; z2 = old2 < 0 ? 1 : 0; press("trip2", v); say2(); run((dt) => { if (z2 < 1) z2 = Math.min(1, z2 + dt / .9); else p2 = Math.min(1, p2 + dt / 2.6); draw2(); if (p2 >= 1) { got2.add(i2); live = null; say2(); return false; } }); }
pick("trip2", trip2);

// ---------- Tab 3: where are we? ----------
let g3 = null, ago3 = 0, show3 = 0;                                // guess in thousand light-years, millions of years ago, answer shown 0 to 1
const box3 = () => { const c = $("c3").getBoundingClientRect(), w = c.width, h = c.height; return [w / 2, h * .49, Math.min(w, h) / 112]; };
function draw3(){ const [g, w, h] = fit($("c3")), [cx, cy, s] = box3(), tip = $("tip3").value * Math.PI / 180, spin = -ago3 / 230 * 6.2832; g.fillStyle = "#0B1B2B"; g.fillRect(0, 0, w, h);
  galaxy(g, cx, cy, s, spin, tip); const lab = tip < 1.2;
  if (show3 > 0) { const flat = Math.cos(tip); disc(g, cx, cy, 5, "#000"); ring(g, cx, cy, 6, "#fff", 1.5); text(g, "Center", cx - 12, cy - 10 - 30 * (1 - flat), {b: 1, s: 13, a: "right"});
    g.beginPath(); g.setLineDash([3, 6]); g.ellipse(cx, cy, SUN * s, Math.max(.5, SUN * s * flat), 0, 0, 7); g.strokeStyle = "rgba(255,212,59,.65)"; g.lineWidth = 1.5; g.stroke(); g.setLineDash([]);
    const [hx, hy] = at(SUN, SA, 0, tip, s), [x, y] = at(SUN, SA, spin, tip, s); if (ago3 > 12 && ago3 < 218) { ring(g, cx + hx, cy + hy, 9, "#fff", 1.5, [3, 3]); if (lab) text(g, "today", cx + hx - 14, cy + hy + 5, {s: 13, a: "right"}); }
    g.globalAlpha = show3; sunDot(g, cx + x, cy + y); text(g, "Our Sun", cx + x, cy + y + 25, {b: 1, c: GOLD, a: "center"}); g.globalAlpha = 1; }
  if (g3 && ago3 < 1 && tip < 1.2) { const x = cx + g3[0] * s, y = cy + g3[1] * s * Math.cos(tip); line(g, x - 7, y - 7, x + 7, y + 7, ORANGE, 3); line(g, x + 7, y - 7, x - 7, y + 7, ORANGE, 3); const low = Math.hypot(...g3) < 12; text(g, "Your guess", x, low ? y + 24 : y - 13, {a: "center", b: 1, c: ORANGE}); }
  text(g, tip < .15 ? "Seen from above" : tip > 1.45 ? "Seen from the side: a flat disk with a bulge" : "Tipped", 12, 22, {b: 1}); if (show3 > 0) ruler(g, cx - 50 * s, cx + 50 * s, h - 28, "about 100,000 light-years across"); }
function say3(){ $("go3").style.visibility = g3 ? "" : "hidden"; $("go3").disabled = $("time3").disabled = !g3; const t = Math.round(ago3); $("time3").value = 230 - t; $("time3").setAttribute("aria-valuetext", t ? t + " million years ago" : "today");
  if (!g3) { put("r3", ""); put("s3", "Where do you think we live? Make a guess first."); return; }
  if (live === null && !t && !moved3) { const d = Math.hypot(...g3), off = Math.hypot(g3[0] - Math.cos(SA) * SUN, g3[1] - Math.sin(SA) * SUN); put("r3", "On an arm, about halfway out"); put("s3", (off < 9 ? "Great guess, very close! " : d > 18 && d < 34 ? "Right distance from the center! " : d <= 18 ? "Too close to the center. " : "Too far out. ") + "Our solar system is about 26,000 light-years from the center."); return; }
  put("r3", t ? `${t} million years ago` : "Today"); put("s3", t > 224 ? "Back to the start of the Sun's last trip. Dinosaurs are just beginning to appear on Earth." : t > 66 ? "Dinosaurs live on Earth." : t > 0 ? "The giant dinosaurs are gone. Mammals spread across Earth." : "Once around takes about 230 million years. Gravity keeps the Sun on its path."); }
let moved3 = false;
function guess3(x, y){ stop(); g3 = [x, y]; ago3 = 0; moved3 = false; show3 = 0; say3(); run((dt) => { show3 = Math.min(1, show3 + dt / .8); draw3(); if (show3 >= 1) return false; }); }
pick("guess3", (v) => { press("guess3", v); const r = {c: 0, h: 26, e: 48}[v], a = v === "h" ? SA + 2.6 : -.7; guess3(r * Math.cos(a), r * Math.sin(a)); });
$("c3").onclick = (e) => { const b = $("c3").getBoundingClientRect(), [cx, cy, s] = box3(), x = (e.clientX - b.left - cx) / s, y = (e.clientY - b.top - cy) / s; if (Math.hypot(x, y) < 54) { $("tip3").value = 0; press("guess3", ""); guess3(x, y); } };
$("go3").onclick = () => { moved3 = true; show3 = 1; ago3 = 230; let w3 = 0; run((dt) => { w3 += dt; if (w3 > 1.2) ago3 = Math.max(0, ago3 - dt * 230 / 9); say3(); draw3(); if (ago3 <= 0) return false; }); };
$("time3").oninput = () => { stop(); moved3 = true; show3 = 1; ago3 = 230 - $("time3").value; say3(); draw3(); };
$("tip3").oninput = () => { if (!live) draw3(); };

// ---------- Tab 4: the black hole we can't see ----------
// star S2: long half-axis 970 AU, stretch 0.884, once around in 16 years (ESO). It starts at its far point.
const AX = 970, EC = .884, YR = 16, BX = AX * Math.sqrt(1 - EC * EC), V0 = 2 * Math.PI * AX / YR * Math.sqrt((1 - EC) / (1 + EC));
function kep(t){ const M = Math.PI + 2 * Math.PI * t / YR; let E = M; for (let i = 0; i < 40; i++) E -= (E - EC * Math.sin(E) - M) / (1 - EC * Math.cos(E)); return [-(AX * (Math.cos(E) - EC)), -BX * Math.sin(E)]; }
// any other mass at the center: same start, same speed, path from gravity alone (AU, years, Suns)
const GM = 39.478, R0 = AX * (1 + EC);
function path4(m, t){ if (m === 4) return kep(t); if (m === 0) return [R0, V0 * t]; if (m === 1) return [R0 - .5 * GM / (R0 * R0) * t * t, V0 * t];
  const M = 1e6, q = V0 * V0 * R0 / (GM * M), e = 1 - q, a = R0 / (1 + e), n = Math.sqrt(GM * M / (a * a * a)), A = Math.PI + n * t; let E = A; for (let i = 0; i < 40; i++) E -= (E - e * Math.sin(E) - A) / (1 - e * Math.cos(E)); return [-a * (Math.cos(E) - e), -a * Math.sqrt(1 - e * e) * Math.sin(E)]; }
const N4 = {0: "Nothing", 1: "One Sun", 2: "1 million Suns"}, done4 = new Set();
let m4 = null, y4 = 0, e4 = 0, far4 = false;
function draw4(){ const [g, w, h] = fit($("c4")); g.fillStyle = "#0B1B2B"; g.fillRect(0, 0, w, h);
  if (e4 > .5) { const s = Math.min(w, h) / 112, cx = w / 2, cy = h * .49, q = (e4 - .5) * 2, k = mix(3, 1, ease(q)); g.save(); g.globalAlpha = q; g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); galaxy(g, cx, cy, s, 0, 0, q); g.restore(); if (q >= 1) { const x = cx + Math.cos(SA) * SUN * s, y = cy + Math.sin(SA) * SUN * s; disc(g, cx, cy, 5, "#000"); ring(g, cx, cy, 6, "#fff", 1.5); text(g, "Black hole", cx + 12, cy - 8, {b: 1}); line(g, cx, cy, x, y, "#fff", 2, [6, 5]); sunDot(g, x, y); text(g, "Sun and Earth", x, y + 26, {a: "center", b: 1, c: GOLD}); text(g, "26,000 light-years", (cx + x) / 2 - 12, (cy + y) / 2, {a: "right", b: 1}); } return; }
  const s = Math.min(w * .84 / (2 * AX), h * .84 / (2 * BX)), bx = w / 2 - AX * EC * s, by = h * .5, S = 1 - e4 * 1.9; g.save(); g.translate(bx, by); g.scale(S, S); g.translate(-bx, -by); const pt = (p) => [bx + p[0] * s, by + p[1] * s];
  for (let j = 0; j < 50; j++) { const f = FIELD[j + 60]; disc(g, w / 2 + f[0] * w / 2, h / 2 + f[1] * h / 2, f[2] * .5, "rgba(255,255,255,.3)"); }
  for (let t = 0; t < YR; t++) { const [x, y] = pt(kep(t)); ring(g, x, y, 5, BLUE, 2); } const f = pt(kep(0)); if (e4 === 0) text(g, "Start", f[0] - 12, f[1] + 5, {a: "right", s: 13, c: BLUE});
  const R4 = w < 480 ? 10 : 15, hit = done4.has(4) && !live; ring(g, bx, by, R4, "rgba(255,255,255,.75)", 1.5, [4, 4]); if (e4 === 0) { text(g, hit ? "" : "?", bx, by + 6, {a: "center", b: 1, s: 17}); text(g, hit ? "Black hole" : "Looks empty", bx + R4 + 8, by + 5, {s: 13, b: hit}); } if (hit) disc(g, bx, by, 5, "#000");
  if (e4 === 0) text(g, "Blue rings: the real star's path, one ring a year", 12, 22, {s: 13, c: BLUE});
  for (const m of done4) if (m !== 4 && m !== m4 && e4 === 0) { g.beginPath(); let q = pt(path4(m, 0)); g.moveTo(...q); for (let t = .1; t <= YR && (m === 2 || path4(m, t)[1] < BX * 1.35); t += .1) { q = pt(path4(m, t)); g.lineTo(...q); } g.setLineDash([3, 5]); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 1.5; g.stroke(); g.setLineDash([]); }
  if (m4 !== null) { g.beginPath(); for (let t = 0; t <= y4 + 1e-6; t += .02) { const [x, y] = pt(path4(m4, t)); t ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = ORANGE; g.lineWidth = 2.5; g.stroke(); const [x, y] = pt(path4(m4, y4)); glow(g, x, y, 20, "rgba(170,205,255,.9)"); disc(g, x, y, 6, "#EAF2FF"); }
  g.restore(); if (m4 !== null) text(g, `Year ${Math.floor(y4 + .01)}`, w - 14, h - 16, {a: "right", b: 1, s: 17}); }
const chip4 = (c) => $("r4").className = c || "";
function say4(){ $("earth4").style.visibility = done4.has(4) ? "" : "hidden"; chip4(); if (e4 > 0) { put("r4", e4 < 1 ? "" : "26,000 light-years away"); put("s4", e4 < 1 ? "Zooming out to the whole galaxy..." : "Earth is in no danger. Stars and planets can orbit a black hole safely, the way planets orbit the Sun."); return; }
  if (m4 === null) { put("r4", ""); put("s4", "Pick an idea. The star starts moving right away. Does it follow the blue rings?"); return; }
  if (live) { put("r4", "Testing..."); put("s4", "Watch the orange path. Does it follow the blue rings?"); return; }
  chip4(m4 === 4 ? "good" : "bad"); put("r4", m4 === 4 ? "✓ Matches the real star" : "✗ Does not match");
  put("s4", m4 === 0 ? "With nothing there, no gravity bends the path. The star goes straight and leaves." : m4 === 1 ? "Almost the same as nothing! One Sun is far too weak to bend this path so you can see it." : m4 === 2 ? "Now the path bends, but not enough to match the rings. It needs more gravity." : done4.size < 3 ? "It matches! Could less matter do it too? Test the others." : "Only huge gravity whips a star around like this, yet the spot looks empty. It is a black hole: a place where gravity is so strong that nothing can escape, not even light."); }
pick("hide4", (v) => { m4 = +v; y4 = 0; e4 = 0; press("hide4", v); run((dt) => { y4 = Math.min(YR, y4 + dt * 1.6); const out = m4 < 2 && path4(m4, y4)[1] > BX * 1.35; draw4(); if (y4 >= YR || out) { live = null; done4.add(m4); draw4(); say4(); return false; } }); say4(); });
$("earth4").onclick = () => { m4 = null; press("hide4", ""); e4 = .001; say4(); run((dt) => { e4 = Math.min(1, e4 + dt / 2); draw4(); if (e4 >= 1) { live = null; say4(); return false; } }); };

// ---------- Tab 5: three kinds of galaxies ----------
// "A" lines were traced on the photos along the bright blue arms (photo space is 400 by 300)
const G5 = [["m81", "s", "Messier 81", "NASA, ESA and the Hubble Heritage Team (STScI/AURA)", "A300 118 330 135 348 162 338 196 300 225 250 242 200 251 140 248 70 236|132 186 88 162 80 126 104 86 150 56 205 40 285 36"], ["eso325", "e", "ESO 325-G004", "NASA, ESA, and the Hubble Heritage Team (STScI/AURA)", "E200 152 92 84"], ["ugc8091", "i", "UGC 8091", "ESA/Hubble, NASA, Y. Choi (NOIRLab), K. Gilbert (STScI), J. Dalcanton (Flatiron Institute and University of Washington)", "M72 108Q96 66 152 64Q196 84 236 54Q300 44 336 70Q352 108 312 138Q290 186 236 180Q176 160 138 182Q92 178 72 146Q62 126 72 108"],
  ["ugc12158", "s", "UGC 12158", "ESA/Hubble & NASA", "A303 172 300 125 288 88 265 58 235 38 200 23 160 14|165 98 125 125 102 155 93 186 100 220 118 250 148 280"], ["ngc1427a", "i", "NGC 1427A", "NASA, ESA, and the Hubble Heritage Team (STScI/AURA)", "M196 24Q262 40 286 150Q320 250 296 288Q230 262 200 170Q150 262 118 246Q104 120 196 24"], ["ngc1132", "e", "NGC 1132", "NASA, ESA and the Hubble Heritage (STScI/AURA)-ESA/Hubble Collaboration", "E200 150 104 74"]];
const smooth = (a) => { const n = a.trim().split(" ").map(Number), P = []; for (let i = 0; i < n.length; i += 2) P.push([n[i], n[i + 1]]); let d = `M${P[0]}`; for (let i = 1; i < P.length - 1; i++) d += `Q${P[i]} ${i < P.length - 2 ? [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2] : P[i + 1]}`; return d; };
const K5 = {s: ["Spiral galaxy", "Its arms hold lots of gas and dust, so it can keep making new stars."], e: ["Elliptical galaxy", "Most of its stars are old, and it has little gas left to make new ones."], i: ["Irregular galaxy", "It has lots of gas and dust, so it can keep making new stars."]};
const HINT5 = {s: "Look at the edges. Does anything curl out from the center?", e: "Look for arms. Is the glow smooth all the way around?", i: "Try to name its shape. Is it a pinwheel? Is it an egg?"};
let i5 = 0, ok5 = 0; const done5 = [];
function draw5(){ const o = G5[i5]; if (!$("im5").src.endsWith(o[0] + ".jpg")) $("im5").src = `media/${o[0]}.jpg`; $("im5").alt = "Hubble photo of a galaxy to sort"; $("cr5").textContent = `${ok5 === 2 ? o[2] + ". " : ""}Photo: ${o[3]}`; put("n5", `Galaxy ${i5 + 1} of 6.`);
  $("sv5").innerHTML = ok5 < 2 ? "" : o[4][0] === "E" ? (([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="none" stroke="#FFD43B" stroke-width="3" stroke-dasharray="8 6"/>`)(o[4].slice(1).split(" ")) : `<path d="${o[4][0] === "A" ? o[4].slice(1).split("|").map(smooth).join("") : o[4]}" fill="none" stroke="#FFD43B" stroke-width="3" stroke-dasharray="8 6"/>`;
  document.querySelectorAll("#bins5 div").forEach(d => { d.querySelector("span").innerHTML = done5.filter(j => G5[j][1] === d.dataset.k).map(j => `<img src="media/${G5[j][0]}.jpg" alt="${G5[j][2]}">`).join(""); });
  document.querySelectorAll("#clue5 button").forEach(b => b.disabled = ok5 > 0); document.querySelectorAll("#kind5 button").forEach(b => b.disabled = ok5 !== 1); $("next5").disabled = ok5 < 2; $("next5").style.visibility = ok5 < 2 ? "hidden" : ""; $("next5").textContent = done5.length >= 6 ? "Sort them again" : "Next galaxy"; }
function start5(){ ok5 = 0; press("kind5", ""); press("clue5", ""); put("r5", ""); put("s5", "Look at the big galaxy. What shape do you see?"); draw5(); }
pick("clue5", (v) => { const k = G5[i5][1]; press("clue5", v); if (v === k) { ok5 = 1; put("s5", "Good eye! So what kind of galaxy is it?"); } else put("s5", "Not quite. " + HINT5[k]); draw5(); });
pick("kind5", (v) => { const k = G5[i5][1]; press("kind5", v); if (v !== k) { put("s5", "Not that one. Match the shape you saw to the words at the top."); return; } ok5 = 2; done5.push(i5); put("r5", K5[k][0]); put("s5", K5[k][1] + (done5.length === 6 ? " You sorted all six!" : "")); draw5(); });
$("next5").onclick = () => { if (done5.length >= 6) { done5.length = 0; i5 = 0; } else i5++; start5(); };

// ---------- Tab 6: one of a huge number ----------
const deep = new Image(); let d6 = 0, on6 = null, z6 = 0, c6 = [.5, .5], zt6 = 0; deep.onload = () => { if (tab === 5) draw6(); };
function draw6(){ const [g, w, h] = fit($("c6")); g.fillStyle = "#060D18"; g.fillRect(0, 0, w, h); for (let j = 0; j < 260; j++) { const f = FIELD[j]; disc(g, w / 2 + f[0] * w / 2, h / 2 + f[1] * h / 2, f[2] * .7, "rgba(255,255,255,.6)"); }
  const o = on6 === null ? 0 : ease(clamp(d6 / 1.2, 0, 1)), S = Math.min(w, h) - 20, a = mix(34, S, o), x = (w - a) / 2, y = (h - a) / 2; g.fillStyle = "#02050A"; g.fillRect(x, y, a, a);
  if (o >= 1 && deep.complete && deep.naturalWidth) { const e = clamp((d6 - 1.2) / 5, 0, 1), k = mix(1, 3.2, ease(z6)), n = deep.naturalWidth / k, sx = clamp(c6[0] * deep.naturalWidth - n / 2, 0, deep.naturalWidth - n), sy = clamp(c6[1] * deep.naturalWidth - n / 2, 0, deep.naturalWidth - n); g.save(); g.beginPath(); g.rect(x, y, a, a); g.clip(); g.globalAlpha = Math.pow(e, 1.6); g.drawImage(deep, sx, sy, n, n, x, y, a, a); g.restore(); text(g, e < 1 ? `Light collected: ${Math.max(1, Math.round(e * 12))} ${e * 12 < 1.5 ? "day" : "days"}` : "Hubble's real photo", x + 10, y + 24, {b: 1, s: 16}); if (e >= 1 && z6 === 0) text(g, "Tap anywhere to look closer", x + 10, y + a - 12, {s: 14}); }
  g.strokeStyle = GOLD; g.lineWidth = 2; g.strokeRect(x, y, a, a); if (!o) text(g, "One tiny dark patch", w / 2, y + a + 24, {a: "center", b: 1, c: GOLD}); }
const full6 = () => on6 !== null && d6 >= 6.2;
function say6(){ $("zoom6").disabled = !full6(); $("zoom6").style.visibility = full6() ? "" : "hidden"; $("zoom6").textContent = zt6 ? "See the whole patch" : "Look closer"; if (on6 === null) { put("r6", ""); put("s6", "Your eyes see nothing in the yellow box. What will Hubble see?"); return; }
  if (!full6()) { put("r6", ""); put("s6", "Hubble comes back to the same dark spot again and again to catch its faint light..."); return; }
  put("r6", "About 10,000 galaxies in this one patch"); put("s6", (on6 === "t" ? "You were right! " : "Surprise! There are thousands. ") + "Almost every dot is a whole galaxy. Each one can have hundreds of billions of stars. Some scientists think there could be as many as one hundred billion galaxies."); }
pick("guess6", (v) => { on6 = v; d6 = 0; z6 = zt6 = 0; press("guess6", v); say6(); run((dt) => { d6 += dt; draw6(); if (full6()) { live = null; say6(); return false; } }); });
function zoom6(v, c){ zt6 = v; if (c) c6 = c; say6(); run((dt) => { z6 = v ? Math.min(1, z6 + dt / .7) : Math.max(0, z6 - dt / .7); draw6(); if (z6 === v) return false; }); }
$("zoom6").onclick = () => zoom6(zt6 ? 0 : 1, zt6 ? null : [.785, .79]);
$("c6").onclick = (e) => { if (!full6()) return; const b = $("c6").getBoundingClientRect(), S = Math.min(b.width, b.height) - 20, x = (e.clientX - b.left - (b.width - S) / 2) / S, y = (e.clientY - b.top - (b.height - S) / 2) / S; if (x < 0 || x > 1 || y < 0 || y > 1) return; zoom6(zt6 ? 0 : 1, zt6 ? null : [x, y]); };

// ---------- Tab 7: design your own test. Two pretend ships in empty space; light at its real speed, in real time. ----------
const SEC = 186000, DIST = [1, 2, 3, 4, 6], BRI = ["Dim", "Medium", "Bright"], COL = [["Red", "#FF6B6B"], ["Yellow", "#FFE066"], ["Blue", "#74A9FF"]];
const Q7 = {d: "How does distance change the time light takes?", b: "Does a brighter flash get there sooner?", c: "Does the color of the light change its time?", own: "My own question"};
const P7 = {d: ["If the ship is twice as far, the light will take:", ["The same time", "Twice as long", "Four times as long"]], b: ["A brighter flash will get there:", ["Sooner", "At the same time", "Later"]], c: ["Blue light and red light will take:", ["The same time", "Different times"]]};
const T7 = {d: "How could you use a flash of light to find out how far away something is?", b: "A dim star and a bright star are the same distance from us. Whose light gets here first?", c: "Red light and blue light leave a star together. What happens when they reach Earth?"};
const IT = [["d", "Distance"], ["b", "Brightness"], ["c", "Color"]], N7 = ["Pick a question", "Make it a fair test", "Predict", "Run your test", "Say what you found"];
const new7 = () => ({step: 1, max: 1, q: null, own: "", kind: null, fair: {}, guess: null, rows: [], cur: {d: 2, b: 1, c: 1}, t: 0, run: false, say: "", ship: null, found: "", right: null});
let s7 = new7(); const kind7 = () => s7.q === "own" ? s7.kind : s7.q;
function draw7(){ const [g, w, h] = fit($("c7")), c = s7.cur, y = h * .52, x0 = 58, x1 = w - 58, k = (x1 - x0) / 6, X = x0 + c.d * k, col = COL[c.c][1]; g.fillStyle = "#0B1B2B"; g.fillRect(0, 0, w, h); for (let j = 0; j < 90; j++) { const f = FIELD[j]; disc(g, w / 2 + f[0] * w / 2, h / 2 + f[1] * h / 2, f[2] * .5, "rgba(255,255,255,.4)"); }
  const ship = (x, d, c) => { g.save(); g.translate(x, y); g.scale(d, 1); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.lineTo(-13, -13); g.lineTo(-42, -13); g.lineTo(-48, 0); g.lineTo(-42, 13); g.lineTo(-13, 13); g.fill(); disc(g, -17, 0, 5, "#0B1B2B"); g.restore(); };
  if (s7.rows.length || s7.run || s7.step >= 4) { for (let i = 0; i <= 6; i++) line(g, x0 + i * k, y + 32, x0 + i * k, y + 40, "#8FA3B5", 1.5); line(g, x0, y + 36, X, y + 36, "#fff", 2); text(g, num(c.d * SEC) + " miles", (x0 + X) / 2, y + 60, {a: "center", b: 1}); }
  ship(x0, 1, "#E9F1F8"); ship(X, -1, "#8FD6B4"); text(g, "Flash ship", 8, y - 24, {s: 13}); text(g, "Timer ship", Math.min(w - 8, X + 52), y - 24, {s: 13, a: "right"});
  const lit = clamp(s7.t / c.d, 0, 1); if (s7.run && lit < 1) { const r = [12, 20, 32][c.b], x = mix(x0, X, lit); g.globalAlpha = [.5, .8, 1][c.b]; glow(g, x, y, r, col); disc(g, x, y, 3 + c.b * 1.5, col); g.globalAlpha = 1; } if (!s7.run && s7.t) { glow(g, X, y, 26, col); }
  text(g, `${(s7.t ? Math.min(s7.t, c.d) : 0).toFixed(1)} seconds`, w / 2, 28, {a: "center", b: 1, s: 20}); }
function table7(){ $("t7").style.display = s7.step >= 4 || s7.rows.length ? "" : "none"; $("tb7").innerHTML = s7.rows.map((r, i) => `<tr><td>${i + 1}</td><td>${num(r.d * SEC)}</td><td>${BRI[r.b]}</td><td>${COL[r.c][0]}</td><td>about ${r.d} second${r.d > 1 ? "s" : ""}</td></tr>`).join(""); }
const mk = (t, cls, x) => { const e = document.createElement(t); if (cls) e.className = cls; if (x) e.textContent = x; return e; };
const vals7 = (k) => k === "d" ? DIST.map(d => [d, num(d * SEC)]) : k === "b" ? BRI.map((b, i) => [i, b]) : COL.map((c, i) => [i, c[0]]);
function opts(box, list, cur, fn, cls){ const d = mk("div", "seg " + (cls || "")); list.forEach(([v, x]) => { const b = mk("button", "", x); b.dataset.v = v; b.disabled = s7.run; b.setAttribute("aria-pressed", v === cur); b.onclick = () => fn(v); d.append(b); }); box.append(d); return d; }
function next7(box, on){ const b = mk("button", "act", "Next"); b.disabled = !on; b.onclick = () => go7(s7.step + 1); const r = mk("div", "row"); r.append(b); box.append(r); return b; }
function go7(n){ stop(); s7.step = n; s7.max = Math.max(s7.max, n); s7.t = 0; view7(); const h = $("b7").querySelector("h2"); h.tabIndex = -1; h.focus({preventScroll: true}); }
const reset7 = () => { s7.max = 1; s7.fair = {}; s7.guess = null; s7.rows = []; s7.cur = {d: 2, b: 1, c: 1}; s7.t = 0; s7.say = ""; s7.ship = null; s7.found = ""; s7.right = null; };
const think7 = () => { $("th7").hidden = !(s7.step === 5 && s7.found.trim().length > 9); if (!$("th7").hidden) put("tx7", T7[kind7()]); };
function view7(){ const B = $("b7"), n = $("n7"), k = kind7(); B.innerHTML = ""; n.innerHTML = "";
  N7.forEach((x, i) => { const li = mk("li"), b = mk("button", "", String(i + 1)); b.title = x; b.setAttribute("aria-label", `Step ${i + 1}: ${x}`); b.disabled = s7.run || i + 1 > s7.max; if (i + 1 === s7.step) b.setAttribute("aria-current", "step"); b.onclick = () => go7(i + 1); li.append(b); n.append(li); });
  B.append(mk("h2", "", `${s7.step}. ${N7[s7.step - 1]}`)); let say = "";
  if (s7.step === 1) { B.append(mk("p", "do", "Two ships float in empty space. One sends a flash of light. The other times it. What do you want to find out?")); opts(B, s7.q === "own" ? [["own", Q7.own], [null, "Back to the other questions"]] : Object.entries(Q7), s7.q, (v) => { if (v !== s7.q) { s7.q = v; reset7(); } view7(); }, "pick"); let ok = !!s7.q;
    if (s7.q === "own") { const i = mk("input"); i.maxLength = 110; i.value = s7.own; i.placeholder = "Type your question"; i.setAttribute("aria-label", "Your question"); B.append(i, mk("div", "lab", "What will you change?")); opts(B, [...IT, ["x", "Something else"]], s7.kind, (v) => { if (v !== s7.kind) { s7.kind = v; reset7(); } view7(); }); const good = () => s7.own.trim().length > 4 && s7.kind && s7.kind !== "x"; ok = good(); const nb = next7(B, ok); nb.parentNode.style.display = s7.kind === "x" ? "none" : ""; i.oninput = () => { s7.own = i.value; nb.disabled = !good(); }; say = s7.kind === "x" ? "Good question to look up! These ships can test distance, brightness or color. Pick one." : ok ? "" : "Type a question and pick what you will change."; }
    else { next7(B, ok); say = ok ? "" : "Pick a question first."; } }
  if (s7.step === 2) { B.append(mk("p", "do", "In a fair test, you change one thing and keep the rest the same.")); IT.forEach(([v, x]) => { B.append(mk("div", "lab", x)); opts(B, [["ch", "Change"], ["same", "Keep the same"]], s7.fair[v], (z) => { s7.fair[v] = z; view7(); }).querySelectorAll("button").forEach(b => b.setAttribute("aria-label", `${x}: ${b.textContent}`)); if (s7.fair[v] === "same") { const e = mk("select"); e.setAttribute("aria-label", `${x} for every run`); vals7(v).forEach(([a, t]) => { const o = mk("option", "", v === "d" ? t + " miles" : t); o.value = a; e.append(o); }); e.value = s7.cur[v]; e.onchange = () => { s7.cur[v] = +e.value; s7.rows = []; s7.say = ""; s7.max = 2; view7(); }; B.lastChild.append(e); } });
    const ch = IT.filter(i => s7.fair[i[0]] === "ch"), all = IT.every(i => s7.fair[i[0]]), ok = all && ch.length === 1 && ch[0][0] === k; next7(B, ok); const name = IT.find(i => i[0] === k)[1].toLowerCase(); if (!ok && s7.max > 2) s7.max = 2;
    say = ch.length > 1 ? "If you change two things, you can't tell which one made the difference." : !all ? "Choose for all three." : ok ? "That is a fair test. You can set the two things you keep the same." : `Your question is about ${name}. That is the one thing to change.`; }
  if (s7.step === 3) { B.append(mk("p", "do", P7[k][0])); opts(B, P7[k][1].map(x => [x, x]), s7.guess, (v) => { s7.guess = v; view7(); }, "pick"); next7(B, s7.guess); say = s7.guess ? "" : "Make your best guess. It's fine to be wrong."; }
  if (s7.step === 4) { B.append(mk("p", "do", `Pick a ${{d: "distance", b: "brightness", c: "color"}[k]}. The flash leaves right away. Run at least three.`)); opts(B, vals7(k), s7.rows.length || s7.run ? s7.cur[k] : null, fire7).querySelectorAll("button").forEach((b, i) => { if (k === "c") { b.classList.add("sw"); b.style.setProperty("--c", COL[i][1]); } }); next7(B, s7.rows.length >= 3 && !s7.run); say = s7.run ? "The light is on its way..." : s7.say; }
  if (s7.step === 5) { const a = mk("textarea"); a.placeholder = "My results show ___. I know because in runs ___ and ___, ___."; a.setAttribute("aria-label", "What you found"); a.maxLength = 400; a.value = s7.found; a.oninput = () => { s7.found = a.value; think7(); }; B.append(mk("p", "do", `You predicted: ${s7.guess}. Look at your table. What did you find?`), a); B.append(mk("div", "lab", "Was your prediction right?")); opts(B, [["y", "Yes"], ["n", "No"], ["p", "Not sure"]], s7.right, (v) => { s7.right = v; view7(); });
    if (k === "d") { B.append(mk("div", "lab", "Bonus: light from a hidden ship took 5 seconds. How far is it?")); opts(B, [372000, 930000, 1860000].map(v => [v, num(v) + " miles"]), s7.ship, (v) => { s7.ship = v; view7(); }); if (s7.ship) say = s7.ship === 930000 ? "Yes! 186,000 miles for each second, 5 times. You just measured a distance with light." : "Not yet. Light goes 186,000 miles in each second. Now think of 5 seconds."; }
    const b = mk("button", "act two", "Start a new test"), r = mk("div", "row"); b.onclick = () => { s7 = new7(); view7(); }; r.append(b); B.append(r); say = say || (s7.right ? {y: "Which runs in your table prove it?", n: "That is how science works. Which runs changed your mind?", p: "Compare the first and last rows of your table."}[s7.right] : "Nothing you type is saved or sent."); }
  put("s7", say); $("p7").classList.toggle("early", s7.step < 4); think7(); table7(); draw7(); }
function fire7(v){ const k = kind7(); s7.cur[k] = v; s7.run = true; s7.t = 0; view7(); const t0 = performance.now();
  run(() => { s7.t = (performance.now() - t0) / 1000; draw7(); if (s7.t >= s7.cur.d) { live = null; s7.run = false; s7.t = s7.cur.d; const r = {...s7.cur}, again = s7.rows.some(x => x.d === r.d && x.b === r.b && x.c === r.c); if (!again) s7.rows.push(r); const m = 3 - s7.rows.length;
    s7.say = again ? "You ran that one before. The time is the same." : m > 0 ? `About ${r.d} second${r.d > 1 ? "s" : ""}. Run ${m} more.` : `About ${r.d} second${r.d > 1 ? "s" : ""}. Look down your table. What pattern do you see?`; view7(); return false; } }); }

// ---------- tabs ----------
const tabs = [...document.querySelectorAll("[role=tab]")], DRAW = [draw1, draw2, draw3, draw4, draw5, draw6, draw7]; let tab = 0;
// leaving a tab in the middle of a run puts that tab back to a clean, still state
const LEAVE = [() => { if (v1) { a1 = v1 === "in" ? 0 : 70; seen1.add(v1); } if (t1) t1 = 1; }, () => { if (i2 >= 0) { z2 = p2 = 1; got2.add(i2); } }, () => { if (g3) show3 = 1; }, () => { if (e4) e4 = 1; else if (live) { m4 = null; press("hide4", ""); } }, () => {}, () => { if (on6 !== null) d6 = Math.max(d6, 6.2); z6 = zt6; }, () => { if (s7.run) { s7.run = false; s7.t = 0; } }];
const SAY = [say1, say2, say3, say4, () => {}, say6, view7];
function show(i){ LEAVE[tab](); stop(); tab = i; if (i === 5 && !deep.src) deep.src = "media/deep.jpg"; put("now", `Tab ${i + 1} of 7: ${tabs[i].querySelector(".t").textContent}`); tabs.forEach((t, j) => { t.setAttribute("aria-selected", i === j); t.tabIndex = i === j ? 0 : -1; $("p" + (j + 1)).hidden = i !== j; }); SAY[i](); DRAW[i](); }
tabs.forEach((t, i) => { t.onclick = () => show(i); t.onkeydown = (e) => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (d) { const n = (i + d + 7) % 7; tabs[n].focus(); show(n); } }; });
addEventListener("resize", () => DRAW[tab]());
start5(); show(0);
