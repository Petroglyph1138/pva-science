// Doppler Lab, rough 2D pass, round two (Colin's review notes of 2026-12-26). Plain canvas, no libraries, no outside requests.
// Nothing moves or makes a sound until a button is pressed.
"use strict";
const $ = (id) => document.getElementById(id), C = 343;            // speed of sound in air at 20 °C, m/s
const FONT = '"Segoe UI",Inter,Roboto,Arial,sans-serif', clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (p) => p * p * (3 - 2 * p);
const BLUE = "#74C0FC", RED = "#FF8787", ORANGE = "#FF922B", GOLD = "#FFD43B", PALE = "#C9D6E2";
function fit(c){ const r = c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width), h = Math.round(r.height);
  if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
  const g = c.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); return [g, w, h]; }
function text(g, s, x, y, o){ o = o || {}; g.font = `${o.b ? 700 : 500} ${o.s || 14}px ${FONT}`; g.textAlign = o.a || "left"; g.textBaseline = "alphabetic"; if (o.h) { g.strokeStyle = o.h; g.lineWidth = 4; g.lineJoin = "round"; g.strokeText(s, x, y); } g.fillStyle = o.c || "#E9F1F8"; g.fillText(s, x, y); }
const line = (g, x0, y0, x1, y1, col, w, dash) => { g.beginPath(); g.setLineDash(dash || []); g.moveTo(x0, y0); g.lineTo(x1, y1); g.strokeStyle = col; g.lineWidth = w || 1; g.stroke(); g.setLineDash([]); };
const disc = (g, x, y, r, col) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fillStyle = col; g.fill(); };
const ring = (g, x, y, r, col, w) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
const slab = (g, x, y, w, h, r, col) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fillStyle = col; g.fill(); };
function arrow(g, x0, y0, x1, y1, col, w){ line(g, x0, y0, x1, y1, col, w || 2); const a = Math.atan2(y1 - y0, x1 - x0), s = 9;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - s * Math.cos(a - .5), y1 - s * Math.sin(a - .5)); g.lineTo(x1 - s * Math.cos(a + .5), y1 - s * Math.sin(a + .5)); g.closePath(); g.fillStyle = col; g.fill(); }
const press = (box, v) => $(box).querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v) === String(v)));
const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };

// ---------- one animation at a time; it stops when its tab is hidden ----------
let raf = 0, live = null;
function stop(){ live = null; cancelAnimationFrame(raf); raf = 0; }
function run(step){ stop(); live = step; let last = 0;
  const tick = (now) => { if (live !== step) return; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; if (step(dt) === false) { if (live === step) live = null; return; } raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick); }

// ---------- sound: only after a press ----------
let AC = null, sirenBuf = null, voice = null;
function ac(){ if (!AC) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; AC = new A(); } if (AC.state === "suspended") AC.resume(); return AC; }
async function loadSiren(){ if (sirenBuf || !AC) return; try { const r = await fetch("media/siren.mp3"); if (r.ok) sirenBuf = await AC.decodeAudioData(await r.arrayBuffer()); } catch (e) { sirenBuf = null; } }
function silence(){ if (!voice) return; const v = voice; voice = null; try { v.g.gain.setTargetAtTime(0, AC.currentTime, .03); v.src.stop(AC.currentTime + .2); } catch (e) {} }
// one wail lasts 4.4 seconds, and the 10-second file holds a little over two; looping the second one keeps the joins smooth
function startNote(){ silence(); if (!AC) return; const o = AC.createOscillator(), q = AC.createBiquadFilter(), g = AC.createGain(); o.type = "sawtooth"; o.frequency.value = 760; q.type = "lowpass"; q.frequency.value = 2400; g.gain.value = 0; o.connect(q); q.connect(g); g.connect(AC.destination); o.start(); voice = {src:o, g, hz:760}; }
function startSiren(offset){ silence(); if (!AC || !sirenBuf) return; const src = AC.createBufferSource(), g = AC.createGain(); src.buffer = sirenBuf; src.loop = true; src.loopStart = 4.4; src.loopEnd = 8.8; g.gain.value = 0; src.connect(g); g.connect(AC.destination); src.start(0, 4.4 + (offset % 4.4)); voice = {src, g}; }

// ---------- Tab 1: a siren passing ----------
const V1 = 26, OFF1 = 7, T1 = 11, PASS1 = 5.5;                     // m/s; meters from Noor to the road; seconds; time of the pass
const EAR = {noor:"#FF922B", driver:"#3BC9DB"};                    // each listener's color: on the button, around the ears and on the graph
// the real siren's own pitch through one 4.4-second wail, in hertz, every 0.1 s (measured from the recording)
const WAIL = [721, 721, 848, 931, 1017, 1066, 1152, 1190, 1225, 1238, 1265, 1279, 1300, 1324, 1346, 1375, 1402, 1437, 1456, 1456, 1494, 1502, 1453, 1416, 1373, 1335, 1300, 1270, 1246, 1219, 1184, 1144, 1106, 1071, 1047, 1020, 1001, 958, 929, 896, 872, 834, 794, 762, 705];
let ears = "noor", t1 = 0, on1 = false, snd1 = "note", seen1 = {noor:0, driver:0};
// pitch heard at time t, as a multiple of the siren's own pitch (the sound arriving now left the siren a little earlier)
function heard(t){ let te = t; for (let i = 0; i < 30; i++) te = t - Math.hypot(V1 * (te - PASS1), OFF1) / C; const x = V1 * (te - PASS1); return 1 / (1 + V1 * (x / Math.hypot(x, OFF1)) / C); }
// how far into the recording Noor is, t seconds in: it runs a little fast while the pitch is raised, and slow afterward
const POS1 = (() => { const a = [0]; for (let i = 1; i <= T1 * 50; i++) a.push(a[i - 1] + heard((i - .5) / 50) / 50); return a; })();
const pos1 = (t, who) => who === "driver" ? t : POS1[Math.round(clamp(t, 0, T1) * 50)];
const wail = (p) => { const q = (p % 4.4 + 4.4) % 4.4 / .1, i = Math.min(44, Math.floor(q)), a = WAIL[i], b = WAIL[(i + 1) % 45]; return a + (b - a) * (q - i); };
// the pitch one listener hears at time t, in hertz, for the sound that is chosen
const hz1 = (t, who) => { const k = who === "driver" ? 1 : heard(t); return snd1 === "real" ? wail(pos1(t, who)) * k : 760 * k; };
function draw1(){
  const [g, w, h] = fit($("c1")), three = !!window.D3, gh = three ? h : Math.max(118, h * .29), sh = h - gh, road = sh * .66, k = w / (V1 * T1), drv = ears === "driver";
  const cam = drv ? V1 * (t1 - PASS1) * k : 0, ax = w / 2 + V1 * (t1 - PASS1) * k - cam, nx = w / 2 - cam;   // with the driver's ears the view rides along with the ambulance
  g.save(); g.beginPath(); g.rect(0, 0, w, sh); g.clip();
  g.fillStyle = "#CFE6F5"; g.fillRect(0, 0, w, sh); g.fillStyle = "#A9CF9B"; g.fillRect(0, sh * .44, w, sh);
  const S = w * .21, bw = w * .13; for (let i = Math.floor((cam - bw - 8) / S); w * .02 + i * S - cam < w + 8; i++) { const x = w * .02 + i * S - cam; g.fillStyle = ["#E9D8C2", "#D5DDE6", "#E6CFC8", "#D9E2CC", "#E4DCEB"][(i % 5 + 5) % 5]; g.fillRect(x, sh * .17, bw, sh * .27); g.fillStyle = "#9A6B55"; g.beginPath(); g.moveTo(x - 6, sh * .17); g.lineTo(x + bw / 2, sh * .06); g.lineTo(x + bw + 6, sh * .17); g.fill(); }
  g.fillStyle = "#5B6670"; g.fillRect(0, road - 32, w, 46); g.fillStyle = "#D9DDE1"; g.fillRect(0, road + 14, w, 42);
  for (let x = 10 - (cam % 46 + 46) % 46 - 46; x < w; x += 46) { g.fillStyle = "#F1E7B8"; g.fillRect(x, road - 11, 24, 3); }
  // one ring every half second, drawn spreading at twice the ambulance's speed so the bunching shows
  const rs = 2 * V1 * k, far = w * .75; for (let n = Math.floor(t1 / .5); n >= 0; n--) { const te = n * .5, rr = rs * (t1 - te); if (rr > far) break; g.beginPath(); g.ellipse(w / 2 + V1 * (te - PASS1) * k - cam, road - 20, rr, rr * .42, 0, 0, 7); g.strokeStyle = `rgba(20,60,120,${(.85 * (1 - rr / far)).toFixed(2)})`; g.lineWidth = 2.5; g.stroke(); }
  const a = 74, b = 34, x0 = ax - a / 2, y0 = road - 40;
  slab(g, x0, y0, a * .7, b, 4, "#FBFAF5"); slab(g, x0 + a * .66, y0 + 10, a * .34, b - 10, 5, "#FBFAF5"); g.fillStyle = "#E8590C"; g.fillRect(x0, y0 + 16, a, 6); g.fillStyle = "#7FA3B8"; g.fillRect(x0 + a * .76, y0 + 12, a * .16, 8); g.fillStyle = "#D6281F"; g.fillRect(x0 + a * .6, y0 - 5, 12, 5); disc(g, x0 + 16, y0 + b, 7, "#22272C"); disc(g, x0 + a - 14, y0 + b, 7, "#22272C");
  const kid = (x, shirt, head) => { g.fillStyle = "#33404C"; g.fillRect(x - 6, road + 38, 12, 16); slab(g, x - 9, road + 14, 18, 27, 5, shirt); disc(g, x, road + 7, 8, head); };
  kid(nx - 17, "#7B5EA7", "#6B4F9A"); kid(nx + 17, "#3D7EA6", "#8A5A3B");
  text(g, "Noor", nx - 19, road + 70, {a:"center", s:13, b:1, c:"#1C2733"}); text(g, "Sami", nx + 19, road + 70, {a:"center", s:13, b:1, c:"#1C2733"});
  const ex = drv ? ax + a * .34 : nx - 17, ey = drv ? y0 + 15 : road + 7; ring(g, ex, ey, 15, "#1C2733", 6); ring(g, ex, ey, 15, EAR[ears], 3.5);
  text(g, drv ? "Driver's view: you ride along with the siren" : "Noor's view: you stand on the sidewalk", 12, 19, {s:13, b:1, c:"#1C2733", h:"#FFFFFF"});
  g.restore();
  // the pitch, drawn as you listen; it starts again for each sound
  g.fillStyle = "#0B1B2B"; g.fillRect(0, sh, w, gh); const real = snd1 === "real", L = 66, R = w - 14, top = sh + 32, bot = h - 26, mid = (top + bot) / 2, X = (t) => L + (R - L) * t / T1, Y = (f) => mid - (real ? Math.log2(f / 1050) / .72 : (f / 760 - 1) / .1) * (bot - top) / 2;
  text(g, "Pitch you hear" + (w < 420 ? "" : real ? ": real siren" : ": steady note"), 10, sh + 19, {b:1, s:14}); text(g, "higher", L - 8, top + 10, {a:"right", s:13, c:PALE}); text(g, "lower", L - 8, bot, {a:"right", s:13, c:PALE}); text(g, "time", R, h - 8, {a:"right", s:13, c:PALE});
  if (!real) { line(g, L, mid, R, mid, "#5F7489", 1, [4, 5]); if (w >= 420) text(g, "the siren's own pitch", R, mid - 6, {a:"right", s:12, c:PALE}); } line(g, X(PASS1), top - 6, X(PASS1), bot, "#5F7489", 1, [2, 4]); text(g, "it passes Noor", X(PASS1), h - 8, {a:"center", s:13, c:PALE});
  const curve = (who) => { const upto = seen1[who]; if (!upto) return; const now = who === ears; g.beginPath(); for (let i = 0; i <= 220; i++) { const t = upto * i / 220; g.lineTo(X(t), Y(hz1(t, who))); } g.strokeStyle = EAR[who]; g.lineWidth = now ? 4 : 2.5; g.lineJoin = "round"; g.setLineDash(now ? [] : [8, 5]); g.stroke(); g.setLineDash([]); };
  curve(drv ? "noor" : "driver"); curve(ears);
  let lx = R; ["driver", "noor"].forEach(who => { if (!seen1[who]) return; const s = who === "noor" ? "Noor" : "Driver"; text(g, s, lx, sh + 19, {a:"right", b:1, s:13, c:EAR[who]}); g.font = `700 13px ${FONT}`; lx -= g.measureText(s).width + 8; line(g, lx - 22, sh + 14, lx, sh + 14, EAR[who], 4); lx -= 36; });
  if (three) window.D3.draw(t1, ears);
}
function say1(){ const f = heard(t1), done = t1 >= T1, both = seen1.driver >= T1 && seen1.noor >= T1, real = snd1 === "real"; let r, s;
  if (t1 === 0) { r = "Ready"; s = ears === "noor" ? "Noor stands on the sidewalk. Press Play, watch the waves and listen." : "The driver rides along with the siren. Will the driver hear the pitch drop?"; }
  else if (ears === "driver") { r = real ? "Only the siren's own ups and downs" : "Pitch: staying the same"; s = done ? (both ? "Compare the two lines on the graph." : "Now use Noor's ears and compare.") : "The driver rides along with the siren, so its waves reach the driver unchanged."; }
  else if (done) { r = "The ambulance is gone"; s = both ? "Compare the two lines on the graph." : "This drop in pitch is the Doppler effect. The siren itself never changed. Now try the driver's ears."; }
  else if (f > 1.06) { r = real ? "Every note arrives higher" : "Pitch: higher"; s = t1 < 2.8 ? "The ambulance is coming. Watch its waves spread out." : "The ambulance is coming. The waves reach Noor bunched up."; }
  else if (f > .95) { r = real ? "Dropping as it passes" : "Pitch: dropping"; s = "It is passing now. Listen to the pitch."; }
  else { r = real ? "Every note arrives lower" : "Pitch: lower"; s = "The ambulance is driving away. The waves reach Noor stretched out."; }
  if (real && t1 > 0 && !done) s = "A real siren goes up and down by itself. The steady note shows the Doppler effect most clearly.";
  put("r1", r); put("s1", s); put("play1", on1 ? "Pause" : done ? "Play again" : t1 ? "Keep going" : "Play"); }
function sound1(){ if (!voice) return; const f = ears === "driver" ? 1 : heard(t1), loud = ears === "driver" ? .5 : .1 + .75 / (1 + Math.pow(V1 * (t1 - PASS1) / 45, 2)); (voice.hz ? voice.src.frequency : voice.src.playbackRate).setTargetAtTime(f * (voice.hz || 1), AC.currentTime, .015); voice.g.gain.setTargetAtTime(loud * (voice.hz ? .22 : .6), AC.currentTime, .04); }
function pause1(){ on1 = false; silence(); if (live === step1) stop(); }
function step1(dt){ t1 = Math.min(T1, t1 + dt); seen1[ears] = Math.max(t1, seen1[ears]); sound1(); if (t1 >= T1) pause1(); draw1(); say1(); if (t1 >= T1) return false; }
function play1(){ if (snd1 === "note") startNote(); else if (snd1 === "real") startSiren(pos1(t1, ears)); else silence(); sound1(); }
async function start1(){ if (t1 >= T1) t1 = 0; on1 = true; say1(); ac(); if (snd1 === "real") await loadSiren(); if (!on1 || $("p1").hidden) return; play1(); run(step1); }
$("play1").onclick = () => { if (on1) { pause1(); say1(); } else start1(); };
function reset1(){ pause1(); t1 = 0; draw1(); say1(); }
$("again1").onclick = () => { seen1 = {noor:0, driver:0}; reset1(); };
// choosing a listener or a sound plays the pass from the start; a new sound starts a new graph
$("snd1").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; const was = snd1; snd1 = b.dataset.v; press("snd1", snd1); if ((was === "real") === (snd1 === "real")) { if (on1) play1(); else if (snd1 !== "off") { seen1[ears] = 0; reset1(); start1(); } draw1(); return; } seen1 = {noor:0, driver:0}; reset1(); start1(); };
$("ears").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; ears = b.dataset.v; press("ears", ears); seen1[ears] = 0; reset1(); start1(); };

// ---------- Tab 2: waves from above ----------
let v2 = 0, ph2 = 0, road2 = 0, spot2 = "", hear2 = 0, tones = [];
function draw2(){
  const [g, w, h] = fit($("c2")), m = v2 / 30 * .62, base = h - 84, lam = Math.min(w / 11, base / 7.4), y = base * .5, sx = w * .53; // m: how far the siren moves during one wave, drawn bigger than real
  g.fillStyle = "#16324A"; g.fillRect(0, 0, w, h); g.fillStyle = "#3A4753"; g.fillRect(0, y - 24, w, 48); for (let x = 8 - road2 % 46; x < w; x += 46) { g.fillStyle = "#8C97A1"; g.fillRect(x, y - 1, 22, 2); }
  for (let x = 30 - road2 % 92; x < w + 20; x += 92) { disc(g, x, y - 42, 10, "#2E7D5B"); disc(g, x + 46, y - 42, 10, "#2E7D5B"); }   // trees beside the road slide past, so you can see the ambulance is driving
  g.save(); g.beginPath(); g.rect(0, 0, w, base); g.clip();
  for (let n = 0; n < 40; n++) { const age = n + ph2, r = age * lam; if (r * (1 - m) > w * .5) break;   // far enough to pass the listener in front
    ring(g, sx - m * lam * age, y, r, `rgba(190,225,255,${clamp(1 - r / (w * .72), .32, .95).toFixed(2)})`, 2.5); }
  slab(g, sx - 30, y - 11, 50, 22, 4, "#FBFAF5"); g.fillStyle = "#7FA3B8"; g.fillRect(sx + 9, y - 9, 5, 18); g.fillStyle = "#E03131"; g.fillRect(sx - 3, y - 8, 6, 16);
  if (v2 > 0) arrow(g, sx + 26, y + 17, sx + 34 + v2 * 1.6, y + 17, GOLD, 3);
  const mark = (a, b, col) => { line(g, a, y, b, y, col, 5); line(g, a, y - 10, a, y + 10, col, 2.5); line(g, b, y - 10, b, y + 10, col, 2.5); }, A = 1 + ph2, F = (w < 420 ? 3 : 4) + ph2;   // the same two waves the rulers show
  mark(sx - (1 + m) * lam * A, sx - (1 + m) * lam * (A + 1), RED); mark(sx + (1 - m) * lam * F, sx + (1 - m) * lam * (F + 1), BLUE);
  const who = (x, on, s) => { disc(g, x, y + 46, 11, on ? GOLD : "#D9E3EC"); if (on) ring(g, x, y + 46, 18, GOLD, 3); text(g, s, clamp(x, 34, w - 36), y + 82, {a:"center", s:14, b:1}); };
  who(w - 34, spot2 === "front", "In front"); who(34, spot2 === "back", "Behind"); g.restore();
  g.fillStyle = "#0B1B2B"; g.fillRect(0, base, w, 84);
  const ruler = (x0, len, col, s) => { const yy = base + 40; text(g, s, x0, base + 20, {s:14, b:1, c:col}); line(g, x0, yy, x0 + len, yy, col, 5); line(g, x0, yy - 9, x0, yy + 9, col, 2.5); line(g, x0 + len, yy - 9, x0 + len, yy + 9, col, 2.5); line(g, x0 + lam, yy - 12, x0 + lam, yy + 12, "#FFFFFF", 1.5, [3, 3]); };
  ruler(16, lam * (1 + m), RED, "One wave behind"); ruler(w * .55, lam * (1 - m), BLUE, "One wave in front"); text(g, "White dashes: one wave when parked", 16, h - 10, {s:13, c:PALE});
  text(g, "View from above", 12, 22, {b:1, s:14});
}
function keys2(){ const n = 12 * Math.log2((C + v2) / (C - v2)); return n < .75 ? "less than 1 piano key" : n < 1.25 ? "about 1 piano key" : "about " + String(Math.round(n * 2) / 2).replace(".5", "½") + " piano keys"; }
function say2(){ $("r2a").innerHTML = `<b>Speed</b> ${v2} m/s (${Math.round(v2 * 2.237)} mph)`; $("r2b").innerHTML = `<b>Pitch drop as it passes</b> ${v2 ? keys2() : "none"}`;
  put("s2", v2 === 0 ? "Parked: the waves are the same in every direction. Now press Slow or Fast." : "Use the rulers. Compare one wave behind and one wave in front with the white dashes.");
  $("v2").value = v2; $("v2").setAttribute("aria-valuetext", v2 + " meters per second"); press("sp2", v2); }
function tone(f, at, len){ const g = AC.createGain(); g.connect(AC.destination); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.2, at + .04); g.gain.setValueAtTime(.2, at + len - .06); g.gain.linearRampToValueAtTime(0, at + len);
  return [[880, 1], [1760, .25]].map(([hz, lv]) => { const o = AC.createOscillator(), q = AC.createGain(); o.type = "triangle"; o.frequency.value = hz * f; q.gain.value = lv; o.connect(q); q.connect(g); o.start(at); o.stop(at + len); return o; }); }
function hush2(){ hear2++; tones.forEach(o => { try { o.stop(); } catch (e) {} }); tones = []; spot2 = ""; $("hear2").removeAttribute("aria-disabled"); }
$("hear2").onclick = () => { if (tones.length || !ac()) return; hush2(); const id = hear2, t = AC.currentTime + .08; $("hear2").setAttribute("aria-disabled", "true"); tones = [...tone(C / (C - v2), t, 1.3), ...tone(C / (C + v2), t + 1.5, 1.3)]; spot2 = "front"; draw2(); put("s2", v2 ? "In front: higher pitch. The waves are short." : "In front: the siren's own pitch.");
  setTimeout(() => { if (id === hear2) { spot2 = "back"; draw2(); put("s2", v2 ? "Behind: lower pitch. The waves are long." : "Behind: the same pitch."); } }, 1520); setTimeout(() => { if (id === hear2) { hush2(); draw2(); } }, 2950); };
const step2 = (dt) => { ph2 = (ph2 + dt * .9) % 1; road2 += dt * .9 * v2 / 30 * .62 * 50; draw2(); }, name2 = () => put("run2", live === step2 ? "Pause the waves" : "Move the waves");
$("run2").onclick = () => { if (live === step2) stop(); else run(step2); name2(); };
const set2 = (v) => { const cut = tones.length; v2 = +v; hush2(); draw2(); say2(); if (cut) put("s2", "New speed. Press Hear it to listen again."); if (live !== step2) run(step2); name2(); };   // choosing a speed starts the motion
$("v2").oninput = () => set2($("v2").value); $("sp2").onclick = (e) => { const b = e.target.closest("button"); if (b) set2(b.dataset.v); };

// ---------- light spread into its colors, with hydrogen's dark lines (wavelengths in nanometers) ----------
const HYD = [410.2, 434.0, 486.1, 656.3], N0 = 380, N1 = 720;
function nmColor(n){ let r = 0, g = 0, b = 0; if (n < 440) { r = (440 - n) / 60; b = 1; } else if (n < 490) { g = (n - 440) / 50; b = 1; } else if (n < 510) { g = 1; b = (510 - n) / 20; } else if (n < 580) { r = (n - 510) / 70; g = 1; } else if (n < 645) { r = 1; g = (645 - n) / 65; } else r = 1;
  const f = n < 420 ? .45 + .55 * (n - 380) / 40 : n > 690 ? .45 + .55 * (720 - n) / 30 : 1; return `rgb(${[r, g, b].map(v => Math.round(235 * Math.pow(clamp(v * f, 0, 1), .8))).join(",")})`; }
function spectrum(g, x, y, w, h, z, plain){ for (let i = 0; i < w; i += 2) { g.fillStyle = nmColor(N0 + (N1 - N0) * i / w); g.fillRect(x + i, y, Math.min(2.5, w - i), h); }
  const X = (n) => x + (n - N0) / (N1 - N0) * w; HYD.forEach(n => { const p = X(n * (1 + z)); if (p > x && p < x + w) { g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(p - 3.5, y, 7, h); g.fillStyle = "#05080C"; g.fillRect(p - 2, y, 4, h); } if (!plain) line(g, X(n), y - 10, X(n), y - 1, "#FFFFFF", 2.5); }); return X; }

// ---------- Tab 3: a star moving toward or away ----------
let dir3 = "", guess3 = "", p3 = 0, done3 = false;
function wave(g, x0, x1, y, lam, col, phase, amp){ g.beginPath(); for (let x = x0; x <= x1; x += 1.5) g.lineTo(x, y + (amp || 13) * Math.sin((x1 - x) / lam * 2 * Math.PI + (phase || 0))); g.strokeStyle = col; g.lineWidth = 3; g.lineJoin = "round"; g.stroke(); }
function star(g, x, y, r, col){ const q = g.createRadialGradient(x, y, r * .3, x, y, r * 2.1); q.addColorStop(0, col ? "rgba(255,130,80,.8)" : "rgba(255,226,130,.9)"); q.addColorStop(1, "rgba(255,200,80,0)"); disc(g, x, y, r * 2.1, q); disc(g, x, y, r, col || "#FFE08A"); }
function earth(g, x, y, r){ disc(g, x, y, r, "#2F7FC4"); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); disc(g, x - r * .35, y - r * .2, r * .45, "#5FAE64"); disc(g, x + r * .45, y + r * .4, r * .38, "#5FAE64"); g.restore(); }
const END3 = 1.35, SV = .3;                                       // SV: speed of the star next to the speed of its waves, drawn much bigger than real
function draw3(){
  const [g, w, h] = fit($("c3")), s = dir3 === "toward" ? -1 : 1, lam0 = Math.min(46, w / 13), y1 = h * .15, y2 = h * .385, ex = w - 44, go = w - 140, ct = go * p3, s0 = s < 0 ? 50 : 50 + SV * go * END3, sx = s0 - s * SV * ct;
  const hit = (ex - 24 - s0 - 28) / go, e = clamp((p3 - hit) / .3, 0, 1);          // the dark lines move once the new light reaches Earth
  g.fillStyle = "#0B1B2B"; g.fillRect(0, 0, w, h);
  text(g, "A star standing still", 14, y1 - 30, {b:1, s:14}); star(g, 50, y1, 15); wave(g, 78, ex - 24, y1, lam0, "#DDE6EE", ct / lam0 * 2 * Math.PI); earth(g, ex, y1, 18); text(g, "Earth", ex, y1 + 36, {a:"center", s:13});
  text(g, !dir3 ? "A moving star" : s < 0 ? "A star moving toward Earth" : "A star moving away from Earth", 14, y2 - 38, {b:1, s:14}); star(g, sx, y2, 15); if (dir3) arrow(g, sx, y2 + 32, sx - s * 34, y2 + 32, GOLD, 3); earth(g, ex, y2, 18);
  if (p3 > 0) { const lam = lam0 * (1 + s * SV), front = Math.min(ex - 24, s0 + 28 + ct); g.beginPath(); for (let x = sx + 28; x <= front; x += 1.5) g.lineTo(x, y2 + 13 * Math.sin((s0 + 28 + ct - x) / lam * 2 * Math.PI)); g.strokeStyle = s < 0 ? BLUE : RED; g.lineWidth = 3; g.lineJoin = "round"; g.stroke(); }
  else text(g, !dir3 ? (w < 420 ? "Pick its direction" : "Step 1: pick which way it moves") : ex - sx < 200 ? "Predict first" : "Predict, and its light waves will leave", (sx + ex) / 2, y2 + 5, {a:"center", s:14, c:PALE});
  // the light of both stars, spread into colors, one above the other so the dark lines can be compared
  const sh = clamp(h * .085, 26, 40), x = 16, sw = w - 32, ta = h * .58, tb = ta + sh + 22, z = s * .045 * e;
  text(g, w < 420 ? "Each star's light, spread into colors" : "Each star's light, spread into its colors", x, ta - 8, {b:1, s:14}); const X = spectrum(g, x, ta, sw, sh, 0, true);
  if (e > 0) { spectrum(g, x, tb, sw, sh, z, true); HYD.forEach(n => line(g, X(n), ta + sh, X(n * (1 + z)), tb, "#FFFFFF", 2));
    if (e > .9) arrow(g, X(560) - s * 26, tb + sh / 2, X(560) + s * 26, tb + sh / 2, "#0B1B2B", 4); }
  else { g.setLineDash([4, 4]); g.strokeStyle = "#7E93A7"; g.lineWidth = 1.5; g.strokeRect(x, tb, sw, sh); g.setLineDash([]); text(g, p3 > 0 ? "The moving star's light is on its way" : "The moving star's light will show here", x + sw / 2, tb + sh / 2 + 5, {a:"center", s:13, c:PALE}); }
  text(g, "Top: the star standing still. Bottom: the moving star.", x, tb + sh + 18, {s:13, c:PALE}); text(g, "violet end: shortest waves", x, tb + sh + 36, {s:13, c:PALE}); text(g, w < 420 ? "red end: longest" : "red end: longest waves", x + sw, tb + sh + 36, {s:13, a:"right", c:PALE});
}
function say3(){ const right = dir3 === "toward" ? "blue" : "red"; $("play3").disabled = !guess3; put("play3", done3 ? "Play it again" : "Play it"); $("guess3").classList.toggle("nudge", !!dir3 && !guess3); [...$("guess3").children].forEach(b => b.disabled = !dir3); if (live) $("play3").setAttribute("aria-disabled", "true"); else $("play3").removeAttribute("aria-disabled");
  put("r3", !done3 ? (guess3 ? "Your prediction: " + (guess3 === "red" ? "redshift" : "blueshift") : dir3 ? "Now step 2: predict" : "Start with step 1") : right === "red" ? "What happened: redshift, longer waves" : "What happened: blueshift, shorter waves");
  put("s3", live ? "Watch each wave leave the star. When its light reaches Earth, compare the two color strips." : !done3 ? "The dark lines are colors that gases in a star block. Every star like this one has the same pattern." : (guess3 === right ? "Your prediction matched. " : "Not what you predicted. Look again at the waves. ") + (right === "red" ? "The star moves away, so each wave leaves longer. Its dark lines landed closer to the red end." : "The star moves toward us, so each wave leaves shorter. Its dark lines landed closer to the violet and blue end.")); }
const reset3 = () => { stop(); p3 = 0; done3 = false; draw3(); say3(); };
function go3(){ if (live || !guess3) return; p3 = 0; done3 = false; run((dt) => { p3 = Math.min(END3, p3 + dt / 3.4); draw3(); if (p3 >= END3) { done3 = true; live = null; say3(); return false; } }); say3(); }
$("dir3").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; dir3 = b.dataset.v; guess3 = ""; press("dir3", dir3); press("guess3", ""); reset3(); };
$("guess3").onclick = (e) => { const b = e.target.closest("button"); if (!b || !dir3) return; guess3 = b.dataset.v; press("guess3", guess3); reset3(); go3(); };   // predicting starts the light
$("play3").onclick = go3;

// ---------- Tab 4: faraway galaxies ----------
const G4 = [{n:"Near", d:200}, {n:"Farther", d:400}, {n:"Farthest", d:800}].map(o => Object.assign(o, {v:Math.round(o.d / 3.26 * 70 / 100) * 100}));   // millions of light-years; km/s at 70 km/s for each 3.26 million light-years
const F4 = [["Milky Way", 0, 0], ["A", 2, 1], ["B", -2.2, 1.3], ["C", 3.6, -1.1], ["D", -3.7, -.9], ["E", .7, -1.8], ["F", -1.2, -1.2], ["G", -.8, 2.1], ["H", 3.5, 1.9]];
let part4 = "b", sel4 = -1, saw4 = [false, false, false], home4 = 0, z4 = 0, c4 = 0;   // c4: how far the picked galaxy's light has come
function galaxy(g, x, y, r, col, tilt){ g.save(); g.translate(x, y); g.rotate(tilt); g.scale(1, .5); const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, "#FFF6DC"); q.addColorStop(.35, col); q.addColorStop(1, "rgba(120,150,220,0)"); disc(g, 0, 0, r, q); g.restore(); }
function draw4(){
  const [g, w, h] = fit($("c4")); g.fillStyle = "#0B1B2B"; g.fillRect(0, 0, w, h);
  if (part4 === "a") {
    const y = h * .1 + 6, X = (d) => 46 + (w - 96) * d / 800; line(g, 46, y, X(800), y, "#3D5469", 2); galaxy(g, 40, y, 24, "#A9C8FF", .4); text(g, "Us", 40, y + 38, {a:"center", b:1, s:14});
    G4.forEach((o, i) => { if (sel4 === i) ring(g, X(o.d), y, 24, GOLD, 3); galaxy(g, X(o.d), y, 21, "#C6CFFF", 1 - i * .5); text(g, o.n, clamp(X(o.d), 40, w - 38), y + 38, {a:"center", b:1, s:14}); });
    // the picked galaxy's light on its way to us: space stretches during the trip, so the waves stretch, more on a longer trip
    if (sel4 >= 0 && c4 > 0 && c4 < 1) { const o = G4[sel4], xa = X(o.d) - 26, xf = xa - (xa - 66) * c4, st = 1 + .8 * c4 * o.d / 800; wave(g, xf, xa, y, 12 * st, st > 1.3 ? RED : st > 1.12 ? "#FFC9C9" : "#F1F5F9", 0, 9); }
    // their light, spread into colors, under light that is not shifted
    const small = h < 400, t0 = y + (small ? 56 : 64), gb0 = h * (small ? .7 : .68), row = (gb0 - t0 - 8) / 4, sh = row * .68, sx = small ? 66 : 84, sw = w - sx - 12, XS = (n) => sx + (n - N0) / (N1 - N0) * sw;
    text(g, w < 420 ? "Their light. Follow the white lines" : "Their light, spread into colors. White lines follow each dark line down", 12, t0, {b:1, s:13});
    ["No shift"].concat(G4.map(o => o.n)).forEach((nm, i) => { const yy = t0 + 9 + row * i; text(g, nm, 12, yy + sh / 2 + 5, {b:1, s:13, c:i && i - 1 === sel4 ? GOLD : "#E9F1F8"});
      if (!i) spectrum(g, sx, yy, sw, sh, 0, true); else if (saw4[i - 1]) spectrum(g, sx, yy, sw, sh, G4[i - 1].v / 299792, true); else { g.setLineDash([4, 4]); g.strokeStyle = "#5F7489"; g.lineWidth = 1; g.strokeRect(sx, yy, sw, sh); g.setLineDash([]); } });
    let zp = 0, rp = 0; G4.forEach((o, i) => { if (!saw4[i]) return; const z = o.v / 299792; HYD.forEach(n => line(g, XS(n * (1 + zp)), t0 + 9 + row * rp + sh, XS(n * (1 + z)), t0 + 9 + row * (i + 1), "#FFFFFF", 2)); zp = z; rp = i + 1; });
    // how fast each one is moving away
    const bt = gb0 + 16, bh = (h - 10 - bt - 8) / 3, bw = sw - (small ? 84 : 126); text(g, "How fast each galaxy is moving away", 12, bt, {b:1, s:13});
    G4.forEach((o, i) => { const yy = bt + 8 + bh * i; text(g, o.n, 12, yy + bh / 2 + 4, {b:1, s:13}); slab(g, sx, yy + 2, bw, bh - 6, 3, "#16293B"); if (saw4[i]) { slab(g, sx, yy + 2, bw * o.v / 17200, bh - 6, 3, ORANGE); text(g, (small ? "" : "about ") + o.v.toLocaleString("en-US") + " km/s", sx + bw * o.v / 17200 + 8, yy + bh / 2 + 4, {s:13, b:1}); } });
  } else {
    const e = ease(z4), k = 1 + .5 * e, H = F4[home4], u = Math.min((w - 84) / 10.95, (h - 172) / 5.85), gr = w < 420 ? 15 : 19, mid = (j) => { const a = F4.map(p => p[j]); return (Math.min(...a) + Math.max(...a)) / 2; }, cx = w / 2 - (mid(1) - H[1]) * 1.5 * u, cy = (h + 6) / 2 - (mid(2) - H[2]) * 1.5 * u,   // sized so every galaxy still fits after space stretches
      P = (p, q) => [cx + (p[1] - H[1]) * u * q, cy + (p[2] - H[2]) * u * q];
    F4.forEach((p, i) => { if (i === home4 || e < .02) return; const [x, y] = P(p, k), [x0, y0] = P(p, 1); g.setLineDash([3, 3]); ring(g, x0, y0, 9, "#8FA6BB", 1.5); g.setLineDash([]); const L = Math.hypot(x - x0, y - y0), q = Math.max(0, L - 13) / L; if (L > 16) arrow(g, x0, y0, x0 + (x - x0) * q, y0 + (y - y0) * q, GOLD, 2.5); });
    F4.forEach((p, i) => { const [x, y] = P(p, k), me = i === home4; galaxy(g, x, y, gr, me ? "#FFE08A" : "#C6CFFF", i); if (me) ring(g, x, y, 21, GOLD, 3); const dx = x - cx, dy = y - cy;   // the label goes on the side away from you, clear of the arrow
      if (me) text(g, "You", x, y + 37, {a:"center", b:1, s:14, c:GOLD, h:"#0B1B2B"}); else if (Math.abs(dy) > Math.abs(dx) * .8) text(g, p[0], x, dy > 0 ? y + gr + 12 : y - gr - 2, {a:"center", b:1, s:14, h:"#0B1B2B"}); else text(g, p[0], x + (dx > 0 ? gr + 1 : -gr - 1), y + 5, {a:dx > 0 ? "left" : "right", b:1, s:14, h:"#0B1B2B"}); });
    text(g, "Light crossing space", 12, 27, {s:13, b:1}); wave(g, 158, w - 14, 23, 20 * k, e > .3 ? RED : "#DDE6EE", 0, 9); text(g, "Dashed circles: where they were.", 12, h - 26, {s:13, c:PALE}); text(g, "Arrows: how far they moved away from you.", 12, h - 9, {s:13, c:PALE});
  }
}
const dist4 = (i) => Math.hypot(F4[i][1] - F4[home4][1], F4[i][2] - F4[home4][2]), name4 = (i) => i ? "Galaxy " + F4[i][0] : "Milky Way";
function say4(){ const A = part4 === "a"; press("part4", part4); $("row4").style.display = A ? "none" : "flex"; put("do4", A ? "Pick a galaxy and its light travels to us. Do all three." : "Pick the galaxy you stand on. Then let space stretch.");
  if ($("pick4").dataset.p !== part4) { $("pick4").dataset.p = part4; $("pick4").innerHTML = (A ? G4.map((o, i) => [i, o.n + " galaxy"]) : [0, 1, 4].map(i => [i, name4(i)])).map(([v, s]) => `<button data-v="${v}">${s}</button>`).join(""); } press("pick4", A ? sel4 : home4);
  if (A) { const o = G4[sel4], n = saw4.filter(Boolean).length; $("r4a").innerHTML = "<b>Distance</b> " + (o ? o.d + " million light-years" : "?"); $("r4b").innerHTML = "<b>Moving away at</b> " + (o && saw4[sel4] ? "about " + o.v.toLocaleString("en-US") + " km/s" : "?");
    put("s4", live ? "Its light is crossing space. Space stretches on the way, so the waves stretch too." : !n ? "Every galaxy's light starts with the same pattern of dark lines." : n < 3 ? "Follow a white line down from No shift. The more it slants, the bigger the redshift. Now catch another galaxy's light." : "The farther the galaxy, the bigger its redshift, and the faster it is moving away."); }
  else { const o = F4.map((_, i) => i).filter(i => i !== home4).sort((a, b) => dist4(a) - dist4(b)), near = o[0], far = o[o.length - 1], q = (i) => z4 ? "moved " + Math.round(dist4(i) * 25 * ease(z4) / 5) * 5 + " million light-years" : "not moved yet";
    $("r4a").innerHTML = `<b>Nearest: ${name4(near)}</b> ${q(near)}`; $("r4b").innerHTML = `<b>Farthest: ${name4(far)}</b> ${q(far)}`;
    put("s4", z4 >= 1 ? "Every galaxy moved away from you, and the farther ones moved more. None came closer, so none is blueshifted. Light crossing space stretched too: that is redshift." : "The galaxies are like chips in cookie dough. The dough is space. What will the other galaxies do?"); }
  put("th4", A ? "Whose light is shifted more, the near galaxy's or the far one's? What does that show about the universe?" : "From here, every galaxy moves away from you. Does that make you the center of the universe?");
  put("n4", A ? "Model galaxies. Hubble found this pattern in 1929. The numbers here use today's measurements. The traveling wave is drawn stretched more than real. The color strips are true size. A redshifted galaxy does not turn bright red." : "Model, not to scale. In the real sky a few close neighbors, like the Andromeda Galaxy, are blueshifted. Gravity pulls them toward us."); }
function show4(){ draw4(); say4(); }
$("part4").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; stop(); part4 = b.dataset.v; z4 = 0; if (c4 < 1) c4 = 0; show4(); };
$("pick4").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (part4 === "b") { stop(); home4 = +b.dataset.v; z4 = 0; show4(); return; }
  sel4 = +b.dataset.v; c4 = 0; const me = sel4, T = G4[me].d / 200;   // a longer trip takes longer
  run((dt) => { c4 = Math.min(1, c4 + dt / T); if (c4 >= 1) { saw4[me] = true; live = null; show4(); return false; } draw4(); }); show4(); };
$("grow4").onclick = () => { z4 = 0; run((dt) => { z4 = Math.min(1, z4 + dt / 3); show4(); if (z4 >= 1) return false; }); };
$("back4").onclick = () => { stop(); z4 = 0; show4(); };

// ---------- Tab 5: looking back in time ----------
const LY = 9.461e12;                                                // kilometers in one light-year
const O5 = [
 {n:"The Moon", sn:"Moon", say:"the Moon", km:3.84e5, d:"about 384,000 kilometers", t:"about 1.3 seconds ago", c:[1.3, "seconds"], s:"That is about as long as it takes to say \"one Mississippi.\"", k:"moon"},
 {n:"The Sun", sn:"Sun", say:"the Sun", km:1.5e8, d:"about 150 million kilometers", t:"about 8 minutes ago", c:[8, "minutes"], s:"You see the Sun as it was 8 minutes ago. What were you doing then?", k:"sun"},
 {n:"Proxima Centauri", sn:"Proxima", say:"Proxima Centauri", km:4.2 * LY, d:"about 4.2 light-years", t:"about 4.2 years ago", c:[4.2, "years"], s:"This is the nearest star after the Sun. How old were you when its light left?", k:"star"},
 {n:"Orion Nebula", sn:"Orion", say:"the Orion Nebula", km:1500 * LY, d:"about 1,500 light-years", t:"about 1,500 years ago", c:[1500, "years"], s:"New stars are forming here. When this light left, the Maya were building great cities.", k:"neb"},
 {n:"Andromeda Galaxy", sn:"Andromeda", say:"the Andromeda Galaxy", km:2.5e6 * LY, d:"about 2.5 million light-years", t:"about 2.5 million years ago", c:[2.5, "million years"], s:"When this light left, early human relatives were making stone tools in Africa.", k:"gal"},
 {n:"A very far galaxy", sn:"Far galaxy", say:"this galaxy", km:1.3e10 * LY, d:"now more than 33 billion light-years", t:"more than 13 billion years ago", c:[13, "billion years"], s:"There was no Sun or Earth yet. The two numbers do not match, because space kept stretching while the light traveled.", k:"far"}];
const Z5 = (i) => Math.log10(O5[i].km);                             // the map's scale: the power of ten of the distance that fills it
let i5 = 0, p5 = 0, got5 = new Set(), z5 = Z5(0), zt5 = Z5(0), hot5 = [];
function icon5(g, o, x, y, r){
  if (o.k === "moon") { disc(g, x, y, r, "#C9CDD2"); disc(g, x - r * .25, y - r * .2, r * .18, "#A9AFB6"); disc(g, x + r * .3, y + r * .25, r * .22, "#A9AFB6"); } else if (o.k === "sun") star(g, x, y, r); else if (o.k === "star") star(g, x, y, r * .45, "#FF9466");
  else if (o.k === "neb") { const q = r / 40; [["#D9669B", -14, -6, 34], ["#7D6BE0", 16, 8, 32], ["#F0A6C5", 0, 2, 20]].forEach(([c, dx, dy, s]) => { const z = g.createRadialGradient(x + dx * q, y + dy * q, 0, x + dx * q, y + dy * q, s * q); z.addColorStop(0, c); z.addColorStop(1, "rgba(11,27,43,0)"); disc(g, x + dx * q, y + dy * q, s * q, z); }); disc(g, x - 5 * q, y, 2.5 * q, "#fff"); disc(g, x + 8 * q, y - 5 * q, 2.5 * q, "#fff"); }
  else if (o.k === "gal") galaxy(g, x, y, r * 1.4, "#A9C8FF", .5); else galaxy(g, x, y, r * .75, "#FFC9A8", .9); }
function far5(km){ const sig = (v) => { const m = Math.pow(10, Math.floor(Math.log10(v))); return Math.round(v / m) * m; }, f = (v) => sig(v).toLocaleString("en-US", {maximumFractionDigits:2});
  if (km < 9.5e5) return f(km) + " kilometers"; if (km < 9.5e8) return f(km / 1e6) + " million kilometers"; if (km < .095 * LY) return f(km / 1e9) + " billion kilometers";
  const ly = km / LY; return ly < 950 ? f(ly) + (sig(ly) === 1 ? " light-year" : " light-years") : ly < 9.5e5 ? f(ly) + " light-years" : ly < 9.5e8 ? f(ly / 1e6) + " million light-years" : f(ly / 1e9) + " billion light-years"; }
function draw5(){
  const [g, w, h] = fit($("c5")), o = O5[i5], y = h * .37, x0 = Math.max(52, w * .11), r = Math.min(34, w * .06), span = w - x0 - Math.max(78, w * .16), D = Math.pow(10, z5), PX = (km) => x0 + span * km / D; g.fillStyle = "#0B1B2B"; g.fillRect(0, 0, w, h);
  let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 80; i++) { const a = (rnd() - .5) * w * 2.4, b = (rnd() - .5) * h * 2.4, ph = (z5 * .8 + (i % 2) * .5) % 1, f = Math.pow(2.6, 1 - 2 * ph); g.globalAlpha = Math.sin(Math.PI * ph); disc(g, x0 + a * f, y + b * f, .6 + .5 * f, "#8FA6BB"); } g.globalAlpha = 1;   // the stars shrink toward Earth as the map zooms out
  // a ruler for the scale: it changes as the map zooms out
  const bar0 = Math.min(120, w * .3), val0 = bar0 / span * D, U = val0 < .095 * LY ? 1 : LY, val = val0 / U, pw = Math.pow(10, Math.floor(Math.log10(val))), nice = [5, 2, 1].find(m => m * pw <= val) * pw * U, bar = bar0 * nice / val0; line(g, 14, 22, 14 + bar, 22, "#E9F1F8", 2); line(g, 14, 16, 14, 28, "#E9F1F8", 2); line(g, 14 + bar, 16, 14 + bar, 28, "#E9F1F8", 2); text(g, far5(nice), 14, 46, {s:13, b:1});
  // every object sits at its true distance for this scale; near ones slide into Earth as the map zooms out
  line(g, x0, y, w, y, "#3D5469", 2, [3, 6]);
  O5.forEach((ob, i) => { const x = PX(ob.km); if (x > w + 60 || i === i5) return; const a = clamp((x - x0 - r) / 50, 0, 1); if (a <= 0) return; g.globalAlpha = a; icon5(g, ob, x, y, r * .7); if (x - x0 > 90) text(g, ob.sn, x, y + r + 24, {a:"center", s:13, c:PALE}); g.globalAlpha = 1; });
  const zooming = Math.abs(z5 - zt5) > .001, ox = PX(o.km); if (ox < w + 60) { icon5(g, o, ox, y, r); if (ox - x0 > 110) { text(g, o.n, clamp(ox, 70, w - 64), y + r + 30, {a:"center", b:1, s:15}); if (i5 === 5 && !zooming) text(g, w < 420 ? "placed by its light's trip" : "placed by how far its light traveled", w - 12, y + r + 48, {a:"right", s:12.5, c:PALE}); } }
  earth(g, x0, y, r * .8); text(g, "Earth", x0, y + r + 30, {a:"center", b:1, s:15});
  const a = ox - r - 16, b = x0 + r * .8 + 8, x = a + (b - a) * p5; if (p5 > 0) { line(g, a, y, x, y, "#FFE08A", 3); disc(g, x, y, 7, "#FFF3C4"); }
  text(g, zooming ? (zt5 < z5 ? "Zooming in to " : "Zooming out to ") + o.say : p5 === 0 ? "Its light is ready to leave" : p5 < 1 ? "The light is traveling. Time passing:" : "The light arrived. The trip took", w / 2, h * .62, {a:"center", s:15, c:PALE});
  if (p5 > 0) { const [n, u] = o.c, v = n * p5, s = n >= 100 ? Math.round(v).toLocaleString("en-US") : v.toFixed(1).replace(/\.0$/, ""); text(g, (p5 < 1 ? "" : i5 === 5 ? "more than " : "about ") + s + " " + u, w / 2, h * .62 + 34, {a:"center", s:w < 420 ? 22 : 26, b:1, c:"#FFE08A"}); }
  // all six, in order of distance: press one here or on the right
  const sy = h - 40, cw = (w - 16) / 6; text(g, w < 420 ? "Press one. In order, not to scale:" : "Press one. They are in order of distance, not to scale:", 12, h - 68, {s:13, c:PALE}); hot5 = [];
  O5.forEach((ob, i) => { const cx = 8 + cw * (i + .5); if (i === i5) { slab(g, cx - cw / 2 + 3, sy - 20, cw - 6, 56, 8, "#1D3A55"); g.strokeStyle = GOLD; g.lineWidth = 2; g.strokeRect(cx - cw / 2 + 3, sy - 20, cw - 6, 56); } if (w < 420) { icon5(g, ob, cx, sy - 7, 11); ob.sn.split(" ").forEach((s, k, a) => text(g, s, cx, sy + (a.length > 1 ? 15 : 22) + k * 13, {a:"center", s:s.length > 8 ? 9.5 : 10.5, b:i === i5})); } else { icon5(g, ob, cx, sy - 2, 12); text(g, ob.sn, cx, sy + 28, {a:"center", s:13, b:i === i5}); } hot5.push([cx - cw / 2, sy - 22, cw, 60]); });
}
function say5(){ const o = O5[i5], ok = p5 >= 1, n = got5.size; press("obj5", i5); put("d5", o.d); put("t5", ok ? o.t : live ? "Its light is on the way" : "Send its light to find out"); put("s5", ok ? o.s : `We see ${o.say} by the light that reaches us. When did that light leave?`);
  put("cnt5", !n ? "" : n < 3 ? `${n} of 3 objects done` : `${n} objects done. Is the table on your sheet full?`); put("send5", ok ? "Send it again" : "Send its light"); }
// picking an object zooms the map out (or in) to it, then sends its light
function pick5(i){ stop(); i5 = i; p5 = 0; zt5 = Z5(i); const z0 = z5, T = clamp(Math.abs(zt5 - z0) * .4, 0, 1.6); let q = T ? 0 : 1;
  run((dt) => { if (q < 1) { q = Math.min(1, q + dt / T); z5 = z0 + (zt5 - z0) * ease(q); draw5(); return; } z5 = zt5; p5 = Math.min(1, p5 + dt / 3); draw5(); if (p5 >= 1) { got5.add(i5); live = null; say5(); return false; } }); say5(); draw5(); }
$("obj5").innerHTML = O5.map((o, i) => `<button data-v="${i}">${o.n}</button>`).join("");
$("obj5").onclick = (e) => { const b = e.target.closest("button"); if (b) pick5(+b.dataset.v); };
$("send5").onclick = () => pick5(i5);
$("c5").onclick = (e) => { const b = $("c5").getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, i = hot5.findIndex(([a, c, d, f]) => x >= a && x < a + d && y >= c && y < c + f); if (i >= 0) pick5(i); };
$("c5").onmousemove = (e) => { const b = $("c5").getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; $("c5").style.cursor = hot5.some(([a, c, d, f]) => x >= a && x < a + d && y >= c && y < c + f) ? "pointer" : "default"; };

// ---------- tabs ----------
const tabs = [...document.querySelectorAll("[role=tab]")], DRAW = [draw1, draw2, draw3, draw4, draw5];
const SHOW = [() => { draw1(); say1(); }, () => { draw2(); say2(); name2(); }, () => { if (!done3) p3 = 0; draw3(); say3(); }, () => { if (z4 < 1) z4 = 0; if (c4 < 1) c4 = 0; show4(); }, () => { if (p5 < 1) p5 = 0; z5 = zt5; draw5(); say5(); }];
let tab = 0;
function show(i){ stop(); if (on1) pause1(); hush2(); tab = i; put("now", `Tab ${i + 1} of 5: ${tabs[i].querySelector(".t").textContent}`); tabs.forEach((t, j) => { t.setAttribute("aria-selected", i === j); t.tabIndex = i === j ? 0 : -1; $("p" + (j + 1)).hidden = i !== j; }); SHOW[i](); }
tabs.forEach((t, i) => { t.onclick = () => show(i); t.onkeydown = (e) => { const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (d) { const n = (i + d + tabs.length) % tabs.length; tabs[n].focus(); show(n); } }; });
addEventListener("resize", () => DRAW[tab]());
document.addEventListener("visibilitychange", () => { if (document.hidden) { if (on1) { pause1(); say1(); } if (tab === 1) { hush2(); draw2(); } } });
show(0);
