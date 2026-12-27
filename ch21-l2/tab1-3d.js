// Doppler Lab, Tab 1 in 3D. The flat tab (doppler-2d.js) keeps the timing, sound, graph and words; this file only draws the street.
// It is loaded by preview-3d.html. Without WebGL it does nothing and the flat picture stays.
import {THREE, webglOK, clamp, makeLabel, project, daylight, ground, tex, std, mesh, box, rod, M, bake, trees, house, rng} from "../lib/pva-world.js?v=4";
import {GLTFLoader} from "../lib/three-gltf.js";

if (webglOK()) start();
function start(){
const $ = (id) => document.getElementById(id), V1 = 26, PASS1 = 5.5, LANE = 1.9, EAR = {noor:"#FF922B", driver:"#3BC9DB"};   // the same numbers as the flat tab
// the 3D picture sits above the flat canvas, which keeps only the pitch graph
const flat = $("c1"), host = document.createElement("div"); host.className = "w3d"; host.id = "v1"; flat.parentNode.insertBefore(host, flat);
const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const cv = renderer.domElement; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "A street in 3D. An ambulance drives past Noor and Sami, and wave rings spread from its siren along the road."); host.appendChild(cv);
const labels = document.createElement("div"); labels.setAttribute("aria-hidden", "true"); host.appendChild(labels);
const view = {host, renderer, cv, labels, W: 600, H: 300, k: 1};
const scene = new THREE.Scene(), light = daylight(view, scene, {near: 90, far: 330, size: 34, sun: [14, 30, 20], map: 1024}), S = new THREE.Group(); scene.add(S);
const cam = new THREE.PerspectiveCamera(56, 2, .2, 500);
let t = 0, ears = "noor", pending = 3;
const loaded = () => { pending--; window.ready3d = pending <= 0; if (window.D3 && !$("p1").hidden) window.draw1(); };

// ---------- the street: the road runs along x, the ambulance drives toward +x, Noor and Sami stand on the near (+z) sidewalk ----------
const LEN = 420;
ground(LEN, 300, tex.grass(LEN / 6, 300 / 6), 0, -.04, 0, scene);
ground(LEN, 8.4, tex.asphalt(LEN / 5, 1.7), 0, 0, 0, scene);
[5.9, -5.9].forEach(z => { ground(LEN, 2.6, tex.concrete(LEN / 2.6, 1), 0, .13, z, scene); mesh(box(LEN, .16, .22), std("#C4C3BC", .9), 0, .07, z - Math.sign(z) * 1.4, S); });
for (let x = -LEN / 2; x < LEN / 2; x += 7) mesh(box(3.2, .012, .14), std("#F1E7B8", .7), x, .008, 0, S).castShadow = false;
bake(S);
const R = rng(21), tints = ["#E9D8C2", "#D5DDE6", "#E6CFC8", "#D9E2CC", "#E4DCEB"], roofs = ["#FFFFFF", "#C9B8A8", "#B8C2CC"], T = [];
for (let i = -9; i <= 9; i++) { [[-1, -12.5], [1, 12.5]].forEach(([s, z], k) => { const h = house(tints[((i + k * 2) % 5 + 5) % 5], roofs[((i + k) % 3 + 3) % 3]); h.position.set(i * 21 + (k ? 9 : 0), 0, z); if (s > 0) h.rotation.y = Math.PI; scene.add(h); });
  T.push([i * 21 + 11 + R() * 3, -8.6, .8 + R() * .3], [i * 21 - 2 + R() * 3, 10.6, .8 + R() * .3]); }
trees(T.filter(([x, z]) => Math.abs(x) > 7 || z < 0), scene);
for (let x = -190; x < 200; x += 42) { rod([x, 0, -4.8], [x, 5.6, -4.8], .07, M.dark, scene); rod([x, 5.6, -4.8], [x, 5.7, -3.2], .05, M.dark, scene); }

// Noor and Sami: light copies of the video's characters, facing the road
const noor = new THREE.Group(), sami = new THREE.Group(); noor.position.set(-.55, .13, 5.5); sami.position.set(.5, .13, 5.7);
[[noor, "noor", 1.42], [sami, "sami", 1.14]].forEach(([g, f, h]) => { g.rotation.y = Math.PI; g.userData.h = h; scene.add(g); new GLTFLoader().load("media/models/" + f + ".glb", (m) => { m.scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.material.roughness = .9; o.material.envMapIntensity = .5; } }); g.add(m.scene); loaded(); }); });

// ---------- the ambulance (light copy of the video model) ----------
const amb = new THREE.Group(), wheels = []; scene.add(amb);
new GLTFLoader().load("media/models/ambulance.glb", (g) => { g.scene.traverse(m => { if (m.isMesh) { m.castShadow = true; m.material.roughness = .7; m.material.envMapIntensity = .6; } if (/wheel/.test(m.name)) wheels.push(m); }); amb.add(g.scene); loaded(); });

const gc = document.createElement("canvas"); gc.width = gc.height = 128; { const q = gc.getContext("2d"), r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, "rgba(255,255,255,.95)"); r.addColorStop(.55, "rgba(255,255,255,.7)"); r.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = r; q.fillRect(0, 0, 128, 128); }
const halo = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(gc), color: EAR.noor, transparent: true, depthWrite: false})); halo.rotation.x = -Math.PI / 2; halo.renderOrder = 3; scene.add(halo);   // a glow on the ground under the listener, in that listener's color

// ---------- wave rings on the road: one every quarter second, drawn spreading at twice the ambulance's speed (as in 2D) ----------
const ringMat = () => new THREE.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {r: {value: 1}, a: {value: 1}},
  vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: "uniform float r; uniform float a; varying vec2 p; void main(){ float d = abs(length(p) * r - r + .85); float k = 1.0 - smoothstep(.3, .5, d); float e = 1.0 - smoothstep(.5, .85, d); gl_FragColor = vec4(mix(vec3(.08, .22, .45), vec3(.93, .97, 1.0), k), a * max(k, e * .55)); if (gl_FragColor.a < .01) discard; }"});
const rings = []; for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ringMat()); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; scene.add(m); rings.push(m); }

const names = [makeLabel(view), makeLabel(view)], who = makeLabel(view, "me"), P3 = new THREE.Vector3();
function draw(time, e){ t = time; ears = e;
  const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; if (W !== view.W || H !== view.H) { view.W = W; view.H = H; view.k = clamp(W / 600, .72, 1.05); renderer.setSize(W, H, false); }
  const ax = V1 * (t - PASS1), drv = ears === "driver"; amb.position.set(ax, 0, LANE); wheels.forEach(w => { w.rotation.z = -ax / .39; });
  let n = 0; const FAR = 120; for (let k = Math.floor(t / .25); k >= 0 && n < rings.length; k--) { const te = k * .25, r = 2 * V1 * (t - te); if (r > FAR) break; if (r < .6) continue; const m = rings[n++]; m.visible = true; m.position.set(V1 * (te - PASS1) + 1.2, .2, LANE); m.scale.set(r, r, 1); m.material.uniforms.r.value = r; m.material.uniforms.a.value = .9 * (1 - r / FAR); }
  for (; n < rings.length; n++) rings[n].visible = false;
  if (drv) { cam.position.set(ax - 12.5, 4.6, LANE + 4.4); cam.lookAt(ax + 9, 1.6, LANE + .6); halo.position.set(ax + 1.6, .05, LANE); halo.scale.set(3.4, 2.5, 1); }
  else { cam.position.set(.5, 2.1, 9.7); cam.lookAt(clamp(ax * .2, -4.5, 4.5), .95, 1.2); halo.position.set(-.55, .24, 5.5); halo.scale.set(.85, .85, 1); }
  halo.material.color.set(EAR[ears]); light.follow(drv ? ax : 0, 0);
  cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); renderer.render(scene, cam);
  [noor, sami].forEach((p, i) => { const q = project(view, cam, P3.set(p.position.x, p.userData.h + .3, p.position.z)); if (q.on && q.y > 30) names[i].set(i ? "Sami" : "Noor", q.x + (drv ? (i ? 26 : -26) : 0), q.y - 8); else names[i].hide(); });
  who.set(drv ? "Driver's view: you ride along with the siren" : "Noor's view: you stand on the sidewalk", 0, 0);
}
document.getElementById("p1").classList.add("has3d");
window.D3 = {draw};                                               // the flat tab calls this from its own draw
new ResizeObserver(() => window.draw1 && !document.getElementById("p1").hidden && window.draw1()).observe(host);
if (window.draw1) window.draw1();
}
