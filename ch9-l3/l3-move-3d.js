// Ch9 L3 in 3D (three.js): Tab 1 (Jerod's turn on his bike, Toni's dog trotting) and the scene above the velocity staircase on Tab 2.
// The page's main script still runs the buttons, the clock and the words, and hands each picture its state through PVA3D.
// If WebGL is missing, the flat pictures stay.
import {THREE, webglOK, clamp, tex, textTex, std, M, mesh, rbox, box, rod, bake, rng, makeView, makeLabel, svgEl, project, daylight, ground, trees, house, raceCar} from "../lib/pva-world.js?v=4";
import {strip, mapped, checks, board, parkPath, raceStraight} from "../lib/pva-sets.js?v=1";
import {cyclist, dog, DOG_STRIDE} from "../lib/pva-move.js?v=5";

const $ = (id) => document.getElementById(id), V = (x, y, z) => new THREE.Vector3(x, y, z), PHONE = innerWidth < 700, BLUE = "#1C7ED6", NAVY = "#14213D";
// a flat arrow drawn over the picture, pointing right: x, y = its tail, len = its length in pixels
function arrowOver(view, color){ const p = svgEl(view, "path", {fill: color, stroke: "#fff", "stroke-width": 2, "stroke-linejoin": "round"}); return {set(x, y, len){ const k = view.k * Math.min(1, len / (30 * view.k)), h = 18 * k, w = 4 * k; /* a short arrow is small all over */ p.style.display = len < 3 ? "none" : ""; p.setAttribute("d", `M${x} ${y - w}H${x + len - h}V${y - w * 2.7}L${x + len} ${y}L${x + len - h} ${y + w * 2.7}V${y + w}H${x}Z`); }, hide(){ p.style.display = "none"; }}; }

// ---------- Tab 1 ----------
const LEG = 16, R1 = 3, ARC = R1 * Math.PI / 2;   // Jerod rides west, takes a corner with a 3 m radius half way, then rides north
function jerodAt(s){ const s0 = LEG - ARC / 2; if (s <= s0) return [R1 + s0 - s, 0, Math.PI, 0]; if (s < s0 + ARC) { const a = (s - s0) / R1; return [R1 - R1 * Math.sin(a), -R1 * (1 - Math.cos(a)), Math.PI - a, Math.sin((s - s0) / ARC * Math.PI)]; } return [0, -R1 - (s - s0 - ARC), Math.PI / 2, 0]; }
function setup1(){
  const c1 = $("c1"), view = makeView($("r1v"), PHONE ? .72 : .62, "Jerod riding his bike round a corner, or Toni's dog trotting past distance signs"); view.host.style.display = "none";
  const cam = new THREE.PerspectiveCamera(34, 1.6, .1, 500); view.onResize = () => { cam.aspect = view.W / view.H; };
  // Jerod's street corner
  const J = new THREE.Scene(), Jl = daylight(view, J, {near: 40, far: 170, size: 13}); ground(700, 700, tex.grass(75, 75), 0, -.05, 0, J);
  { const pave = (x0, x1, z0, z1) => strip(x0, x1, z0, z1, 0, mapped(tex.asphalt(1, 1), x1 - x0, z1 - z0, 6), J); pave(-2.2, 70, -2.2, 2.2); pave(-2.2, 2.2, -90, -2.2);
    const w = (x0, x1, z0, z1) => strip(x0, x1, z0, z1, .006, M.white, J); w(-2.05, 70, 1.95, 2.05); w(-2.05, -1.95, -90, 2.05); w(2.2, 70, -2.05, -1.95); w(1.95, 2.05, -90, -2.2);
    for (let x = 6; x < 60; x += 3) w(x, x + 1.4, .75, .83); for (let z = -6; z > -80; z -= 3) w(-.83, -.75, z - 1.4, z);
    [[15, -7, 0, "#FFFFFF"], [33, -7.5, 0, "#DDE7EF"], [9, -27, -Math.PI / 2, "#F3E3C8"], [9, -45, -Math.PI / 2, "#FFFFFF"]].forEach(([x, z, r, c]) => { const h = house(c); h.position.set(x, 0, z); h.rotation.y = r; J.add(h); });
    const R = rng(71), T = []; for (let i = 0; i < 60; i++) { const x = -40 + R() * 100, z = -80 + R() * 74, near = (x > -4 && x < 19 && z > -55) || (z > -17 && x > -4 && x < 42); if (!near) T.push([x, z, .8 + R() * .6]); } T.push([5.2, -6.4, .62], [24, -5.5, .7], [5, -17, .75]); trees(T, J); }
  const jb = cyclist("#E8590C", {helmet: "#1C6FC4", shirt: "#2F9E44"}); J.add(jb.g);
  // Toni's dog: a park path with a sign every 6 meters
  const D = new THREE.Scene(), Dl = daylight(view, D, {near: 30, far: 130, size: 8}); ground(500, 400, tex.grass(55, 44), 18, -.05, -80, D); parkPath(D, -14, 56);
  { const F = new THREE.Group(); for (let m = 0; m <= 36; m += 6) { strip(m - .03, m + .03, -2.7, 1.1, .008, M.white, D); mesh(rbox(.05, .62, .05, .015), M.dark, m, .3, -2.95, F); mesh(rbox(.74, .4, .04, .015), M.dark, m, .72, -2.94, F); const p = mesh(new THREE.PlaneGeometry(.68, .34), new THREE.MeshBasicMaterial({map: textTex(m + " m", 256, 128, "#FFFFFF", NAVY, "900 92px Arial, sans-serif")}), m, .72, -2.91, D); p.castShadow = false; } bake(F); D.add(F); }
  const dg = dog(); D.add(dg.g); let go = 0;
  // the small compass: Jerod's two arrows from straight above, at one scale
  const inset = document.createElement("div"); inset.className = "inset"; inset.style.background = "#fff"; const cs = PHONE ? 112 : 150; inset.innerHTML = `<svg viewBox="-60 -60 120 120" style="position:static;display:block;width:${cs}px;height:${cs}px"><g stroke="#D5DBE1">${[-36, -24, -12, 0, 12, 24, 36].map(q => `<path d="M${q} -40V40M-40 ${q}H40"/>`).join("")}</g><g font-size="12" font-weight="700" fill="#4A5866" text-anchor="middle"><text y="-45">N</text><text y="55">S</text><text x="50" y="4">E</text><text x="-50" y="4">W</text></g><path id="jw" fill="${BLUE}" d="M0-2.5H-27V-8L-40 0L-27 8V2.5H0Z"/><path id="jn" fill="${BLUE}" d="M0-2.5H-27V-8L-40 0L-27 8V2.5H0Z"/><g font-size="11" font-weight="700" text-anchor="middle"><text id="jb" x="-21" y="19" fill="#2B6CB0">now</text><text id="jo" x="19" y="-22" fill="#0B5CAB">now</text></g><circle r="4" fill="#fff" stroke="${NAVY}" stroke-width="2"/></svg>`; view.host.insertBefore(inset, view.svg);
  const jw = inset.querySelector("#jw"), jn = inset.querySelector("#jn"), jbt = inset.querySelector("#jb"), jo = inset.querySelector("#jo"), tA = makeLabel(view, "big"), tV = makeLabel(view), tW = makeLabel(view), tE = makeLabel(view), ar = arrowOver(view, BLUE); tV.el.style.color = "#0B5CAB";
  PVA3D.t1 = ({ex, t, T, moving, info, vel}) => {
    const on = ex === "jerod" || ex === "toni"; if ((view.host.style.display === "none") === on) { view.host.style.display = on ? "" : "none"; c1.style.display = on ? "none" : ""; if (on) view.resize(); } if (!on || !view.host.clientWidth) return;
    const W = view.W, H = view.H; inset.style.display = ex === "jerod" ? "" : "none";
    if (ex === "jerod") { const s = t * 4, [x, z, a, lean] = jerodAt(s); jb.g.position.set(x, 0, z); jb.g.rotation.order = "YXZ"; jb.set(s, s / 4.4, 0); jb.g.rotation.y = a; jb.g.rotation.x = lean * .5; /* he leans into the corner */
      cam.fov = 36; cam.position.set(x - 4.2, 2.7, z + 6.6); cam.lookAt(x + .3, .85, z); Jl.follow(x, z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); view.renderer.render(J, cam);
      const deg = 180 - a * 180 / Math.PI; jw.setAttribute("fill", deg > 0 ? "#8EC5F4" : BLUE); jbt.textContent = deg > 0 ? "before" : "now"; jo.style.display = deg > 0 ? "" : "none"; jn.style.display = deg > 0 ? "" : "none"; jn.setAttribute("transform", `rotate(${deg})`);
      tA.set(info, 0, 18); tV.hide(); tW.hide(); tE.hide(); ar.hide(); }
    else { const x = 36 * t / T; go += ((moving ? 1 : 0) - go) * .25; if (t === 0) go = 0; dg.g.position.set(x, 0, 0); dg.set(x / DOG_STRIDE, go, t);
      cam.fov = 30; cam.position.set(x + .15, .95, PHONE ? 4.3 : 4.1); cam.lookAt(x + .15, .62, 0); Dl.follow(x, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); view.renderer.render(D, cam);
      const p = project(view, cam, V(x, 1.18, 0)), len = 2 * 36 * W / 600; t > 0 && t < T ? (ar.set(p.x - len * .35, p.y, len), tV.set(vel, p.x + len * .15, p.y - 24 * view.k)) : (ar.hide(), tV.hide()); /* no arrow while the dog stands still */ tA.set(info, 0, 18); tW.set("← W", 0, H - 16); tE.set("E →", W, H - 16); } };
}

// ---------- Tab 2: the bike or the race car, above the staircase ----------
function setup2(){
  const view = makeView($("r2v"), PHONE ? .56 : .34, "A bike rider or a race car speeding up or slowing down, with a blue velocity arrow and a speedometer");
  const scene = new THREE.Scene(), light = daylight(view, scene, {near: 45, far: 200, size: 13}); ground(1000, 700, tex.grass(110, 77), 150, -.05, -150, scene);
  const G = {bike: new THREE.Group(), car: new THREE.Group()}; Object.values(G).forEach(g => scene.add(g)); parkPath(G.bike, -30, 150); raceStraight(G.car, -60, 360);
  const b = cyclist("#E8590C"), c = raceCar("#D40000", "44"); G.bike.add(b.g); G.car.add(c.g); const F = {bike: .95, car: 2.8};
  [["bike", -2.7, 1.1, 2.3, 12], ["car", -10, 3.4, 4, 16]].forEach(([k, z0, z1, h, n]) => { checks(z0, z1, G[k], n).position.x = F[k]; if (k === "bike") board("START", "#1864AB", z0 - .3, h, G[k]).position.x = F[k]; });
  // the five start lights, on the far side of the track
  const lamp = std("#3A0E0E", .4, 0, {emissive: "#FF2A1C", emissiveIntensity: 0}), L = new THREE.Group(); [-1.9, 1.9].forEach(x => rod([x, 0, 0], [x, 3.1, 0], .06, M.dark, L)); mesh(rbox(4.3, .95, .3, .06), M.black, 0, 3.2, 0, L); bake(L); for (let k = -2; k <= 2; k++) mesh(new THREE.SphereGeometry(.29, 20, 14), lamp, k * .8, 3.2, .16, L); L.position.set(F.car + .6, 0, -10.9); G.car.add(L);
  const cam = new THREE.PerspectiveCamera(32, 2.6, .1, 600); view.onResize = () => { cam.aspect = view.W / view.H; cam.updateProjectionMatrix(); }; view.resize();
  const dial = $("d2v"); dial.style.cssText = "position:absolute;right:8px;top:8px;width:" + (PHONE ? 27 : 19) + "%;max-width:118px;border-radius:50%"; view.host.insertBefore(dial, view.svg); dial.hidden = false;
  const ar = arrowOver(view, BLUE), tV = makeLabel(view, "big"); tV.el.style.color = "#0B5CAB"; let down = 1;
  PVA3D.t2 = ({who, d, v, vmax, t, lights, info}) => { if (!view.W) return; const W = view.W, bike = who === "bike"; G.bike.visible = bike; G.car.visible = !bike; L.visible = lights; lamp.emissiveIntensity = t > 0 ? 0 : 2.2;
    down += ((v < .15 ? 1 : 0) - down) * (t === 0 ? 1 : .18); bike ? (b.g.position.x = d, b.set(d, d / 4.4, down)) : (c.g.position.x = d, c.spin(d));
    bike ? (cam.position.set(d + .8, 1.45, PHONE ? 5.6 : 5.2), cam.lookAt(d + .8, 1.12, 0)) : (cam.position.set(d + 1.6, 2.3, 11), cam.lookAt(d + 1.6, 1.35, 0)); cam.updateMatrixWorld(); light.follow(d, -1); view.renderer.render(scene, cam);
    const p = project(view, cam, V(d, bike ? 1.98 : 2.15, 0)); const len = v / vmax * W * .32; ar.set(p.x, p.y, len); tV.set(info, 0, 18); };
}

if (webglOK()) { document.body.classList.add("has3d"); [["t1", setup1], ["t2", setup2]].forEach(([k, f]) => { try { f(); } catch (e) { console.error(e); delete PVA3D[k]; } }); }
