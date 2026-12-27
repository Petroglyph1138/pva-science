// Ch20 L2 Tabs 1, 2 and 4 in 3D (three.js). Drag any picture to turn it.
// The page's main script still runs the sliders, Play buttons, steps and text; this file only replaces the pictures.
// If WebGL is missing, the flat pictures stay.
import * as THREE from "../lib/three-pva.min.js";

const $ = (id) => document.getElementById(id);
const isOn = (id) => $(id).classList.contains("on");
const v3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const K = {hot: "#FF6B3D", sun: "#FFD66B", red: "#E8553A", white: "#F4F8FF", blue: "#6EC1E4", accent: "#FF8C42", dust: "#9FB8AD"};
const LC = {H: "#F4B183", He: "#F9E8A6", C: "#9AE6B4", O: "#A9CCF2", Fe: "#B8C2CC"};
const mixn = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

// keep = true leaves the flat canvas in place underneath (Tab 4 shows it for its last step)
function makeView(flat, hintText, keep){
  const aspect = flat.height / flat.width, host = document.createElement("div"); host.className = "g3d"; flat.parentNode.insertBefore(host, flat);
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "three"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + ". Drag to turn it.");
  if (keep) { host.appendChild(flat); cv.style.cssText = "position:absolute;left:0;top:0"; } else flat.remove();
  host.appendChild(cv);
  const labels = document.createElement("div"); labels.setAttribute("aria-hidden", "true"); host.appendChild(labels);
  let hint = null; if (hintText) { hint = document.createElement("p"); hint.className = "hint"; hint.textContent = hintText; host.after(hint); }
  const cam = new THREE.PerspectiveCamera(30, 1 / aspect, 1, 20000), D = (flat.height / 2) / Math.tan(15 * Math.PI / 180);   // one unit = one pixel of the flat picture
  const view = {host, renderer, cv, labels, hint, cam, D, W: flat.width, H: flat.height, scene: new THREE.Scene()};
  view.scene.background = new THREE.Color("#0B1B2B");
  const resize = () => { view.W = host.clientWidth || flat.width; view.H = Math.round(view.W * aspect); renderer.setSize(view.W, view.H, false); cv.style.width = "100%"; cv.style.height = view.H + "px"; };
  new ResizeObserver(resize).observe(host); resize(); return view;
}
function label(view, text, color, size, weight){ const el = document.createElement("div"); el.className = "lab"; el.textContent = text; if (color) el.style.color = color; if (size) el.style.fontSize = size + "px"; if (weight) el.style.fontWeight = weight; view.labels.appendChild(el); return el; }
function place(view, el, p, dx, dy){ v3.copy(p).project(view.cam); const ok = v3.z > -1 && v3.z < 1; el.style.display = ok ? "" : "none"; if (!ok) return;
  const k = Math.max(.62, Math.min(1, view.W / 520)); el.style.transform = "translate(" + ((v3.x + 1) / 2 * view.W + (dx || 0) * k).toFixed(1) + "px," + ((1 - v3.y) / 2 * view.H + (dy || 0) * k).toFixed(1) + "px) translate(-50%,-50%) scale(" + k.toFixed(3) + ")"; }
const hide = (el) => { el.style.display = "none"; };
// one shared turn for all the views of a tab
function orbitState(yaw, pitch){ const o = {yaw, pitch, yawT: yaw, pitchT: pitch};
  o.bind = (cv) => { let d = null; cv.addEventListener("pointerdown", e => { d = {x: e.clientX, y: e.clientY}; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", e => { if (!d) return; o.yawT -= (e.clientX - d.x) * .4; o.pitchT = Math.max(-85, Math.min(85, o.pitchT + (e.clientY - d.y) * .3)); d = {x: e.clientX, y: e.clientY}; });
    const end = () => { d = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end); };
  o.ease = () => { o.yaw += (o.yawT - o.yaw) * .18; o.pitch += (o.pitchT - o.pitch) * .18; };
  o.apply = (view) => { const y = o.yaw * Math.PI / 180, p = o.pitch * Math.PI / 180, D = view.D; view.cam.position.set(D * Math.cos(p) * Math.sin(y), D * Math.sin(p), D * Math.cos(p) * Math.cos(y)); view.cam.lookAt(0, 0, 0); };
  return o; }

const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.25, "rgba(255,255,255,.6)"); r.addColorStop(.55, "rgba(255,255,255,.15)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const grainTex = (() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"); g.fillStyle = "#B0B0B0"; g.fillRect(0, 0, 1024, 512);
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { g.fillStyle = R() < .5 ? "rgba(255,255,255," + (.2 + R() * .3) + ")" : "rgba(60,60,60," + (.12 + R() * .2) + ")"; g.beginPath(); g.arc(R() * 1024, R() * 512, 2 + R() * 5, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; })();
const starMat = () => new THREE.ShaderMaterial({uniforms: {map: {value: grainTex}, tint: {value: new THREE.Color(K.sun)}, op: {value: 1}}, transparent: true,
  vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform sampler2D map; uniform vec3 tint; uniform float op; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float mu = clamp(dot(vN, vV), 0.0, 1.0); float l = texture2D(map, vUv).r; vec3 c = tint * (0.72 + 0.45 * l); c *= 0.55 + 0.5 * pow(mu, 0.5); gl_FragColor = vec4(min(c, vec3(1.0)), op); }"});
const shellMat = (col) => new THREE.ShaderMaterial({uniforms: {col: {value: new THREE.Color(col)}, op: {value: 1}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform vec3 col; uniform float op; varying vec3 vN; varying vec3 vV; void main(){ float e = 1.0 - abs(dot(vN, vV)); gl_FragColor = vec4(col * (0.05 + 0.6 * pow(e, 3.0)) * op, 1.0); }"});
const fib = (n, off) => Array.from({length: n}, (_, i) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996 + (off || 0); return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });
function bgStars(scene, seed){ const n = 700, pos = new Float32Array(n * 3); let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u); pos.set([k * Math.cos(a) * 6000, u * 6000, k * Math.sin(a) * 6000], i * 3); }
  scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({size: 1.4, sizeAttenuation: false, color: "#DCE6F0", transparent: true, opacity: .45}))); }

// ---------- building blocks ----------
// a glowing ball (star, protostar, white dwarf ...)
function Ball(scene){ const mat = starMat(), m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mat), g = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
  scene.add(g, m); return {set(r, col, glowR, glowOp, op){ m.visible = g.visible = r > 0; if (r <= 0) return; m.scale.setScalar(r); mat.uniforms.tint.value.set(col); mat.uniforms.op.value = op === undefined ? 1 : op; g.material.color.set(col); g.scale.setScalar((glowR || r * 1.9) * 2.4); g.material.opacity = glowOp === undefined ? .45 : glowOp; }, off(){ m.visible = g.visible = false; }, m}; }
// a cloud of gas and dust
function Cloud(scene, n, seed){ const base = [], pos = new Float32Array(n * 3); let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u), d = Math.cbrt(R()); base.push([k * Math.cos(a) * d, u * d, k * Math.sin(a) * d]); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({size: 11, map: glowTex, color: "#B9D2C8", transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending}), pts = new THREE.Points(geo, mat); scene.add(pts);
  let last = "";
  return {set(Rr, flat, op, spin){ pts.visible = Rr > 0 && op > 0; if (!pts.visible) return; mat.opacity = .95 * op; pts.rotation.y = spin || 0; const key = Rr.toFixed(1) + "|" + flat.toFixed(2); if (key === last) return; last = key;
    for (let i = 0; i < n; i++) { const b = base[i]; pos[i * 3] = b[0] * Rr; pos[i * 3 + 1] = b[1] * Rr * .85 * flat; pos[i * 3 + 2] = b[2] * Rr; } geo.attributes.position.needsUpdate = true; geo.computeBoundingSphere(); }, off(){ pts.visible = false; }}; }
// glowing shells of gas (planetary nebula, supernova leftovers)
function Shells(scene, cols){ const ms = cols.map(c => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), shellMat(c)); scene.add(m); return m; });
  return {set(r0, gap, op){ ms.forEach((m, i) => { m.visible = true; const r = r0 + i * gap; m.scale.set(r, r * (.92 - i * .04), r); m.material.uniforms.op.value = op === undefined ? 1 : op; }); }, off(){ ms.forEach(m => m.visible = false); }}; }
// a supernova: a white flash with rays flying out in every direction
function Burst(scene, n){ const f1 = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FFE2B0", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})), f2 = f1.clone(); f2.material = f1.material.clone(); f2.material.color.set(K.sun); scene.add(f1, f2);
  const mats = [K.hot, K.sun].map(c => new THREE.MeshBasicMaterial({color: c, transparent: true}));
  const rays = fib(n).map((d, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 1, 6), mats[i % 2]); m.quaternion.setFromUnitVectors(UP, d); m.userData.d = d; scene.add(m); return m; });
  return {set(R, a){ f1.visible = f2.visible = true; f1.scale.setScalar(R * 1.7); f1.material.opacity = Math.min(1, a + .05); f2.scale.setScalar(R * 2.4); f2.material.opacity = Math.min(1, a * .9 + .05);
      mats.forEach(m => m.opacity = a); rays.forEach(m => { m.visible = true; m.scale.y = R * .55; m.position.copy(m.userData.d).multiplyScalar(R * .775); }); },
    off(){ f1.visible = f2.visible = false; rays.forEach(m => m.visible = false); }}; }
// 3D arrows
function Arrow(scene, col){ const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color: col}), shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), m), head = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 14), m); g.add(shaft, head); scene.add(g);
  return {set(a, b, w){ const d = b.clone().sub(a), L = d.length(); g.visible = L > .5; if (!g.visible) return; d.normalize(); const hl = Math.min(L * .5, w * 3); g.position.copy(a); g.quaternion.setFromUnitVectors(UP, d);
    shaft.scale.set(w / 2, L - hl, w / 2); shaft.position.y = (L - hl) / 2; head.scale.set(w * 1.5, hl, w * 1.5); head.position.y = L - hl / 2; }, off(){ g.visible = false; }}; }
// a star with one eighth cut away, so you can see the layers inside on the three cut faces
function CutStar(scene){
  const mat = starMat(), grp = new THREE.Group();
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat), new THREE.Mesh(new THREE.SphereGeometry(1, 64, 24, Math.PI, Math.PI * 1.5, 0, Math.PI / 2), mat));
  const c = document.createElement("canvas"); c.width = c.height = 512; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const fm = new THREE.MeshBasicMaterial({map: tex, side: THREE.DoubleSide});
  const f1 = new THREE.Mesh(new THREE.CircleGeometry(1, 48, 0, Math.PI / 2), fm);                                   // z = 0 face
  const f2 = new THREE.Mesh(new THREE.CircleGeometry(1, 48, Math.PI / 2, Math.PI / 2), fm); f2.rotation.y = Math.PI / 2;      // x = 0 face
  const f3 = new THREE.Mesh(new THREE.CircleGeometry(1, 48, Math.PI * 1.5, Math.PI / 2), fm); f3.rotation.x = -Math.PI / 2;   // y = 0 face
  grp.add(f1, f2, f3); const glow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending})); scene.add(glow, grp);
  let last = "";
  // discs: [[radius, color], ...] biggest first, in the same units as R
  return {set(R, col, discs, coreGlow){ grp.visible = glow.visible = true; grp.scale.setScalar(R); mat.uniforms.tint.value.set(col); glow.material.color.set(col); glow.scale.setScalar(R * 1.35 * 2.4);
      const key = col + "|" + R.toFixed(1) + "|" + discs.map(d => d[0].toFixed(1) + d[1]).join(",") + (coreGlow || ""); if (key === last) return; last = key;
      const g = c.getContext("2d"), k = 256 / R; g.fillStyle = col; g.fillRect(0, 0, 512, 512);
      const sh = g.createRadialGradient(256, 256, 0, 256, 256, 256); sh.addColorStop(0, "rgba(255,255,255,.28)"); sh.addColorStop(1, "rgba(0,0,0,.18)"); g.fillStyle = sh; g.fillRect(0, 0, 512, 512);
      discs.forEach(([r, cc], i) => { if (coreGlow && i === discs.length - 1) { const gg = g.createRadialGradient(256, 256, 0, 256, 256, r * k * 1.6); gg.addColorStop(0, cc); gg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gg; g.globalAlpha = .7; g.beginPath(); g.arc(256, 256, r * k * 1.6, 0, 7); g.fill(); g.globalAlpha = 1; }
        g.fillStyle = cc; g.beginPath(); g.arc(256, 256, Math.max(0, r * k), 0, 7); g.fill(); g.strokeStyle = "rgba(16,48,42,.35)"; g.lineWidth = 1.5; g.stroke(); });
      tex.needsUpdate = true; }, off(){ grp.visible = glow.visible = false; }}; }
// little element balls with their letter (always face you)
const elemTex = {}; function elemSprite(scene, e, col){ if (!elemTex[e]) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(24, 22, 2, 32, 32, 30); r.addColorStop(0, "#FFFFFF"); r.addColorStop(.35, col); r.addColorStop(1, col);
    g.fillStyle = r; g.beginPath(); g.arc(32, 32, 30, 0, 7); g.fill(); g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#10302A"; g.font = "bold 30px Segoe UI, Inter, Roboto, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(e, 32, 34);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; elemTex[e] = t; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: elemTex[e], transparent: true})); scene.add(s); return s; }

// ======================================================================
// Tab 1: the life cycle race. Each star's stage is built in 3D.
// ======================================================================
function StageScene(view){ const sc = view.scene; bgStars(sc, 11);
  const cloud = Cloud(sc, 1600, 5), ball = Ball(sc), shells = Shells(sc, [K.blue, K.hot, K.dust]), left = Shells(sc, [K.hot, K.hot]), burst = Burst(sc, 30);
  const hole = new THREE.Mesh(new THREE.SphereGeometry(14, 32, 24), new THREE.MeshBasicMaterial({color: "#000000"})); sc.add(hole);
  const rim = new THREE.Sprite(new THREE.SpriteMaterial({map: (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = 2; g.beginPath(); g.arc(32, 32, 29, 0, 7); g.stroke(); return new THREE.CanvasTexture(c); })(), transparent: true, depthWrite: false})); rim.scale.setScalar(33); sc.add(rim);
  const disk = new THREE.Mesh(new THREE.TorusGeometry(42, 1.5, 12, 96), new THREE.MeshBasicMaterial({color: "#FFE2A0", transparent: true, opacity: .95, blending: THREE.AdditiveBlending})); disk.rotation.set(Math.PI / 2 - .55, 0, .25); sc.add(disk);
  const all = () => { cloud.off(); ball.off(); shells.off(); left.off(); burst.off(); hole.visible = rim.visible = disk.visible = false; };
  return (st, f, now) => { all(); const k = st.kind;
    if (k === "cloud") cloud.set(mixn(150, 95, f), 1, 1, 0);
    else if (k === "proto") { cloud.set(mixn(90, 45, f), mixn(1, .45, f), 1, f * 2); ball.set(mixn(6, st.r, f), K.hot, mixn(20, 50, f), .9); }
    else if (k === "ms") ball.set(st.r, st.c);
    else if (k === "giant") ball.set(mixn(st.r0, st.r, Math.pow(f, .6)), st.c);
    else if (k === "pn") { shells.set(mixn(30, 120, f), 16); ball.set(4, K.white, 16, .8); }
    else if (k === "wd") ball.set(4, K.white, mixn(20, 10, f), mixn(.8, .35, f), mixn(1, .55, f));
    else if (k === "sn") burst.set(mixn(20, 150, f), mixn(1, .25, f));
    else if (k === "ns") { left.set(120, 18, .7); const p = .5 + .5 * Math.sin(now / 120); ball.set(3, K.white, 14 + 6 * p, .9); }
    else if (k === "bh") { left.set(120, 18, .6); hole.visible = rim.visible = disk.visible = true; } }; }
function tab1(){
  const o = orbitState(20, 14);
  const A = makeView($("ca"), "", false), B = makeView($("cb"), "", false), sa = StageScene(A), sb = StageScene(B); o.bind(A.cv); o.bind(B.cv);
  const hint = document.createElement("p"); hint.className = "hint"; hint.textContent = "Drag either star to turn both."; A.host.after(hint);
  function frame(now){
    if (isOn("t1")) { o.ease(); const t = tOf(v1);
      [[A, sa, LIVES.sun], [B, sb, LIVES[starB()]]].forEach(([vw, fn, life]) => { const {s, f} = stageAt(life, t); fn(s, f, now); o.apply(vw); vw.renderer.render(vw.scene, vw.cam); }); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ======================================================================
// Tab 2: running out of fuel. A star cut open so you can see the core, with gravity and the push from fusion.
// ======================================================================
function tab2(){
  const view = makeView($("c2"), "Drag the star to turn it. One eighth is cut away so you can see inside."), sc = view.scene, o = orbitState(38, 24); o.bind(view.cv); bgStars(sc, 21);
  const star = CutStar(sc), shells = Shells(sc, [K.blue, K.hot, K.red]), burst = Burst(sc, 34), rem = Ball(sc);
  const IN = fib(20).filter(d => !(d.x > -.05 && d.y > -.05 && d.z > -.05)).map(d => ({d, a: Arrow(sc, K.blue)}));   // none in front of the cut, so the inside stays clear
  // push arrows lie on the three cut faces so you can see them
  const OUTD = []; [25, 65].forEach(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); OUTD.push(new THREE.Vector3(c, s, 0), new THREE.Vector3(0, s, c), new THREE.Vector3(c, 0, s)); });
  const OUT = OUTD.map(d => ({d, a: Arrow(sc, K.accent)}));
  const l1 = label(view, "gravity pulls in", K.blue, 16), l2 = label(view, "push from fusion", K.accent, 16); l1.style.cssText += ";left:14px;top:12px;transform:none"; l2.style.cssText += ";left:14px;top:auto;bottom:12px;transform:none";
  const LL = ["core", "H", "He", "C", "O", "Fe"].reduce((m, t) => { const e = label(view, t, "#10302A", 13); e.style.textShadow = "none"; m[t] = e; return m; }, {});
  function frame(now){
    if (isOn("t2")) { o.ease(); o.apply(view);
      // the same numbers as the flat picture
      const f = +$("s2").value, big = mode2() === "big"; let R, col, coreR, coreCol, pull = 1, push = 1, layers = null, rings = 0, flash = 0, remnant = null, feR = null;
      if (!big) { if (f < 70) { R = 80; col = K.sun; coreR = 26; coreCol = K.hot; }
        else if (f < 88) { const k = (f - 70) / 18; R = mixn(80, 200, Math.pow(k, .7)); col = k < .3 ? K.sun : K.red; coreR = mixn(26, 14, k); coreCol = K.white; pull = 1.2; push = mixn(1, 1.5, k); }
        else { R = 0; rings = (f - 88) / 12; pull = push = 0; remnant = "wd"; } }
      else { if (f < 60) { R = 70; col = "#BFDDFF"; coreR = 24; coreCol = K.hot; }
        else if (f < 85) { const k = (f - 60) / 25; R = mixn(70, 205, Math.pow(k, .6)); col = K.red; coreR = mixn(30, 95, k); coreCol = K.white; layers = ["H", "He", "C", "O", "Fe"].slice(0, 1 + Math.floor(k * 4.99)); push = pull = 1.2; }
        else if (f < 92) { const k = (f - 85) / 7; R = 205; col = K.red; coreR = 95; feR = mixn(19, 3, k); layers = ["H", "He", "C", "O", "Fe"]; push = mixn(1, 0, k * 2); pull = mixn(1.2, 2.2, k); }
        else { R = 0; flash = (f - 92) / 8; pull = push = 0; remnant = "ns"; } }
      Object.values(LL).forEach(hide);
      if (R > 0) { let discs;
        if (layers) { const n = layers.length, rad = (j) => j === n - 1 && feR !== null ? feR : coreR * (n - j) / n; discs = layers.map((L, j) => [rad(j), LC[L]]); star.set(R, col, discs);
          layers.forEach((L, j) => { const r0 = rad(j), r1 = j + 1 < n ? rad(j + 1) : 0; if (r0 > 9) place(view, LL[L], j + 1 < n ? new THREE.Vector3((r0 + r1) / 2, 7, 0) : new THREE.Vector3(r0 * .42, r0 * .42, 0)); }); }
        else { star.set(R, col, [[coreR, coreCol]], "g"); place(view, LL.core, new THREE.Vector3(coreR * .45, coreR * .45, 0)); }
        const Rp = Math.min(R, 215);
        IN.forEach(({d, a}) => { if (pull > 0) a.set(d.clone().multiplyScalar(Rp + 26 + 14 * pull), d.clone().multiplyScalar(Rp + 6), 2 + 1.5 * pull); else a.off(); });
        OUT.forEach(({d, a}) => { if (push > .05) a.set(d.clone().multiplyScalar(coreR + 6), d.clone().multiplyScalar(coreR + 10 + 34 * push), 2 + 1.5 * push); else a.off(); });
      } else { star.off(); IN.forEach(x => x.a.off()); OUT.forEach(x => x.a.off()); }
      if (rings > 0) shells.set(90 + rings * 110, 18, 1 - .4 * rings); else shells.off();
      if (flash > 0) burst.set(mixn(40, 260, flash), mixn(1, .25, flash)); else burst.off();
      if (remnant === "wd" && rings > .3) rem.set(5, K.white, 16, .9); else if (remnant === "ns" && flash > .4) { const p = .5 + .5 * Math.sin(now / 120); rem.set(3, K.white, 14 + 6 * p, .9); } else rem.off();
      l1.style.display = pull > 0 ? "" : "none"; l2.style.display = push > .05 ? "" : "none";
      view.renderer.render(sc, view.cam); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ======================================================================
// Tab 4: we are made of starstuff. Steps 1 to 4 in 3D; the last step ("You") keeps its flat picture.
// ======================================================================
function tab4(){
  const view = makeView($("c4"), "Drag the picture to turn it.", true), sc = view.scene, o = orbitState(38, 24); o.bind(view.cv); bgStars(sc, 31);
  const star = CutStar(sc), burst = Burst(sc, 34), cloud = Cloud(sc, 1800, 13), sun = Ball(sc);
  // the same 60 element bits as the flat picture, given a direction in 3D
  const EL = P4.map((p, i) => { const u = ((i * 37) % 60) / 60 * 1.6 - .8, k = Math.sqrt(1 - u * u); return {p, d: new THREE.Vector3(Math.cos(p.a) * k, u, Math.sin(p.a) * k), s: elemSprite(sc, p.e, ECOL[p.e])}; });
  const PL = [["Mercury", 55, "#B0A898", 4], ["Venus", 95, "#E3C38A", 6], ["Earth", 140, "#4E9BD6", 6], ["Mars", 195, "#C1440E", 5]].map(([n, a, c, pr], i) => {
    const pts = []; for (let j = 0; j <= 128; j++) { const t = j / 128 * 6.2832; pts.push(new THREE.Vector3(Math.cos(t) * a, 0, Math.sin(t) * a)); }
    const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color: "#9CC0B0", transparent: true, opacity: .3})); sc.add(ring);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(pr, 24, 16), new THREE.MeshBasicMaterial({color: c})); sc.add(ball); return {n, a, i, ring, ball, pr, el: label(view, n, "#D9F2E6", 12)}; });
  const LL = ["H", "He", "C", "O", "Fe"].map(t => { const e = label(view, t, "#10302A", 14); e.style.textShadow = "none"; return e; });
  const key4 = label(view, "C = carbon · O = oxygen · Fe = iron", "#D9F2E6", 13); key4.style.cssText += ";left:12px;top:8px;transform:none";
  const sunLab = label(view, "Sun", "#D9F2E6", 13), neb = label(view, "new nebula", "#D9F2E6", 16); neb.style.cssText += ";left:50%;top:auto;bottom:10px;transform:translateX(-50%)";
  let lastStep = -1;
  function frame(now){
    if (isOn("t4")) { const step = step4, k = Math.min(1, (now - t4) / 2200);
      if (step !== lastStep) { lastStep = step; if (step === 0 || step === 3) { o.yawT = 38; o.pitchT = 24; } }     // face the cut side, and tip the orbits toward you
      o.ease(); o.apply(view);
      view.cv.style.visibility = view.labels.style.visibility = step === 4 ? "hidden" : ""; if (view.hint) view.hint.style.visibility = step === 4 ? "hidden" : "";
      star.off(); burst.off(); cloud.off(); sun.off(); EL.forEach(e => e.s.visible = false); PL.forEach(p => { p.ring.visible = p.ball.visible = false; hide(p.el); }); LL.forEach(hide); hide(sunLab); neb.style.display = "none";
      if (step === 0) { const s = mixn(.6, 1, k), rs = [120, 95, 72, 50, 28].map(r => r * s); star.set(170, K.red, rs.map((r, i) => [r, [LC.H, LC.He, ECOL.C, ECOL.O, LC.Fe][i]]));
        [108, 83, 61, 39, 0].forEach((r, i) => place(view, LL[i], r ? new THREE.Vector3(r * s, 7, 0) : new THREE.Vector3(11 * s, 11 * s, 0))); }
      key4.style.display = step >= 1 && step <= 3 ? "" : "none";
      if (step === 1) { burst.set(mixn(30, 230, k), mixn(1, .15, k)); EL.forEach(e => { e.s.visible = true; e.s.scale.setScalar(24); e.s.position.copy(e.d).multiplyScalar(mixn(10, 220, k) * e.p.d); }); }
      if (step === 2) { cloud.set(180, 1, 1, k * .4); EL.forEach(e => { e.s.visible = true; e.s.scale.setScalar(22); e.s.position.copy(e.d).multiplyScalar(mixn(220, 150, k) * e.p.d).applyAxisAngle(UP, k * .4); }); neb.style.display = ""; }
      if (step === 3) { cloud.set(mixn(150, 20, k), mixn(1, .15, k), mixn(1, 0, Math.max(0, k * 1.6 - .6)), k * 3); sun.set(mixn(4, 11, k), K.sun, mixn(6, 16.5, k), .5);
        if (k > .5) { const kk = (k - .5) * 2; PL.forEach(p => { p.ring.visible = p.ball.visible = true; const ang = now / (1600 + p.i * 900) + p.i; p.ball.position.set(Math.cos(ang) * p.a, 0, -Math.sin(ang) * p.a); p.ball.scale.setScalar(Math.max(.05, kk)); p.ring.material.opacity = .3 * kk; place(view, p.el, p.ball.position, 0, -12); });
          place(view, sunLab, new THREE.Vector3(0, 0, 0), 0, 24); } }
      if (step !== 4) view.renderer.render(sc, view.cam); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ======================================================================
// Tab 6: design your own test. The same star pictures as Tab 1, made the first time the tab is opened.
// ======================================================================
function tab6(){
  let vs = null; const o = orbitState(20, 14);
  function frame(){
    if (isOn("t6")) {
      if (!vs) { $("d6").hidden = false; vs = ["ca6", "cb6"].map(id => { const w = makeView($(id), "", false); o.bind(w.cv); return [w, StageScene(w)]; }); T6.st.three = true; }
      o.ease(); const w = T6.st.view();
      [w.a, w.b].forEach((q, i) => { const [vw, fn] = vs[i]; fn(q.s, q.f, T6.st.now); o.apply(vw); vw.renderer.render(vw.scene, vw.cam); }); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (webglOK()) { tab1(); tab2(); tab4(); if ($("t6")) tab6(); }
