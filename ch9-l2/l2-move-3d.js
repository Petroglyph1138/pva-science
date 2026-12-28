// Ch9 L2 Tabs 2 and 3 in 3D (three.js): the trips seen close up at real speed, and a person who walks, stops and runs.
// The page's main script still runs the buttons, the clock, the distance map, the graph and the words. If WebGL is missing, the flat pictures stay.
import {THREE, webglOK, tex, textTex, std, M, mesh, rbox, box, cyl, rod, bake, rng, makeView, makeLabel, svgEl, project, daylight, ground, trees, sedan, raceCar, person} from "../lib/pva-world.js?v=4";
import {strip, board, checks, parkPath, countryRoad, raceStraight, forestTrail} from "../lib/pva-sets.js?v=1";
import {cyclist, walker, strideOf, runOf} from "../lib/pva-move.js?v=5";

const $ = (id) => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), PHONE = innerWidth < 700;
// ---------- Tab 2: a close-up that rides along ----------
function setup2(){
  const view = makeView($("c2"), PHONE ? .56 : .42, "A close-up that rides along with the bike, car or race car at its real speed");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 45, far: 210, size: 14}); ground(1600, 900, tex.grass(170, 95), 300, -.05, -200, scene); 
  const G = {walk: new THREE.Group(), car: new THREE.Group(), f1: new THREE.Group()}; Object.values(G).forEach(g => scene.add(g)); parkPath(G.walk, -30, 110); countryRoad(G.car); raceStraight(G.f1, -60, 700);
  // the movers: orange (red for Hamilton) is the one we measure, blue is the one beside it
  const two = (make) => ["#E8590C", "#1C6FC4"].map((c, i) => { const m = make(c, i); scene.add(m.g); return m; });
  const drv = (m, shirt) => { const p = person({pose: "sit", arms: "wheel", shirt}); p.position.set(-.32, .5, -.38); m.g.add(p); return m; };
  const MV = {walk: two((c, i) => cyclist(c, i ? {skin: "#8D5A3B"} : {})), car: two((c, i) => drv(sedan(c), i ? "#E9ECEF" : "#2F9E44")), f1: two((c, i) => raceCar(i ? c : "#D40000", i ? "7" : "44"))};
  const SET = {walk: {lane: -1.55, z: [-2.7, 1.1], h: 2.3, cam: [.5, 1.35, 5.4], look: [.55, .92, 0], cam2: [2.5, 2.1, 4.7], look2: [.35, .7, -.75], n: 12, front: .95, ly: .05}, car: {lane: -3.6, z: [-5.6, 2], h: 3.6, cam: [1, 2, 10.5], look: [1.1, 1.05, 0], cam2: [6, 4.2, 9.2], look2: [.7, .4, -1.7], n: 14, front: 2.2, ly: .05}, f1: {lane: -3.6, z: [-10, 3.4], h: 4, cam: [1.2, 2.1, 11], look: [1.3, .95, 0], cam2: [6.5, 4.6, 9.6], look2: [.8, .2, -1.7], n: 16, front: 2.8, ly: .05}};
  const A = {}; for (const k in SET) { const S = SET[k], w = {s: board("START", "#1864AB", S.z[0] - .3, S.h, G[k]), c0: checks(...S.z, G[k], S.n)}; w.s.position.x = w.c0.position.x = 0; A[k] = w; }
  const cam = new THREE.PerspectiveCamera(34, 2, .1, 700); view.onResize = () => { cam.aspect = view.W / view.H; }; view.resize();
  const tT = makeLabel(view, "big"), tN = makeLabel(view), tG = makeLabel(view), ln = [["#fff", 6], ["#1C6FC4", 3]].map(([c, w]) => svgEl(view, "line", {stroke: c, "stroke-width": w, "stroke-linecap": "round"})); tG.el.style.color = "#0B5CAB";
  PVA3D.t2 = ({trip, beside, x, v, info, gap}) => {   // x = meters gone in the close-up, v = speed in m/s
    if (!view.W) return; const S = SET[trip], W = view.W, H = view.H; for (const k in G) { G[k].visible = k === trip; MV[k].forEach((m, i) => { m.g.visible = k === trip && (!i || beside); }); }
    A[trip].s.position.x = A[trip].c0.position.x = S.front;
    MV[trip].forEach((m, i) => { m.g.position.set(x, 0, i ? S.lane : 0); trip === "walk" ? m.set(x, x / Math.max(4.2, v / 1.6) + i * .3) : m.spin(x); });
    const c = beside ? S.cam2 : S.cam, l = beside ? S.look2 : S.look; cam.position.set(x + c[0], c[1], c[2]); cam.lookAt(x + l[0], l[1], l[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); light.follow(x, -1); view.renderer.render(scene, cam);
    tT.set(info, 0, 18); tN.hide();
    if (beside) { const a = project(view, cam, V(x + S.front, S.ly, -.05)), b = project(view, cam, V(x + S.front, S.ly, S.lane + .05)); ln.forEach(e => { e.style.display = ""; e.setAttribute("x1", a.x); e.setAttribute("y1", a.y); e.setAttribute("x2", b.x); e.setAttribute("y2", b.y); }); tG.set(gap, (a.x + b.x) / 2 + 92 * view.k, (a.y + b.y) / 2 + 16 * view.k); } else { ln.forEach(e => { e.style.display = "none"; }); tG.hide(); } };
}

// ---------- Tab 3: a person on a running track, with a sign every 10 meters ----------
function setup3(id = "c3", key = "t3", wide = .37){   // Tab 5 uses the same track and person in a wider picture
  const view = makeView($(id), PHONE ? .56 : wide, "A person on a running track who walks, stops and runs, with a sign every 10 meters");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 40, far: 170, size: 11}); ground(700, 500, tex.grass(75, 54), 30, -.05, -100, scene); const R = rng(29);
  strip(-25, 95, -3.8, 1.35, 0, std("#B9573F", .95), scene); [-3.72, -2.5, -1.25, 0, 1.27].forEach(z => strip(-25, 95, z - .025 + (z ? 0 : .62), z + .025 + (z ? 0 : .62), .006, M.white, scene));
  const F = new THREE.Group(); for (let m = 0; m <= 60; m += 10) { strip(m - .04, m + .04, -3.72, 1.25, .007, M.white, scene); mesh(rbox(.07, 2.25, .07, .02), M.dark, m, 1.1, -4.15, F); mesh(rbox(1.3, .68, .05, .02), M.dark, m, 2.55, -4.12, F); const p = mesh(new THREE.PlaneGeometry(1.22, .6), new THREE.MeshBasicMaterial({map: textTex(m + " m", 256, 126, "#FFFFFF", "#14213D", "900 92px Arial, sans-serif")}), m, 2.55, -4.09, scene); p.castShadow = false; }
  for (let x = -24; x < 95; x += 3) mesh(cyl(.03, 1.5, 8), M.steel, x, .75, -7, F); [.1, .8, 1.5].forEach(y => mesh(cyl(.02, 119, 6), M.steel, 35.5, y, -7, F).rotation.z = Math.PI / 2); const crowdless = std("#A9B0B6", .85); [12, 44].forEach(X => { for (let r = 0; r < 4; r++) mesh(box(13, .1, .5), crowdless, X, .5 + r * .42, -9 - r * .75, F); for (let k = -3; k <= 3; k++) rod([X + k * 2, .05, -8.8], [X + k * 2, 1.75, -11.4], .035, M.dark, F); }); bake(F); scene.add(F);
  const t = []; for (let x = -34; x < 110; x += 5) t.push([x + R() * 3, -15 - R() * 16, .9 + R() * .7]); trees(t, scene);
  const w = walker(); scene.add(w.g); const cam = new THREE.PerspectiveCamera(30, 2.6, .1, 500); view.onResize = () => { cam.aspect = view.W / view.H; }; view.resize();
  const tT = makeLabel(view, "big"), tW = makeLabel(view, "big"); tW.el.style.color = "#B8460A"; let ph = 0, last = 0, sv = 0; const off = key === "t5" && !PHONE ? 2 : .5;   // Tab 5: he stands clear of the signs
  PVA3D[key] = ({d, v, word}) => { if (!view.W) return; sv = word === "finished" && key === "t3" ? sv * .86 : v; /* comes to a stand at the end */ if (d < last) ph = 0; else ph += (d - last) / strideOf(v); last = d;   // each stride covers its real length, so feet don't slide
    w.g.position.set(d, .01, 0); w.set(ph, sv); cam.position.set(d + off, 1.25, PHONE ? 6 : 5.4); cam.lookAt(d + off, .98, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); light.follow(d, -1); view.renderer.render(scene, cam);
    const cy = PHONE || key === "t5" ? view.H - 16 : 18; tT.set("Distance: " + d.toFixed(0) + " m", 0, cy); tW.set(word || (v < .15 ? "stopped" : runOf(v) > .5 ? "running" : "walking"), view.W, cy); };
}

// ---------- Tab 4: the mountain biker whose ride made the graph ----------
function setup4(){
  const view = makeView($("r4"), PHONE ? .5 : .3, "A mountain biker on a forest trail, riding or stopped, just as the graph says");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 20, far: 60, size: 9, sun: [-9, 24, 20]}); ground(900, 400, tex.grass(100, 45), 80, -.03, -90, scene); forestTrail(scene, -14, 95);
  const b = cyclist("#E8590C", {helmet: "#F2C200"}); scene.add(b.g); const cam = new THREE.PerspectiveCamera(32, 3, .1, 300); view.onResize = () => { cam.aspect = view.W / view.H; cam.updateProjectionMatrix(); }; view.resize(); const tP = makeLabel(view, "big"), tT = makeLabel(view);
  let dn = 1; PVA3D.t4 = ({x, down, start, part, info}) => { if (!view.W) return; dn = start ? 1 : dn + (down - dn) * .18; b.g.position.set(x, 0, 0); b.set(x, x / 4.4, dn); cam.position.set(x + .55, 1.3, PHONE ? 5.4 : 4.9); cam.lookAt(x + .55, .93, 0); cam.updateMatrixWorld(); light.follow(x, -1); view.renderer.render(scene, cam); part ? tP.set(part, 0, 18) : tP.hide(); info ? tT.set(info, view.W, 18) : tT.hide(); };
}

if (webglOK() && $("c5")) PVA3D.make5 = () => setup3("c5", "t5", .15);   // made the first time Tab 5 is opened
if (webglOK()) [["t4", setup4], ["t2", setup2], ["t3", setup3]].forEach(([k, f]) => { try { f(); } catch (e) { console.error(e); delete PVA3D[k]; } });
