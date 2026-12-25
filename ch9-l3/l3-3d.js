// Ch9 L3 in 3D (three.js): Tab 3 (accelerating or not? the car, its velocity arrows and the driver) and Tab 4 (a lap ends where it started).
// The page's main script still runs the buttons, the clock and the words, and hands each picture its state through PVA3D.
// If WebGL is missing, the flat pictures stay.
import {THREE, webglOK, clamp, rng, tex, textTex, std, M, mesh, rbox, box, cyl, rod, bake, makeView, makeLabel, svgEl, project, daylight, ground, trees, person, raceCar} from "../lib/pva-world.js?v=4";

const $ = (id) => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), BLUE = "#1C7ED6", PALE = "#8EC5F4";
const flatMat = (c, o) => new THREE.MeshBasicMaterial(Object.assign({color: c, toneMapped: false}, o));

// a flat band along a path. fn(s) gives [x, z, dx, dz]; o0 and o1 are offsets to the driver's right
function ribbon(fn, s0, s1, n, o0, o1, y, mat, parent){
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, [x, z, dx, dz] = fn(s); [o0, o1].forEach(o => { pos.push(x - dz * o, y, z + dx * o); nor.push(0, 1, 0); uv.push(s / 8, o / 8); }); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  mat.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m; }
function road(fn, s0, s1, n, half, parent, map){
  ribbon(fn, s0, s1, n, -half - 1.6, half + 1.6, -.06, std("#B9B49F", .95), parent); ribbon(fn, s0, s1, n, -half, half, 0, std("#FFFFFF", .95, 0, {map: map || tex.asphalt(1, 1)}), parent);
  [-1, 1].forEach(s => ribbon(fn, s0, s1, n, s * (half - .425) - .125, s * (half - .425) + .125, .03, std("#F4F5F6", .7), parent)); }
// red and white curb blocks, 2 m each
function curbs(fn, s0, s1, off, parent){ const L = [[], []]; for (let s = s0, n = 0; s < s1; s += 2, n++) { const [x, z, dx, dz] = fn(s); L[n % 2].push([x - dz * off, z + dx * off, Math.atan2(-dz, dx)]); }
  L.forEach((q, k) => { const m = new THREE.InstancedMesh(box(2.06, .12, 1), std(k ? "#F4F5F6" : "#C92A2A", .7), q.length), o = new THREE.Object3D(); q.forEach(([x, z, r], i) => { o.position.set(x, .02, z); o.rotation.y = r; o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.receiveShadow = true; m.frustumCulled = false; parent.add(m); }); }
// a velocity arrow lying level, pointing along +x until it is turned. set(x, y, z, heading, length)
function arrow3(color, r, parent){ const g = new THREE.Group(), m = flatMat(color), s = new THREE.Mesh(cyl(1, 1, 14), m), h = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 20), m); s.rotation.z = h.rotation.z = -Math.PI / 2; g.add(s, h); parent.add(g);
  return {g, set(x, y, z, a, len, k, head, wide){ k = r * (k || 1); g.visible = len > .05; const hl = head || Math.min(k * 5, len * .6), hw = wide || k * 2.5; g.position.set(x, y, z); g.rotation.y = a; s.scale.set(k, len - hl, k); s.position.x = (len - hl) / 2; h.scale.set(hw, hl, hw); h.position.x = len - hl / 2; }}; }

// ---------- Tab 3 ----------
const R3 = 100, S3 = 15;   // the turn: 15 m straight, then a quarter circle to the left with a 100 m radius
const MOVES = {launch: {v0: 0, v1: 27.8, x0: 0}, brake: {v0: 83.3, v1: 27.8, x0: 0}, steady: {v0: 83.3, v1: 83.3, x0: 0}, turn: {v0: 55.6, v1: 55.6, x0: 0}, park: {v0: 0, v1: 0, x0: 0}};
function setup3(){
  const view = makeView($("c3"), .6, "A race car with its velocity arrow before and now, and a close-up of the driver's body in the seat");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 90, far: 330, size: 22}), straight = (s) => [s, 0, 1, 0];
  const bend = (s) => { if (s <= S3) return [s, 0, 1, 0]; const a = Math.min((s - S3) / R3, Math.PI / 2), rest = Math.max(0, s - S3 - R3 * Math.PI / 2); return [S3 + R3 * Math.sin(a), -R3 * (1 - Math.cos(a)) - rest, Math.cos(a), -Math.sin(a)]; };
  ground(1400, 1400, tex.grass(60, 60), 100, -.12, 0, scene);
  const G = {line: new THREE.Group(), turn: new THREE.Group(), pit: new THREE.Group()}, R = rng(41); Object.values(G).forEach(g => scene.add(g));
  // the straight: start line, rail, stands and trees, so you can see the ground go by
  road(straight, -150, 420, 60, 6.5, G.line); [-7, 7].forEach(o => curbs(straight, -100, 330, o, G.line));
  const B = new THREE.Group(); for (let r = 0; r < 2; r++) for (let k = 0; k < 13; k++) mesh(box(.8, .02, .92), (r + k) % 2 ? M.black : M.white, 3.4 + r * .8, .03, -5.6 + k * .94, B).castShadow = false;
  for (let x = -90; x < 330; x += 6) mesh(box(.14, .9, .14), M.steel, x, .4, -11, B); mesh(box(440, .32, .08), M.steel, 110, .72, -10.9, B);
  const crowd = std("#FFFFFF", .9, 0, {map: tex.crowd(2, 1)}); [-30, 40, 180].forEach(X => { for (let r = 0; r < 6; r++) { mesh(box(42, .9, 1.4), std("#A9B0B6", .9), X, .45 + r * .9, -17 - r * 1.4, B); mesh(new THREE.PlaneGeometry(42, 1.2), crowd, X, 1.5 + r * .9, -16.9 - r * 1.4, B).castShadow = false; } });
  bake(B); G.line.add(B); const t1 = []; for (let x = -110; x < 380; x += 9) { t1.push([x + R() * 5, -34 - R() * 26, 1 + R() * .7]); } trees(t1, G.line);
  // the turn
  road(bend, -120, 330, 160, 6.5, G.turn); curbs(bend, S3 - 6, S3 + 160, -7, G.turn); curbs(bend, S3 + 10, S3 + 150, 7, G.turn);
  const t2 = []; for (let i = 0; i < 900 && t2.length < 90; i++) { const x = -90 + R() * 330, z = -230 + R() * 290; let ok = true; for (let s = -120; s < 330 && ok; s += 6) { const p = bend(s); if (Math.hypot(p[0] - x, p[1] - z) < 24) ok = false; } if (ok && !(z > 0 && z < 40)) t2.push([x, z, .9 + R() * .7]); } trees(t2, G.turn);
  // the pit lane
  road(straight, -90, 110, 20, 5, G.pit, tex.concrete ? tex.concrete(1, 1) : undefined); const P = new THREE.Group(); for (let k = -5; k < 7; k++) { const X = k * 9; mesh(box(9, 5.4, 9), std("#C9CED3", .8), X, 2.7, -14, P); mesh(box(9, .6, 11), M.dark, X, 5.6, -13.4, P); mesh(box(7, 3.7, .2), std("#3A424B", .6), X, 1.85, -9.45, P); mesh(box(7, .5, .16), std(["#D9480F", "#1C6FC4", "#2B8A3E"][((k % 3) + 3) % 3], .5), X, 4.4, -9.4, P); }
  [-3.4, 3.4].forEach(x => mesh(box(.12, .02, 3.6), M.white, x, .04, 0, P)); bake(P); G.pit.add(P);
  const car = raceCar("#D40000", "44"); scene.add(car.g); const now = arrow3(BLUE, .13, scene), was = arrow3(PALE, .11, scene);
  // the driver close-up: its own small scene, with a seat cut open so the body shows
  const s2 = new THREE.Scene(); s2.background = new THREE.Color("#E9EFF5"); s2.environment = scene.environment; s2.environmentIntensity = .8; const L2 = new THREE.DirectionalLight("#FFFFFF", 2); L2.position.set(-1, 3, 3); s2.add(L2);
  const seat = new THREE.Group(), sm = std("#39434E", .8); mesh(rbox(.62, .12, .56, .05), sm, .12, -.17, 0, seat); const bk = mesh(rbox(.1, .5, .5, .04), sm, -.25, .12, 0, seat); bk.rotation.z = .06; const rest = new THREE.Group(); mesh(rbox(.1, .2, .26, .04), sm, -.37, .8, 0, rest); rod([-.29, .3, 0], [-.38, .75, 0], .025, M.steel, rest); s2.add(bake(rest));   /* left out of the view from behind, where it would hide the head */ mesh(rbox(1.5, .04, .9, .02), std("#AEB8C2", .8), .2, -.42, 0, seat); s2.add(bake(seat));
  const D = person({pose: "sit", arms: "wheel", shirt: "#1C4E80", pants: "#1C4E80", hair: "#F2C200"}), hel = new THREE.Group(); mesh(new THREE.SphereGeometry(.165, 28, 20), std("#F2C200", .35), .01, .79, 0, hel).scale.set(1.05, 1.08, .95); mesh(new THREE.SphereGeometry(.168, 28, 10, -.95 + Math.PI, 1.9, 1.2, .55), M.black, .012, .79, 0, hel).scale.set(1.055, 1.085, .96);
  [-1, 1].forEach(s => { const r = std("#D6336C", .7); [[[-.13, .52, s * .1], [.09, .56, s * .1]], [[.09, .56, s * .1], [.145, .3, s * .08]], [[.145, .3, s * .08], [.13, .02, s * .05]]].forEach(([a, b]) => rod(a, b, .022, r, hel)); }); D.add(hel); bake(D); s2.add(D);
  const wheelG = new THREE.Group(), tor = mesh(new THREE.TorusGeometry(.13, .018, 10, 30), M.black, .47, .33, 0, wheelG); tor.rotation.y = Math.PI / 2; rod([.47, .33, 0], [.8, .2, 0], .02, M.dark, wheelG); s2.add(wheelG);
  const soft = D.children.filter(o => o.isMesh).map(o => ({a: o.geometry.attributes.position, p: o.geometry.attributes.position.array.slice()})); let bentF = 0, bentS = 0;
  const bendBody = (f, s) => { if (Math.abs(f - bentF) + Math.abs(s - bentS) < 1e-3) return; bentF = f; bentS = s;   // hips stay put; the body above them leans f (forward) or s (to the driver's right)
    soft.forEach(({a, p}) => { const q = a.array; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], w = y <= .04 ? 0 : Math.min(1, (y - .04) / .3), A = f * w * clamp(1 - (x - .16) / .2, 0, 1), B = s * w; const x1 = x * Math.cos(A) + y * Math.sin(A), y1 = -x * Math.sin(A) + y * Math.cos(A); q[i] = w ? x1 : x; q[i + 1] = w ? y1 * Math.cos(B) - z * Math.sin(B) : y; q[i + 2] = w ? z * Math.cos(B) + y1 * Math.sin(B) : z; } a.needsUpdate = true; }); };
  const cam = new THREE.PerspectiveCamera(38, 1.6, .3, 900), c2 = new THREE.PerspectiveCamera(30, 1, .1, 20); view.onResize = () => { cam.aspect = view.W / view.H; }; view.resize();
  const inset = document.createElement("div"); inset.className = "inset"; inset.innerHTML = "<span>The driver</span>"; view.host.insertBefore(inset, view.svg);
  const tV = makeLabel(view, "big"), tB = makeLabel(view), tN = makeLabel(view), tF = makeLabel(view), push = svgEl(view, "path", {fill: "#FFE3D3", stroke: "#D9480F", "stroke-width": 2}); tB.el.style.color = "#2B6CB0"; tN.el.style.color = "#0B5CAB"; tF.el.style.color = "#B8460A";
  PVA3D.t3 = ({k, t, T}) => {   // t = seconds into the move, T = how long it lasts
    if (!view.W) return; const W = view.W, H = view.H, r = view.renderer, m = MOVES[k], small = W < 460, turn = k === "turn", acc = (m.v1 - m.v0) / T, v = m.v0 + acc * t, s = m.v0 * t + .5 * acc * t * t, p = (turn ? bend : straight)(s), a = Math.atan2(-p[3], p[2]);
    G.line.visible = k !== "turn" && k !== "park"; G.turn.visible = turn; G.pit.visible = k === "park";
    car.g.position.set(p[0], .02, p[1]); car.g.rotation.y = a; car.spin(s); light.follow(p[0], p[1]);
    if (turn) { cam.position.set(p[0] + 4.6, 30, p[1] + 5.5); cam.lookAt(p[0] + 4.6, 0, p[1] - 2); /* nearly overhead, so both arrows keep their true length */ } else { cam.position.set(p[0] + 1.5, 4.6, 14.5); cam.lookAt(p[0] + 2.7, .9, 0); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const U = (turn ? 10.5 : 6) / 83.3, k2 = turn ? 1.5 : 1, y0 = turn ? 1.3 : 2.75; was.set(p[0], y0 + (turn ? 0 : .75), p[1], 0, m.v0 * U, k2); now.set(p[0], y0, p[1], a, v * U, k2); was.g.visible = was.g.visible && (!turn || t > .5 || t === 0);
    r.setScissorTest(false); r.setViewport(0, 0, W, H); r.render(scene, cam);
    // labels on the arrows
    const kmh = (x) => Math.round(x * 3.6 / (x > 27 ? 5 : 1)) * (x > 27 ? 5 : 1), q0 = project(view, cam, V(p[0], y0 + (turn ? 0 : .75), p[1])), q1 = project(view, cam, V(p[0] + m.v0 * U, y0 + (turn ? 0 : .75), p[1])), n1 = project(view, cam, V(p[0] + Math.cos(a) * v * U, y0, p[1] - Math.sin(a) * v * U)), kk = view.k;
    if (turn) { t > .5 ? tB.set("before", q1.x + 6 * kk, q1.y + 20 * kk) : tB.hide(); tN.set("now", n1.x - (t > 1.6 ? 0 : 6 * kk), n1.y - 18 * kk); }
    else { tB.set(m.v0 ? "before" : "before: 0, no arrow", q0.x - 44 * kk - (m.v0 ? 0 : 30 * kk), q0.y - 4 * kk); tN.set(v < .3 ? "now: 0, no arrow" : "now", q0.x - 44 * kk - (v < .3 ? 30 * kk : 0), project(view, cam, V(p[0], y0, p[1])).y + 6 * kk); }
    tV.set(kmh(v) + " km/h", 0, 18);
    // the driver
    const on = t > 0 ? clamp(t / .35, 0, 1) : 0, f = k === "launch" ? -.2 * on : k === "brake" ? .42 * on : 0, sd = turn && s > S3 ? .38 * clamp((s - S3) / 22, 0, 1) : 0; bendBody(f, sd);
    const iw = Math.round(clamp(W * .34, 118, 230)), ih = Math.round(iw * .92), ix = W - iw - 10, iy = H - ih - 10; inset.style.width = iw + "px"; inset.style.height = ih + "px"; inset.firstChild.style.fontSize = small ? "9px" : ""; inset.firstChild.textContent = small ? "Driver" : turn ? "The driver, from behind" : "The driver, from the side";
    c2.aspect = iw / ih; if (turn) { c2.position.set(-3.1, 1.2, 0); c2.lookAt(.2, .42, 0); } else { c2.position.set(.16, small ? .68 : .6, small ? 3.4 : 3.15); c2.lookAt(.16, small ? .48 : .4, 0); } rest.visible = !turn; c2.updateProjectionMatrix();
    r.setScissorTest(true); r.setViewport(ix, 10, iw, ih); r.setScissor(ix, 10, iw, ih); r.render(s2, c2); r.setScissorTest(false);
    const felt = turn ? sd > .2 : k !== "park" && k !== "steady" && on > .6, dir = k === "launch" ? -1 : 1; push.style.display = felt ? "" : "none";
    if (felt) { const X = ix + iw * (dir < 0 ? .17 : .84), Y = iy + ih * (turn ? .4 : dir < 0 ? .56 : .3), z = iw / 200; push.setAttribute("d", `M${X - dir * 22 * z} ${Y - 5 * z}H${X}V${Y - 13 * z}L${X + dir * 20 * z} ${Y}L${X} ${Y + 13 * z}V${Y + 5 * z}H${X - dir * 22 * z}Z`); }
    const word = felt ? {launch: "feels pressed back", brake: "feels thrown forward", turn: "feels pushed out"}[k] : t >= T ? "no push" : ""; word ? tF.set(word, ix + iw / 2, iy + ih - 12 * kk) : tF.hide(); };
}

// ---------- Tab 4 ----------
function setup4(){
  const {stadium, PER, ST} = PVA3D.lap4, K = 926 / PER, LAP = 926;   // drawn 926 m around; the lap plays in 16.7 s, so the road goes by at a real 200 km/h
  const view = makeView($("c4"), .56, "A race car driving one lap of a loop track at a steady speed, seen from above or from behind the car, with its velocity arrow");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 120, far: 460, size: 40}), fog = scene.fog, SUN = V(-14, 26, 16), HIGH = V(-4, 32, 6), sh = light.sun.shadow;
  const fn = (s) => { const [x, y, a] = stadium(s / K); return [(x - ST.cx) * K, (y - ST.cy) * K, Math.cos(a), Math.sin(a)]; }, H0 = 6.5, z0 = ST.R * K;
  ground(1800, 1800, tex.grass(80, 80), 0, -.3, 0, scene); road(fn, 0, LAP, 320, H0, scene);
  const half = ST.L / 2 * K, arc = Math.PI * ST.R * K; [[half, half + arc], [half * 3 + arc, half * 3 + 2 * arc]].forEach(([a, b]) => [-H0 - .5, H0 + .5].forEach(o => curbs(fn, a, b, o, scene)));
  const S = new THREE.Group(); for (let r = 0; r < 2; r++) for (let k = 0; k < 13; k++) mesh(box(1, .02, 1), (r + k) % 2 ? M.black : M.white, r - .5, .06, z0 - 6 + k, S).castShadow = false;
  [-9, 9].forEach(z => rod([3, 0, z0 + z], [3, 6.6, z0 + z], .26, M.dark, S)); const bn = std("#FFFFFF", .6, 0, {map: textTex("START / FINISH", 1024, 96, "#C92A2A", "#FFFFFF", "900 74px Arial, sans-serif")}); mesh(box(.7, 1.6, 18.6), bn, 3, 6.4, z0, S);
  const crowd = std("#FFFFFF", .9, 0, {map: tex.crowd(2, 1)}); [-60, 40].forEach(X => { for (let r = 0; r < 6; r++) { mesh(box(42, .9, 1.4), std("#A9B0B6", .9), X, .45 + r * .9, z0 + 17 + r * 1.4, S); const c = mesh(new THREE.PlaneGeometry(42, 1.2), crowd, X, 1.5 + r * .9, z0 + 16.9 + r * 1.4, S); c.rotation.y = Math.PI; c.castShadow = false; } }); bake(S); scene.add(S);
  const R = rng(57), T = []; for (let i = 0; i < 2500 && T.length < 170; i++) { const x = (R() - .5) * 640, z = (R() - .5) * 400, cx = clamp(x, -half, half), d = Math.hypot(x - cx, z); if (Math.abs(d - z0) < 17 || (z > z0 && z < z0 + 32 && Math.abs(x) < 100) || (d < z0 && R() < .8)) continue; T.push([x, z, 1 + R() * .9]); } trees(T, scene);
  const car = raceCar("#D40000", "44"); scene.add(car.g); { const b = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({color: "#000000", transparent: true, opacity: .32, depthWrite: false})); b.rotation.x = -Math.PI / 2; b.scale.set(2.7, .95, 1); b.position.y = .03; car.g.add(b); } /* the shade right under the car */ const vel = arrow3(BLUE, 1, scene), past = []; for (let k = 0; k < 12; k++) { const p = fn(k / 12 * LAP), a = arrow3(PALE, .75, scene); a.set(p[0], 3, p[1], Math.atan2(-p[3], p[2]), 25, 1.6); past.push(a); }
  const cam = new THREE.PerspectiveCamera(33, 1.8, .3, 1400), top = new THREE.OrthographicCamera(-240, 240, 120, -120, 1, 900), over = new THREE.OrthographicCamera(-240, 240, 134, -134, 1, 900); top.position.set(0, 500, 0); top.up.set(0, 0, -1); top.lookAt(0, 0, 0); top.updateMatrixWorld(); over.position.set(0, 500, 0); over.up.set(0, 0, -1); over.lookAt(0, 0, 0); over.updateMatrixWorld(); view.onResize = () => { cam.aspect = view.W / view.H; }; view.resize();
  const inset = document.createElement("div"); inset.className = "inset"; inset.style.cssText = "top:8px;bottom:auto"; inset.innerHTML = "<span style='top:50%;left:50%;transform:translate(-50%,-50%);border-radius:5px'>From above</span>"; view.host.insertBefore(inset, view.svg);
  const ln0 = svgEl(view, "line", {stroke: "#fff", "stroke-width": 5, opacity: .75}), ln = svgEl(view, "line", {stroke: "#7048E8", "stroke-width": 2.5, "stroke-dasharray": "7 5"}), dot = svgEl(view, "circle", {r: 5, fill: "#D40000", stroke: "#fff", "stroke-width": 2}), tD = makeLabel(view), tH = makeLabel(view, "big"), tN = makeLabel(view), tS = makeLabel(view); tD.el.style.color = "#5F3DC4"; tH.el.style.color = "#0B5CAB";
  const line = (a, b, on) => [ln0, ln].forEach(e => { e.style.display = on ? "" : "none"; e.setAttribute("x1", a.x); e.setAttribute("y1", a.y); e.setAttribute("x2", b.x); e.setAttribute("y2", b.y); });
  PVA3D.t4 = ({u, above, heading, away}) => {   // u = part of the lap done, 0 to 1
    if (!view.W) return; const W = view.W, H = view.H, r = view.renderer, small = W < 460, s = u * LAP, p = fn(Math.min(s, LAP - .001)), a = Math.atan2(-p[3], p[2]), kk = view.k, far = u > .01 && u < .9999;
    car.g.position.set(p[0], .04, p[1]); car.g.rotation.y = a; car.spin(s); past.forEach((q, k) => { q.g.visible = k / 12 <= u + 1e-6; });
    const big = above ? 1 : 0, c = sh.camera, q = big ? 230 : 40; if (c.right !== q) { Object.assign(c, {left: -q, right: q, top: q, bottom: -q, near: 1, far: big ? 900 : 90}); c.updateProjectionMatrix(); sh.normalBias = big ? .4 : .06; } const sx = big ? 0 : p[0], sz = big ? 0 : p[1]; light.sun.position.copy(big ? SUN : HIGH).multiplyScalar(big ? 14 : 1).add(V(sx, 0, sz)); light.sun.target.position.set(sx, 0, sz);
    r.setScissorTest(false); r.setViewport(0, 0, W, H); const st = V(0, 0, z0);
    if (above) { scene.fog = null; car.g.scale.setScalar(small ? 5.5 : 4.5); vel.set(p[0], 4, p[1], a, 42, small ? 2.6 : 2); vel.g.scale.y = 1; }
    else { scene.fog = fog; car.g.scale.setScalar(1); past.forEach(q => { q.g.visible = false; }); vel.set(p[0] + p[2] * 4, .35, p[1] + p[3] * 4, a, 17, .4, 8, 1.5); vel.g.scale.y = .05; /* flat on the road, so it reads as an arrow */ const b = fn(s - 9.5 + LAP), f = fn(s + 14); cam.fov = 55; cam.position.set(b[0], 3.9, b[1]); cam.lookAt(f[0], .6, f[1]); }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); r.render(scene, above ? over : cam); inset.style.display = above ? "none" : "";
    tH.set("200 km/h " + heading, 0, small && !above ? H - 16 : 18); tN.set("N ↑", W, above ? 18 : small ? H - 16 : H - 18); if (!above) tN.hide();
    if (above) { dot.style.display = "none"; const A = project(view, over, st), B = project(view, over, V(p[0], 1, p[1])); line(A, B, far); far && Math.hypot(A.x - B.x, A.y - B.y) > 70 * kk ? Math.abs(A.y - B.y) < 45 * kk ? tD.set(away + " from the start", (A.x + B.x) / 2, Math.min(A.y, B.y) - 34 * kk) : tD.set(away + " from the start", (A.x + B.x) / 2 - Math.sign(B.x - A.x || 1) * (small ? 62 : 84) * (Math.abs(B.x - A.x) < 60 ? 1.1 : 1), (A.y + B.y) / 2 - (small ? 8 : 14)) : tD.hide(); tS.set("start / finish", A.x, A.y + 24 * kk); }
    else { tD.hide(); tS.hide(); const iw = Math.round(clamp(W * .36, 124, 224)), ih = iw / 2, X = W - 10 - iw / 2, Y = 10 + ih / 2, m = iw / 480; inset.style.width = iw + "px"; inset.style.height = ih + "px"; inset.firstChild.textContent = small ? "Top" : "From above"; inset.firstChild.style.display = u > .3 && u < .7 ? "none" : "";
      scene.fog = null; car.g.visible = false; vel.set(p[0], 6, p[1], a, 52, 3); r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setViewport(W - iw - 10, H - ih - 10, iw, ih); r.setScissor(W - iw - 10, H - ih - 10, iw, ih); r.render(scene, top); r.setScissorTest(false); r.shadowMap.autoUpdate = true; car.g.visible = true;
      const B = {x: X + p[0] * m, y: Y + p[1] * m}; line({x: X, y: Y + z0 * m}, B, far); dot.style.display = ""; dot.setAttribute("cx", B.x); dot.setAttribute("cy", B.y); } };
}

if (webglOK()) { document.body.classList.add("has3d"); [["t3", setup3], ["t4", setup4]].forEach(([k, f]) => { try { f(); } catch (e) { console.error(e); delete PVA3D[k]; } }); }
