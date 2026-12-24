// Ch9 L1 in 3D (three.js): the race track, the school bus and the street.
// The page's main script still runs the sliders, buttons, numbers and text, and hands each picture its state through PVA3D.
// If WebGL is missing, the flat pictures stay.
import {THREE, webglOK, mod, clamp, rng, tex, textTex, std, M, mesh, rbox, box, cyl, rod, bake, makeView, makeLabel, svgEl, project, daylight, ground, trees, person, loft, raceCar, schoolBus, BUS, sedan, boxTruck, house} from "../lib/pva-world.js?v=4";

const $ = (id) => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z);
const ORANGE = "#E8590C", BLUE = "#1C6FC4";
const persp = (fov) => new THREE.PerspectiveCamera(fov, 1.6, .1, 600);
function look(cam, from, to, k){ cam.position.copy(from); cam.lookAt(to); cam.updateMatrixWorld(); }
function sizing(view, ...cams){ view.onResize = () => cams.forEach(c => { c.aspect = view.W / view.H; c.updateProjectionMatrix(); }); view.resize(); }
// a dashed line between two points, cut off at the edge of the picture
function dashed(view){ const under = svgEl(view, "line", {stroke: "#fff", "stroke-width": 5, "stroke-linecap": "round", opacity: .75}), l = svgEl(view, "line", {stroke: "#D9480F", "stroke-width": 3, "stroke-dasharray": "8 6"});
  return (a, b) => [under, l].forEach(e => { if (!a) { e.style.display = "none"; return; } e.style.display = ""; e.setAttribute("x1", a.x); e.setAttribute("y1", a.y); e.setAttribute("x2", b.x); e.setAttribute("y2", b.y); }); }

const dot = (view, color) => { const e = svgEl(view, "circle", {r: 5, fill: color, stroke: "#fff", "stroke-width": 1.5}); return (q) => { e.style.display = q ? "" : "none"; if (q) { e.setAttribute("cx", q.x); e.setAttribute("cy", q.y); } }; };
function insetBox(view){ const d = document.createElement("div"); d.className = "inset"; d.innerHTML = "<span style='top:auto;bottom:0;border-radius:0 6px 0 0'>From above</span>"; view.host.insertBefore(d, view.svg); return d; }
// draw the scene from above in the corner; returns a function that maps a 3D point to the picture
function topView(view, scene, cam, inset, cx, cz, hw, hh, cut, tag){ const W = view.W, H = view.H, r = view.renderer, iw = Math.round(clamp(W * .42, 150, 260)), ih = Math.round(iw * hh / hw), fog = scene.fog; inset.style.width = iw + "px"; inset.style.height = ih + "px"; const up = !!tag, y0 = up ? H - ih - 10 : 10, yt = up ? 10 : H - ih - 10, sp = inset.firstChild; inset.style.top = up ? "8px" : "auto"; inset.style.bottom = up ? "auto" : "8px"; sp.style.cssText = up ? "" : "top:auto;bottom:0;border-radius:0 6px 0 0"; sp.textContent = tag || (W < 460 ? "Top" : "From above"); cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh; cam.near = cut ? 60 - cut : 1; cam.updateProjectionMatrix();
  cam.position.set(cx, 60, cz); cam.lookAt(cx, 0, cz); cam.updateMatrixWorld(); scene.fog = null; r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setViewport(W - iw - 10, y0, iw, ih); r.setScissor(W - iw - 10, y0, iw, ih); r.render(scene, cam); r.setScissorTest(false); r.setViewport(0, 0, W, H); r.shadowMap.autoUpdate = true; scene.fog = fog;
  return (q) => ({x: W - iw - 10 + clamp((q.x - cx + hw) / (2 * hw), .02, .98) * iw, y: yt + clamp((q.z - cz + hh) / (2 * hh), .04, .96) * ih}); }

// ---------- 1. Race cars ----------
function setup1(){
  const view = makeView($("c1"), .633, "Two race cars side by side on a track, seen by the pit crew, by the driver of Car 1 or from a camera on Car 2, with a small view from above in the corner");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 60, far: 190, size: 22, sun: [-12, 24, 14]}), world = new THREE.Group(); scene.add(world);
  const PER = 60, LEN = 480;       // the track repeats every 60 m
  [-57.4, 57.4].forEach(z => ground(LEN, 100, tex.grass(LEN / 6, 100 / 6), 0, -.03, z, world)); ground(LEN, 15, tex.asphalt(LEN / 5, 3, true), 0, 0, 0, world); ground(LEN, 9, tex.concrete(LEN / 5, 1.8), 0, .005, 13.4, world);
  const w = new THREE.Group(); world.add(w); const line = std("#F4F5F6", .7), red = std("#C92A2A", .7);
  [-7.2, 7.2].forEach(z => { const l = mesh(box(LEN, .012, .15), line, 0, .006, z, w); l.castShadow = false; });
  for (let x = -LEN / 2; x < LEN / 2; x += 5) { const d = mesh(box(2.5, .012, .14), line, x, .006, 0, w); d.castShadow = false; }
  for (let x = -LEN / 2, i = 0; x < LEN / 2; x += 2, i++) { const k = mesh(box(2, .07, .9), i % 2 ? red : line, x + 1, .02, -8, w); k.castShadow = false; }
  // far side: guard rail, trees, stands
  [.45, .7].forEach(y => mesh(box(LEN, .16, .05), M.steel, 0, y, -14, w)); for (let x = -LEN / 2; x < LEN / 2; x += 4) mesh(box(.08, .8, .08), M.dark, x, .4, -14.05, w);
  const crowd = std("#FFFFFF", .9, 0, {map: tex.crowd(1, 1)}), ad = [["PRAIRIE", "#1C6FC4"], ["RACE DAY", "#D9480F"], ["GO!", "#2B8A3E"]].map(([t, c]) => std("#FFFFFF", .6, 0, {map: textTex(t, 512, 96, c, "#FFFFFF", "900 74px Arial, sans-serif")}));
  for (let p = -3; p <= 3; p++) { const X = p * PER;
    for (let r = 0; r < 6; r++) { mesh(box(24, .8, 1), std("#A9B0B6", .9), X + 14, .4 + r * .7, -24 - r, w); const c = mesh(new THREE.PlaneGeometry(24, .95), crowd, X + 14, 1.25 + r * .7, -23.9 - r, w); c.castShadow = false; }
    mesh(box(26, .18, 8), M.white, X + 14, 7.6, -27, w); [2.5, 14, 25.5].forEach(x => mesh(cyl(.12, 7.6, 10), M.steel, X + x, 3.8, -30, w));
    ad.forEach((m, i) => { const q = mesh(box(8, 1.3, .1), m, X - 26 + i * 9.4, 1.55, -15.2, w); q.castShadow = false; });
    // pit wall and garages
    mesh(box(PER, .95, .28), std("#D7DADD", .8), X, .47, 9.1, w); for (let k = 0; k < 3; k++) mesh(box(6, .3, .3), std(["#D9480F", "#1C6FC4", "#2B8A3E"][k], .6), X - 20 + k * 20, .62, 9.1, w);
    mesh(box(PER, 5, 8), std("#C9CED3", .8), X, 2.5, 22, w); mesh(box(PER, .5, 9), M.dark, X, 5.2, 21.6, w); for (let k = 0; k < 6; k++) { const g = mesh(box(7.4, 3.4, .2), std("#3A424B", .6), X - 25 + k * 10, 1.7, 17.95, w); mesh(box(7.4, .4, .1), std(["#D9480F", "#1C6FC4", "#2B8A3E"][k % 3], .5), X - 25 + k * 10, 3.7, 17.9, w); } }
  bake(w);
  const T = []; const R = rng(5); for (let p = -3; p <= 3; p++) [[-24, -19], [-17, -21], [-9, -18.5], [-3, -23], [-28, -30], [-14, -32], [-5, -34]].forEach(([x, z], i) => T.push([p * PER + x, z, .95 + (i % 3) * .18])); trees(T, world);
  // pit crew at the wall
  const crew = new THREE.Group(); [["#D9480F", -13], ["#1C6FC4", -5.6], ["#2B8A3E", 7.4], ["#D9480F", 15]].forEach(([c, x], i) => { for (let p = -1; p <= 1; p++) { const q = person({shirt: c, pants: c, hair: c, skin: ["#C98F62", "#8D5A3B", "#E3B48C"][i % 3]}); q.position.set(x + p * PER, 0, 10.1); q.rotation.y = Math.PI / 2; crew.add(q); } }); world.add(crew);
  const you = person({shirt: "#F2B705", pants: "#2B3037", hair: "#F2B705"}); you.rotation.y = Math.PI / 2; scene.add(you);
  const A = raceCar("#E8590C", "1"), B = raceCar("#1C6FC4", "2"); scene.add(A.g, B.g);
  const zA = 2.6, zB = -2.6, mast = new THREE.Group(); rod([-.7, .9, 0], [-.7, 1.25, 0], .03, M.dark, mast); mesh(rbox(.26, .16, .16, .03), M.black, -.68, 1.3, 0, mast); mesh(cyl(.05, .05, 16), M.steel, -.53, 1.3, 0, mast).rotation.z = Math.PI / 2; bake(mast); B.g.add(mast);
  const cam = persp(52), top = new THREE.OrthographicCamera(-19, 19, 8.5, -8.5, 1, 120); sizing(view, cam);
  const inset = document.createElement("div"); inset.className = "inset"; inset.innerHTML = "<span>From above</span>"; view.host.appendChild(inset);
  const tP = makeLabel(view, "big"), tW = makeLabel(view), tA = makeLabel(view), tB = makeLabel(view), tG = makeLabel(view), tM = makeLabel(view, "me"), tL = makeLabel(view, "big"), tI = makeLabel(view, "me"); tA.el.style.color = "#B8460A"; tB.el.style.color = "#1864AB";
  $("cap1").textContent = "Shown in slow motion, much slower than real life. The small picture shows the same moment from above. From the pit wall, the cars keep coming around again.";
  let yaw = 0, was = "", laps = 0, lapAt = -9;
  const say = (v) => v === 0 ? "not moving" : Math.abs(v) + " km/h " + (v > 0 ? "forward" : "backward");
  PVA3D.t1 = ({view: who, s, d, v1, v2, laps: n, run}) => {
    if (!view.W) return; const now = performance.now() / 1000; if (n !== laps) { laps = n; lapAt = now; }
    const pit = who === "pit", obs = pit ? 0 : who === "car1" ? s : s + d, H = 17;
    const xA = pit ? mod(s + H, 2 * H) - H : s - obs, xB = pit ? mod(s + d + H, 2 * H) - H : s + d - obs;
    world.position.x = -mod(obs, PER); A.g.position.set(xA, 0, zA); B.g.position.set(xB, 0, zB); A.spin(s); B.spin(s + d);
    A.helmet.visible = A.halo.visible = who !== "car1"; mast.visible = who !== "car2"; you.visible = false; light.follow(pit ? 0 : (xA + xB) / 2, 0);
    if (pit) { cam.fov = 66; look(cam, V(0, 2.9, 11.9), V(0, .1, 0)); }
    else { const me = who === "car1", other = me ? B : A, side = me ? -1 : 1, dx = other.g.position.x, a = Math.atan2(5.2, dx), want = clamp(a * .82, .45, 1.95);
      if (was !== who) yaw = want; yaw += (want - yaw) * .12; cam.fov = 64; const p = me ? V(-.3, 1.06, zA - .02) : V(-.5, 1.36, zB + .0); look(cam, p, V(p.x + Math.cos(yaw) * 10, p.y - 1.1, p.z + side * Math.sin(yaw) * 10)); }
    cam.updateProjectionMatrix(); was = who;
    // main picture
    const r = view.renderer, W = view.W, Hh = view.H; r.setScissorTest(false); r.setViewport(0, 0, W, Hh); r.render(scene, cam);
    // from above, in the corner
    const iw = Math.round(clamp(W * .42, 150, 260)), ih = Math.round(iw * 17 / 38); inset.style.width = iw + "px"; inset.style.height = ih + "px";
    const cx = pit ? 0 : 0; top.position.set(cx, 60, pit ? 3.2 : 1); top.up.set(0, 0, -1); top.lookAt(cx, 0, pit ? 3.2 : 1); you.visible = pit; you.position.set(0, .3, 10.4); you.scale.setScalar(1.9); A.helmet.visible = A.halo.visible = true;
    const fog = scene.fog; scene.fog = null; r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setViewport(W - iw - 10, 10, iw, ih); r.setScissor(W - iw - 10, 10, iw, ih); r.render(scene, top); r.shadowMap.autoUpdate = true; scene.fog = fog; r.setScissorTest(false);
    // labels
    const vO = pit ? 0 : who === "car1" ? v1 : v2, small = W < 460, tag = (t, car, name, v) => { const q = project(view, cam, V(car.g.position.x, 1.5, car.g.position.z)); q.on ? t.set(name + (small ? "" : ": " + say(v)), q.x, q.y + (pit && car === A ? 78 * W / 600 : -12)) : pit ? t.hide() : (() => { const back = car.g.position.x < 0, left = (who === "car1") === back; t.set(left ? "◀ " + name + ": behind you" : name + ": behind you ▶", left ? 0 : W, Hh * .4); if (!back) t.set((left ? "◀ " : "") + name + ": ahead" + (left ? "" : " ▶"), left ? 0 : W, Hh * .4); })(); if (small && pit && car === A && q.on) t.set(name, q.x - 62, q.y + 14); };
    if (who !== "car1") tag(tA, A, "Car 1", v1 - vO); else tA.hide(); if (who !== "car2") tag(tB, B, "Car 2", v2 - vO); else tB.hide();
    inset.firstChild.textContent = small ? "Top" : "From above"; tM.set(small ? (pit ? "You: pit wall" : who === "car1" ? "You: Car 1" : "You: Car 2") : pit ? "You: at the pit wall" : who === "car1" ? "You: driving Car 1" : "You: the camera on Car 2", 0, 18); tG.set((small ? "Track: " : "Track and trees: ") + say(-vO), W, 18);
    const f0 = project(view, cam, V(cam.position.x + 0, .5, cam.position.z + (pit ? -8 : who === "car1" ? -5 : 5))).x, f1 = project(view, cam, V(cam.position.x + 1, .5, cam.position.z + (pit ? -8 : who === "car1" ? -5 : 5))).x; tW.set(!pit && yaw < .75 ? "forward ↑" : f1 > f0 ? "forward →" : "← forward", 0, Hh - 16); run ? tP.hide() : tP.set("Paused: press Play", small ? 0 : W / 2, small ? Hh - 42 : 52);
    const ix = W - iw - 10, iy = Hh - ih - 10; tI.el.style.padding = "0 5px"; const zc = pit ? 3.2 : 1, py = (z) => iy + ih / 2 + (z - zc) / 17 * ih; tI.set("You", ix + iw / 2 + (pit ? 26 : 0), pit ? py(10.2) : who === "car1" ? py(zA + 3.4) : py(zB - 3.2)); tI.el.style.fontSize = "11px"; if (small) tI.hide();
    if (now - lapAt < 2.2) tL.set("Too far apart to see: lined up again", W / 2, Hh * .3); else tL.hide(); };
}

// ---------- 2. School bus ----------
function setup2(){
  const view = makeView($("c2"), .6, "A school bus on a street, seen from a seat inside the bus or from the bus stop, with a line from the rider to the reference point");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 60, far: 200, size: 20, sun: [10, 24, 18]});
  const LEN = 260, S = new THREE.Group(); scene.add(S);
  // the bus drives toward +x; its right side (+z) faces the curb, the sidewalk and the bus stop
  ground(LEN, 260, tex.grass(LEN / 6, 260 / 6), 20, -.04, 0, scene); ground(LEN, 8, tex.asphalt(LEN / 5, 1.6), 20, 0, -2.2, scene); [[3.2, 1], [-7.9, -1]].forEach(([z]) => ground(LEN, 2.6, tex.concrete(LEN / 2.6, 1), 20, .13, z + .2, scene));
  [[1.95], [-6.35]].forEach(([z]) => mesh(box(LEN, .16, .25), std("#C4C3BC", .9), 20, .07, z, S)); for (let x = -100; x < 140; x += 6) { const d = mesh(box(3, .012, .13), std("#E8B53A", .7), x, .006, -2.2, S); d.castShadow = false; }
  // homes and shops
  const R = rng(12), cols = [[158, 88, 66], [176, 150, 118], [120, 126, 134], [142, 104, 78]], win = std("#6F93A8", .08, .3);
  [[-1, -17], [1, 19]].forEach(([s, z], side) => { for (let i = 0; i < 9; i++) { const w = 10 + R() * 5, h = 5 + Math.floor(R() * 3) * 3, x = -62 + i * 19 + R() * 3, m = std("#FFFFFF", .9, 0, {map: tex.brick(w / 2.2, h / 2.2, cols[(i + side) % 4])}); mesh(box(w, h, 9), m, x, h / 2, z + s * 4.5, S); mesh(box(w + .4, .3, 9.4), std("#D8D3C8", .8), x, h, z + s * 4.5, S);
    for (let f = 0; f * 3 + 2 < h; f++) for (let k = 0; k < 3; k++) { const X = x - w / 2 + w * (k + .5) / 3; mesh(box(1.7, 1.6, .1), M.white, X, 1.9 + f * 3, z + -s * .02, S); mesh(box(1.45, 1.35, .12), win, X, 1.9 + f * 3, z + -s * .04, S); } } });
  for (let x = -90; x < 130; x += 22) { rod([x, 0, -7.2], [x, 5.4, -7.2], .06, M.dark, S); rod([x, 5.4, -7.2], [x, 5.5, -5.8], .05, M.dark, S); mesh(rbox(.6, .1, .24, .04), M.white, x, 5.48, -5.7, S); }
  // the bus stop
  const signX = 15.6, stopX = 13.8, treeX = 22.4, zc = 2.75; rod([signX, .1, zc], [signX, 2.36, zc], .035, M.steel, S);
  const face = std("#FFFFFF", .5, 0, {map: textTex("BUS", 256, 256, "#1C6FC4", "#FFFFFF", "900 104px Arial, sans-serif")}), sg = new THREE.Group(); mesh(rbox(.6, .64, .04, .02), M.white, 0, 0, 0, sg);
  [1, -1].forEach(d => { const f = mesh(new THREE.PlaneGeometry(.54, .58), face, 0, 0, d * .024, sg); if (d < 0) f.rotation.y = Math.PI; }); sg.position.set(signX, 2.66, zc); sg.rotation.y = Math.PI / 4; S.add(sg);   /* turned so both the bus rider and the bus stop can read it */
  bake(S); const T = [[treeX, 5.6, 1.1]]; [-34, -20, -8, 41, 59, 76, 94].forEach((x, i) => T.push([x, 5.8, .85 + (i % 3) * .12])); [-40, -23, -9, 4, 19, 33, 48, 64, 82].forEach((x, i) => T.push([x, -10.4, .85 + (i % 3) * .14])); trees(T, scene);
  const kid = person({shirt: "#D9480F", skin: "#8D5A3B", hair: "#1C1410"}); kid.position.set(stopX, .13, 3.4); kid.rotation.y = Math.PI / 2; scene.add(kid);
  const bus = schoolBus(); scene.add(bus.g); const inLight = new THREE.HemisphereLight("#FFFFFF", "#D8D4C8", .9); scene.add(inLight); /* daylight bouncing around inside the bus */ const seat = BUS.floor + .5;
  const sit = (x, z, o) => { const q = person(Object.assign({pose: "sit"}, o)); q.position.set(x, seat, z); bus.g.add(q); return q; };
  const rider = sit(0, .5, {shirt: "#2F6FB0", hair: "#5A3A22", skin: "#E3B48C"}), friend = sit(0, 1.0, {shirt: "#7A3EA8", hair: "#17100C", skin: "#8D5A3B", long: true}); sit(1.6, .98, {shirt: "#2B8A3E", skin: "#C98F62"}); sit(.8, -.95, {shirt: "#C92A2A", skin: "#E3B48C", hair: "#8A5A2B"}); sit(-1.6, .95, {shirt: "#F2B705", skin: "#8D5A3B"}); sit(2.4, -.5, {shirt: "#4A5560", skin: "#C98F62"});
  const ring = svgEl(view, "circle", {r: 22, fill: "none", stroke: "#D9480F", "stroke-width": 3}); const cam = persp(60); sizing(view, cam); const line = dashed(view), tR = makeLabel(view, "me"), tF = makeLabel(view, "ref"), tY = makeLabel(view, "me"), top = new THREE.OrthographicCamera(-15, 15, 7.2, -7.2, 1, 120), dA = dot(view, "#1864AB"), dB = dot(view, "#D9480F"), inset = insetBox(view); top.up.set(0, 0, -1);
  const P = {friend: () => V(bus.g.position.x, seat + .78, 1.0), seat: () => V(bus.g.position.x + .55, BUS.floor + 1.02, .6), tree: () => V(treeX, 1.7, 5.6), sign: () => V(signX, 2.62, zc)}, NAME = {friend: "Your friend", seat: "Seat in front", tree: "Tree", sign: "Bus stop sign"};
  const base = {friend: V(0, 0, .5), seat: V(.8, 0, 0)};
  PVA3D.t2 = ({inside, ref, x, v}) => {
    bus.g.position.set(x, 0, -.35); const Z = -.35, off = V(0, 0, Z); bus.spin(x); inLight.intensity = inside ? 1.1 : 0; bus.own.visible = rider.visible = !inside; kid.visible = inside; light.follow(inside ? x + 3 : 15, 0);
    const head = V(x, seat + .78, .5 + Z), at = P[ref](), far = ref === "tree" || ref === "sign"; if (ref === "friend" || ref === "seat") at.z += Z;
    if (view.W) {
      if (inside) { cam.fov = 66; look(cam, V(x - .62, seat + .8, .02 + Z), V(x + 1.15, seat + .5, 1.55 + Z)); } else { cam.fov = 62; look(cam, V(17, 1.9, 15.6), V(17, view.W < 460 ? 4.1 : 2.9, 0)); }
      cam.updateProjectionMatrix(); view.renderer.render(scene, cam);
      const W = view.W, Hh = view.H; let a = project(view, cam, head), b = project(view, cam, ref === "tree" && inside ? V(treeX, 3.7, 6.7) : at);   /* from the seat, point at the leaves: they show above the other riders */
      const ahead = at.x > x; if (!b.front) { b = {x: ahead ? -30 : W + 30, y: Hh * .4, on: false, front: false}; }
      const ex = {x: clamp(b.x, 0, W), y: clamp(b.y, Hh * .12, Hh * .9)}, ax = {x: clamp(a.x, -40, W + 40), y: a.y}; const show = inside === far; inset.style.display = show ? "" : "none"; dA(null); dB(null);
      if (inside && !far) line(null); else if (far && !inside) line(ax, b.on ? b : ex);
      else { inLight.intensity = 1.1; const c = far ? topView(view, scene, top, inset, 18.5, 1.4, 19.5, 9.36) : topView(view, scene, top, inset, x + .5, .1, 2.5, 1.2, seat + 1.0, W < 460 ? "In the bus" : "Inside the bus, from above"), A = c(head), B = c(at); inLight.intensity = inside ? 1.1 : 0; line(A, B); dA(A); dB(B); }
      if (inside) { tR.set("You (the rider)", 0, Hh - 16); tY.hide(); } else { a.on ? tR.set("Rider", a.x, a.y + (far && b.on && Math.abs(a.x - b.x) < 130 * view.k ? 74 : -42) * view.k) : tR.set(a.x < 0 ? "◀ Rider" : "Rider ▶", a.x < 0 ? 0 : W, Hh * .64); tY.set(W < 460 ? "You: near the stop" : "You: near the bus stop", 0, 18); }
      ring.style.display = b.on && (far || !inside) ? "" : "none"; ring.setAttribute("cx", b.x); ring.setAttribute("cy", b.y); ring.setAttribute("r", (!far ? 11 : ref === "tree" && inside ? 14 : 20) * view.k);
      const nm = ref === "friend" && !inside ? "Rider's friend" : NAME[ref]; if (b.on) tF.set(nm, b.x, b.y + (ref === "seat" ? (inside ? 26 : 56) : ref === "friend" ? (inside ? -48 : 56) : -38) * view.k); else tF.set(inside ? (ahead ? "◀ " + nm + " (ahead)" : nm + " (behind) ▶") : b.x < 0 ? "◀ " + nm : nm + " ▶", ex.x, ex.y); }
    return ref === "friend" ? .5 : ref === "seat" ? .6 : head.distanceTo(at); };
}

// ---------- 3. Leaving home ----------
function setup3(){
  const view = makeView($("c3"), .6, "A car pulling out of a driveway past a house and a tree while a truck drives by, seen from across the street or from the driver's seat");
  document.body.classList.add("has3d");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 60, far: 200, size: 22, sun: [-12, 24, 18]}), S = new THREE.Group(), LEN = 240; scene.add(S);
  // road runs along x: the far lane (z 0 to 3.5) goes toward -x, the near lane (z 3.5 to 7) goes toward +x. The house is on the -z side.
  ground(LEN, 240, tex.grass(40, 40), 20, -.04, 0, scene); ground(LEN, 7.6, tex.asphalt(LEN / 5, 1.5), 20, 0, 3.5, scene); ground(3.4, 12.2, tex.concrete(1, 3.4), 0, .012, -6.2, scene); ground(LEN, 1.6, tex.concrete(LEN / 1.6, 1), 20, .006, -2.4, scene);
  [[-.35], [7.4]].forEach(([z]) => { const near = z > 0; [[-100, near ? 140 : -2], near ? null : [2, 140]].forEach(r => { if (r) mesh(box(r[1] - r[0], .14, .22), std("#C4C3BC", .9), (r[0] + r[1]) / 2, .05, z, S); }); });
  for (let x = -96; x < 136; x += 6) { const d = mesh(box(3, .012, .13), std("#E8B53A", .7), x, .008, 3.5, S); d.castShadow = false; }
  const houseX = -8.2, houseZ = -9.4, treeP = V(9.5, 0, -4.6); const h1 = house(); h1.position.set(houseX, 0, houseZ); scene.add(h1); [[21, -12], [40, -12.5], [-28, -12], [58, -12]].forEach(([x, z]) => { const h = house("#A9BCC6", "#77808A", "#2F4A5E"); h.position.set(x, 0, z); scene.add(h); }); [[-20, 34], [2, 35], [24, 34], [46, 35]].forEach(([x, z]) => { const h = house("#B9C3A6", "#77808A", "#F1F3F5"); h.position.set(x, 0, z); h.rotation.y = Math.PI; scene.add(h); });
  // mailbox and fence
  rod([2.5, 0, -1.1], [2.5, 1.05, -1.1], .05, std("#8A6A48", .9), S); mesh(rbox(.24, .24, .46, .08), std("#2B3037", .4, .4), 2.5, 1.15, -1.1, S); for (let x = 13.4; x < 15.4; x += .4) mesh(rbox(.1, 1, .04, .015), M.white, x, .5, -9.5, S);
  bake(S); const T = [[treeP.x, treeP.z, 1.02]]; [[-17, -6, .9], [50, -5.4, .9], [70, -5, 1], [-34, -5, 1], [-13, -22, 1.2], [3, -23, 1.3], [12, -21, 1.1], [30, -22, 1.2], [48, -22, 1.2], [-30, -23, 1.2], [57, 16, 1], [80, 15, 1], [-31, 16, 1]].forEach(t => T.push(t)); trees(T, scene);
  const car = sedan("#1C6FC4"), truck = boxTruck(); scene.add(car.g, truck.g); truck.g.rotation.y = Math.PI;
  const seatIn = (z, o) => { const q = person(Object.assign({pose: "sit"}, o)); q.position.set(-.2, .5, z); q.scale.setScalar(.93); car.g.add(q); return q; };
  const drv = seatIn(-.38, {shirt: "#D9480F", hair: "#2B1D14", arms: "wheel"}), pas = seatIn(.38, {shirt: "#2B8A3E", skin: "#8D5A3B", hair: "#17100C", long: true});
  // the inside of the car, for the driver's view
  const cab = new THREE.Group(), dk = std("#30353B", .8); mesh(rbox(.5, .3, 1.36, .1), dk, .82, .86, 0, cab); mesh(box(2.6, .02, 1.6), std('#23272C', .95), -.3, .28, 0, cab); mesh(box(.04, .66, 1.6), std('#23272C', .95), .9, .6, 0, cab); mesh(rbox(1.5, .05, 1.24, .02), std('#B9BDBF', .9, 0, {emissive: '#6E7173', emissiveIntensity: .6}), -.4, 1.455, 0, cab); mesh(loft([[.92, .3, .955, .905, 5.5], [1.3, .24, .9, .88, 5], [1.95, .28, .78, .82, 4.5], [2.2, .36, .66, .7, 4]], 36), car.paint, 0, 0, 0, cab); [-1, 1].forEach(s => { mesh(rbox(2.2, .68, .08, .03), std('#5A6169', .85), -.05, .6, s * .83, cab); mesh(rbox(.6, .06, .1, .03), dk, -.05, .74, s * .77, cab); }); mesh(rbox(.5, .3, .22, .05), dk, .1, .5, 0, cab); mesh(rbox(.1, .16, .5, .03), M.black, .6, .98, -.38, cab); const cloth = std('#59616A', .9, 0, {emissive: '#22262A', emissiveIntensity: .6}); mesh(rbox(.17, .66, .5, .07), cloth, -.43, .74, .4, cab).rotation.z = .16; mesh(rbox(.1, .17, .27, .045), cloth, -.5, 1.19, .4, cab).rotation.z = .1; [-.07, .07].forEach(d => rod([-.47, 1.03, .4 + d], [-.49, 1.14, .4 + d], .009, M.steel, cab)); mesh(rbox(.52, .16, .5, .06), cloth, -.12, .4, .4, cab); const col = new THREE.Group(); mesh(new THREE.TorusGeometry(.185, .017, 10, 36), M.black, 0, 0, 0, col); [0, 2.1, 4.2].forEach(a => { const s = mesh(box(.18, .03, .015), dk, Math.cos(a - Math.PI / 2) * .09, Math.sin(a - Math.PI / 2) * .09, 0, col); s.rotation.z = a - Math.PI / 2; }); col.position.set(.4, .93, -.38); col.rotation.set(0, -Math.PI / 2, 0); col.rotateX(-.35); cab.add(col);
  [-1, 1].forEach(s => { rod([1.05, .95, s * .7], [.36, 1.42, s * .6], .04, dk, cab); mesh(rbox(1.5, .1, .08, .03), dk, .1, .93, s * .76, cab); }); rod([.38, 1.42, -.62], [.38, 1.42, .62], .045, dk, cab); bake(cab); car.g.add(cab);
  const rt = new THREE.WebGLRenderTarget(384, 128, {samples: 4}), back = new THREE.PerspectiveCamera(26, 3, .3, 300), frame = new THREE.Group(), mir = mesh(new THREE.PlaneGeometry(.35, .115), new THREE.MeshBasicMaterial({map: rt.texture, toneMapped: false}), -.0135, 0, 0, frame); mesh(rbox(.025, .15, .385, .012), M.black, 0, 0, 0, frame).castShadow = false; rod([.005, .06, 0], [.03, .12, 0], .011, M.black, frame); frame.position.set(.35, 1.31, .04); frame.rotation.y = .3; car.g.add(frame); mir.rotation.y = -Math.PI / 2; mir.castShadow = false; car.glassM.forEach(m => { m.material = mir.material; }); const mu = mir.geometry.attributes.uv; for (let i = 0; i < mu.count; i++) mu.setX(i, 1 - mu.getX(i)); mir.rotation.y -= .0;
  // the path: down the driveway, a left turn, then along the near lane
  const z0 = -6.6, zT = .25, RAD = 5, S1 = zT - z0, S2 = RAD * Math.PI / 2, S3 = 14, TOT = S1 + S2 + S3;
  const pose = (u) => { const s = TOT * ease((u - .08) / .92); if (s < S1) return [0, z0 + s, Math.PI / 2 * -1, s]; if (s < S1 + S2) { const a = (s - S1) / RAD; return [RAD - RAD * Math.cos(a), zT + RAD * Math.sin(a), -(Math.PI / 2 - a), s]; } return [RAD + s - S1 - S2, zT + RAD, 0, s]; };
  const place = (u) => { const [x, z, r, s] = pose(u); car.g.position.set(x, 0, z); car.g.rotation.y = r; car.g.updateMatrixWorld(true); return s; };
  const headOf = (z) => car.g.localToWorld(V(-.18, 1.22, z)), truckAt = (u) => 75 - 95 * u;
  const REF = {house: () => V(houseX, 1.5, houseZ + .1), tree: () => V(treeP.x, 1.5, treeP.z), pass: () => headOf(.38), truck: (u) => V(truckAt(u) - 1.9, 1.9, 1.75)};
  PVA3D.t3dist = (ref) => (u) => { place(u); return headOf(-.38).distanceTo(REF[ref](u)); };
  const cam = persp(44), top = new THREE.OrthographicCamera(-24, 24, 11.5, -11.5, 1, 120); top.up.set(0, 0, -1); top.position.set(9, 60, -4.4); top.lookAt(9, 0, -4.4); top.updateMatrixWorld(); sizing(view, cam);
  const inset = document.createElement("div"); inset.className = "inset"; inset.innerHTML = "<span style='left:auto;right:0;border-radius:0 6px 0 6px'>From above</span>"; view.host.insertBefore(inset, view.svg); const line = dashed(view), tY = makeLabel(view, "me"), tF = makeLabel(view, "ref"), tM = makeLabel(view), dA = svgEl(view, "circle", {r: 5, fill: "#1864AB", stroke: "#fff", "stroke-width": 1.5}), dB = svgEl(view, "circle", {r: 5, fill: "#D9480F", stroke: "#fff", "stroke-width": 1.5}), dots = (a, b) => [[dA, a], [dB, b]].forEach(([e, q]) => { e.style.display = q ? "" : "none"; if (q) { e.setAttribute("cx", q.x); e.setAttribute("cy", q.y); } }), NAME = {house: "Your house", tree: "The tree", pass: "Your passenger", truck: "The truck"};
  PVA3D.t3 = ({u, ref, view: who}) => { const s = place(u); car.spin(s); truck.g.position.set(truckAt(u), 0, 1.75); truck.spin(95 * u); if (!view.W) return;
    const inCar = who === "driver", p = car.g.position, r = view.renderer; light.follow(p.x + (inCar ? 4 : 2), 0); cab.visible = mir.visible = frame.visible = inCar; car.top.visible = car.shell.visible = !inCar; drv.visible = !inCar; pas.visible = true;
    if (inCar) { const e = car.g.localToWorld(V(-.42, 1.21, -.3)), t = car.g.localToWorld(ref === "pass" ? V(.75, .93, 1.5) : V(4, .92, .55)); mir.visible = frame.visible = pas.visible = cab.visible = false; car.g.visible = false; back.position.copy(car.g.localToWorld(V(-2.3, 1.25, 0))); back.lookAt(car.g.localToWorld(V(-12, 1.15, 0))); r.setRenderTarget(rt); r.render(scene, back); r.setRenderTarget(null); car.g.visible = mir.visible = frame.visible = pas.visible = cab.visible = true; cam.fov = ref === "pass" ? 68 : 62; look(cam, e, t); }
    else { cam.fov = 40; look(cam, V(6.7, 7.7, 30.5), V(6.7, 2.3, -1.5)); }
    cam.updateProjectionMatrix(); r.render(scene, cam);
    const W = view.W, Hh = view.H, small = W < 460, me = headOf(-.38), at = REF[ref](u), b = project(view, cam, at), nm = NAME[ref]; tM.hide(); inset.style.display = inCar && ref !== "pass" ? "" : "none";
    if (!inCar) { const a = project(view, cam, me), ax = {x: clamp(a.x, 0, W), y: a.y}; tY.set(small ? "You" : "You (the driver)", a.x, a.y + 46 * Math.max(.62, W / 600)); if (ref === "pass") line(null); else line(ax, b.on ? b : {x: clamp(b.x, 0, W), y: clamp(b.y, 10, Hh - 10)}); dots(null);
      tF.set(b.on ? nm : b.x < 0 ? "◀ " + nm : nm + " ▶", b.x, b.y - 28 * view.k); return; }
    tY.set("You (the driver)", 0, Hh - 16);
    if (ref === "pass") { line(null); dots(null); tF.set(nm, b.x, b.y - 60 * view.k); return; }
    // the same moment from above, with the distance line
    const iw = Math.round(clamp(W * .43, 138, 285)), ih = Math.round(iw * 23 / 48), fog = scene.fog; inset.style.width = iw + "px"; inset.style.height = ih + "px"; inset.firstChild.textContent = small ? "Top" : "From above";
    cab.visible = mir.visible = frame.visible = false; car.top.visible = car.shell.visible = drv.visible = true; scene.fog = null; r.shadowMap.autoUpdate = false; r.setScissorTest(true); r.setViewport(W - iw - 10, 10, iw, ih); r.setScissor(W - iw - 10, 10, iw, ih); r.render(scene, top); r.setScissorTest(false); r.setViewport(0, 0, W, Hh); r.shadowMap.autoUpdate = true; scene.fog = fog;
    const on = (q) => ({x: W - iw - 10 + clamp((q.x - 9 + 24) / 48, .02, .98) * iw, y: Hh - ih - 10 + clamp((q.z + 4.4 + 11.5) / 23, .04, .96) * ih}), A = on(me), B = on(at); const offMap = Math.abs(at.x - 9) > 24; line(A, B); dots(A, offMap ? null : B); if (offMap) { const right = at.x > 9; tM.set(right ? (small ? "off map ▶" : "off this map ▶") : small ? "◀ off map" : "◀ off this map", right ? W - (small ? 46 : 72) : W - iw + (small ? 30 : 52), Hh - ih + (small ? 22 : 34)); }
    // where the reference point is, judged from the way the car points
    const l = car.g.worldToLocal(at.clone()), ang = Math.atan2(l.z + .38, l.x + .18) * 180 / Math.PI, inMirror = (() => { back.updateMatrixWorld(); return (ref === "house" ? [-3, 0, 3] : [0]).some(d => { const q = at.clone().add(V(d, 0, 0)).applyMatrix4(back.matrixWorldInverse); if (q.z > 0) return false; q.applyMatrix4(back.projectionMatrix); return Math.abs(q.x) < .95; }); })();
    const q = project(view, cam, mir.getWorldPosition(V(0, 0, 0))), side = b.on && Math.abs(ang) < 70;
    if (side) tF.set(nm, b.x, b.y - 34 * view.k); else if (inMirror) tF.set(nm + ": look in the mirror", q.x, q.y + (small ? -26 : 54));
    else { const t = Math.abs(ang) < 20 ? "ahead" : Math.abs(ang) < 60 ? "ahead, to your " + (ang < 0 ? "left" : "right") : Math.abs(ang) > 165 ? "behind you" : Math.abs(ang) > 105 ? "behind you, to your " + (ang < 0 ? "left" : "right") : ang < 0 ? "to your left" : "to your right"; tF.set(ang < 0 ? "◀ " + nm + ": " + t + " (see the map)" : nm + ": " + t + " (see the map) ▶", ang < 0 ? 0 : W, 20); } };
}

if (webglOK()) [setup1, setup2, setup3].forEach((f, i) => { const id = "t" + (i + 1); let done = false;   // each scene is built the first time its tab is opened
  const go = () => { if (done || !$(id).classList.contains("on")) return; done = true; try { f(); } catch (e) { console.error(e); delete PVA3D[id]; } }; go(); document.querySelectorAll("nav button").forEach(b => b.addEventListener("click", go)); });
