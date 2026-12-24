// Ch20 L4 Tabs 3 and 4 in 3D (three.js). Drag to turn the view.
// The page's main script still runs its own math for every tab (times, sky brightness, readouts, status text);
// this file only replaces the flat pictures. If WebGL is missing, the flat pictures stay.
import * as THREE from "../lib/three-pva.min.js";
import {starMaterial, earthMaterial} from "../lib/pva-look.js?v=1";

const $ = (id) => document.getElementById(id);
function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

// ---------- shared helpers ----------
function makeView(flat, aspect, hintText){
  const host = document.createElement("div"); host.className = "g3d"; flat.parentNode.insertBefore(host, flat);
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "three"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + ". Drag to turn the view.");
  host.appendChild(cv); flat.remove();          // the flat canvas keeps running off-screen for the text
  const labels = document.createElement("div"); labels.setAttribute("aria-hidden", "true"); host.appendChild(labels);
  const hint = document.createElement("p"); hint.className = "hint"; hint.textContent = hintText; host.after(hint);
  const view = {host, renderer, cv, labels, hint, aspect, dirty: true, onResize: null};
  const resize = () => { const W = host.clientWidth || 600, H = Math.round(W * aspect); renderer.setSize(W, H, false); cv.style.width = "100%"; cv.style.height = H + "px"; if (view.onResize) view.onResize(W, H); view.dirty = true; };
  new ResizeObserver(resize).observe(host); view.resize = resize; return view;
}
function label(view, text, cls){ const el = document.createElement("div"); el.className = "lab" + (cls ? " " + cls : ""); el.textContent = text; view.labels.appendChild(el); return el; }
const v3 = new THREE.Vector3();
function place(view, camera, el, p, dx, dy, align){ v3.copy(p).project(camera); const ok = v3.z > -1 && v3.z < 1;
  el.style.display = ok ? "" : "none"; if (!ok) return false; const x = (v3.x + 1) / 2 * view.cv.clientWidth + (dx || 0), y = (1 - v3.y) / 2 * view.cv.clientHeight + (dy || 0);
  el.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) translate(" + (align === "left" ? "0" : align === "right" ? "-100%" : "-50%") + ",-50%)"; return true; }
const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.15, "rgba(255,255,255,.9)"); r.addColorStop(.35, "rgba(255,255,255,.3)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
function earthTexture(){ const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#1F5FA8"; g.fillRect(0, 0, 512, 256); let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 90; i++) { const x = R() * 512, y = 40 + R() * 176, r = 8 + R() * 26; g.fillStyle = R() < .6 ? "#3E7A3A" : "#8A7A4E"; g.beginPath(); g.ellipse(x, y, r * 1.4, r, R() * 3, 0, 7); g.fill(); }
  g.fillStyle = "#EEF4F8"; g.fillRect(0, 0, 512, 18); g.fillRect(0, 238, 512, 18);
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(R() * 512, R() * 256, 18 + R() * 40, 3 + R() * 5, 0, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function starfield(radius, n, seed){ const pos = new Float32Array(n * 3), col = new Float32Array(n * 3); let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u); pos.set([k * Math.cos(a) * radius, u * radius, k * Math.sin(a) * radius], i * 3); const b = .3 + R() * .6; col.set([b * .9, b * .95, b], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({size: 1.5, sizeAttenuation: false, vertexColors: true, depthWrite: false})); }
// drag on the canvas: calls back with the change in pixels; a tap (no movement) is ignored
function dragger(cv, onMove){ let d = null;
  cv.addEventListener("pointerdown", e => { d = {x: e.clientX, y: e.clientY}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!d) return; onMove(e.clientX - d.x, e.clientY - d.y); d = {x: e.clientX, y: e.clientY}; });
  const end = () => { d = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end); }
const isOn = (id) => $(id).classList.contains("on");
const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);

// ======================================================================
// Tab 4: Around the Sun
// ======================================================================
function tab4(){
  const view = makeView($("c4"), 500 / 600, "Drag the picture to tilt and turn the view. Tap \u201cTop view\u201d to look straight down again. Blue cards are up at night. Gold cards are hidden by daylight.");
  const reset = document.createElement("button"); reset.className = "act"; reset.textContent = "Top view"; reset.style.marginTop = "8px"; view.hint.after(reset);
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const camera = new THREE.PerspectiveCamera(42, 600 / 500, 1, 10000);
  scene.add(starfield(3000, 1400, 5));
  scene.add(new THREE.AmbientLight("#8899BB", .25));
  const sunLight = new THREE.PointLight("#FFF2D6", 3.2, 0, 0); scene.add(sunLight);
  // the Sun
  const sun = new THREE.Mesh(new THREE.SphereGeometry(24, 64, 48), starMaterial(THREE, "#FFD66B")); scene.add(sun);
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#FFC24A", transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending})); sunGlow.scale.setScalar(130); scene.add(sunGlow);
  // the orbit
  const R = 125, RC = 210, op = []; for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; op.push(R * Math.cos(a), 0, R * Math.sin(a)); }
  const og = new THREE.BufferGeometry(); og.setAttribute("position", new THREE.Float32BufferAttribute(op, 3));
  const orbit = new THREE.Line(og, new THREE.LineDashedMaterial({color: "#9CC0B0", dashSize: 5, gapSize: 6, transparent: true, opacity: .5})); orbit.computeLineDistances(); scene.add(orbit);
  // Earth, tilted 23.4°, its North Pole leaning toward where the Sun is in June
  const earth = new THREE.Group(), tilt = 23.44 * Math.PI / 180;
  const globe = new THREE.Mesh(new THREE.SphereGeometry(13, 48, 32), new THREE.MeshStandardMaterial({map: earthTexture(), roughness: .85}));
  const axisG = new THREE.Group(); axisG.add(globe);
  const axisLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -17, 0), new THREE.Vector3(0, 17, 0)]), new THREE.LineBasicMaterial({color: "#D9F2E6", transparent: true, opacity: .6}));
  axisG.add(axisLine); axisG.rotation.x = -tilt; earth.add(axisG); scene.add(earth);
  const arrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 52, 0x6EC1E4, 13, 9); scene.add(arrow);
  // the constellations, far out on a ring: a small card for each (its real pattern, drawn by the page's miniFig)
  const SHORTKEY = (typeof CONKEY !== "undefined") ? CONKEY : {};
  const cards = CON.map(([name, ra]) => { const c = document.createElement("canvas"); c.width = 192; c.height = 168; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, transparent: true, depthWrite: false})); sp.scale.set(64, 56, 1);
    const a = -ra * 15 * Math.PI / 180; sp.position.set(RC * Math.cos(a), 0, RC * Math.sin(a)); scene.add(sp); return {name, ra, c, tex, sp, state: null}; });
  function paintCard(card, state){ if (card.state === state) return; card.state = state; const g = card.c.getContext("2d"); g.clearRect(0, 0, 192, 168);
    g.fillStyle = state === "lit" ? "rgba(110,193,228,.30)" : state === "hid" ? "rgba(255,214,107,.20)" : "rgba(255,255,255,.09)";
    g.beginPath(); g.roundRect(4, 4, 184, 160, 22); g.fill();
    miniFig(g, SHORTKEY[card.name], 96, 70, 96, state === "lit" ? 1 : .75, state === "lit" ? "rgba(110,193,228,.95)" : state === "hid" ? "rgba(255,214,107,.7)" : "rgba(156,192,176,.75)");
    g.font = "bold 28px " + F; g.textAlign = "center"; g.fillStyle = state === "lit" ? "#FFFFFF" : state === "hid" ? "rgba(255,214,107,.85)" : "#9CC0B0"; g.fillText(card.name, 96, 150);
    card.tex.needsUpdate = true; view.dirty = true; }
  const earthLab = label(view, "Earth"), nightLab = label(view, "night side"); nightLab.style.color = "#6EC1E4"; const sunLab = label(view, "Sun"); sunLab.style.color = "#FFFFFF"; sunLab.style.textShadow = "0 1px 3px rgba(60,30,0,.95), 0 0 6px rgba(60,30,0,.8)";
  const monthLab = label(view, ""); monthLab.style.cssText += ";left:14px;top:10px;transform:none;font-size:22px;font-weight:700;color:#FFFFFF";   /* Colin 2026-12-24: the month shows in the picture too */

  // camera: orbit around the Sun. Starts straight above the North Pole, like the flat picture
  let yaw = 0, pitch = 89.9, yawT = 0, pitchT = 89.9;
  dragger(view.cv, (dx, dy) => { yawT -= dx * .4; pitchT = Math.max(8, Math.min(89.9, pitchT + dy * .3)); });
  reset.addEventListener("click", () => { yawT = Math.round(yawT / 360) * 360; pitchT = 89.9; });
  view.onResize = (W, H) => { camera.aspect = W / H; camera.updateProjectionMatrix(); };
  const hdiff = (a, b) => { const d = ((a - b) % 24 + 36) % 24 - 12; return Math.abs(d); };
  let lastDay = -1;
  function frame(){
    if (isOn("t4")) {
      const day = +$("s4").value;
      if (Math.abs(yawT - yaw) > .01 || Math.abs(pitchT - pitch) > .01) { yaw += (yawT - yaw) * .18; pitch += (pitchT - pitch) * .18; view.dirty = true; }
      if (day !== lastDay) { lastDay = day; view.dirty = true; }
      if (view.dirty) { view.dirty = false;
        const sunRA = ((day - 79) * 24 / 365.25 % 24 + 24) % 24, nightRA = (sunRA + 12) % 24, a = -nightRA * 15 * Math.PI / 180;
        earth.position.set(R * Math.cos(a), 0, R * Math.sin(a)); globe.rotation.y = day * .6;
        arrow.position.copy(earth.position).addScaledVector(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 13); arrow.setDirection(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)));
        cards.forEach(c => paintCard(c, hdiff(c.ra, nightRA) < 2.2 ? "lit" : hdiff(c.ra, sunRA) < 2.4 ? "hid" : ""));
        const D = 670, p = pitch * Math.PI / 180, y = yaw * Math.PI / 180;
        camera.position.set(D * Math.cos(p) * Math.sin(y), D * Math.sin(p), D * Math.cos(p) * Math.cos(y)); camera.up.set(0, 1, 0);
        if (pitch > 89) camera.up.set(-Math.sin(y), 0, -Math.cos(y));
        camera.lookAt(0, 0, 0);
        view.renderer.render(scene, camera);
        { const mt = document.getElementById("l4").textContent.replace("Date: ", ""); if (monthLab.textContent !== mt) monthLab.textContent = mt; }
        place(view, camera, earthLab, earth.position.clone().addScaledVector(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), -30));
        place(view, camera, nightLab, earth.position.clone().addScaledVector(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 22).addScaledVector(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), 40));
        place(view, camera, sunLab, new THREE.Vector3(0, 0, 0));
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__t4 = {set(yw, pt){ yaw = yawT = yw; pitch = pitchT = pt; view.dirty = true; }};
}

if (webglOK()) tab4();
