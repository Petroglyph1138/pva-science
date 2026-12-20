// Ch20 L5 Tabs 3 and 4 in 3D (three.js): a cut-away Sun you can drag to turn.
// The page's main script still runs the text, the Play button and the slider for each tab; this file only
// replaces the flat pictures. If WebGL is missing, the flat pictures stay.
import * as THREE from "../lib/three-pva.min.js";

const $ = (id) => document.getElementById(id);
const isOn = (id) => $(id).classList.contains("on");
const v3 = new THREE.Vector3();
// Layer edges as fractions of the Sun's radius (same as the flat model)
const RC = .25, RR = .7, RA = 1.3;

function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

function makeView(flat, aspect, hintText){
  const host = document.createElement("div"); host.className = "g3d"; flat.parentNode.insertBefore(host, flat);
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "three"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + ". Drag to turn the Sun.");
  host.appendChild(cv); flat.remove();
  const labels = document.createElement("div"); labels.setAttribute("aria-hidden", "true"); host.appendChild(labels);
  const lines = document.createElementNS("http://www.w3.org/2000/svg", "svg"); lines.setAttribute("aria-hidden", "true"); lines.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible"; host.insertBefore(lines, labels);
  const hint = document.createElement("p"); hint.className = "hint"; hint.textContent = hintText; host.after(hint);
  const view = {host, renderer, cv, labels, lines, hint, dirty: true, onResize: null};
  const resize = () => { const W = host.clientWidth || 600, H = Math.round(W * aspect); renderer.setSize(W, H, false); cv.style.width = "100%"; cv.style.height = H + "px"; if (view.onResize) view.onResize(W, H); view.dirty = true; };
  new ResizeObserver(resize).observe(host); return view;
}
function label(view, text, color, size){ const el = document.createElement("div"); el.className = "lab"; el.textContent = text; if (color) el.style.color = color; if (size) el.style.fontSize = size + "px"; view.labels.appendChild(el); return el; }
function screen(view, camera, p){ v3.copy(p).project(camera); return [(v3.x + 1) / 2 * view.cv.clientWidth, (1 - v3.y) / 2 * view.cv.clientHeight, v3.z > -1 && v3.z < 1]; }
function put(el, x, y, align){ el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(" + (align === "left" ? "0" : align === "right" ? "-100%" : "-50%") + ",-50%)"; }
function dragger(cv, onMove){ let d = null;
  cv.addEventListener("pointerdown", e => { d = {x: e.clientX, y: e.clientY}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!d) return; onMove(e.clientX - d.x, e.clientY - d.y); d = {x: e.clientX, y: e.clientY}; });
  const end = () => { d = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end); }
const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.2, "rgba(255,255,255,.75)"); r.addColorStop(.45, "rgba(255,255,255,.22)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
function starfield(radius, n, seed){ const pos = new Float32Array(n * 3); let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u); pos.set([k * Math.cos(a) * radius, u * radius, k * Math.sin(a) * radius], i * 3); }
  return new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({size: 1.4, sizeAttenuation: false, color: "#D8E4F4", transparent: true, opacity: .7, depthWrite: false})); }

// ---------- the Sun's surface: a grainy (granulation) texture, darker toward the edge like the real Sun ----------
const surfaceTex = (() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d");
  g.fillStyle = "#FF9A3C"; g.fillRect(0, 0, 1024, 512); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { const x = R() * 1024, y = R() * 512, r = 2 + R() * 5, l = R(); g.fillStyle = l < .5 ? "rgba(255,214,120," + (.25 + R() * .35) + ")" : "rgba(170,60,10," + (.12 + R() * .2) + ")"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  for (let i = 0; i < 12; i++) { const x = R() * 1024, y = 160 + R() * 190; g.fillStyle = "rgba(90,25,0,.55)"; g.beginPath(); g.arc(x, y, 3 + R() * 5, 0, 7); g.fill(); }   // a few sunspots
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t; })();
const surfaceMat = new THREE.ShaderMaterial({uniforms: {map: {value: surfaceTex}},
  vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform sampler2D map; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float mu = clamp(dot(vN, vV), 0.0, 1.0); vec3 c = texture2D(map, vUv).rgb; c *= 0.45 + 0.55 * pow(mu, 0.45); gl_FragColor = vec4(c, 1.0); }"});

// ---------- the cut faces: rings for the layers, drawn on a quarter disk ----------
// colors match the flat model: core, radiative zone, convective zone, atmosphere
const LCOL = ["#FFF1A8", "#FFC15A", "#FF8C42", "rgba(255,150,80,.35)"];
function faceCanvas(sel, loops){ const N = 512, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), K = N / RA;
  // the quarter disk is centered at the bottom-left corner (that is where the Sun's center is)
  const ring = (r0, r1, col) => { g.fillStyle = col; g.beginPath(); g.arc(0, N, r1 * K, -Math.PI / 2, 0); g.lineTo(r0 * K, N); g.arc(0, N, r0 * K, 0, -Math.PI / 2, true); g.closePath(); g.fill(); };
  ring(1, RA, LCOL[3]); ring(RR, 1, LCOL[2]); ring(RC, RR, LCOL[1]); ring(0, RC, LCOL[0]);
  // soft shading so the layers read as depth
  const sh = g.createRadialGradient(0, N, 0, 0, N, K); sh.addColorStop(0, "rgba(255,255,255,.25)"); sh.addColorStop(1, "rgba(120,30,0,.18)"); g.fillStyle = sh; g.beginPath(); g.moveTo(0, N); g.arc(0, N, K, -Math.PI / 2, 0); g.closePath(); g.fill();
  if (loops) { g.strokeStyle = "rgba(120,40,0,.55)"; g.lineWidth = 3;     // convection loops in the convective zone
    for (let j = 0; j < 4; j++) { const a = -Math.PI / 2 + (j + .5) * Math.PI / 8, rm = (RR + 1) / 2 * K; g.save(); g.translate(Math.cos(a) * rm, N + Math.sin(a) * rm); g.rotate(a); g.beginPath(); g.ellipse(0, 0, .12 * K, .05 * K, 0, 0, 7); g.stroke();
      g.fillStyle = "rgba(120,40,0,.7)"; g.beginPath(); g.moveTo(0, -.05 * K - 6); g.lineTo(9, -.05 * K); g.lineTo(0, -.05 * K + 6); g.fill(); g.restore(); } }
  if (sel !== undefined && sel !== null) { const r0 = [0, RC, RR, 1][sel], r1 = [RC, RR, 1, RA][sel]; g.strokeStyle = "#FFFFFF"; g.lineWidth = 6; g.setLineDash([16, 12]);
    g.beginPath(); g.arc(0, N, r1 * K - 3, -Math.PI / 2, 0); g.stroke(); if (r0 > 0) { g.beginPath(); g.arc(0, N, r0 * K + 3, -Math.PI / 2, 0); g.stroke(); } }
  return c; }

// Build the Sun with one eighth cut away (the top-front-right corner), so the inside shows on three flat faces
function buildSun(scene, R, sel, loops){
  const group = new THREE.Group(); scene.add(group);
  const lower = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), surfaceMat);
  const upper = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48, Math.PI, Math.PI * 1.5, 0, Math.PI / 2), surfaceMat);
  group.add(lower, upper);
  // atmosphere: a faint shell with the same cut, plus a soft glow
  const atm = new THREE.MeshBasicMaterial({color: "#FF7A2A", transparent: true, opacity: .05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending});
  group.add(new THREE.Mesh(new THREE.SphereGeometry(R * RA, 64, 32, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), atm), new THREE.Mesh(new THREE.SphereGeometry(R * RA, 64, 32, Math.PI, Math.PI * 1.5, 0, Math.PI / 2), atm));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FFA050", transparent: true, opacity: .38, depthWrite: false, blending: THREE.AdditiveBlending})); glow.scale.setScalar(R * 3.6); glow.renderOrder = -2; group.add(glow);
  // three cut faces (planes x = 0, y = 0, z = 0 inside the missing corner), all with the same ring picture
  const cnv = faceCanvas(sel, loops), tex = new THREE.CanvasTexture(cnv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const fm = new THREE.MeshBasicMaterial({map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: true}), S = R * RA;
  const face = (rotate) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(S, S), fm); m.geometry.translate(S / 2, S / 2, 0); rotate(m); group.add(m); return m; };
  face(m => {});                                         // z = 0 plane: x right, y up
  face(m => { m.rotation.y = -Math.PI / 2; });           // x = 0 plane: z right, y up
  face(m => { m.rotation.x = Math.PI / 2; });   // y = 0 plane (the floor of the notch)
  return {group, setSel(s){ const c = faceCanvas(s, loops); tex.image = c; tex.needsUpdate = true; }};
}
function orbitCamera(camera, yaw, pitch, dist, target){ const y = yaw * Math.PI / 180, p = pitch * Math.PI / 180;
  camera.position.set(target.x + dist * Math.cos(p) * Math.sin(y), target.y + dist * Math.sin(p), target.z + dist * Math.cos(p) * Math.cos(y)); camera.lookAt(target); }

// ======================================================================
// Tab 3: Inside the Sun
// ======================================================================
function tab3(){
  const view = makeView($("c3"), 460 / 600, "Drag the Sun to turn it. Tap a layer name to light it up.");
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B"); scene.add(starfield(4000, 1200, 21));
  const camera = new THREE.PerspectiveCamera(36, 600 / 460, 1, 20000), R = 100;
  let sel = +document.querySelector("#k3 [aria-pressed=true]").dataset.v;
  const sun = buildSun(scene, R, sel, true);
  // Earth to the same scale: about 109 Earths fit across the Sun
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R / 109, 16, 12), new THREE.MeshBasicMaterial({color: "#6EC1E4"})); earth.position.set(-R * 2.1, -R * 1.45, 0); scene.add(earth);
  const eLab = label(view, "\u2190 Earth, to the same scale (about 109 Earths fit across the Sun)", "#9CC0B0", 12); eLab.style.whiteSpace = "normal"; eLab.style.width = "190px";
  // Colin 2026-12-20: a blue dotted circle around the tiny Earth so scholars can find it
  const eRing = label(view, "", null, null); eRing.style.cssText += ";width:22px;height:22px;border:2px dotted #6EC1E4;border-radius:50%;box-sizing:border-box";
  const NAMES = ["1  Core", "2  Radiative zone", "3  Convective zone", "4  Atmosphere"], mids = [RC * .55, (RC + RR) / 2, (RR + 1) / 2, (1 + RA) / 2];
  const labs = NAMES.map(n => label(view, n));
  labs.forEach((el, i) => { el.style.pointerEvents = "auto"; el.style.cursor = "pointer"; el.addEventListener("click", () => document.querySelector('#k3 [data-v="' + i + '"]').click()); });
  document.querySelectorAll("#k3 button").forEach(b => b.addEventListener("click", () => { sel = +b.dataset.v; sun.setSel(sel); view.dirty = true; }));
  let yaw = 38, pitch = 24, yawT = 38, pitchT = 24;
  dragger(view.cv, (dx, dy) => { yawT -= dx * .4; pitchT = Math.max(-60, Math.min(80, pitchT + dy * .3)); });
  view.onResize = (W, H) => { camera.aspect = W / H; camera.updateProjectionMatrix(); };
  function frame(){
    if (isOn("t3")) {
      if (Math.abs(yawT - yaw) > .01 || Math.abs(pitchT - pitch) > .01) { yaw += (yawT - yaw) * .18; pitch += (pitchT - pitch) * .18; view.dirty = true; }
      if (view.dirty) { view.dirty = false;
        orbitCamera(camera, yaw, pitch, R * 6.2, new THREE.Vector3(R * .35, 0, 0)); camera.updateMatrixWorld();
        // keep Earth in the lower-left corner, at the same distance from us as the Sun's center, so their sizes compare fairly
        const zc = new THREE.Vector3(0, 0, 0).project(camera).z; earth.position.set(-.8, -.78, zc).unproject(camera);
        view.renderer.render(scene, camera);
        // each label sits to the right, with a line to its layer on the cut face (along the diagonal of the z = 0 face)
        const W = view.cv.clientWidth, H = view.cv.clientHeight; let svg = "";
        labs.forEach((el, i) => { const r = mids[i] * R, a = Math.PI / 4, p = new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), 1);
          const [x, y] = screen(view, camera, p), on = i === sel, lx = Math.min(W * .7, W - el.offsetWidth - 8), ly = H * (.2 + i * .13);
          el.style.color = on ? "#FFFFFF" : "#9CC0B0"; el.style.fontSize = (on ? 16 : 14) + "px"; put(el, lx, ly, "left");
          svg += '<line x1="' + x.toFixed(1) + '" y1="' + y.toFixed(1) + '" x2="' + (lx - 6).toFixed(1) + '" y2="' + ly.toFixed(1) + '" stroke="' + (on ? "#FFFFFF" : "rgba(217,242,230,.5)") + '" stroke-width="' + (on ? 2 : 1) + '"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4" fill="' + (on ? "#FFFFFF" : "rgba(217,242,230,.7)") + '"/>'; });
        view.lines.innerHTML = svg;
        const [ex, ey, ok] = screen(view, camera, earth.position); eLab.style.display = eRing.style.display = ok ? "" : "none"; put(eRing, ex, ey); put(eLab, ex + 16, ey, "left");
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__l5t3 = {set(a, b){ yaw = yawT = a; pitch = pitchT = b; view.dirty = true; }};
}

// ======================================================================
// Tab 4: Energy's long trip
// ======================================================================
function tab4(){
  const view = makeView($("c4"), 460 / 600, "Drag the Sun to turn it. Press Play, or move the slider, to follow the energy.");
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B"); scene.add(starfield(4000, 1200, 41));
  const camera = new THREE.PerspectiveCamera(34, 600 / 460, 1, 20000), R = 100;
  buildSun(scene, R, null, true);
  // the energy's path lies on the front cut face (z = 0), using the flat model's own path: pathAt() from the page
  // folded into the cut corner (x and y kept positive) so the whole trip shows on the open face
  const toWorld = (px, py) => new THREE.Vector3(Math.abs(px - C4.x) / C4.R * R, Math.abs(py - C4.y) / C4.R * R, .6);
  const EARTH = new THREE.Vector3(R * 2.3, R * 1.15, R * .3);
  function pathPoint(u){ const [px, py, stage] = pathAt(u);
    if (stage < 3) return [toWorld(px, py), stage];
    const f = (u - .85) / .15, s = toWorld(...pathAt(.8499).slice(0, 2)).normalize().multiplyScalar(R * RA); return [s.clone().lerp(EARTH, Math.max(0, f)), 3]; }
  const NS = 400, trailPos = new Float32Array((NS + 1) * 3), trail = new THREE.Line(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(trailPos, 3)),
    new THREE.LineBasicMaterial({color: "#FFFFFF", transparent: true, opacity: .9, depthTest: false}));
  trail.renderOrder = 5; scene.add(trail);
  const packet = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FFFFFF", sizeAttenuation: false, depthTest: false, transparent: true, blending: THREE.AdditiveBlending})); packet.scale.setScalar(.07); packet.renderOrder = 6; scene.add(packet);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R * .09, 32, 16), new THREE.MeshBasicMaterial({color: "#6EC1E4"})); earth.position.copy(EARTH); scene.add(earth);
  const eLab = label(view, "Earth (not to scale)", "#6EC1E4", 13);
  const zl = [label(view, "core", "#7A4A00", 13), label(view, "radiative zone", "#7A4A00", 13), label(view, "convective zone", "#5A1E00", 12)];
  zl.forEach(el => { el.style.textShadow = "none"; });
  let yaw = 32, pitch = 22, yawT = 32, pitchT = 22, lastU = -1;
  dragger(view.cv, (dx, dy) => { yawT -= dx * .4; pitchT = Math.max(-60, Math.min(80, pitchT + dy * .3)); });
  view.onResize = (W, H) => { camera.aspect = W / H; camera.updateProjectionMatrix(); };
  function frame(t){
    if (isOn("t4")) {
      const u = +$("s4").value / 1000;
      if (Math.abs(yawT - yaw) > .01 || Math.abs(pitchT - pitch) > .01) { yaw += (yawT - yaw) * .18; pitch += (pitchT - pitch) * .18; view.dirty = true; }
      if (u !== lastU) { lastU = u; view.dirty = true; }
      const [pp, stage] = pathPoint(u); if (stage === 0) view.dirty = true;     // the core pulses while fusion is going on
      if (view.dirty) { view.dirty = false;
        const n = Math.ceil(u * NS); for (let i = 0; i <= NS; i++) { const q = pathPoint(Math.min(i, n) / NS)[0]; trailPos.set([q.x, q.y, q.z], i * 3); }
        trail.geometry.attributes.position.needsUpdate = true; trail.geometry.computeBoundingSphere();
        packet.position.copy(pp); packet.scale.setScalar(stage === 0 ? .07 + .04 * (Math.sin(t / 120) + 1) / 2 : .06);
        orbitCamera(camera, yaw, pitch, R * 6.0, new THREE.Vector3(R * .9, R * .35, 0)); view.renderer.render(scene, camera);
        const [ex, ey, ok] = screen(view, camera, EARTH); eLab.style.display = ok ? "" : "none"; put(eLab, Math.min(ex, view.cv.clientWidth - eLab.offsetWidth / 2 - 6), ey + 24);
        [[.12, 1.2], [.5, 1.25], [.86, 1.3]].forEach(([r, a], i) => { const [x, y] = screen(view, camera, new THREE.Vector3(r * R * Math.cos(a), r * R * Math.sin(a), 1)); put(zl[i], x, y); });
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__l5t4 = {set(a, b){ yaw = yawT = a; pitch = pitchT = b; view.dirty = true; }};
}


// ---------- Tab 2: a star on its own. Three small 3D windows side by side; drag any of them to turn all three. ----------
function tab2(){
  const view = makeView($("c2"), 440 / 600, "Drag to turn the three views. The slider zooms out from the binary star.");
  const {renderer, cv} = view; renderer.setScissorTest(true); renderer.autoClear = false;
  const ball = (scene, r, col, glowK) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({color: col}));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: col, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); g.add(sp, m); g.userData = {m, sp, k: glowK || 4.5}; g.setR = (rr) => { m.scale.setScalar(rr); sp.scale.setScalar(rr * g.userData.k); }; g.setR(r); scene.add(g); return g; };
  const mk = () => { const sc = new THREE.Scene(); const st = starfield(1500, 300, 7 + Math.floor(Math.random() * 1000)); st.material.opacity = .45; sc.add(st); return sc; };
  // 1: the Sun on its own; its nearest neighbor is far away
  const s1 = mk(), sun = ball(s1, 8, "#FFE48A");
  const dpts = [new THREE.Vector3(0, -14, 0), new THREE.Vector3(0, -120, 0)];
  const dline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(dpts), new THREE.LineDashedMaterial({color: "#9CC0B0", dashSize: 4, gapSize: 5, transparent: true, opacity: .6})); dline.computeLineDistances(); s1.add(dline);
  const next = ball(s1, 1.6, "#FFF4C8", 5); next.position.set(0, -126, 0);
  // 2: a cluster: many stars close together, born from the same cloud
  const s2 = mk(); let sd = 31; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const COLS = ["#6EC1E4", "#FFF4C8", "#FFD9A0"];
  for (let i = 0; i < 70; i++) { const u = R() * 2 - 1, a = R() * 6.28, k = Math.sqrt(1 - u * u), d = Math.pow(R(), .7) * 70; const c = R() < .2 ? COLS[0] : R() < .5 ? COLS[1] : COLS[2];
    ball(s2, .7 + R() * 1.9, c, 4).position.set(Math.cos(a) * k * d, u * d * .85, Math.sin(a) * k * d); }
  // 3: a binary star: two stars orbiting each other around their shared center
  const s3 = mk(), A = ball(s3, 9, "#FFF4C8"), B = ball(s3, 6.75, "#E8553A", 4);
  const ringGeo = () => { const pts = []; for (let i = 0; i <= 96; i++) { const t = i / 96 * 6.2832; pts.push(new THREE.Vector3(Math.cos(t), 0, Math.sin(t))); } return new THREE.BufferGeometry().setFromPoints(pts); };
  const rA = new THREE.Line(ringGeo(), new THREE.LineDashedMaterial({color: "#9CC0B0", dashSize: .08, gapSize: .1, transparent: true})), rB = rA.clone(); rB.material = rA.material.clone(); [rA, rB].forEach(r => { r.computeLineDistances(); s3.add(r); });
  const tilt = new THREE.Euler(.35, 0, .2);
  const scenes = [s1, s2, s3], cams = scenes.map(() => new THREE.PerspectiveCamera(38, 1, 1, 5000));
  const L = {t: ["The Sun: on its own", "A cluster", "A binary star"].map(t => label(view, t, "#D9F2E6", 14)), c: [0, 1, 2].map(() => { const e = label(view, "", "#9CC0B0", 12); e.style.fontWeight = 400; e.style.whiteSpace = "normal"; e.style.width = "150px"; e.style.textAlign = "center"; return e; }),
    sun: label(view, "Sun", "#FFD66B", 13)};
  L.c[0].textContent = "next star: more than 4 light-years away"; L.c[1].textContent = "many stars close together, born from the same cloud";
  let yaw = 0, pitch = 12, yawT = 0, pitchT = 12; dragger(cv, (dx, dy) => { yawT -= dx * .4; pitchT = Math.max(-80, Math.min(80, pitchT + dy * .3)); });
  let W = 600, H = 440; view.onResize = (w, h) => { W = w; H = h; };
  function frame(t){
    if (isOn("t2")) {
      yaw += (yawT - yaw) * .18; pitch += (pitchT - pitch) * .18;
      const u = +$("s2").value / 100, sep = 46 * (1 - u) + 1.2 * u, a = t / 1600, rs = 9 * (1 - u) + 1.6 * u;
      const pa = new THREE.Vector3(Math.cos(a) * sep * .38, 0, Math.sin(a) * sep * .38).applyEuler(tilt), pb = new THREE.Vector3(-Math.cos(a) * sep * .62, 0, -Math.sin(a) * sep * .62).applyEuler(tilt);
      A.position.copy(pa); B.position.copy(pb); A.setR(rs); B.setR(rs * .75);
      rA.scale.setScalar(sep * .38); rB.scale.setScalar(sep * .62); rA.rotation.copy(tilt); rB.rotation.copy(tilt); rA.material.opacity = rB.material.opacity = u < .7 ? .6 * (1 - u / .7) : 0;
      L.c[2].textContent = u > .85 ? "looks like one star from far away" : "two stars orbiting each other";
      renderer.setScissor(0, 0, W, H); renderer.setViewport(0, 0, W, H); renderer.setClearColor("#0B1B2B"); renderer.clear();
      const pw = (W - 4 * 8 * W / 600) / 3, gap = 8 * W / 600, top = 52 * H / 440, bot = 86 * H / 440, ph = H - top - bot;
      scenes.forEach((sc, i) => { const x0 = gap + i * (pw + gap), cam = cams[i];
        renderer.setScissor(x0, bot, pw, ph); renderer.setViewport(x0, bot, pw, ph); renderer.setClearColor("#112436"); renderer.clear();
        cam.aspect = pw / ph; cam.updateProjectionMatrix(); const D = i === 0 ? 330 : 300;
        orbitCamera(cam, yaw, pitch, D, new THREE.Vector3(0, i === 0 ? -55 : 0, 0)); renderer.render(sc, cam);
        put(L.t[i], x0 + pw / 2, 28 * H / 440); put(L.c[i], x0 + pw / 2, H - bot / 2); });
      // the Sun's label, under the Sun in the first window
      v3.copy(sun.position).project(cams[0]); const x0 = gap; put(L.sun, x0 + (v3.x + 1) / 2 * pw, H - bot - (v3.y + 1) / 2 * ph + 26 * H / 440);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
if (webglOK()) { tab2(); tab3(); tab4(); }
