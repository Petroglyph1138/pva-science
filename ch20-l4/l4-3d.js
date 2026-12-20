// Ch20 L4 Tabs 3 and 4 in 3D (three.js). Drag to turn the view.
// The page's main script still runs its own math for every tab (times, sky brightness, readouts, status text);
// this file only replaces the flat pictures. If WebGL is missing, the flat pictures stay.
import * as THREE from "../lib/three-pva.min.js";

const $ = (id) => document.getElementById(id);
function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

// ---------- shared helpers ----------
function makeView(flat, aspect, hintText){
  const host = document.createElement("div"); host.className = "g3d"; flat.parentNode.insertBefore(host, flat);
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "three"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + ". Drag to turn the view.");
  host.appendChild(cv); flat.remove();          // the flat canvas keeps running off-screen for the text
  const labels = document.createElement("div"); labels.setAttribute("aria-hidden", "true"); host.appendChild(labels);
  const hint = document.createElement("p"); hint.className = "hint"; hint.textContent = hintText; host.after(hint);
  const view = {host, renderer, cv, labels, hint, aspect, dirty: true, onResize: null};
  const resize = () => { const W = host.clientWidth || 600, H = Math.round(W * aspect); renderer.setSize(W, H, false); cv.style.width = "100%"; cv.style.height = H + "px"; if (view.onResize) view.onResize(W, H); view.dirty = true; };
  new ResizeObserver(resize).observe(host); view.resize = resize; return view;
}
function label(view, text, cls){ const el = document.createElement("div"); el.className = "lab" + (cls ? " " + cls : ""); el.textContent = text; view.labels.appendChild(el); return el; }
const v3 = new THREE.Vector3();
function place(view, camera, el, p, dx, dy, align){ v3.copy(p).project(camera); const ok = v3.z > -1 && v3.z < 1;
  el.style.display = ok ? "" : "none"; if (!ok) return false; const x = (v3.x + 1) / 2 * view.cv.clientWidth + (dx || 0), y = (1 - v3.y) / 2 * view.cv.clientHeight + (dy || 0);
  el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(" + (align === "left" ? "0" : align === "right" ? "-100%" : "-50%") + ",-50%)"; return true; }
const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.15, "rgba(255,255,255,.9)"); r.addColorStop(.35, "rgba(255,255,255,.3)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
function earthTexture(){ const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#1F5FA8"; g.fillRect(0, 0, 512, 256); let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const x = R() * 512, y = 40 + R() * 176, r = 8 + R() * 26; g.fillStyle = R() < .6 ? "#3E7A3A" : "#8A7A4E"; g.beginPath(); g.ellipse(x, y, r * 1.4, r, R() * 3, 0, 7); g.fill(); }
  g.fillStyle = "#EEF4F8"; g.fillRect(0, 0, 512, 18); g.fillRect(0, 238, 512, 18);
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(R() * 512, R() * 256, 18 + R() * 40, 3 + R() * 5, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function starfield(radius, n, seed){ const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u); pos.set([k * Math.cos(a) * radius, u * radius, k * Math.sin(a) * radius], i * 3); const b = .3 + R() * .6; col.set([b * .9, b * .95, b], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({size: 1.5, sizeAttenuation: false, vertexColors: true, depthWrite: false})); }
// drag on the canvas: calls back with the change in pixels; a tap (no movement) is ignored
function dragger(cv, onMove){ let d = null;
  cv.addEventListener("pointerdown", e => { d = {x: e.clientX, y: e.clientY}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!d) return; onMove(e.clientX - d.x, e.clientY - d.y); d = {x: e.clientX, y: e.clientY}; });
  const end = () => { d = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end); }
const isOn = (id) => $(id).classList.contains("on");
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

// ======================================================================
// Tab 4: Around the Sun
// ======================================================================
function tab4(){
  const view = makeView($("c4"), 500 / 600, "Drag the picture to tilt and turn the view. Tap \u201cTop view\u201d to look straight down again.");
  const reset = document.createElement("button"); reset.className = "act"; reset.textContent = "Top view"; reset.style.marginTop = "8px"; view.hint.after(reset);
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const camera = new THREE.PerspectiveCamera(42, 600 / 500, 1, 10000);
  scene.add(starfield(3000, 1400, 5));
  scene.add(new THREE.AmbientLight("#8899BB", .25));
  const sunLight = new THREE.PointLight("#FFF2D6", 3.2, 0, 0); scene.add(sunLight);
  // the Sun
  const sun = new THREE.Mesh(new THREE.SphereGeometry(24, 48, 32), new THREE.MeshBasicMaterial({color: "#FFD66B"})); scene.add(sun);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FFC24A", transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending})); sunGlow.scale.setScalar(130); scene.add(sunGlow);
  // the orbit
  const R = 125, RC = 210, op = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; op.push(R * Math.cos(a), 0, R * Math.sin(a)); }
  const og = new THREE.BufferGeometry(); og.setAttribute("position", new THREE.Float32BufferAttribute(op, 3));
  const orbit = new THREE.Line(og, new THREE.LineDashedMaterial({color: "#9CC0B0", dashSize: 5, gapSize: 6, transparent: true, opacity: .5})); orbit.computeLineDistances(); scene.add(orbit);
  // Earth, tilted 23.4°, its North Pole leaning toward where the Sun is in June
  const earth = new THREE.Group(), tilt = 23.44 * Math.PI / 180;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(13, 48, 32), new THREE.MeshStandardMaterial({map: earthTexture(), roughness: .85}));
  const axisG = new THREE.Group(); axisG.add(globe);
  const axisLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -17, 0), new THREE.Vector3(0, 17, 0)]), new THREE.LineBasicMaterial({color: "#D9F2E6", transparent: true, opacity: .6}));
  axisG.add(axisLine); axisG.rotation.x = -tilt; earth.add(axisG); scene.add(earth);
  const arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 52, 0x6EC1E4, 13, 9); scene.add(arrow);
  // the constellations, far out on a ring: a small card for each (its real pattern, drawn by the page's miniFig)
  const SHORTKEY = (typeof CONKEY !== "undefined") ? CONKEY : {};
  const cards = CON.map(([name, ra]) => { const c = document.createElement("canvas"); c.width = 192; c.height = 168; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, transparent: true, depthWrite: false})); sp.scale.set(64, 56, 1);
    const a = -ra * 15 * Math.PI / 180; sp.position.set(RC * Math.cos(a), 0, RC * Math.sin(a)); scene.add(sp); return {name, ra, c, tex, sp, state: null}; });
  function paintCard(card, state){ if (card.state === state) return; card.state = state; const g = card.c.getContext("2d"); g.clearRect(0, 0, 192, 168);
    g.fillStyle = state === "lit" ? "rgba(110,193,228,.30)" : state === "hid" ? "rgba(255,214,107,.20)" : "rgba(255,255,255,.09)";
    g.beginPath(); g.roundRect(4, 4, 184, 160, 22); g.fill();
    miniFig(g, SHORTKEY[card.name], 96, 70, 96, state === "lit" ? 1 : .75, state === "lit" ? "rgba(110,193,228,.95)" : state === "hid" ? "rgba(255,214,107,.7)" : "rgba(156,192,176,.75)");
    g.font = "bold 28px " + F; g.textAlign = "center"; g.fillStyle = state === "lit" ? "#FFFFFF" : state === "hid" ? "rgba(255,214,107,.85)" : "#9CC0B0"; g.fillText(card.name, 96, 150);
    card.tex.needsUpdate = true; view.dirty = true; }
  const earthLab = label(view, "Earth"), nightLab = label(view, "night side"); nightLab.style.color = "#6EC1E4"; const sunLab = label(view, "Sun"); sunLab.style.color = "#5A3E00"; sunLab.style.textShadow = "none";

  // camera: orbit around the Sun. Starts straight above the North Pole, like the flat picture
  let yaw = 0, pitch = 89.9, yawT = 0, pitchT = 89.9;
  dragger(view.cv, (dx, dy) => { yawT -= dx * .4; pitchT = Math.max(8, Math.min(89.9, pitchT + dy * .3)); });
  reset.addEventListener("click", () => { yawT = Math.round(yawT / 360) * 360; pitchT = 89.9; });
  view.onResize = (W, H) => { camera.aspect = W / H; camera.updateProjectionMatrix(); };
  const hdiff = (a, b) => { const d = ((a - b) % 24 + 36) % 24 - 12; return Math.abs(d); };
  let lastDay = -1;
  function frame(){
    if (isOn("t4")) {
      const day = +$("s4").value;
      if (Math.abs(yawT - yaw) > .01 || Math.abs(pitchT - pitch) > .01) { yaw += (yawT - yaw) * .18; pitch += (pitchT - pitch) * .18; view.dirty = true; }
      if (day !== lastDay) { lastDay = day; view.dirty = true; }
      if (view.dirty) { view.dirty = false;
        const sunRA = ((day - 79) * 24 / 365.25 % 24 + 24) % 24, nightRA = (sunRA + 12) % 24, a = -nightRA * 15 * Math.PI / 180;
        earth.position.set(R * Math.cos(a), 0, R * Math.sin(a)); globe.rotation.y = day * .6;
        arrow.position.copy(earth.position).addScaledVector(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 13); arrow.setDirection(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
        cards.forEach(c => paintCard(c, hdiff(c.ra, nightRA) < 2.2 ? "lit" : hdiff(c.ra, sunRA) < 2.4 ? "hid" : ""));
        const D = 670, p = pitch * Math.PI / 180, y = yaw * Math.PI / 180;
        camera.position.set(D * Math.cos(p) * Math.sin(y), D * Math.sin(p), D * Math.cos(p) * Math.cos(y)); camera.up.set(0, 1, 0);
        if (pitch > 89) camera.up.set(-Math.sin(y), 0, -Math.cos(y));
        camera.lookAt(0, 0, 0);
        view.renderer.render(scene, camera);
        place(view, camera, earthLab, earth.position.clone().addScaledVector(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), -30));
        place(view, camera, nightLab, earth.position.clone().addScaledVector(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 44).addScaledVector(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), 30));
        place(view, camera, sunLab, new THREE.Vector3(0, 0, 0));
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__t4 = {set(yw, pt){ yaw = yawT = yw; pitch = pitchT = pt; view.dirty = true; }};
}

// ======================================================================
// Tab 3: Spin the Earth (standing on the school field, the sky all around)
// ======================================================================
function tab3(){
  const view = makeView($("c3"), 440 / 600, "Drag the picture to look around the sky. North and South turn you to face that way.");
  const scene = new THREE.Scene(), RS = 1000;
  const camera = new THREE.PerspectiveCamera(70, 600 / 440, 1, 5000);
  // alt/az to a point: x = east, y = up, -z = north
  const dirAA = (alt, az, r) => new THREE.Vector3(Math.cos(alt) * Math.sin(az) * r, Math.sin(alt) * r, -Math.cos(alt) * Math.cos(az) * r);
  const toAA = (ra, dec, lst) => altaz(ra, dec, lst);
  // ground: a dark field with a soft tree line, and compass points
  const ground = new THREE.Mesh(new THREE.SphereGeometry(RS * .9, 64, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: "#0E2416", side: THREE.BackSide}));
  scene.add(ground);
  const trees = (() => { const c = document.createElement("canvas"); c.width = 2048; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#0B1D12"; let s = 9; const Rn = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.beginPath(); g.moveTo(0, 64); for (let x = 0; x <= 2048; x += 8) g.lineTo(x, 64 - (10 + Rn() * 22 + (Rn() < .15 ? Rn() * 20 : 0))); g.lineTo(2048, 64); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const treeRing = new THREE.Mesh(new THREE.CylinderGeometry(RS * .89, RS * .89, 60, 96, 1, true), new THREE.MeshBasicMaterial({map: trees, transparent: true, side: THREE.BackSide, depthWrite: false}));
  treeRing.position.y = 26; scene.add(treeRing);
  const horizonLine = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length: 180}, (_, i) => dirAA(0, i / 180 * Math.PI * 2, RS * .895))), new THREE.LineBasicMaterial({color: "#9CC0B0", transparent: true, opacity: .55}));
  scene.add(horizonLine);
  const compass = [["N", 0], ["NE", 45], ["E", 90], ["SE", 135], ["S", 180], ["SW", 225], ["W", 270], ["NW", 315]].map(([t, a]) => ({el: label(view, t, "dir"), p: dirAA(-3 * D2R, a * D2R, RS * .85)}));
  // stars: decorative faint ones, then the constellations (bigger), as points that we move each time the clock changes
  const bgN = BGN.length + BGA.length, bgPos = new Float32Array(bgN * 3), bg = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(bgPos, 3)),
    new THREE.PointsMaterial({size: 1.6, sizeAttenuation: false, color: "#E6F0FF", transparent: true, depthWrite: false}));
  scene.add(bg);
  const KEYS_N = ["dip", "ldip", "cas"], KEYS_S = SEASONAL.map(k => k[0]), ALLK = [...KEYS_N, ...KEYS_S];
  const starNames = [...new Set(ALLK.flatMap(k => FIG[k].stars))];
  const sprites = starNames.map(n => { const mag = S[n][2], sp = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FFFFFF", sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    sp.scale.setScalar(.03 * Math.max(.45, 2.4 - mag * .5)); scene.add(sp); return {n, sp}; });
  const figLines = {}; ALLK.forEach(k => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(FIG[k].lines.length * 6), 3));
    const ln = new THREE.LineSegments(g, new THREE.LineBasicMaterial({color: "#6EC1E4", transparent: true, opacity: .75, depthWrite: false})); scene.add(ln); figLines[k] = ln; });
  const figLabs = {}; ALLK.forEach(k => { figLabs[k] = label(view, FIG[k].name); });
  const polLab = label(view, "Polaris"); polLab.style.color = "#FFD66B";
  const polRing = new THREE.Sprite(new THREE.SpriteMaterial({map: (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.strokeStyle = "#FFD66B"; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.stroke(); return new THREE.CanvasTexture(c); })(), sizeAttenuation: false, transparent: true, depthWrite: false}));
  polRing.scale.setScalar(.06); scene.add(polRing);
  // the Sun
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FFF3C4", sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); sun.scale.setScalar(.22); scene.add(sun);
  const sunLab = label(view, "Sun"); sunLab.style.color = "#5A3E00"; sunLab.style.textShadow = "none";
  // star trails
  const trailMat = new THREE.LineBasicMaterial({color: "#C8DCFF", transparent: true, opacity: .3, depthWrite: false}), trailMat2 = trailMat.clone(); trailMat2.opacity = .12;
  let trails = null, trails2 = null;

  // looking around: North/South buttons set where you face; dragging turns your head
  let yaw = 0, pitch = 30, yawT = 0, pitchT = 30;
  const faceFor = (v) => v === "s" ? [180, 32] : [0, 30];
  document.querySelectorAll("#look3 button").forEach(b => b.addEventListener("click", () => { const [y, p] = faceFor(b.dataset.v); let d = ((y - yawT) % 360 + 540) % 360 - 180; yawT += d; pitchT = p; view.dirty = true; }));
  dragger(view.cv, (dx, dy) => { yawT -= dx * .25; pitchT = Math.max(-5, Math.min(85, pitchT + dy * .2)); });
  view.onResize = (W, H) => { camera.aspect = W / H; camera.updateProjectionMatrix(); };
  let key = "";
  function frame(){
    if (isOn("t3")) {
      if (Math.abs(yawT - yaw) > .01 || Math.abs(pitchT - pitch) > .01) { yaw += (yawT - yaw) * .15; pitch += (pitchT - pitch) * .15; view.dirty = true; }
      const mins = Math.round(+$("s3").value), day = +month3(), trOn = $("tr3").checked, south = look3() === "s", k2 = mins + "|" + day + "|" + trOn + "|" + south;
      if (k2 !== key) { key = k2; view.dirty = true; }
      if (view.dirty) { view.dirty = false; draw(mins, day, trOn, south); }
    }
    requestAnimationFrame(frame);
  }
  function draw(mins, day, trOn, south){
    const lst = lstAt(day, mins / 60), lst0 = lstAt(day, 0);
    const [sra, sdec] = sunRaDec(day, mins / 60), [salt, saz] = altaz(sra, sdec, lst), sAltD = salt / D2R;
    const dark = Math.min(1, Math.max(0, (-sAltD) / 12)), sv = Math.max(0, dark * 1.15 - .15);
    const top = mix([118, 172, 222], [11, 27, 43], dark); scene.background = new THREE.Color("rgb(" + top + ")");
    // faint stars
    let i = 0; [...BGN, ...BGA].forEach(([ra, dec]) => { const [al, az] = altaz(ra, dec, lst); const p = dirAA(al, az, RS); bgPos.set([p.x, p.y, p.z], i * 3); i++; });
    bg.geometry.attributes.position.needsUpdate = true; bg.material.opacity = .55 * sv;
    const pos = {}; starNames.forEach(n => { const [al, az] = altaz(S[n][0], S[n][1], lst); pos[n] = dirAA(al, az, RS * .99); });
    sprites.forEach(({n, sp}) => { sp.position.copy(pos[n]); sp.material.opacity = Math.max(.08, sv); });
    const keys = south ? KEYS_S : KEYS_N;
    ALLK.forEach(k => { const ln = figLines[k], arr = ln.geometry.attributes.position.array; FIG[k].lines.forEach(([a, b], j) => { arr.set([pos[a].x, pos[a].y, pos[a].z, pos[b].x, pos[b].y, pos[b].z], j * 6); });
      ln.geometry.attributes.position.needsUpdate = true; ln.geometry.computeBoundingSphere();
      ln.material.opacity = sv > .06 ? .75 * sv : .35; ln.material.color.set(sv > .06 ? "#6EC1E4" : "#FFFFFF"); });
    polRing.position.copy(pos.Polaris);
    // the Sun
    sun.visible = salt > -2 * D2R; sun.position.copy(dirAA(salt, saz, RS * .98));
    // trails: where each star has been since 6 pm
    if (trails) { scene.remove(trails); trails.geometry.dispose(); trails = null; } if (trails2) { scene.remove(trails2); trails2.geometry.dispose(); trails2 = null; }
    if (trOn && mins > 2 && sv > .05) { const n = Math.max(2, Math.ceil(mins / 10)), seg = (list, out) => list.forEach(([ra, dec]) => { let prev = null;
        for (let j = 0; j <= n; j++) { const L = lst0 + (lst - lst0) * j / n, [al, az] = altaz(ra, dec, L), p = dirAA(al, az, RS * .985); if (prev && al > -.02) out.push(prev.x, prev.y, prev.z, p.x, p.y, p.z); prev = al > -.02 ? p : null; } });
      const a = [], b = []; seg(starNames.map(nm => [S[nm][0], S[nm][1]]), a); seg([...BGN, ...BGA], b);
      trails = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(a, 3)), trailMat); trailMat.opacity = .4 * sv; scene.add(trails);
      trails2 = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(b, 3)), trailMat2); trailMat2.opacity = .14 * sv; scene.add(trails2); }
    // ground brightens a little in daylight
    ground.material.color.set("rgb(" + mix([46, 82, 52], [14, 36, 22], dark) + ")");
    // camera
    const y = yaw * D2R, p = pitch * D2R; camera.position.set(0, 0, 0); camera.up.set(0, 1, 0);
    camera.lookAt(Math.cos(p) * Math.sin(y), Math.sin(p), -Math.cos(p) * Math.cos(y));
    view.renderer.render(scene, camera);
    // labels
    compass.forEach(c => place(view, camera, c.el, c.p));
    ALLK.forEach(k => { const el = figLabs[k], f = FIG[k], ps = f.stars.map(n => pos[n]), up = ps.some(q => q.y > 0);
      if (!up) { el.style.display = "none"; return; } const top = ps.reduce((m, q) => q.y > m.y ? q : m, ps[0]), c = ps.reduce((m, q) => m.add(q), new THREE.Vector3()).multiplyScalar(1 / ps.length);
      el.textContent = f.name + (sv > .06 ? "" : " (hidden by daylight)"); place(view, camera, el, new THREE.Vector3(c.x, top.y, c.z), 0, -18); });
    place(view, camera, polLab, pos.Polaris, -16, 0, "right");
    if (sun.visible) place(view, camera, sunLab, sun.position, 0, 30); else sunLab.style.display = "none";
  }
  requestAnimationFrame(frame);
  window.__t3 = {set(yw, pt){ yaw = yawT = yw; pitch = pitchT = pt; view.dirty = true; }};
}

// ======================================================================
// Tab 2: Find north (standing on the field on an April evening, looking north)
// ======================================================================
function tab2(){
  const view = makeView($("c2"), 480 / 600, ""); view.hint.remove();     // the page already has the hint and the "Face north again" button
  const scene = new THREE.Scene(), RS = 1000; scene.background = new THREE.Color("#0B1B2B");
  const camera = new THREE.PerspectiveCamera(82, 600 / 480, 1, 5000);
  const dirAA = (alt, az, r) => new THREE.Vector3(Math.cos(alt) * Math.sin(az) * r, Math.sin(alt) * r, -Math.cos(alt) * Math.cos(az) * r);
  const P = (ra, dec, r) => { const [al, az] = altaz(ra, dec, LST2); return dirAA(al, az, r || RS * .99); };
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(RS * .9, 64, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: "#0E2416", side: THREE.BackSide})));
  const trees = (() => { const c = document.createElement("canvas"); c.width = 2048; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#0B1D12"; let sd = 9; const Rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    g.beginPath(); g.moveTo(0, 64); for (let x = 0; x <= 2048; x += 8) g.lineTo(x, 64 - (10 + Rn() * 22 + (Rn() < .15 ? Rn() * 20 : 0))); g.lineTo(2048, 64); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const tr = new THREE.Mesh(new THREE.CylinderGeometry(RS * .89, RS * .89, 60, 96, 1, true), new THREE.MeshBasicMaterial({map: trees, transparent: true, side: THREE.BackSide, depthWrite: false})); tr.position.y = 26; scene.add(tr);
  scene.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({length: 180}, (_, i) => dirAA(0, i / 180 * Math.PI * 2, RS * .895))), new THREE.LineBasicMaterial({color: "#9CC0B0", transparent: true, opacity: .55})));
  const compass = [["N", 0], ["NE", 45], ["E", 90], ["SE", 135], ["S", 180], ["SW", 225], ["W", 270], ["NW", 315]].map(([t, a]) => ({el: label(view, t, "dir"), p: dirAA(-3 * D2R, a * D2R, RS * .85)}));
  // faint stars, then the three northern patterns
  const bgPts = []; BGN.forEach(([ra, dec]) => { const p = P(ra, dec); if (p.y > 0) bgPts.push(p); });
  scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(bgPts), new THREE.PointsMaterial({size: 1.6, sizeAttenuation: false, color: "#E6F0FF", transparent: true, opacity: .45, depthWrite: false})));
  const KEYS = ["dip", "ldip", "cas"], names = [...new Set(KEYS.flatMap(k => FIG[k].stars))], pos = {};
  names.forEach(n => { pos[n] = P(S[n][0], S[n][1]); const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FFFFFF", sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    sp.scale.setScalar(.03 * Math.max(.45, 2.4 - S[n][2] * .5)); sp.position.copy(pos[n]); scene.add(sp); });
  KEYS.forEach(k => { const a = []; FIG[k].lines.forEach(([x, y]) => a.push(pos[x], pos[y])); scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(a), new THREE.LineBasicMaterial({color: "#6EC1E4", transparent: true, opacity: .75}))); });
  const figLabs = KEYS.map(k => { const ps = FIG[k].stars.map(n => pos[n]), top = ps.reduce((m, q) => q.y > m.y ? q : m, ps[0]), c = ps.reduce((m, q) => m.add(q), new THREE.Vector3()).multiplyScalar(1 / ps.length);
    return {el: label(view, FIG[k].name), p: new THREE.Vector3(c.x, top.y, c.z)}; });
  // the pointer line, its gap dots, and Polaris
  const beads = Array.from({length: 70}, () => { const b = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FF8C42", sizeAttenuation: false, transparent: true, depthWrite: false})); b.scale.setScalar(.016); scene.add(b); return b; });
  const lineMat = new THREE.LineDashedMaterial({color: "#FF8C42", dashSize: 14, gapSize: 10, linewidth: 2}); let line = null;
  const dots = Array.from({length: 6}, (_, g) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FF8C42", sizeAttenuation: false, depthWrite: false})); m.scale.setScalar(.035); scene.add(m); return {m, el: label(view, String(g + 1))}; });
  dots.forEach(d => { d.el.style.color = "#FF8C42"; });
  const mLab = label(view, "Merak"), dLab = label(view, "Dubhe"); [mLab, dLab].forEach(e => e.style.color = "#FF8C42");
  const ringTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.strokeStyle = "#FFD66B"; g.lineWidth = 4; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.stroke(); return new THREE.CanvasTexture(c); })();
  const polRing = new THREE.Sprite(new THREE.SpriteMaterial({map: ringTex, sizeAttenuation: false, transparent: true, depthWrite: false})); polRing.scale.setScalar(.06); polRing.position.copy(pos.Polaris); scene.add(polRing);
  const polLab = label(view, "Polaris"); polLab.style.color = "#FFD66B";
  const down = new THREE.Group(); (() => { const m = new THREE.MeshBasicMaterial({color: "#FFD66B"}); const a = pos.Polaris.clone(), b = dirAA(1.5 * D2R, 0, RS * .97);
    const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5); const sh = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, len - 40, 8), m); sh.position.copy(mid); sh.lookAt(b); sh.rotateX(Math.PI / 2); down.add(sh);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(12, 30, 16), m); hd.position.copy(b.clone().lerp(a, 15 / len)); hd.lookAt(a); hd.rotateX(-Math.PI / 2); down.add(hd); })(); scene.add(down);
  const msg = label(view, "Face Polaris: you face north. East is on your right, west on your left."); msg.style.cssText += ";color:#FFD66B;font-size:15px;white-space:normal;width:90%;text-align:center";
  dragger(view.cv, (dx, dy) => { const k = 600 / Math.max(300, view.cv.clientWidth); look2.azT = Math.max(-170, Math.min(170, look2.azT - dx * k * .18)); look2.altT = Math.max(-35, Math.min(45, look2.altT + dy * k * .18)); });
  view.onResize = (W, H) => { camera.aspect = W / H; camera.updateProjectionMatrix(); };
  let lastU = -1, lastA = 1e9, lastB = 1e9;
  function frame(){
    if (isOn("t2")) {
      const u = +$("s2").value / 100;
      if (u !== lastU || Math.abs(look2.az - lastA) > .01 || Math.abs(look2.alt - lastB) > .01 || view.dirty) { view.dirty = false; lastU = u; lastA = look2.az; lastB = look2.alt;
        const gaps = u * (GAP[1] / GAP[0]), m = [S.Merak[0], S.Merak[1]], d = [S.Dubhe[0], S.Dubhe[1]], tot = 1 + gaps, pts = [];
        for (let i = 0; i <= 60; i++) { const [ra, dec] = slerpPt(m, d, tot * i / 60); pts.push(P(ra, dec, RS * .985)); }
        if (line) { scene.remove(line); line.geometry.dispose(); } line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat); line.computeLineDistances(); scene.add(line);
        // a thick dotted trail along the line so it reads clearly
        beads.forEach((b, i) => { const f = i / (beads.length - 1), on = f <= 1; const [ra, dec] = slerpPt(m, d, tot * f); b.position.copy(P(ra, dec, RS * .984)); });
        const y = look2.az * D2R, pt = LAT - 2 * D2R + look2.alt * D2R; camera.position.set(0, 0, 0); camera.lookAt(Math.cos(pt) * Math.sin(y), Math.sin(pt), -Math.cos(pt) * Math.cos(y));
        dots.forEach((dt, g) => { const on = g + 1 <= Math.floor(gaps + 1e-6); dt.m.visible = on; if (!on) { dt.el.style.display = "none"; return; } const [ra, dec] = slerpPt(m, d, 2 + g); dt.m.position.copy(P(ra, dec, RS * .98)); place(view, camera, dt.el, dt.m.position, 14, 0, "left"); });
        const done = u > .97; polRing.material.opacity = done ? 1 : .55; down.visible = done;
        view.renderer.render(scene, camera);
        compass.forEach(c => place(view, camera, c.el, c.p)); figLabs.forEach(f => place(view, camera, f.el, f.p, 0, -18));
        place(view, camera, mLab, pos.Merak, -12, -10, "right"); place(view, camera, dLab, pos.Dubhe, 12, 14, "left"); place(view, camera, polLab, pos.Polaris, 18, 0, "left");
        msg.style.display = done ? "" : "none"; msg.style.transform = "translate(" + (view.cv.clientWidth / 2) + "px," + (view.cv.clientHeight * .78) + "px) translate(-50%,-50%)";
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (webglOK()) { tab4(); tab3(); tab2(); }
