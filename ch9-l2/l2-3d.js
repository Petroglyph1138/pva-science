// Ch9 L2 Tab 1 in 3D (three.js): Hamilton's lap on a simple loop track.
// The page's main script still runs the slider, the numbers and the speed graph, and hands the picture its state through PVA3D.
// If WebGL is missing, the flat track stays.
import {THREE, webglOK, clamp, rng, tex, textTex, std, M, mesh, box, cyl, rod, bake, makeView, makeLabel, svgEl, project, daylight, ground, trees, raceCar} from "../lib/pva-world.js?v=4";

const $ = (id) => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z);

function setup1(){
  const {PATH, START, STATE, COLORS} = PVA3D.lap, N = PATH.length;
  document.body.classList.add("has3d");
  const view = makeView($("c1"), .465, "A race car on a loop track, seen from above or from behind the car. The track behind the car is colored by whether it was speeding up, steady or slowing down");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 120, far: 520, size: 40, sun: [-16, 30, 18]}), fog = scene.fog;
  // The lap is drawn 4 times shorter than the real 5,807 m. The lap also plays 4 times fast, so from behind the car the road goes by at its real speed.
  let len = 0; for (let i = 0; i < N; i++) { const a = PATH[i], b = PATH[(i + 1) % N]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  const K = 5807 / 4 / len, HALF = 7, P = PATH.map((_, i) => { const p = PATH[(i + START) % N]; return [(p[0] - 309) * K, (p[1] - 152) * K]; });   // P[0] is the start line
  const at = (i) => { i = ((i % N) + N) % N; const a = Math.floor(i), f = i - a, p = P[a], q = P[(a + 1) % N]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
  const dirAt = (i) => { const a = at(i - 3), b = at(i + 3), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  // a flat band that follows the track, from offset o0 to o1 (+ is the driver's right)
  const band = (o0, o1, y, colors) => { const pos = [], nor = [], uv = [], col = [], idx = []; for (let i = 0; i <= N; i++) { const p = at(i), d = dirAt(i); [o0, o1].forEach((o, k) => { pos.push(p[0] - d[1] * o, y, p[1] + d[0] * o); nor.push(0, 1, 0); uv.push(i * len * K / N / 8, k * (o1 - o0) / 8); if (colors) { const c = colors[Math.min(i, N - 1)]; col.push(c.r, c.g, c.b); } });
      if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); if (colors) g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g; };
  const flat = (g, m) => { m.side = THREE.DoubleSide; const q = new THREE.Mesh(g, m); q.receiveShadow = true; q.frustumCulled = false; scene.add(q); return q; };
  ground(2400, 2400, tex.grass(90, 90), 0, -.35, 0, scene);
  flat(band(-HALF - 3, HALF + 3, -.12), std("#B9B49F", .95)); flat(band(-HALF, HALF, 0), std("#FFFFFF", .95, 0, {map: tex.asphalt(1, 1)}));
  const paintW = std("#F4F5F6", .7); [-1, 1].forEach(s => flat(band(s * (HALF - .5) - .2, s * (HALF - .5) + .2, .05), paintW));
  const trail = flat(band(-2.6, 2.6, .09, STATE.map(k => new THREE.Color(COLORS[k]))), new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity: .85, toneMapped: false}));
  const wide = new THREE.Mesh(band(-HALF + .6, HALF - .6, .12, STATE.map(k => new THREE.Color(COLORS[k]))), new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false, side: THREE.DoubleSide})); wide.frustumCulled = false; scene.add(wide);   // a wider trail for the view from above
  // red and white curbs where the track bends
  const bend = P.map((_, i) => { const a = dirAt(i - 8), b = dirAt(i + 8); return Math.abs(a[0] * b[1] - a[1] * b[0]); }), cw = [], cr = [];
  for (let i = 0, n = 0; i < N; i += 4, n++) if (bend[i] > .16) [-1, 1].forEach(s => { const p = at(i), d = dirAt(i); (n % 2 ? cw : cr).push([p[0] - d[1] * s * (HALF + .6), p[1] + d[0] * s * (HALF + .6), Math.atan2(-d[1], d[0])]); });
  [[cw, "#F4F5F6"], [cr, "#C92A2A"]].forEach(([L, c]) => { const q = new THREE.InstancedMesh(box(4 * len * K / N + .3, .14, 1.4), std(c, .7), L.length), o = new THREE.Object3D(); L.forEach(([x, z, r], i) => { o.position.set(x, .03, z); o.rotation.y = r; o.updateMatrix(); q.setMatrixAt(i, o.matrix); }); q.receiveShadow = true; q.frustumCulled = false; scene.add(q); });
  // main straight: start line, gantry, stands and garages
  const S = new THREE.Group(), z0 = P[0][1], x0 = P[0][0];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 14; k++) mesh(box(1, .02, 1), (r + k) % 2 ? M.black : M.white, x0 + r - .5, .07, z0 - 6.5 + k, S).castShadow = false;
  [-9.5, 9.5].forEach(z => rod([x0 + 3, 0, z0 + z], [x0 + 3, 8.4, z0 + z], .28, M.dark, S)); mesh(box(.8, 1.7, 19.6), std("#FFFFFF", .6, 0, {map: textTex("START / FINISH", 1024, 96, "#C92A2A", "#FFFFFF", "900 74px Arial, sans-serif")}), x0 + 3, 8.4, z0, S);
  const crowd = std("#FFFFFF", .9, 0, {map: tex.crowd(2, 1)}); [-120, -72, 48, 96].forEach(X => { for (let r = 0; r < 7; r++) { mesh(box(42, .9, 1.4), std("#A9B0B6", .9), x0 + X, .45 + r * .9, z0 + 19 + r * 1.4, S); const c = mesh(new THREE.PlaneGeometry(42, 1.2), crowd, x0 + X, 1.5 + r * .9, z0 + 18.9 + r * 1.4, S); c.rotation.y = Math.PI; c.castShadow = false; } mesh(box(44, .3, 11), M.white, x0 + X, 10.6, z0 + 24.5, S); [-21, 0, 21].forEach(x => mesh(cyl(.2, 10.5, 8), M.steel, x0 + X + x, 5.2, z0 + 29, S)); });
  for (let k = 0; k < 9; k++) { const X = x0 - 98 + k * 20; mesh(box(20, 6, 10), std("#C9CED3", .8), X, 3, z0 - 28, S); mesh(box(20, .7, 12), M.dark, X, 6.3, z0 - 27.4, S); mesh(box(15, 4.2, .3), std("#3A424B", .6), X, 2.1, z0 - 22.9, S); mesh(box(15, .6, .2), std(["#D9480F", "#1C6FC4", "#2B8A3E"][k % 3], .5), X, 4.7, z0 - 22.8, S); }
  bake(S); scene.add(S);
  const R = rng(23), T = []; const clear = (x, z, m) => { for (let i = 0; i < N; i += 5) if (Math.hypot(P[i][0] - x, P[i][1] - z) < m) return false; return !(z > z0 + 6 && z < z0 + 34 && Math.abs(x - x0) < 170) && !(z < z0 - 12 && z > z0 - 44 && Math.abs(x - x0 + 18) < 115); };
  for (let i = 0; i < 3000 && T.length < 230; i++) { const x = (R() - .5) * 900, z = (R() - .5) * 460 - 20; if (clear(x, z, 15)) T.push([x, z, 1.1 + R() * 1.1]); } trees(T, scene);
  const car = raceCar("#D40000", "44"); scene.add(car.g);
  const cam = new THREE.PerspectiveCamera(50, 2, .3, 1600), top = new THREE.OrthographicCamera(-318, 318, 159, -159, 1, 900); top.position.set(0, 500, 0); top.up.set(0, 0, -1); top.lookAt(0, 0, 0); top.updateMatrixWorld();
  view.onResize = () => { cam.aspect = view.W / view.H; }; view.resize();
  const inset = document.createElement("div"); inset.className = "inset"; inset.innerHTML = "<span style='top:50%;left:44%;transform:translate(-50%,-50%);border-radius:5px'>From above</span>"; inset.style.cssText = "top:8px;bottom:auto"; view.host.insertBefore(inset, view.svg);
  const tV = makeLabel(view, "big"), tS = makeLabel(view), dot = svgEl(view, "circle", {r: 5.5, fill: "#D40000", stroke: "#fff", "stroke-width": 2}), sh = light.sun.shadow, SUN = V(-16, 30, 18);
  const shadows = (big, x, z) => { const q = big ? 330 : 40, c = sh.camera; if (c.right !== q) { Object.assign(c, {left: -q, right: q, top: q, bottom: -q, near: 1, far: big ? 1200 : 90}); c.updateProjectionMatrix(); sh.normalBias = big ? .5 : .06; } light.sun.position.copy(SUN).multiplyScalar(big ? 16 : 1).add(V(x, 0, z)); light.sun.target.position.set(x, 0, z); };
  PVA3D.t1 = ({i, kmh, state, above}) => {   // i = how far around the lap, in steps of the path (0 to N)
    if (!view.W) return; const W = view.W, H = view.H, r = view.renderer, small = W < 460, p = at(i), d = dirAt(i);
    car.g.position.set(p[0], .1, p[1]); car.g.rotation.y = Math.atan2(-d[1], d[0]); car.spin(i * len * K / N); [trail, wide].forEach(q => q.geometry.setDrawRange(0, Math.floor(Math.min(i, N)) * 6)); trail.visible = !above; wide.visible = above;
    r.setScissorTest(false); r.setViewport(0, 0, W, H); inset.style.display = above ? "none" : ""; const big = small ? 6 : 4.5;
    if (above) { car.g.scale.setScalar(big); cam.fov = 33; cam.position.set(0, 455, 285); cam.lookAt(0, 0, 8); scene.fog = null; shadows(true, 0, 0); }
    else { car.g.scale.setScalar(1); const q = at(i - 9), a = at(i + 14); cam.fov = 58; cam.position.set(q[0], 3.1, q[1]); cam.lookAt(a[0], 1.1, a[1]); scene.fog = fog; shadows(false, p[0] + d[0] * 18, p[1] + d[1] * 18); }
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); r.render(scene, cam);
    if (!above) { const iw = Math.round(clamp(W * .36, 124, 224)), ih = iw / 2; inset.style.width = iw + "px"; inset.style.height = ih + "px"; inset.firstChild.textContent = small ? "Top" : "From above"; inset.firstChild.style.display = Math.abs(p[0] + .12 * 318) < 105 && p[1] < 60 ? "none" : ""; car.g.scale.setScalar(6); wide.visible = true; trail.visible = false; scene.fog = null; sh.autoUpdate = false; r.shadowMap.autoUpdate = false;
      r.setScissorTest(true); r.setViewport(W - iw - 10, H - ih - 10, iw, ih); r.setScissor(W - iw - 10, H - ih - 10, iw, ih); r.render(scene, top); r.setScissorTest(false); r.setViewport(0, 0, W, H); r.shadowMap.autoUpdate = sh.autoUpdate = true;
      dot.style.display = ""; dot.setAttribute("cx", W - 10 - iw / 2 + p[0] / 318 * iw / 2); dot.setAttribute("cy", 10 + ih / 2 + p[1] / 159 * ih / 2); } else dot.style.display = "none";
    const word = {up: "speeding up", down: "slowing down", steady: "constant speed"}[state]; tV.el.style.color = COLORS[state];
    if (above) { const q = project(view, cam, V(p[0], 6, p[1])); tV.set(Math.round(kmh) + " km/h", q.x, q.y + (q.y < H * .3 ? 30 : -30) * view.k); const s = project(view, cam, V(x0, 0, z0)); Math.abs(q.x - s.x) < 120 * view.k && Math.abs(q.y - s.y) < 40 ? tS.hide() : tS.set("start / finish", s.x, s.y - 26 * view.k); }
    else { tS.hide(); tV.set(Math.round(kmh) + " km/h, " + word, 0, small ? H - 16 : 18); } };
}

if (webglOK()) { try { setup1(); } catch (e) { console.error(e); delete PVA3D.t1; } }
