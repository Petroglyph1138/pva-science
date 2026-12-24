// Shared 3D kit for the motion lessons (Ch9): view + labels, sky, ground textures, trees, people, race car, bus, car, truck, house.
// 1 unit = 1 meter. Vehicles point toward +x; their right side is +z. Everything is drawn in code, so there are no model files to load.
import * as THREE from "./three-pva.min.js";
export {THREE};

export function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }
export const mod = (a, n) => ((a % n) + n) % n;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// ---------- textures ----------
function canvasTex(w, h, draw, rx, ry){ const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (rx) t.repeat.set(rx, ry); return t; }
function speckle(g, w, h, base, amp, seed){ const im = g.createImageData(w, h), R = rng(seed); for (let i = 0; i < w * h; i++) { const n = (R() - .5) * amp; for (let k = 0; k < 3; k++) im.data[i * 4 + k] = base[k] + n; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); }
function blotches(g, w, h, n, cols, r0, r1, seed){ const R = rng(seed); for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = r0 + R() * (r1 - r0), c = cols[Math.floor(R() * cols.length)];
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, c); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } } }
export const tex = {
  asphalt: (rx, ry, dark) => canvasTex(256, 256, (g, w, h) => { speckle(g, w, h, dark ? [66, 69, 74] : [92, 95, 99], 34, 5); blotches(g, w, h, 14, ["rgba(20,20,24,.16)", "rgba(200,200,205,.07)"], 20, 70, 9); }, rx, ry),
  concrete: (rx, ry) => canvasTex(256, 256, (g, w, h) => { speckle(g, w, h, [186, 184, 178], 16, 7); blotches(g, w, h, 12, ["rgba(90,88,80,.12)", "rgba(255,255,255,.12)"], 20, 60, 3); g.fillStyle = "rgba(70,70,70,.4)"; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); }, rx, ry),
  grass: (rx, ry) => canvasTex(512, 512, (g, w, h) => { speckle(g, w, h, [92, 128, 58], 30, 11); blotches(g, w, h, 40, ["rgba(50,90,30,.28)", "rgba(160,170,80,.2)", "rgba(70,110,40,.25)"], 20, 80, 21);
    const R = rng(33); for (let i = 0; i < 5200; i++) { const x = R() * w, y = R() * h, l = 3 + R() * 6; g.strokeStyle = R() < .5 ? "rgba(48,84,28,.55)" : "rgba(158,186,92,.45)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 4, y - l); g.stroke(); } }, rx, ry),
  siding: (rx, ry) => canvasTex(128, 128, (g, w, h) => { speckle(g, w, h, [236, 226, 208], 8, 4); for (let y = 0; y < h; y += 16) { const q = g.createLinearGradient(0, y, 0, y + 16); q.addColorStop(0, "rgba(70,55,35,.38)"); q.addColorStop(.2, "rgba(0,0,0,0)"); q.addColorStop(1, "rgba(255,255,255,.12)"); g.fillStyle = q; g.fillRect(0, y, w, 16); } }, rx, ry),
  shingle: (rx, ry) => canvasTex(256, 256, (g, w, h) => { speckle(g, w, h, [126, 62, 52], 26, 8); const R = rng(5); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const x = c * 32 + (r % 2) * 16, y = r * 32; g.fillStyle = "rgba(" + (R() < .5 ? "30,10,8," : "255,190,160,") + (R() * .16) + ")"; g.fillRect(x, y, 32, 32); g.fillRect(x - w, y, 32, 32); g.fillStyle = "rgba(30,10,8,.5)"; g.fillRect(x, y, 1.5, 32); g.fillRect(x, y + 30, 32, 2.5); g.fillRect(x - w, y + 30, 32, 2.5); } }, rx, ry),
  brick: (rx, ry, base) => canvasTex(256, 256, (g, w, h) => { speckle(g, w, h, [196, 188, 176], 10, 8); const R = rng(15); base = base || [158, 88, 66]; for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { const k = .85 + R() * .3; g.fillStyle = "rgb(" + base.map(v => Math.round(v * k)).join(",") + ")"; g.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14); } }, rx, ry),
  crowd: (rx, ry) => canvasTex(512, 128, (g, w, h) => { g.fillStyle = "#6E7884"; g.fillRect(0, 0, w, h); const R = rng(77), C = ["#D9480F", "#F1F3F5", "#1C7ED6", "#F2B705", "#2B2F36", "#2F9E44", "#C92A2A"]; for (let y = 6; y < h; y += 16) for (let x = 0; x < w; x += 9) { if (R() < .12) continue; const X = x + R() * 3; g.fillStyle = C[Math.floor(R() * C.length)]; g.fillRect(X, y + 6, 7, 9); g.fillStyle = ["#E8B98F", "#8D5A3B", "#C98F62"][Math.floor(R() * 3)]; g.beginPath(); g.arc(X + 3.5, y + 3, 3, 0, 7); g.fill(); } }, rx, ry),
};
export function textTex(text, w, h, bg, fg, font){ const t = canvasTex(w, h, g => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } g.fillStyle = fg; g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 2); }); return t; }

// ---------- materials ----------
export const std = (color, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({color, roughness: rough === undefined ? .75 : rough, metalness: metal || 0}, extra));
export const paint = (color) => new THREE.MeshPhysicalMaterial({color, roughness: .38, metalness: .1, clearcoat: 1, clearcoatRoughness: .12});
export const M = {rubber: std("#17181A", .9), black: std("#1C1F23", .6), dark: std("#2B3037", .55, .2), steel: std("#AEB6BD", .3, .85), white: std("#F4F5F6", .6),
  glass: new THREE.MeshPhysicalMaterial({color: "#BFD9E6", roughness: .06, metalness: 0, transparent: true, opacity: .12, envMapIntensity: .7, side: THREE.DoubleSide, depthWrite: false}),
  lamp: std("#FFF6D8", .2, 0, {emissive: "#FFE9A8", emissiveIntensity: .5}), red: std("#C81E1E", .35, 0, {emissive: "#A01010", emissiveIntensity: .35})};

// ---------- geometry helpers ----------
export function mesh(geo, mat, x, y, z, parent){ const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
export function rbox(w, h, d, r){ r = Math.min(r === undefined ? .05 : r, w / 2.01, h / 2.01, d / 2.01); const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;   // a box with rounded edges
  s.moveTo(-a, -b - 0); s.absarc(a, -b, .0001, -Math.PI / 2, 0); s.absarc(a, b, .0001, 0, Math.PI / 2); s.absarc(-a, b, .0001, Math.PI / 2, Math.PI); s.absarc(-a, -b, .0001, Math.PI, Math.PI * 1.5);
  const g = new THREE.ExtrudeGeometry(s, {depth: Math.max(.001, d - 2 * r), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 1}); g.translate(0, 0, -(d - 2 * r) / 2); return g; }
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (r, l, n, r2) => new THREE.CylinderGeometry(r, r2 === undefined ? r : r2, l, n || 20);
export function tube(pts, r, seg){ return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg || 24, r, 8); }
export function rod(a, b, r, mat, parent){ const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = mesh(cyl(r, A.distanceTo(B), 8), mat, 0, 0, 0, parent); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return m; }
// a smooth body: rounded cross-sections [x, bottom, top, half width, squareness, z center] joined along x
export function loft(secs, n){ n = n || 28; if (secs[0][0] < secs[secs.length - 1][0]) secs = secs.slice().reverse(); /* front to back, so the faces point outward */ const P = [], I = [], uv = [];
  secs.forEach(([x, y0, y1, w, k, zc], i) => { k = k || 3; const cy = (y0 + y1) / 2, h = (y1 - y0) / 2; for (let j = 0; j <= n; j++) { const a = j / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(x, cy + Math.sign(s) * Math.pow(Math.abs(s), 2 / k) * h, (zc || 0) + Math.sign(c) * Math.pow(Math.abs(c), 2 / k) * w); uv.push(i / (secs.length - 1), j / n); } });
  const m = n + 1; for (let i = 0; i + 1 < secs.length; i++) for (let j = 0; j < n; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; I.push(a, b, c, b, d, c); }
  [0, secs.length - 1].forEach((i, e) => { const s = secs[i], c = P.length / 3; P.push(s[0], (s[1] + s[2]) / 2, s[5] || 0); uv.push(e, .5); for (let j = 0; j < n; j++) e ? I.push(c, i * m + j, i * m + j + 1) : I.push(c, i * m + j + 1, i * m + j); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < secs.length; i++) { const a = i * m, b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  return g; }
// join all the still parts that share a material into one mesh, so a scene draws quickly on a Chromebook. Objects marked userData.keep stay separate.
export function bake(group){ group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), by = new Map(), gone = [];
  (function walk(o){ if (o !== group && o.userData.keep) return; if (o.isMesh && !o.isInstancedMesh) { const k = o.material.uuid + o.castShadow; if (!by.has(k)) by.set(k, {mat: o.material, cast: o.castShadow, list: []}); by.get(k).list.push([o.geometry, inv.clone().multiply(o.matrixWorld)]); gone.push(o); } o.children.slice().forEach(walk); })(group);
  gone.forEach(o => { if (!o.children.length) o.parent.remove(o); else o.geometry = new THREE.BufferGeometry(); });
  by.forEach(({mat, cast, list}) => { const P = [], N = [], U = []; list.forEach(([g, m]) => { const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m), n = q.attributes.position.count; for (let i = 0; i < n * 3; i++) { P.push(q.attributes.position.array[i]); N.push(q.attributes.normal.array[i]); } for (let i = 0; i < n * 2; i++) U.push(q.attributes.uv ? q.attributes.uv.array[i] : 0); });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); const o = new THREE.Mesh(g, mat); o.castShadow = cast && !mat.transparent; o.receiveShadow = !mat.transparent; group.add(o); });
  return group; }

// ---------- the view: a 3D picture with HTML labels on top, in place of a flat canvas ----------
export function makeView(flat, aspect, aria){
  const host = document.createElement("div"); host.className = "w3d"; flat.parentNode.insertBefore(host, flat);
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const cv = renderer.domElement; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", aria); host.appendChild(cv); flat.remove();
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("aria-hidden", "true"); host.appendChild(svg);
  const labels = document.createElement("div"); labels.setAttribute("aria-hidden", "true"); host.appendChild(labels);
  const view = {host, renderer, cv, svg, labels, W: 600, H: 360, k: 1, onResize: null};
  const resize = () => { const W = host.clientWidth; if (!W) return; view.W = W; view.H = Math.round(W * aspect); view.k = clamp(W / 600, .72, 1.05); renderer.setSize(W, view.H, false); cv.style.height = view.H + "px"; if (view.onResize) view.onResize(); };
  new ResizeObserver(resize).observe(host); view.resize = resize; return view; }
export function makeLabel(view, cls){ const el = document.createElement("div"); el.className = "tagl " + (cls || ""); view.labels.appendChild(el);
  return {el, set(text, x, y){ if (el.textContent !== text) el.textContent = text; el.style.display = ""; el.style.fontSize = (14 * view.k).toFixed(1) + "px"; const w = el.offsetWidth / 2 + 4, h = el.offsetHeight / 2 + 4; el.style.transform = "translate(" + clamp(x, w, view.W - w).toFixed(1) + "px," + clamp(y, h, view.H - h).toFixed(1) + "px) translate(-50%,-50%)"; }, hide(){ el.style.display = "none"; }}; }
export function svgEl(view, tag, attrs){ const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) e.setAttribute(k, attrs[k]); view.svg.appendChild(e); return e; }
const vv = new THREE.Vector3();
// where a 3D point lands on the picture. front = false when it is behind the camera
export function project(view, cam, p){ vv.copy(p).applyMatrix4(cam.matrixWorldInverse); const front = vv.z < -.05; vv.applyMatrix4(cam.projectionMatrix); return {x: (vv.x + 1) / 2 * view.W, y: (1 - vv.y) / 2 * view.H, front, on: front && Math.abs(vv.x) < 1 && Math.abs(vv.y) < 1}; }

// ---------- sky, sun and light ----------
let skyCache = null;
export function daylight(view, scene, opt){ opt = opt || {};
  if (!skyCache) { const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; const g = c.getContext("2d"), q = g.createLinearGradient(0, 0, 0, 1024);
    [[0, "#2F6FB5"], [.3, "#5B9AD6"], [.44, "#A9CDE8"], [.5, "#DCE9EF"], [.505, "#93A58A"], [1, "#6E7F5C"]].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(0, 0, 2048, 1024);
    const R = rng(91); for (let k = 0; k < 26; k++) { const x = R() * 2048, y = 250 + R() * 190, s = (.35 + R() * .8) * (1 - (y - 250) / 330); for (let i = 0; i < 34; i++) { const cx = x + (R() - .5) * 260 * s, cy = y - R() * 52 * s, r = (16 + R() * 36) * s; for (const o of [-2048, 0, 2048]) { const w = g.createRadialGradient(cx + o, cy, 0, cx + o, cy, r); w.addColorStop(0, "rgba(255,255,255,.34)"); w.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = w; g.fillRect(cx + o - r, cy - r, r * 2, r * 2); } } }
    skyCache = c; }
  const t = new THREE.CanvasTexture(skyCache); t.colorSpace = THREE.SRGBColorSpace; t.mapping = THREE.EquirectangularReflectionMapping; scene.background = t; scene.backgroundIntensity = 1.05;
  const pm = new THREE.PMREMGenerator(view.renderer); scene.environment = pm.fromEquirectangular(t).texture; scene.environmentIntensity = .75; pm.dispose();
  scene.fog = new THREE.Fog("#CFDFE8", opt.near || 70, opt.far || 230);
  const sun = new THREE.DirectionalLight("#FFF1DC", 2.6); const o = opt.sun || [-14, 26, 16]; sun.position.set(...o); sun.castShadow = true; sun.shadow.mapSize.set(opt.map || 2048, opt.map || 2048); const s = opt.size || 24; Object.assign(sun.shadow.camera, {left: -s, right: s, top: s, bottom: -s, near: 1, far: 90}); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; sun.shadow.radius = 3; scene.add(sun, sun.target);
  return {sun, follow(x, z){ sun.position.set(x + o[0], o[1], z + o[2]); sun.target.position.set(x, 0, z); }}; }
export function ground(w, d, map, x, y, z, parent, rough){ const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std("#FFFFFF", rough || .95, 0, {map})); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; parent.add(m); return m; }

// ---------- trees: leafy cards lit like a round crown ----------
let leafMat = null, barkMat = null; const treeGeo = [];
function leafTex(){ return canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); const R = rng(17), C = ["#3F6B2A", "#4F7F33", "#5F9140", "#6FA24A", "#35592A"]; for (let i = 0; i < 210; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; g.save(); g.translate(x, y); g.rotate(R() * 6.283); g.fillStyle = C[Math.floor(R() * 5)]; g.beginPath(); g.ellipse(0, 0, 5 + R() * 5, 11 + R() * 7, 0, 0, 7); g.fill(); g.restore(); } }); }
function crown(seed){ const R = rng(seed), P = [], N = [], U = [], lobes = []; for (let i = 0; i < 7; i++) lobes.push([(R() - .5) * 2.3, 3.9 + R() * 1.9, (R() - .5) * 2.3, 1.05 + R() * .5]); lobes.push([0, 5.6, 0, 1.3]);
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), c = new THREE.Vector3(0, 4.4, 0);
  lobes.forEach(l => { for (let i = 0; i < 26; i++) { const u = R() * 2 - 1, a = R() * 6.283, k = Math.sqrt(1 - u * u), r = l[3] * (.55 + R() * .45), px = l[0] + k * Math.cos(a) * r, py = l[1] + u * r * .85, pz = l[2] + k * Math.sin(a) * r, s = .55 + R() * .35; q.setFromEuler(e.set(R() * 6.283, R() * 6.283, R() * 6.283));
    [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { v.set(x * s, y * s, 0).applyQuaternion(q); v.x += px; v.y += py; v.z += pz; P.push(v.x, v.y, v.z); v.sub(c).normalize(); N.push(v.x, v.y * .8 + .25, v.z); U.push((x + 1) / 2, (y + 1) / 2); }); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); return g; }
// list: [x, z, scale]
export function trees(list, parent){ if (!leafMat) { const lt = leafTex(); leafMat = new THREE.MeshStandardMaterial({map: lt, alphaTest: .45, side: THREE.DoubleSide, roughness: .9, envMapIntensity: .6}); leafMat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize(vNormal);"); }; barkMat = std("#6A4E38", .95); treeGeo.push(crown(5), crown(29), crown(71)); }
  const tr = new THREE.CylinderGeometry(.13, .24, 4.4, 9); tr.translate(0, 2.2, 0); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const tm = new THREE.InstancedMesh(tr, barkMat, list.length); tm.castShadow = true; parent.add(tm); const per = [[], [], []];
  list.forEach(([x, z, s], i) => { q.setFromAxisAngle(up, i * 2.4); m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(s, s, s)); tm.setMatrixAt(i, m4); per[i % 3].push(m4.clone()); });
  per.forEach((L, k) => { if (!L.length) return; const c = new THREE.InstancedMesh(treeGeo[k], leafMat, L.length); L.forEach((m, i) => c.setMatrixAt(i, m)); c.castShadow = true; c.receiveShadow = true; c.frustumCulled = false; c.customDepthMaterial = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: leafMat.map, alphaTest: .45}); parent.add(c); }); tm.frustumCulled = false; }

// ---------- people ----------
// faces +x. pose: "stand" (feet at y = 0) or "sit" (hips at y = 0)
export function person(o){ o = Object.assign({shirt: "#3D6E9E", pants: "#2E3A48", skin: "#C98F62", hair: "#2B1D14", pose: "stand", long: false}, o); const g = new THREE.Group(), sk = std(o.skin, .65), sh = std(o.shirt, .85), pa = std(o.pants, .85), ha = std(o.hair, .85), hip = o.pose === "sit" ? 0 : .84;
  mesh(loft([[-.12, hip + .02, hip + .54, .1, 2.4], [-.1, hip - .04, hip + .57, .2, 2.6], [.02, hip - .06, hip + .58, .225, 2.6], [.1, hip - .02, hip + .54, .19, 2.4], [.13, hip + .06, hip + .46, .1, 2.2]], 20), sh, 0, 0, 0, g);
  rod([0, hip + .54, 0], [.01, hip + .68, 0], .055, sk, g);
  const hy = hip + .77, head = mesh(new THREE.SphereGeometry(.115, 24, 18), sk, .015, hy, 0, g); head.scale.set(1.02, 1.2, .9);
  const cap = mesh(new THREE.SphereGeometry(.126, 24, 14, 0, Math.PI * 2, 0, Math.PI * .5), ha, -.005, hy + .02, 0, g); cap.scale.set(1.04, 1.16, .96); cap.rotation.z = .32;
  if (o.long) mesh(loft([[-.165, hy - .1, hy + .05, .04, 2], [-.15, hy - .2, hy + .09, .085, 2.1], [-.1, hy - .24, hy + .12, .115, 2.1], [-.04, hy - .2, hy + .13, .123, 2.1], [.0, hy - .1, hy + .12, .118, 2.1], [.03, hy - .01, hy + .1, .105, 2]], 18), ha, 0, 0, 0, g);
  [-.042, .042].forEach(z => { mesh(new THREE.SphereGeometry(.014, 10, 8), M.black, .117, hy + .012, z, g); mesh(new THREE.SphereGeometry(.026, 10, 8), sk, .0, hy - .005, z * 2.6, g); }); mesh(new THREE.SphereGeometry(.02, 10, 8), sk, .135, hy - .02, 0, g); const mo = mesh(new THREE.SphereGeometry(.022, 10, 6), std("#8E4A3C", .7), .11, hy - .062, 0, g); mo.scale.set(.5, .3, 1.2);
  const cap2 = (a, b, r, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), c = mesh(new THREE.CapsuleGeometry(r, A.distanceTo(B), 4, 10), m, 0, 0, 0, g); c.position.copy(A).add(B).multiplyScalar(.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
  [-1, 1].forEach(s => { const S = [0, hip + .47, s * .22];
    if (o.arms === "wheel") { cap2(S, [.2, hip + .25, s * .24], .045, sh); cap2([.2, hip + .25, s * .24], [.42, hip + .33, s * .15], .037, sk); }
    else if (o.pose === "sit") { cap2(S, [.05, hip + .22, s * .25], .045, sh); cap2([.05, hip + .22, s * .25], [.27, hip + .16, s * .13], .037, sk); }
    else { cap2(S, [.0, hip + .22, s * .26], .045, sh); cap2([.0, hip + .22, s * .26], [.05, hip - .02, s * .26], .036, sk); }
    if (o.pose === "sit") { cap2([.02, hip + .04, s * .1], [.42, hip + .06, s * .11], .075, pa); cap2([.42, hip + .05, s * .11], [.44, hip - .34, s * .11], .055, pa); }
    else { cap2([0, hip, s * .1], [.01, .12, s * .11], .07, pa); const f = mesh(rbox(.26, .09, .1, .035), M.white, .06, .05, s * .11, g); f.castShadow = true; } });
  return bake(g); }

// ---------- wheels ----------
function wheel(r, w, rim, race){ const g = new THREE.Group(); g.userData.keep = true; const p = [], h = w / 2; [[r * .6, -h * .92], [r * .9, -h], [r * .975, -h * .82], [r, -h * .5], [r, h * .5], [r * .975, h * .82], [r * .9, h], [r * .6, h * .92]].forEach(a => p.push(new THREE.Vector2(a[0], a[1])));
  mesh(new THREE.LatheGeometry(p, 36), M.rubber, 0, 0, 0, g).rotation.x = Math.PI / 2;
  const d = mesh(cyl(r * .62, w * .8, 28), rim, 0, 0, 0, g); d.rotation.x = Math.PI / 2;
  [-1, 1].forEach(s => { for (let k = 0; k < (race ? 10 : 5); k++) { const a = k * Math.PI * 2 / (race ? 10 : 5), b = mesh(box(r * .48, r * (race ? .05 : .12), .02), race ? M.steel : M.dark, Math.cos(a) * r * .33, Math.sin(a) * r * .33, s * w * .41, g); b.rotation.z = a; } mesh(cyl(r * .13, .03, 14), M.steel, 0, 0, s * w * .42, g).rotation.x = Math.PI / 2;
    if (race) { const t = mesh(new THREE.TorusGeometry(r * .8, r * .022, 6, 40), std("#F2C200", .6), 0, 0, s * h * .97, g); t.castShadow = false; } });
  return bake(g); }

// ---------- race car (5.6 m long) ----------
export function raceCar(color, num){ const g = new THREE.Group(), body = paint(color), wh = [], rim = M.dark, helmet = new THREE.Group(), halo = new THREE.Group(); helmet.userData.keep = halo.userData.keep = true;
  mesh(rbox(3.3, .05, 1.5, .02), M.black, -.35, .1, 0, g); mesh(rbox(1.0, .05, 1.0, .02), M.black, 1.5, .1, 0, g);
  mesh(loft([[2.72, .2, .3, .08, 2.4], [2.6, .19, .36, .13, 2.6], [2.1, .17, .47, .17, 3], [1.5, .15, .58, .22, 3.2], [.9, .13, .66, .31, 3.4], [.45, .13, .69, .37, 3.6]]), body, 0, 0, 0, g);                     // nose
  mesh(loft([[.5, .13, .68, .37, 3.6], [.2, .13, .56, .4, 3.8], [-.5, .13, .56, .42, 3.8], [-.62, .13, .72, .42, 3.6]]), body, 0, 0, 0, g);                                                            // open cockpit tub
  [-1, 1].forEach(s => { mesh(loft([[.5, .5, .7, .05, 2.4, s * .36], [.1, .5, .72, .055, 2.6, s * .37], [-.55, .5, .76, .065, 2.6, s * .36]], 14), body, 0, 0, 0, g);                                 // cockpit sides
    mesh(loft([[.42, .3, .58, .2, 4, s * .6], [.36, .2, .62, .28, 4, s * .6], [-.3, .16, .6, .3, 3.6, s * .58], [-1.1, .15, .48, .23, 3, s * .44], [-1.75, .16, .34, .1, 2.6, s * .26]], 24), body, 0, 0, 0, g);   // sidepods
    mesh(rbox(.03, .24, .4, .01), M.black, .435, .44, s * .6, g);
    mesh(tube([[.72, .66, 0], [.62, .85, s * .06], [.35, .97, s * .3], [-.15, .98, s * .36], [-.6, .84, s * .3]], .03), M.dark, 0, 0, 0, halo); });                                                        // halo
  rod([.74, .62, 0], [.66, .86, 0], .028, M.dark, halo); g.add(halo);
  mesh(loft([[-.55, .3, 1.02, .16, 2.4], [-.7, .25, 1.05, .2, 2.4], [-1.2, .2, .86, .19, 2.4], [-1.8, .2, .58, .13, 2.4], [-2.2, .22, .42, .07, 2.4]]), body, 0, 0, 0, g); const inl = mesh(new THREE.SphereGeometry(.1, 16, 12), M.black, -.54, .93, 0, g); inl.scale.set(.25, .8, 1.1);
  mesh(rbox(1.1, .34, .02, .008), body, -1.5, .72, 0, g);
  // wings
  mesh(rbox(.42, .03, 1.86, .012), M.black, 2.55, .16, 0, g); mesh(rbox(.2, .025, 1.7, .01), body, 2.36, .24, 0, g).rotation.z = .25; [-1, 1].forEach(s => mesh(rbox(.52, .2, .025, .01), body, 2.5, .2, s * .93, g));
  mesh(rbox(.34, .035, 1.2, .012), M.black, -2.42, .82, 0, g).rotation.z = .1; mesh(rbox(.2, .03, 1.2, .012), body, -2.56, .93, 0, g).rotation.z = .4; [-1, 1].forEach(s => mesh(rbox(.5, .52, .025, .01), body, -2.45, .72, s * .61, g)); rod([-2.35, .3, 0], [-2.42, .8, 0], .035, M.black, g); mesh(rbox(.06, .1, .12, .02), M.red, -2.36, .36, 0, g);
  // stripe and numbers
  const nt = std("#FFFFFF", .5, 0, {map: textTex(num, 128, 128, "#FFFFFF", "#14181D", "900 104px Arial, sans-serif")}), disc = new THREE.CircleGeometry(.15, 28);
  const n1 = mesh(disc, nt, 1.28, .643, 0, g); n1.rotation.set(-Math.PI / 2, .1, -Math.PI / 2, "XYZ"); n1.castShadow = false; [-1, 1].forEach(s => { const n = mesh(new THREE.CircleGeometry(.17, 28), nt, -.18, .42, s * .885, g); n.rotation.y = s > 0 ? 0 : Math.PI; n.castShadow = false; });
  // suspension and wheels
  [[1.75, .82, .3], [-1.75, .8, .4]].forEach(([x, z, w]) => [-1, 1].forEach(s => { [[.16, .2], [-.16, .2], [.12, .44], [-.12, .44]].forEach(([dx, y]) => rod([x + dx * 1.6, y + .04, s * .16], [x, y, s * (z - .1)], .016, M.black, g)); const q = wheel(.36, w, rim, true); q.position.set(x, .36, s * z); g.add(q); wh.push(q); }));
  // driver
  mesh(new THREE.SphereGeometry(.155, 24, 18), paint("#F2C200"), -.24, .8, 0, helmet).scale.set(1.08, 1.02, .92); mesh(new THREE.SphereGeometry(.157, 24, 10, -.9 + Math.PI, 1.8, 1.25, .5), M.black, -.235, .8, 0, helmet).scale.set(1.09, 1.03, .94); mesh(loft([[-.42, .5, .68, .16, 2.4], [-.22, .48, .68, .2, 2.4], [-.05, .46, .6, .14, 2.4]], 16), std("#263238", .8), 0, 0, 0, helmet); g.add(helmet);
  mesh(rbox(.04, .14, .26, .02), M.black, .2, .66, 0, g); [-1, 1].forEach(s => { mesh(new THREE.SphereGeometry(.045, 10, 8), std("#ECEFF1", .8), .18, .66, s * .13, g); rod([.18, .66, s * .13], [-.12, .56, s * .19], .035, std("#263238", .8), g); });
  bake(halo); bake(g); return {g, wh, helmet, halo, spin(d){ wh.forEach(w => w.rotation.z = -d / .36); }}; }

// ---------- school bus (10 m long). x = 0 is the rider's seat. seats every 0.8 m ----------
export const BUS = {rear: -4.6, front: 5.4, w: 1.22, floor: .95, pitch: .8};
export function schoolBus(){ const g = new THREE.Group(), Y = paint("#F2A900"), K = M.black, lin = std("#E6E6E0", .8, 0, {emissive: "#8E8E88", emissiveIntensity: .45}), seat = std("#3F7D62", .7, 0, {emissive: "#1F3F31", emissiveIntensity: .5}), wh = [], {rear, front, w, floor, pitch} = BUS, cab = 3.9, roof = 3.05;
  const L = cab - rear, cx = (cab + rear) / 2, y0 = .5, sill = 1.72, head = 2.64;
  [-1, 1].forEach(s => { mesh(rbox(L, sill - y0, .06, .02), Y, cx, (sill + y0) / 2, s * w, g); mesh(box(L - .1, sill - floor, .02), lin, cx, (sill + floor) / 2, s * (w - .05), g);
    mesh(rbox(L, .3, .06, .02), Y, cx, head + .14, s * w, g); mesh(box(L - .1, .26, .02), lin, cx, head + .13, s * (w - .05), g); [.78, 1.12, 1.6].forEach(y => mesh(box(L, .06, .02), K, cx, y, s * (w + .035), g));
    for (let x = rear; x <= cab + .01; x += .85) { mesh(box(.07, head - sill + .04, .05), K, x, (head + sill) / 2, s * w, g); } mesh(box(L, .03, .03), K, cx, 2.14, s * w, g);
    const gl = mesh(box(L, head - sill, .01), M.glass, cx, (head + sill) / 2, s * w, g); gl.castShadow = false;
    const t = mesh(new THREE.PlaneGeometry(2.6, .24), std("#FFFFFF", .6, 0, {map: textTex("SCHOOL BUS", 512, 48, "#F2A900", "#16181B", "900 44px Arial, sans-serif")}), cx + .1, 1.36, s * (w + .036), g); if (s < 0) t.rotation.y = Math.PI; t.castShadow = false; });
  const rf = mesh(loft([[rear - .03, 2.8, roof - .05, w, 4], [rear + .15, 2.76, roof, w + .03, 4], [cab - .1, 2.76, roof, w + .03, 4], [cab + .1, 2.8, roof - .08, w, 4]], 30), Y, 0, 0, 0, g); rf.castShadow = true; mesh(box(L - .1, .02, w * 2 - .1), lin, cx, 2.75, 0, g);
  mesh(box(L, .06, w * 2), std("#3A3F45", .9), cx, floor - .03, 0, g); mesh(rbox(.06, 1.25, w * 2, .02), Y, rear, 1.12, 0, g); mesh(rbox(.06, .46, w * 2, .02), Y, rear, 2.7, 0, g); [-.8, .8].forEach(z => mesh(rbox(.06, .8, .8, .02), Y, rear, 2.1, z, g)); mesh(rbox(.05, 1.25, w * 2 - .1, .02), lin, cab - .05, 1.12, -0, g);
  mesh(rbox(.06, .4, w * 2, .02), Y, cab, 2.72, 0, g); [-w + .05, 0, w - .05].forEach(z => mesh(box(.07, .9, .07), K, cab, 2.1, z, g)); const ws = mesh(box(.02, .85, w * 2 - .1), M.glass, cab, 2.1, 0, g); ws.castShadow = false;
  mesh(loft([[cab, .62, 1.68, 1.12, 5], [front - .5, .62, 1.6, 1.0, 5], [front - .1, .62, 1.46, .92, 5], [front, .7, 1.36, .85, 5]], 30), Y, 0, 0, 0, g); mesh(rbox(.05, .5, 1.0, .02), K, front, 1.05, 0, g); mesh(rbox(.12, .24, 2.3, .05), K, front + .06, .56, 0, g); mesh(rbox(.12, .24, 2.4, .05), K, rear - .06, .56, 0, g);
  [-1, 1].forEach(s => { const l = mesh(cyl(.12, .06, 20), M.lamp, front + .0, 1.08, s * .7, g); l.rotation.z = Math.PI / 2; mesh(cyl(.09, .05, 16), M.red, rear - .03, 1.4, s * 1.0, g).rotation.z = Math.PI / 2; mesh(cyl(.1, .05, 16), M.red, cab + .06, 2.72, s * .85, g).rotation.z = Math.PI / 2;
    [-2.6, 4.45].forEach(x => { mesh(cyl(.6, .1, 28), K, x, .52, s * (x > 4 ? 1.02 : w + .01), g).rotation.x = Math.PI / 2; const q = wheel(.48, .28, std("#D8D8D2", .5, .3)); q.position.set(x, .48, s * (x > 4 ? 1.0 : w - .06)); g.add(q); wh.push(q); }); });
  const own = new THREE.Group(); own.userData.keep = true; g.add(own); /* the back of the rider's own bench: hidden when you look out from that seat */
  for (let i = -5; i <= 4; i++) { const x = i * pitch - .28; [-1, 1].forEach(s => { const z = s * .73; if (x < rear + .2 || x > cab - .7) return; if (i === 0 && s > 0) { mesh(rbox(.11, .74, .43, .05), seat, x, floor + .74, z - .215, own).rotation.z = .1; mesh(rbox(.11, .74, .43, .05), seat, x, floor + .74, z + .215, g).rotation.z = .1; } else mesh(rbox(.11, .74, .86, .05), seat, x, floor + .74, z, g).rotation.z = .1; mesh(rbox(.46, .14, .86, .05), seat, x + .3, floor + .4, z, g); mesh(box(.3, .34, .05), M.dark, x + .28, floor + .17, z, g); }); }
  bake(g); return {g, wh, own, spin(d){ wh.forEach(q => q.rotation.z = -d / .48); }}; }

// ---------- family car (4.5 m). people sit at x = -0.15; the driver is on the left (-z) ----------
// the mirror face: a rounded plate whose picture is one side of the view behind the car (s = -1 left, 1 right)
function sideGlass(s){ const sh = new THREE.Shape(), a = .108, b = .064, r = .045; sh.moveTo(-a + r, -b); sh.lineTo(a - r, -b); sh.absarc(a - r, -b + r, r, -Math.PI / 2, 0); sh.absarc(a - r, b - r, r, 0, Math.PI / 2); sh.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); sh.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  const g = new THREE.ShapeGeometry(sh, 8), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) { const u = (P.getX(i) + a) / (2 * a), v = (P.getY(i) + b) / (2 * b); U.setXY(i, 1 - (s < 0 ? u * .5 : .5 + u * .5), v); } return g; }
export function sedan(color){ const glassM = [], mirrorMat = std("#C9D6DE", .08, .6), g = new THREE.Group(), P = paint(color), wh = [], top = new THREE.Group(), shell = new THREE.Mesh(); top.userData.keep = shell.userData.keep = true; g.add(shell);
  shell.castShadow = shell.receiveShadow = true; shell.material = P; shell.geometry = (loft([[-2.25, .42, .78, .72, 4], [-2.15, .3, .92, .82, 4.5], [-1.7, .24, .98, .89, 5], [-.8, .22, .96, .91, 5.5], [.6, .22, .95, .91, 5.5], [1.3, .24, .9, .88, 5], [1.95, .28, .78, .82, 4.5], [2.2, .36, .66, .7, 4]], 36));
  const gl = mesh(loft([[-1.75, .86, .98, .72, 5], [-1.15, .86, 1.36, .68, 4.5], [-.75, .86, 1.43, .67, 4.5], [.2, .86, 1.43, .67, 4.5], [.55, .86, 1.3, .68, 4.5], [1.12, .86, .95, .74, 5]], 32), M.glass, 0, 0, 0, top); gl.castShadow = false;
  mesh(loft([[-1.05, 1.36, 1.41, .56, 4], [-.8, 1.39, 1.465, .61, 4], [.2, 1.39, 1.465, .61, 4], [.42, 1.34, 1.4, .56, 4]], 26), P, 0, 0, 0, top);
  [-1, 1].forEach(s => { [[[1.12, .92, s * .73], [.38, 1.4, s * .6]], [[-.28, .92, s * .75], [-.3, 1.42, s * .635]], [[-1.72, .93, s * .72], [-.98, 1.4, s * .6]]].forEach(([a, b]) => rod(a, b, .034, P, top)); mesh(rbox(2.6, .03, .03, .01), M.dark, -.25, .955, s * .78, g); rod([.84, .95, s * .8], [.84, 1.0, s * .93], .018, M.black, g); mesh(loft([[.93, 1.0, 1.06, .05, 2.2, s * .99], [.905, .97, 1.09, .09, 2.4, s * 1.0], [.86, .955, 1.105, .115, 2.8, s * 1.01], [.8, .95, 1.11, .125, 3.2, s * 1.015]], 28), P, 0, 0, 0, g); mesh(loft([[.802, .948, 1.112, .127, 3.2, s * 1.015], [.786, .952, 1.108, .123, 3.2, s * 1.015]], 28), M.black, 0, 0, 0, g); const mg = new THREE.Mesh(sideGlass(s), mirrorMat); mg.position.set(.784, 1.03, s * 1.015); mg.rotation.y = -Math.PI / 2; g.add(mg); mg.userData.keep = true; glassM.push(mg); mesh(rbox(.16, .03, .03, .01), M.steel, -.5, .8, s * .915, g);
    mesh(box(.012, .5, .01), M.dark, -.3, .66, s * .912, g); const l = mesh(rbox(.1, .12, .36, .04), M.lamp, 2.13, .6, s * .52, g); mesh(rbox(.08, .14, .36, .04), M.red, -2.2, .72, s * .52, g);
    [-1.38, 1.38].forEach(x => { mesh(cyl(.385, .06, 28), M.black, x, .36, s * .875, g).rotation.x = Math.PI / 2; const q = wheel(.32, .2, std("#C9CED3", .35, .7)); q.position.set(x, .32, s * .83); g.add(q); wh.push(q); }); });
  mesh(rbox(.04, .14, .7, .02), M.black, 2.2, .44, 0, g); mesh(rbox(.02, .12, .5, .01), M.white, -2.26, .52, 0, g); [-.38, .38].forEach(z => { mesh(rbox(.14, .62, .5, .06), M.dark, -.5, .92, z, top); });
  bake(top); g.add(top); bake(g); return {g, wh, top, shell, glassM, paint: P, spin(d){ wh.forEach(q => q.rotation.z = -d / .32); }}; }

// ---------- box truck (6.6 m) ----------
export function boxTruck(){ const g = new THREE.Group(), P = paint("#B3261E"), wh = [], cream = std("#E9E4D8", .6);
  mesh(rbox(4.4, 2.2, 2.2, .05), cream, -1.0, 1.95, 0, g); mesh(rbox(6.2, .18, 1.6, .03), M.black, 0, .72, 0, g); [-1, 1].forEach(s => { mesh(box(4.3, .16, .02), P, -1.0, 1.15, s * 1.11, g); for (let x = -2.9; x < 1.1; x += .5) mesh(box(.03, 2.0, .02), std("#CFC9BB", .7), x, 1.95, s * 1.105, g); });
  mesh(loft([[1.35, .55, 2.3, 1.0, 6], [1.6, .5, 2.36, 1.04, 6], [2.1, .5, 2.3, 1.04, 6], [2.45, .5, 1.5, 1.03, 6], [3.2, .52, 1.3, .98, 5], [3.35, .6, 1.15, .9, 5]], 32), P, 0, 0, 0, g);
  const wsh = mesh(rbox(.04, .86, 1.7, .02), std("#6E93A8", .1, .2), 2.34, 1.86, 0, g); wsh.rotation.z = .4; [-1, 1].forEach(s => { mesh(rbox(.62, .56, .03, .02), std("#6E93A8", .1, .2), 1.88, 1.86, s * 1.03, g); mesh(cyl(.11, .06, 18), M.lamp, 3.36, .9, s * .66, g).rotation.z = Math.PI / 2; [2.4, -2.1].forEach(x => { const q = wheel(.45, .3, cream); q.position.set(x, .45, s * .92); g.add(q); wh.push(q); }); });
  mesh(rbox(.1, .22, 2.0, .04), M.steel, 3.4, .55, 0, g); bake(g); return {g, wh, spin(d){ wh.forEach(q => q.rotation.z = -d / .45); }}; }

// ---------- house: front faces +z, front wall at z = 0, door at x = 0 ----------
export function house(tint, roofTint, door){ const g = new THREE.Group(), wall = std(tint || "#FFFFFF", .9, 0, {map: tex.siding(.5, .4)}), trim = M.white, roofM = std(roofTint || "#FFFFFF", .95, 0, {map: tex.shingle(.45, .45)}), glass = std("#7FA3B8", .08, .25);
  const uvBox = (w, h, d) => { const b = box(w, h, d), P = b.attributes.position, N = b.attributes.normal, U = b.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, Math.abs(N.getX(i)) > .5 ? P.getZ(i) : P.getX(i), P.getY(i)); return b; };
  mesh(uvBox(10, 3.1, 7), wall, 0, 1.75, -3.5, g); mesh(box(10.1, .35, 7.1), std("#8C8A85", .95), 0, .15, -3.5, g);
  const gs = new THREE.Shape([[-5, 0], [5, 0], [0, 2.7]].map(p => new THREE.Vector2(...p))), gb = new THREE.ExtrudeGeometry(gs, {depth: 6.9, bevelEnabled: false}); mesh(gb, wall, 0, 3.28, -6.95, g);
  [-1, 1].forEach(s => { const r = mesh(uvBox(6.35, .14, 8), roofM, s * 2.72, 4.63, -3.5, g); r.rotation.z = -s * .495; mesh(box(6.35, .2, .06), trim, s * 2.72, 4.55, .52, g).rotation.z = -s * .495; });
  mesh(uvBox(.9, 2, .9), std("#FFFFFF", .95, 0, {map: tex.brick(1.2, 1.2)}), 2.6, 5.5, -4.6, g); mesh(box(1.05, .14, 1.05), std("#9A958C", .9), 2.6, 6.55, -4.6, g);
  mesh(rbox(1.0, 2.1, .1, .02), std(door || "#7A3E22", .55), 0, 1.4, .03, g); [[0, 2.5, 1.3, .12], [-.58, 1.42, .12, 2.24], [.58, 1.42, .12, 2.24]].forEach(([x, y, w, h]) => mesh(box(w, h, .14), trim, x, y, .04, g)); mesh(new THREE.SphereGeometry(.045, 12, 10), std("#D9B24A", .3, .8), .36, 1.35, .12, g); [[0, .9, .28], [0, .45, .5]].forEach(([y, , ], i) => mesh(box(1.8, .18, .5 + i * .4), std("#A9A69F", .9), 0, .27 - i * .16, .25 + i * .2, g));
  [-3, 3].forEach(x => { mesh(box(1.7, 1.35, .06), glass, x, 1.95, .01, g); [[0, .72, 1.95, .13], [0, -.72, 1.95, .13], [-.9, 0, .13, 1.5], [.9, 0, .13, 1.5], [0, 0, .06, 1.4], [0, 0, 1.7, .06]].forEach(([dx, dy, w, h]) => mesh(box(w, h, .1), trim, x + dx, 1.95 + dy, .04, g)); });
  mesh(cyl(.55, .06, 28), glass, 0, 4.35, -.02, g).rotation.x = Math.PI / 2; const to = mesh(new THREE.TorusGeometry(.56, .07, 10, 32), trim, 0, 4.35, .02, g);
  const bush = std("#46702F", .95), R = rng(8); [-4.2, -3.4, -2.5, -1.7, 1.7, 2.5, 3.4, 4.2].forEach(x => { for (let k = 0; k < 4; k++) mesh(new THREE.IcosahedronGeometry(.3 + R() * .14, 2), bush, x + (R() - .5) * .4, .32 + R() * .22, .75 + (R() - .5) * .25, g); });
  return bake(g); }
