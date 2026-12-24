// Ch20 L3 in 3D (three.js). The page's main script still runs the sliders, buttons, graphs and text;
// this file replaces the flat star pictures and diagrams with 3D ones you can drag to turn.
// If WebGL is missing, the flat pictures stay.
import * as THREE from "../lib/three-pva.min.js";

const $ = (id) => document.getElementById(id);
const isOn = (id) => $(id).classList.contains("on");
const v3 = new THREE.Vector3();
function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

function makeView(flat, hintText){
  const aspect = flat.height / flat.width, host = document.createElement("div"); host.className = "g3d"; flat.parentNode.insertBefore(host, flat);
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "three"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + ". Drag to turn it.");
  host.appendChild(cv); flat.remove();
  const labels = document.createElement("div"); labels.setAttribute("aria-hidden", "true"); host.appendChild(labels);
  let hint = null; if (hintText) { hint = document.createElement("p"); hint.className = "hint"; hint.textContent = hintText; host.after(hint); }
  const view = {host, renderer, cv, labels, hint, W: 600, H: 400, cams: []};
  const resize = () => { view.W = host.clientWidth || flat.width; view.H = Math.round(view.W * aspect); renderer.setSize(view.W, view.H, false); cv.style.width = "100%"; cv.style.height = view.H + "px";
    view.cams.forEach(c => { if (c.isPerspectiveCamera) { c.aspect = view.W / view.H; c.updateProjectionMatrix(); } }); };
  new ResizeObserver(resize).observe(host); view.resize = resize; return view;
}
function label(view, text, color, size, weight){ const el = document.createElement("div"); el.className = "lab"; el.textContent = text; if (color) el.style.color = color; if (size) el.style.fontSize = size + "px"; if (weight) el.style.fontWeight = weight; view.labels.appendChild(el); return el; }
function place(view, cam, el, p, dx, dy, align){ v3.copy(p).project(cam); const ok = v3.z > -1 && v3.z < 1; el.style.display = ok ? "" : "none"; if (!ok) return;
  const k = Math.max(.6, Math.min(1, view.W / 560)); el.style.transformOrigin = align === "left" ? "left center" : align === "right" ? "right center" : "center";
  el.style.transform = "translate(" + ((v3.x + 1) / 2 * view.W + (dx || 0) * k).toFixed(1) + "px," + ((1 - v3.y) / 2 * view.H + (dy || 0) * k).toFixed(1) + "px) translate(" + (align === "left" ? "0" : align === "right" ? "-100%" : "-50%") + ",-50%) scale(" + k.toFixed(3) + ")"; }
function dragger(cv, onMove, onTap){ let d = null, moved = 0;
  cv.addEventListener("pointerdown", e => { d = {x: e.clientX, y: e.clientY}; moved = 0; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!d) return; moved += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y); onMove(e.clientX - d.x, e.clientY - d.y); d = {x: e.clientX, y: e.clientY}; });
  cv.addEventListener("pointerup", e => { if (d && moved < 6 && onTap) onTap(e); d = null; }); cv.addEventListener("pointercancel", () => { d = null; }); }
const ease = (o) => { o.yaw += (o.yawT - o.yaw) * .18; o.pitch += (o.pitchT - o.pitch) * .18; };
const orbit = (cam, o, dist, target) => { const y = o.yaw * Math.PI / 180, p = o.pitch * Math.PI / 180, t = target || new THREE.Vector3();
  cam.position.set(t.x + dist * Math.cos(p) * Math.sin(y), t.y + dist * Math.sin(p), t.z + dist * Math.cos(p) * Math.cos(y)); cam.lookAt(t); };
const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.2, "rgba(255,255,255,.7)"); r.addColorStop(.5, "rgba(255,255,255,.18)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const glowSprite = (col, op) => new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: col, transparent: true, opacity: op === undefined ? 1 : op, depthWrite: false, blending: THREE.AdditiveBlending}));
// a grainy star surface (granulation), grey so it can be tinted to any star color
const grainTex = (() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d"); g.fillStyle = "#B0B0B0"; g.fillRect(0, 0, 1024, 512);
  let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) { const l = R(); g.fillStyle = l < .5 ? "rgba(255,255,255," + (.2 + R() * .3) + ")" : "rgba(60,60,60," + (.12 + R() * .2) + ")"; g.beginPath(); g.arc(R() * 1024, R() * 512, 2 + R() * 5, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; })();
// star material: tint × grain, darker at the edge (limb darkening). ortho = true for orthographic cameras.
const starMat = (ortho) => new THREE.ShaderMaterial({uniforms: {map: {value: grainTex}, tint: {value: new THREE.Color("#FFE9A8")}},
  vertexShader: "varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = " + (ortho ? "vec3(0.0, 0.0, 1.0)" : "normalize(-mv.xyz)") + "; gl_Position = projectionMatrix * mv; }",
  fragmentShader: "uniform sampler2D map; uniform vec3 tint; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float mu = clamp(dot(vN, vV), 0.0, 1.0); float l = texture2D(map, vUv).r; vec3 c = tint * (0.7 + 0.5 * l); c *= 0.55 + 0.5 * pow(mu, 0.5); gl_FragColor = vec4(min(c, vec3(1.0)), 1.0); }"});
const col3 = (a) => new THREE.Color().setRGB(a[0] / 255, a[1] / 255, a[2] / 255, THREE.SRGBColorSpace);
const bgPoints = (n, seed, fx, fy, z) => { const pos = new Float32Array(n * 3); let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) pos.set([fx(R()), fy(R()), z], i * 3);
  return new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({size: 1.5, sizeAttenuation: false, color: "#DCE6F0", transparent: true, opacity: .5})); };
const spherePoints = (n, seed, r) => { const pos = new Float32Array(n * 3); let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u); pos.set([k * Math.cos(a) * r, u * r, k * Math.sin(a) * r], i * 3); }
  return new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({size: 1.4, sizeAttenuation: false, color: "#DCE6F0", transparent: true, opacity: .5})); };

// ======================================================================
// Tab 1: Heat it up. The model star is a globe that glows in the color for its temperature.
// ======================================================================
function tab1(){
  const view = makeView($("c1"), ""), {renderer, cv} = view;
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const cam = new THREE.OrthographicCamera(-210, 210, 210, -210, -2000, 2000); cam.position.z = 1000;
  scene.add(bgPoints(90, 3, r => r * 420 - 210, r => r * 420 - 210, -900));
  const g1 = glowSprite("#FFFFFF", .55), g2 = glowSprite("#FFFFFF", .8); g1.scale.setScalar(400 * 1.15); g2.scale.setScalar(260 * 1.15); g1.position.z = g2.position.z = -500; scene.add(g1, g2);
  const mat = starMat(true), star = new THREE.Mesh(new THREE.SphereGeometry(95, 64, 48), mat); scene.add(star);
  const o = {yaw: 0, pitch: .3, yawT: 0, pitchT: .3}; dragger(cv, (dx, dy) => { o.yawT += dx * .012; o.pitchT = Math.max(-1.3, Math.min(1.3, o.pitchT + dy * .01)); });
  cv.title = "Drag to spin the star";
  function frame(){
    if (isOn("t1")) { o.yaw += (o.yawT - o.yaw) * .18; o.pitch += (o.pitchT - o.pitch) * .18;
      const C = t1Of(+$("s1").value), c = col3(starRGB(C)); mat.uniforms.tint.value.copy(c); g1.material.color.copy(c); g2.material.color.copy(c);
      star.rotation.set(o.pitch, o.yaw, 0); renderer.render(scene, cam); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ======================================================================
// Tab 2: a glass prism splitting white light. Tap the screen to pick a color.
// ======================================================================
function tab2(){
  const view = makeView($("c2"), ""), {renderer, cv} = view; cv.style.cursor = "pointer"; cv.setAttribute("aria-label", cv.getAttribute("aria-label").replace(". Drag to turn it.", ""));   // Colin 2026-12-20: fixed view, no grab and spin
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const cam = new THREE.PerspectiveCamera(30, 1000 / 330, 1, 10000); view.cams.push(cam);
  scene.add(new THREE.AmbientLight("#FFFFFF", 1.2)); const dl = new THREE.DirectionalLight("#FFFFFF", 1.5); dl.position.set(-.4, .8, 1); scene.add(dl);
  const P = (x, y, z) => new THREE.Vector3(x - 500, 165 - y, z || 0);
  // white beam
  const beam = (a, b, r, mat) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), mat); m.position.copy(a).add(b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); scene.add(m); return m; };
  beam(P(40, 300), P(340, 178), 4, new THREE.MeshBasicMaterial({color: "#F4F8FF"}));
  const bg = glowSprite("#FFFFFF", .25); bg.position.copy(P(40, 300)); bg.scale.setScalar(60); scene.add(bg);
  // glass prism: a triangle pushed out into a block
  const sh = new THREE.Shape([new THREE.Vector2(-80, -115), new THREE.Vector2(80, -115), new THREE.Vector2(0, 105)]);
  const pg = new THREE.ExtrudeGeometry(sh, {depth: 140, bevelEnabled: false}); pg.translate(0, 0, -70);
  const prism = new THREE.Mesh(pg, new THREE.MeshPhongMaterial({color: "#CFE6F2", transparent: true, opacity: .28, shininess: 90, specular: "#FFFFFF", side: THREE.DoubleSide, depthWrite: false}));
  prism.position.copy(P(380, 165)); scene.add(prism);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(pg), new THREE.LineBasicMaterial({color: "#CFE6F2"})); edges.position.copy(prism.position); scene.add(edges);
  // the fan of colors and the screen
  const yOf = (w) => yOfW(w), fanPos = [], fanCol = [];
  for (let w = 380; w < 700; w += 4) { const a = P(410, 172), b = P(SCR.x, yOf(w) - 3), c = P(SCR.x, yOf(w + 4) + 3), k = wlRGB(w).map(v => v / 255);
    fanPos.push(...a.toArray(), ...b.toArray(), ...c.toArray()); for (let j = 0; j < 3; j++) fanCol.push(...k); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(fanPos, 3)); fg.setAttribute("color", new THREE.Float32BufferAttribute(fanCol, 3));
  scene.add(new THREE.Mesh(fg, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending})));
  const specTex = (() => { const c = document.createElement("canvas"); c.width = 8; c.height = 320; const g = c.getContext("2d"); for (let i = 0; i < 320; i++) { const k = wlRGB(700 - i); g.fillStyle = `rgb(${k[0]},${k[1]},${k[2]})`; g.fillRect(0, i, 8, 1); }   // red at the top: red bends least
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const top = yOf(700), bot = yOf(380), scrH = bot - top;
  const screenM = new THREE.Mesh(new THREE.BoxGeometry(60, scrH, 6), [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({color: "#1A2A3A"})).concat([new THREE.MeshBasicMaterial({map: specTex}), new THREE.MeshBasicMaterial({color: "#1A2A3A"})]));
  specTex.flipY = true; screenM.position.copy(P(SCR.x + 30, (top + bot) / 2, 0)); scene.add(screenM);
  const selBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(66, 14, 10)), new THREE.LineBasicMaterial({color: "#FFFFFF"})); scene.add(selBox);
  const NAMES = NAME_AT.map(([w, n]) => ({w, n, el: label(view, n, "#9CC0B0", 13)}));
  const straight = new THREE.Line(new THREE.BufferGeometry().setFromPoints([P(410, 172), P(SCR.x, 54)]), new THREE.LineDashedMaterial({color: "#F4F8FF", transparent: true, opacity: .45, dashSize: 6, gapSize: 8})); straight.computeLineDistances(); scene.add(straight);
  const Lst = label(view, "straight path", "#9CC0B0", 12, 400);
  const Lw = label(view, "white light", "#D9F2E6", 16), Lp = label(view, "prism", "#D9F2E6", 16), Ls = label(view, "spectrum", "#FF8C42", 16), Ln = label(view, "Every color bends down, toward the thick part of the prism. Violet bends the most; red bends the least.", "#9CC0B0", 12, 400); Ln.style.cssText += ";left:12px;top:8px;transform:none;white-space:normal;max-width:30%;text-align:left";
  const o = {yaw: -10, pitch: 9, yawT: -10, pitchT: 9};
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  dragger(cv, () => {}, e => {
    const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)); ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObject(screenM)[0]; if (!hit) return; const y = 165 - hit.point.y, w = 700 - (y - SCR.y0 - 20) / (SCR.y1 - SCR.y0 - 40) * 320;
    $("s2").value = Math.max(380, Math.min(700, Math.round(w))); $("s2").dispatchEvent(new Event("input")); });
  view.resize();
  function frame(){
    if (isOn("t2")) { ease(o); orbit(cam, o, 700, new THREE.Vector3(-10, 0, 0));
      const w = +$("s2").value; selBox.position.copy(P(SCR.x + 30, yOf(w), 0));
      renderer.render(scene, cam);
      NAMES.forEach(nm => { const on = nm.n === wlName(w); nm.el.style.color = on ? "#FFFFFF" : "#9CC0B0"; nm.el.style.fontWeight = on ? 700 : 400; place(view, cam, nm.el, P(SCR.x + 72, yOf(nm.w)), 0, 0, "left"); if (view.W < 480 && !on && nm.n !== "violet" && nm.n !== "red") nm.el.style.display = "none"; });
      place(view, cam, Lw, P(150, 222)); place(view, cam, Lst, P(560, 92)); Lst.style.display = view.W < 480 ? "none" : ""; place(view, cam, Lp, P(380, 305)); place(view, cam, Ls, P(SCR.x + 30, 26)); Ln.style.display = view.W < 480 ? "none" : "";
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ======================================================================
// Tab 3: the spectrometer: star, telescope, slit, prism, detector
// ======================================================================
function tab3(){
  const view = makeView($("c3"), ""), {renderer, cv} = view; cv.style.cursor = "default"; cv.setAttribute("aria-label", cv.getAttribute("aria-label").replace(". Drag to turn it.", ""));   // Colin 2026-12-20: fixed view, no grab and spin
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const cam = new THREE.PerspectiveCamera(26, 1000 / 230, 1, 10000); view.cams.push(cam);
  scene.add(new THREE.AmbientLight("#FFFFFF", 1.1)); const dl = new THREE.DirectionalLight("#FFFFFF", 1.6); dl.position.set(-.3, .9, 1); scene.add(dl);
  const P = (x, y, z) => new THREE.Vector3(x - 500, 115 - y, z || 0);
  const X1 = new THREE.Vector3(0, 1, 0), alongX = (m) => m.quaternion.setFromUnitVectors(X1, new THREE.Vector3(1, 0, 0));
  // star
  const smat = starMat(false), star = new THREE.Mesh(new THREE.SphereGeometry(18, 48, 32), smat); star.position.copy(P(60, 115)); scene.add(star);
  const sg = glowSprite("#FFFFFF", .8); sg.scale.setScalar(110); sg.position.copy(star.position); scene.add(sg);
  // light going in: moving dashes
  const dashMat = new THREE.MeshBasicMaterial({color: "#FFFFFF", transparent: true, opacity: .8});
  const dashes = Array.from({length: 7}, () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 12, 8), dashMat); alongX(m); scene.add(m); return m; });
  // telescope: a tube, wide end toward the star
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(15, 25, 160, 32, 1, true), new THREE.MeshStandardMaterial({color: "#4A6278", roughness: .5, metalness: .3, side: THREE.DoubleSide}));
  tube.quaternion.setFromUnitVectors(X1, new THREE.Vector3(-1, 0, 0)); tube.position.copy(P(300, 115)); scene.add(tube);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(24, 32), new THREE.MeshPhongMaterial({color: "#9FD0FF", transparent: true, opacity: .35, shininess: 100})); lens.rotation.y = -Math.PI / 2; lens.position.copy(P(221, 115)); scene.add(lens);
  // slit: two plates with a narrow gap
  const plate = new THREE.MeshStandardMaterial({color: "#9CC0B0", roughness: .6});
  [[89], [141]].forEach(([y]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(8, 38, 60), plate); m.position.copy(P(424, y)); scene.add(m); });
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 160, 8), dashMat); alongX(inner); inner.position.copy(P(460, 115)); scene.add(inner);
  // prism
  const sh = new THREE.Shape([new THREE.Vector2(-50, -50), new THREE.Vector2(50, -50), new THREE.Vector2(0, 55)]); const pg = new THREE.ExtrudeGeometry(sh, {depth: 70, bevelEnabled: false}); pg.translate(0, 0, -35);
  const prism = new THREE.Mesh(pg, new THREE.MeshPhongMaterial({color: "#CFE6F2", transparent: true, opacity: .3, shininess: 90, side: THREE.DoubleSide, depthWrite: false})); prism.position.copy(P(570, 115)); scene.add(prism);
  const pe = new THREE.LineSegments(new THREE.EdgesGeometry(pg), new THREE.LineBasicMaterial({color: "#CFE6F2"})); pe.position.copy(prism.position); scene.add(pe);
  // fan of colors to the detector
  const fanPos = [], fanCol = [];
  for (let w = 380; w < 700; w += 5) { const y0 = 118 + (700 - w) / 320 * 80, y1 = 118 + (700 - w - 5) / 320 * 80, k = wlRGB(w).map(v => v / 255);
    fanPos.push(...P(590, 118).toArray(), ...P(830, y0).toArray(), ...P(830, y1).toArray()); for (let j = 0; j < 3; j++) fanCol.push(...k); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.Float32BufferAttribute(fanPos, 3)); fg.setAttribute("color", new THREE.Float32BufferAttribute(fanCol, 3));
  scene.add(new THREE.Mesh(fg, new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending})));
  // detector: a box with the star's spectrum (dark lines included) on its face
  const detC = document.createElement("canvas"); detC.width = 8; detC.height = 320; const detTex = new THREE.CanvasTexture(detC); detTex.colorSpace = THREE.SRGBColorSpace;
  const dark = new THREE.MeshStandardMaterial({color: "#2B3D4F", roughness: .7});
  const det = new THREE.Mesh(new THREE.BoxGeometry(26, 100, 50), [new THREE.MeshBasicMaterial({map: detTex}), dark, dark, dark, dark, dark]); det.position.copy(P(845, 158)); scene.add(det);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(40, 80), new THREE.MeshBasicMaterial({map: detTex})); face.rotation.y = -Math.PI / 2; face.position.copy(P(831, 158)); scene.add(face);
  let lastSrc = "";
  const L = [["star", 60, 170], ["telescope", 300, 170], ["slit", 424, 185], ["prism", 570, 190], ["detector", 845, 220]].map(([t, x, y]) => ({el: label(view, t, "#D9F2E6", 18), p: P(x, y)}));   /* Colin 2026-12-24: bigger picture, bigger words */
  const note = label(view, "A real spectrometer spreads the light out much wider, so thin dark lines are easy to see.", "#9CC0B0", 15, 400); note.style.cssText += ";left:12px;top:8px;transform:none;white-space:normal;max-width:38%;text-align:left";
  const o = {yaw: -6, pitch: 10, yawT: -6, pitchT: 10}; view.resize();
  function frame(now){
    if (isOn("t3")) { ease(o); orbit(cam, o, 585, new THREE.Vector3(-25, -14, 0));
      const key = src3.get(), s = SRC[key], c = col3(starRGB(s.T));
      if (key !== lastSrc) { lastSrc = key; const g = detC.getContext("2d");
        for (let i = 0; i < 320; i++) { const w = 700 - i, k = wlRGB(w), dk = s.el.some(e => LINES[e].some(l => Math.abs(l - w) < .8)); g.fillStyle = dk ? "#000" : `rgb(${k[0]},${k[1]},${k[2]})`; g.fillRect(0, i, 8, 1); }
        detTex.needsUpdate = true; }
      smat.uniforms.tint.value.copy(c); sg.material.color.copy(c); dashMat.color.copy(c).lerp(new THREE.Color("#FFFFFF"), .3);
      const sh = (now / 30) % 20; dashes.forEach((d, i) => { const x = 90 + ((i * 20 + sh) % 140); d.position.copy(P(x, 115)); d.visible = x < 222; });
      renderer.render(scene, cam); L.forEach(l => place(view, cam, l.el, l.p)); note.style.display = view.W < 480 ? "none" : ""; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ======================================================================
// Tab 4: eye vs. camera. The same patch of stars, on a sky you can look around.
// ======================================================================
function tab4(){
  const view = makeView($("c4"), "Drag the sky to look around."), {renderer, cv} = view;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 640 / 460, .1, 5000); view.cams.push(cam);
  const K = .14, dirOf = (x, y, j) => { const az = ((x - 320) * K + j * 90) * Math.PI / 180, alt = (35 + (230 - y) * K) * Math.PI / 180; return new THREE.Vector3(Math.cos(alt) * Math.sin(az), Math.sin(alt), -Math.cos(alt) * Math.cos(az)).multiplyScalar(1000); };
  // four copies of the patch around the sky (the named stars only in the first)
  const stars = []; for (let j = 0; j < 4; j++) SKY.forEach(p => { if (p.n && j) return; stars.push({p, d: dirOf(p.x, p.y, j)}); });
  const n = stars.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), siz = new Float32Array(n);
  stars.forEach((s, i) => pos.set(s.d.toArray(), i * 3));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("size", new THREE.BufferAttribute(siz, 1));
  const pm = new THREE.ShaderMaterial({uniforms: {px: {value: 1}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "attribute float size; attribute vec3 color; varying vec3 vC; varying float vS; uniform float px; void main(){ vC = color; vS = size; gl_PointSize = size * px; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec3 vC; varying float vS; void main(){ vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard; float core = smoothstep(0.42, 0.18, d); float halo = pow(1.0 - d, 2.0) * 0.55; gl_FragColor = vec4(vC * (core + halo), 1.0); }"});
  scene.add(new THREE.Points(g, pm));
  const ground = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshBasicMaterial({color: "#07111B", side: THREE.BackSide})); scene.add(ground);
  const hills = (() => { const c = document.createElement("canvas"); c.width = 2048; c.height = 64; const x = c.getContext("2d"); x.fillStyle = "#07111B"; let s = 4; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    x.beginPath(); x.moveTo(0, 64); for (let i = 0; i <= 2048; i += 16) x.lineTo(i, 64 - (8 + 14 * Math.sin(i / 120) + R() * 10)); x.lineTo(2048, 64); x.fill(); const t = new THREE.CanvasTexture(c); return t; })();
  const hr = new THREE.Mesh(new THREE.CylinderGeometry(890, 890, 80, 96, 1, true), new THREE.MeshBasicMaterial({map: hills, transparent: true, side: THREE.BackSide, depthWrite: false})); hr.position.y = 34; scene.add(hr);
  const title = label(view, "", "#D9F2E6", 16); title.style.cssText += ";left:16px;top:16px;transform:none";
  const names = SKY.filter(p => p.n).map(p => ({p, el: label(view, p.n, "#D9F2E6", 13), d: dirOf(p.x, p.y, 0)}));
  const o = {yaw: 0, pitch: 35, yawT: 0, pitchT: 35}; dragger(cv, (dx, dy) => { o.yawT -= dx * .2; o.pitchT = Math.max(5, Math.min(85, o.pitchT + dy * .15)); }); view.resize();
  let key = "";
  function frame(){
    if (isOn("t4")) { ease(o);
      const camMode = m4.get() === "cam", v = camMode ? +s4.value / 1000 : -.15, light = camMode ? Math.pow(60 * 30, v) : .6;
      const sat = camMode ? clamp((Math.log10(light) - .2) / 2.2, 0, 1) : .12, lim = camMode ? Math.log10(light) / 3.3 : 0, k2 = camMode + "|" + v;
      if (k2 !== key) { key = k2; const kpx = view.W / 640;
        stars.forEach((s, i) => { const p = s.p, bright = p.m + lim * 1.1; let r = 0; if (bright >= .55 || p.n) r = clamp(.6 + (bright - .5) * 2.2, .6, 5.5);
          const c = starRGB(p.T), mix = c.map(ch => 255 + (ch - 255) * sat), vivid = mix.map(ch => clamp(ch + (ch - 200) * sat * .6, 0, 255) / 255);
          const lc = new THREE.Color().setRGB(vivid[0], vivid[1], vivid[2], THREE.SRGBColorSpace); col.set([lc.r, lc.g, lc.b], i * 3); siz[i] = r ? (r > 1.6 ? r * 5.2 : r * 2.6 + 1.2) * kpx : 0; });
        g.attributes.color.needsUpdate = true; g.attributes.size.needsUpdate = true;
        const bgc = camMode ? [11 + 14 * v, 27 + 10 * v, 43 + 16 * v] : [11, 27, 43]; scene.background = new THREE.Color().setRGB(bgc[0] / 255, bgc[1] / 255, bgc[2] / 255, THREE.SRGBColorSpace);
        title.textContent = camMode ? "Camera" : "Your eyes at night"; }
      pm.uniforms.px.value = renderer.getPixelRatio();
      const y = o.yaw * Math.PI / 180, p = o.pitch * Math.PI / 180; cam.position.set(0, 0, 0); cam.lookAt(Math.cos(p) * Math.sin(y), Math.sin(p), -Math.cos(p) * Math.cos(y));
      renderer.render(scene, cam);
      names.forEach(nm => { if (camMode && sat > .5) place(view, cam, nm.el, nm.d, 14, -10, "left"); else nm.el.style.display = "none"; }); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ======================================================================
// Tab 5: size and brightness. The Sun and the star as globes you can spin.
// ======================================================================
function tab5(){
  const view = makeView($("c5"), "Drag to spin the stars."), {renderer, cv} = view;
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const cam = new THREE.OrthographicCamera(-500, 500, 200, -200, -3000, 3000); cam.position.z = 1500;
  const P = (x, y, z) => new THREE.Vector3(x - 500, 200 - y, z || 0);
  scene.add(bgPoints(120, 5, r => r * 1000 - 500, r => r * 400 - 200, -1400));
  const sunMat = starMat(true), sun = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), sunMat); sun.scale.setScalar(28); sun.position.copy(P(150, 200)); scene.add(sun);
  sunMat.uniforms.tint.value.copy(col3(starRGB(5500)));
  const sg = glowSprite("#FFFFFF", .5); sg.material.color.copy(col3(starRGB(5500))); sg.scale.setScalar(28 * 2.2 * 2.3); sg.position.copy(P(150, 200, -1000)); scene.add(sg);
  const mat = starMat(true), star = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), mat); star.position.copy(P(640, 200)); scene.add(star);
  const glow = glowSprite("#FFFFFF", .5); glow.position.copy(P(640, 200, -1000)); scene.add(glow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(15, 16.5, 48), new THREE.MeshBasicMaterial({color: "#9CC0B0"})); ring.position.copy(P(640, 200, 900)); scene.add(ring);
  const L1 = label(view, "the Sun", "#D9F2E6", 15), L2 = label(view, "for comparison", "#9CC0B0", 12, 400), L3 = label(view, "this star", "#D9F2E6", 15);
  const o = {yaw: 0, pitch: .3, yawT: 0, pitchT: .3}; dragger(cv, (dx, dy) => { o.yawT += dx * .012; o.pitchT = Math.max(-1.3, Math.min(1.3, o.pitchT + dy * .01)); });
  view.onR = () => {}; view.resize();
  function frame(){
    if (isOn("t5")) { o.yaw += (o.yawT - o.yaw) * .18; o.pitch += (o.pitchT - o.pitch) * .18;
      const R = R5(+$("s5r").value), C = T5(+$("s5t").value), c = col3(starRGB(C)), lum = R * R * Math.pow((C + 273) / 5773, 4);
      const r = Math.max(1.5, 28 * Math.pow(R, .42)); const rTrue = r; star.scale.setScalar(Math.min(r, 170)); mat.uniforms.tint.value.copy(c);
      const gl = clamp(1.4 + Math.log10(Math.max(lum, 1e-4)) * .35, .6, 3.2); glow.scale.setScalar(Math.max(Math.min(r, 170) * 1.6, 18) * Math.min(gl, r > 170 ? 1.25 : 9) * 2.3); glow.material.color.copy(c); glow.material.opacity = clamp(.25 + Math.log10(Math.max(lum, 1e-4)) * .12, .08, .75);
      ring.visible = r < 6; [sun, star].forEach(m => m.rotation.set(o.pitch, o.yaw, 0));
      renderer.render(scene, cam);
      place(view, cam, L1, P(150, 200 + 28 + 25)); place(view, cam, L2, P(150, 200 + 28 + 43));
      L3.textContent = rTrue > 170 ? "this star (far bigger than shown)" : "this star"; place(view, cam, L3, P(640, Math.min(200 + Math.min(r, 170) + 22, 388))); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (webglOK()) { tab1(); tab2(); tab3(); tab4(); tab5(); }
