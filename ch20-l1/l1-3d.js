// Ch20 L1 Tab 1 "Gravity gathers a cloud" in 3D (three.js). Drag to turn the cloud.
// The page's main script still sets the readout and text from the slider; this file only replaces the picture.
import * as THREE from "../lib/three-pva.min.js";
import {starMaterial, earthMaterial} from "../lib/pva-look.js?v=1";

const $ = (id) => document.getElementById(id);
function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

function tab1(){
  const flat = $("c1"), host = document.createElement("div"); host.className = "g3d"; flat.parentNode.insertBefore(host, flat);
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "three"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + ". Drag to turn the cloud.");
  host.appendChild(cv); flat.remove();
  const lab = document.createElement("div"); lab.className = "lab"; lab.style.cssText = "left:14px;top:12px;transform:none;color:#6EC1E4;font-size:17px"; lab.textContent = "gravity pulls in"; lab.setAttribute("aria-hidden", "true"); host.appendChild(lab);
  const hint = document.createElement("p"); hint.className = "hint"; hint.textContent = "Drag the picture to turn it. Move the time slider to watch gravity pull it together."; host.after(hint);

  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const camera = new THREE.PerspectiveCamera(40, 600 / 440, 1, 20000);
  // faint background stars
  (() => { const n = 1500, pos = new Float32Array(n * 3); let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u); pos.set([k * Math.cos(a) * 5000, u * 5000, k * Math.sin(a) * 5000], i * 3); }
    scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({size: 1.4, sizeAttenuation: false, color: "#D8E4F4", transparent: true, opacity: .6}))); })();
  const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.4, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

  // the cloud: lumpy, mostly hydrogen gas (blue-grey) with some dust (brown)
  const N = 5000, base = new Float32Array(N * 3), pos = new Float32Array(N * 3), col = new Float32Array(N * 3); let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const clumps = Array.from({length: 7}, () => [(R() - .5) * 260, (R() - .5) * 180, (R() - .5) * 260]);
  for (let i = 0; i < N; i++) { const c = clumps[Math.floor(R() * clumps.length)], u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u), r = Math.pow(R(), .6) * (90 + R() * 80);
    const x = c[0] * .6 + k * Math.cos(a) * r, y = c[1] * .6 + u * r * .8, z = c[2] * .6 + k * Math.sin(a) * r; base.set([x, y, z], i * 3);
    const dust = R() < .35; col.set(dust ? [.55, .42, .32] : [.55, .65, .8], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const cloud = new THREE.Points(geo, new THREE.PointsMaterial({size: 9, map: dot, vertexColors: true, transparent: true, opacity: .9, depthWrite: false, blending: THREE.AdditiveBlending}));
  scene.add(cloud);
  // the hot center: grows from a dull red glow to a bright star
  const glowMat = new THREE.SpriteMaterial({map: dot, color: "#FF6B3D", transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}), glow = new THREE.Sprite(glowMat); scene.add(glow);
  const star = new THREE.Mesh(new THREE.SphereGeometry(16, 64, 48), starMaterial(THREE, "#FFD98A")); scene.add(star);   /* shared star look (lib/pva-look.js) */
  // gravity arrows pointing in from all around
  const arrows = Array.from({length: 14}, (_, i) => { const u = (i % 7) / 3 - 1, a = i * 2.4, k = Math.sqrt(Math.max(0, 1 - u * u * .6)); const d = new THREE.Vector3(k * Math.cos(a), u * .6, k * Math.sin(a)).normalize();
    // a thick arrow: a short tube and a cone, pointing at the center
    const ar = new THREE.Group(), m = new THREE.MeshBasicMaterial({color: "#6EC1E4"});
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 1, 10), m), head = new THREE.Mesh(new THREE.ConeGeometry(8, 18, 14), m);
    ar.add(shaft, head); ar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().negate()); scene.add(ar); return {ar, d, shaft, head}; });

  let yaw = 20, pitch = 18, yawT = 20, pitchT = 18, dirty = true, d0 = null;
  cv.addEventListener("pointerdown", e => { d0 = {x: e.clientX, y: e.clientY}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!d0) return; yawT -= (e.clientX - d0.x) * .4; pitchT = Math.max(-80, Math.min(80, pitchT + (e.clientY - d0.y) * .3)); d0 = {x: e.clientX, y: e.clientY}; });
  const end = () => { d0 = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  const resize = () => { const W = host.clientWidth || 600, H = Math.round(W * 440 / 600); renderer.setSize(W, H, false); cv.style.width = "100%"; cv.style.height = H + "px"; camera.aspect = W / H; camera.updateProjectionMatrix(); dirty = true; };
  new ResizeObserver(resize).observe(host);
  let lastP = -1, spin = 0;
  function frame(t){
    if ($("t1").classList.contains("on")) {
      const p = +$("s1").value / 100;
      if (Math.abs(yawT - yaw) > .01 || Math.abs(pitchT - pitch) > .01) { yaw += (yawT - yaw) * .18; pitch += (pitchT - pitch) * .18; dirty = true; }
      if (p !== lastP) { lastP = p; dirty = true; }
      if (dirty) { dirty = false;
        // same numbers as the flat model: how much the cloud has shrunk, how hot the core is, and when fusion starts
        const shrink = 1 - .82 * Math.pow(p, .8), heat = Math.pow(p, 2.2), fusion = -260 + heat * 15e6 >= 1e7;
        const flat = 1 - .7 * Math.pow(p, 1.4), turn = p * p * 6;       // as it shrinks it spins faster and flattens into a disk
        for (let i = 0; i < N; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], r = Math.hypot(x, z), a = Math.atan2(z, x) + turn * (1.4 - Math.min(1, r / 260));
          const pull = shrink * (1 - .15 * p * (1 - Math.min(1, r / 260)));
          pos.set([Math.cos(a) * r * pull, y * pull * flat, Math.sin(a) * r * pull], i * 3); }
        geo.attributes.position.needsUpdate = true;
        cloud.material.size = 9 - 4 * p;
        // once fusion starts, most of the gas has fallen into the star: the rest thins to a faint disk
        const done = Math.max(0, Math.min(1, (p - .85) / .15)), dk = done * done * (3 - 2 * done);
        cloud.material.opacity = .9 - .78 * dk;
        glow.visible = p > .1; glowMat.color.set(fusion ? "#FFB347" : "#FF6B3D"); glowMat.opacity = (.25 + .7 * heat) * (1 - .6 * dk); glow.scale.setScalar(40 + 260 * heat - 110 * dk);   /* warm, tighter glow round the finished star (no grey veil) */
        star.visible = fusion; star.scale.setScalar(1 + 1.4 * dk); star.renderOrder = 2;
        arrows.forEach(({ar, d, shaft, head}) => { ar.visible = p < .9 && Math.abs(d.dot(camera.position.clone().normalize())) < .8;   /* an arrow seen end-on looks like a blob */ const r = 250 * shrink + 40, L = Math.max(20, 62 * shrink); ar.position.copy(d).multiplyScalar(r);
          shaft.scale.y = L; shaft.position.y = L / 2; head.position.y = L + 9; });
        lab.style.display = p < .9 ? "" : "none";
        const y = yaw * Math.PI / 180, pt = pitch * Math.PI / 180, D = 760 * (.5 + .5 * shrink);
        camera.position.set(D * Math.cos(pt) * Math.sin(y), D * Math.sin(pt), D * Math.cos(pt) * Math.cos(y)); camera.lookAt(0, 0, 0);
        renderer.render(scene, camera);
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__l1t1 = {set(a, b){ yaw = yawT = a; pitch = pitchT = b; dirty = true; }};
}


// ================= shared helpers for Tabs 2-6 =================
const RAD = Math.PI / 180;
const dotTex = (() => { let t; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.4, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return (t = new THREE.CanvasTexture(c)); }; })();
const glowSprite = (color) => new THREE.Sprite(new THREE.SpriteMaterial({map: dotTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
const textTex = (txt, col, bg) => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.fillStyle = col; g.font = "bold 34px Segoe UI, Inter, Roboto, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 32, 35); return new THREE.CanvasTexture(c); };
// Put a WebGL canvas over (or in place of) a flat canvas. frac = how much of the flat canvas's height it covers, from the top.
function stage(flat, opts){
  const wrap = document.createElement("div"); wrap.className = "g3d"; wrap.style.background = "transparent"; flat.parentNode.insertBefore(wrap, flat); wrap.appendChild(flat);
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: !!opts.under}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "three"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + (opts.under ? "" : ". Drag to turn it."));
  cv.style.cssText = "position:absolute;left:0;top:0;width:100%";
  if (opts.under) { wrap.insertBefore(cv, flat); flat.style.position = "relative"; flat.style.zIndex = 2; flat.style.opacity = 0; flat.style.background = "transparent"; }
  else { wrap.appendChild(cv); cv.style.zIndex = 2; }
  const frac = opts.frac || 1, aspect = flat.width / (flat.height * frac);
  const st = {wrap, renderer, cv, W: 600, H: 440, cams: []};
  const resize = () => { st.W = flat.clientWidth || flat.width; st.H = Math.round(st.W / aspect); renderer.setSize(st.W, st.H, false); cv.style.width = st.W + "px"; cv.style.height = st.H + "px";
    st.cams.forEach(c => { if (c.isPerspectiveCamera) { c.aspect = st.W / st.H; c.updateProjectionMatrix(); } }); st.dirty = true; };
  new ResizeObserver(resize).observe(flat); st.resize = resize;
  st.lab = (css) => { const d = document.createElement("div"); d.className = "lab"; d.setAttribute("aria-hidden", "true"); d.style.zIndex = 3; if (css) d.style.cssText += css; wrap.appendChild(d); return d; };
  const v = new THREE.Vector3();
  st.place = (el, p, cam, text, dx, dy, align) => { if (text === null) { el.style.display = "none"; return; } v.copy(p).project(cam); if (v.z > 1) { el.style.display = "none"; return; }
    el.style.display = ""; if (el.textContent !== text) el.textContent = text;
    // on small screens the labels shrink with the picture so they do not pile up
    const k = Math.max(.62, Math.min(1, st.W / 520)); el.style.transformOrigin = align === "left" ? "left center" : align === "right" ? "right center" : "center";
    el.style.transform = `translate(${((v.x + 1) / 2 * st.W + (dx || 0) * k).toFixed(1)}px,${((1 - v.y) / 2 * st.H + (dy || 0) * k).toFixed(1)}px) translate(${align === "left" ? "0" : align === "right" ? "-100%" : "-50%"},-50%) scale(${k.toFixed(3)})`; };
  return st;
}
// drag to turn: yaw/pitch with easing; limits optional
function orbitDrag(el, o, lim){
  let d0 = null;
  el.addEventListener("pointerdown", e => { d0 = {x: e.clientX, y: e.clientY}; el.setPointerCapture(e.pointerId); });
  el.addEventListener("pointermove", e => { if (!d0) return; o.yawT -= (e.clientX - d0.x) * .4 * (lim.sign || 1); o.pitchT += (e.clientY - d0.y) * .3 * (lim.sign || 1);
    o.yawT = Math.max(lim.y0, Math.min(lim.y1, o.yawT)); o.pitchT = Math.max(lim.p0, Math.min(lim.p1, o.pitchT)); d0 = {x: e.clientX, y: e.clientY}; });
  const end = () => { d0 = null; }; el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  o.ease = () => { const m = Math.abs(o.yawT - o.yaw) + Math.abs(o.pitchT - o.pitch) > .01; o.yaw += (o.yawT - o.yaw) * .18; o.pitch += (o.pitchT - o.pitch) * .18; return m; };
}
const onTab = (id) => document.getElementById(id).classList.contains("on");
const arrowMesh = (col) => { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({color: col, emissive: col, emissiveIntensity: .45});
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), m), head = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 14), m); g.add(shaft, head); g.userData = {shaft, head}; return g; };
// lay an arrow from point a to point b with a given shaft width
const Y = new THREE.Vector3(0, 1, 0);
function setArrow(ar, a, b, w){ const d = b.clone().sub(a), L = d.length(); if (L < .001) { ar.visible = false; return; } ar.visible = true; d.normalize();
  const hl = Math.min(L * .5, w * 3.2), {shaft, head} = ar.userData; ar.position.copy(a); ar.quaternion.setFromUnitVectors(Y, d);
  shaft.scale.set(w / 2, L - hl, w / 2); shaft.position.y = (L - hl) / 2; head.scale.set(w * 1.6, hl, w * 1.6); head.position.y = L - hl / 2; }
const fib = (n, off) => Array.from({length: n}, (_, i) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996 + (off || 0); return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });

// ================= Tab 2: fusion in the core =================
// The page's own drag-and-drop code still runs: its canvas sits invisibly on top and takes the pointer.
// This view draws the same atoms (same positions) as shaded 3D balls around a glowing core.
function tab2(){
  const flat = $("c2"), st = stage(flat, {under: true}), {renderer} = st;
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const cam = new THREE.OrthographicCamera(-300, 300, 220, -220, -2000, 2000); cam.position.set(0, 0, 800); cam.lookAt(0, 0, 0);
  scene.add(new THREE.AmbientLight("#FFFFFF", .9)); const dl = new THREE.DirectionalLight("#FFFFFF", 2.2); dl.position.set(-.5, .7, 1); scene.add(dl);
  const coreLight = new THREE.PointLight("#FF9A4A", 0, 0, 0); coreLight.position.set(0, 0, 60); scene.add(coreLight);
  const P = (x, y, z) => new THREE.Vector3(x - 300, 220 - y, z || 0);
  // the core: a glowing ball you can see into
  const zoneC = P(ZONE.x, ZONE.y);
  const g1 = glowSprite("#FF6B3D"); g1.scale.setScalar(260); g1.material.opacity = .55; g1.position.copy(zoneC).setZ(-200); scene.add(g1);
  const core = new THREE.Mesh(new THREE.SphereGeometry(ZONE.r, 48, 32), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = vec3(0.0, 0.0, 1.0); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float e = 1.0 - abs(dot(vN, vV)); gl_FragColor = vec4(vec3(1.0, 0.55, 0.25) * (0.12 + 0.75 * pow(e, 2.5)), 1.0); }"}));
  core.position.copy(zoneC).setZ(-100); scene.add(core);
  const ringPts = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * 6.2832; ringPts.push(new THREE.Vector3(Math.cos(a) * ZONE.r, Math.sin(a) * ZONE.r, 0)); }
  const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ringPts), new THREE.LineDashedMaterial({color: "#FF8C42", dashSize: 6, gapSize: 6})); ring.computeLineDistances(); ring.position.copy(zoneC).setZ(5); scene.add(ring);
  const zl = st.lab("color:#D9F2E6;font-size:16px"); 
  // atoms: shaded balls with their letter on the front
  const mkAtom = (r, col, txt) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshStandardMaterial({color: col, roughness: .45, metalness: 0})));
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: textTex(txt, "#10302A"), depthTest: false, transparent: true})); s.scale.setScalar(r * 2); s.position.z = r + 2; s.renderOrder = 5; g.add(s); scene.add(g); return g; };
  const H = Array.from({length: 12}, () => mkAtom(17, "#6EC1E4", "H")), HE = Array.from({length: 9}, () => mkAtom(15, "#FF6B3D", "He"));
  const HEPOS = [[0,0],[-30,-14],[30,-14],[0,32],[-30,22],[30,22],[0,-34],[-44,6],[44,6]];
  // the energy burst: a white flash and rays flying out
  const flash = glowSprite("#FFFFFF"), flash2 = glowSprite("#FFD66B"); [flash, flash2].forEach(f => { f.position.copy(zoneC).setZ(150); f.renderOrder = 4; scene.add(f); });
  const rays = fib(26).map(d => { const a = arrowMesh("#FFD66B"); a.children.forEach(c => { c.material = c.material.clone(); c.material.transparent = true; }); a.userData.d = d; scene.add(a); return a; });
  const el = st.lab("color:#fff;font-size:18px");
  st.cams.push(cam); st.resize();
  function frame(t){
    if (onTab("t2")) {
      H.forEach((m, i) => { const a = atoms[i]; m.visible = !!a; if (a) { m.position.copy(P(a.x, a.y, a === drag ? 60 : 30 + 10 * Math.sin(i * 1.7))); m.scale.setScalar(a === drag ? 1.12 : 1); } });
      const lastB = bursts.length ? bursts[bursts.length - 1] : null;
      HE.forEach((m, i) => { m.visible = i < made; if (!m.visible) return; const age = lastB && i === made - 1 ? (t - lastB.t) / 500 : 1;
        m.visible = age > 0; m.scale.setScalar(Math.min(1, Math.max(.01, age))); const [dx, dy] = HEPOS[i % HEPOS.length]; m.position.copy(P(ZONE.x + dx, ZONE.y + dy, 20)); });
      let fk = 1, rk = 1; if (lastB) { fk = (t - lastB.t) / 500; rk = (t - lastB.t) / 1400; }
      flash.visible = flash2.visible = fk < 1; if (fk < 1) { const e = 1 - fk; flash.scale.setScalar(2 * (60 + 140 * fk)); flash.material.opacity = .95 * e; flash2.scale.setScalar(2 * (90 + 160 * fk)); flash2.material.opacity = .7 * e; }
      coreLight.intensity = fk < 1 ? 3 * (1 - fk) : 0;
      rays.forEach(a => { a.visible = rk < 1; if (rk < 1) { const r0 = 40 + 200 * rk; setArrow(a, a.userData.d.clone().multiplyScalar(r0).add(zoneC), a.userData.d.clone().multiplyScalar(r0 + 34).add(zoneC), 4); a.children.forEach(c => c.material.opacity = 1 - rk); } });
      st.place(zl, P(ZONE.x, ZONE.y - ZONE.r - 18), cam, "fusion zone (the core)");
      st.place(el, P(ZONE.x, ZONE.y + ZONE.r + 30), cam, fk < 1 ? "energy released!" : null); el.style.opacity = fk < 1 ? 1 - fk : 0;
      renderer.render(scene, cam);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ================= Tab 3: a balancing act =================
function tab3(){
  const flat = $("c3"), st = stage(flat, {}), {renderer, cv} = st; flat.style.visibility = "hidden";
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const cam = new THREE.PerspectiveCamera(40, 600 / 440, 1, 20000); st.cams.push(cam);
  scene.add(new THREE.AmbientLight("#FFFFFF", 1.2)); const dl = new THREE.DirectionalLight("#FFFFFF", 1.4); dl.position.set(-1, 1, 1); scene.add(dl);
  const glow = glowSprite("#FFD66B"); glow.material.opacity = .35; scene.add(glow);
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({color: "#FF6B3D"})); scene.add(core);
  // the star: a see-through glowing ball, so you can watch the push from fusion inside it
  const star = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({transparent: true, depthWrite: false,
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float mu = clamp(dot(vN, vV), 0.0, 1.0); vec3 c = mix(vec3(1.0, 0.62, 0.25), vec3(1.0, 0.86, 0.45), pow(mu, 0.7)); gl_FragColor = vec4(c, 0.42 + 0.4 * pow(1.0 - mu, 2.0)); }"}));
  star.renderOrder = 3; scene.add(star);
  const IN = fib(18).map(d => { const a = arrowMesh("#6EC1E4"); a.userData.d = d; scene.add(a); return a; });
  const OUT = fib(14, 1.2).map(d => { const a = arrowMesh("#FF8C42"); a.userData.d = d; scene.add(a); return a; });
  const l1 = st.lab("left:12px;top:12px;transform:none;color:#6EC1E4;font-size:17px"), l2 = st.lab("left:12px;top:auto;bottom:12px;transform:none;color:#FF8C42;font-size:17px");
  l1.textContent = "gravity pulls in"; l2.textContent = "energy from fusion pushes out";
  const hint = document.createElement("p"); hint.className = "hint"; hint.textContent = "Drag the star to turn it. The orange arrows push out from the core, inside the star."; st.wrap.after(hint);
  const o = {yaw: 25, pitch: 15, yawT: 25, pitchT: 15}; orbitDrag(cv, o, {y0: -1e9, y1: 1e9, p0: -80, p1: 80}); st.resize();
  function frame(){
    if (onTab("t3")) { o.ease();
      const g = +$("g3").value, f = +$("f3").value, R = rad, cr = Math.min(34, R * .35);
      star.scale.setScalar(R); core.scale.setScalar(cr); glow.scale.setScalar(R * 2.7);
      IN.forEach(a => setArrow(a, a.userData.d.clone().multiplyScalar(R + 18 + g * 7), a.userData.d.clone().multiplyScalar(R + 8), 2 + g * .5));
      OUT.forEach(a => setArrow(a, a.userData.d.clone().multiplyScalar(cr + 4), a.userData.d.clone().multiplyScalar(cr + 8 + f * 6), 2 + f * .5));
      const y = o.yaw * RAD, p = o.pitch * RAD, D = 760; cam.position.set(D * Math.cos(p) * Math.sin(y), D * Math.sin(p), D * Math.cos(p) * Math.cos(y)); cam.lookAt(0, 0, 0);
      const cd = cam.position.clone().normalize(); IN.concat(OUT).forEach(a => { a.visible = Math.abs(a.userData.d.dot(cd)) < .8; });   // an arrow seen end-on looks like a blob
      renderer.render(scene, cam);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ================= Tab 4: why stars twinkle (left picture) =================
// Same air pockets and the same bent light path as the flat picture, built in 3D. The right picture stays flat.
function tab4(){
  const flat = $("c6"), st = stage(flat, {}), {renderer, cv} = st; flat.style.visibility = "hidden";
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const cam = new THREE.PerspectiveCamera(36, 1, 1, 20000); st.cams.push(cam);
  scene.add(new THREE.AmbientLight("#FFFFFF", 1.3));
  const P = (x, y, z) => new THREE.Vector3(x - 210, 210 - y, z || 0);
  const LAYERS = [150, 205, 260, 315];
  // a faint sheet for each layer of air
  LAYERS.forEach(ly => { const m = new THREE.Mesh(new THREE.BoxGeometry(440, 2, 200), new THREE.MeshBasicMaterial({color: "#9CC0B0", transparent: true, opacity: .07, depthWrite: false})); m.position.copy(P(210, ly)); scene.add(m); });
  const star = glowSprite("#FFD66B"); star.scale.setScalar(52); star.position.copy(P(210, 50)); scene.add(star);
  const sdot = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), new THREE.MeshBasicMaterial({color: "#FFF6DA"})); sdot.position.copy(P(210, 50)); scene.add(sdot);
  const pockets = POCKETS.map(p => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshLambertMaterial({color: p.warm ? "#FF8C42" : "#6EC1E4", transparent: true, opacity: .38, depthWrite: false})); scene.add(m); return m; });
  const eye = new THREE.Group(); const white = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.MeshLambertMaterial({color: "#D9F2E6"})); white.scale.set(22, 11, 14); eye.add(white);
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 16), new THREE.MeshBasicMaterial({color: "#0B1B2B"})); pupil.position.y = 6; pupil.scale.set(1, .5, 1); eye.add(pupil); eye.position.copy(P(210, 392)); scene.add(eye);
  /* Preview (Colin's "your eye" idea, 2026-12-24): a small person on a hill looking up replaces the eye blob. Off unless the page sets window.PVA_EYE = "person". */
  const PERSON = window.PVA_EYE === "person";
  if (PERSON) { white.visible = false; pupil.visible = false;
    const skin = new THREE.MeshLambertMaterial({color: "#D9F2E6"}), part = (g, x, y, z) => { const m = new THREE.Mesh(g, skin); m.position.set(x, y, z || 0); eye.add(m); return m; };
    part(new THREE.SphereGeometry(6, 24, 16), 0, 0); part(new THREE.CapsuleGeometry(4.6, 9, 6, 12), 0, -13.5);
    part(new THREE.CapsuleGeometry(1.9, 9, 4, 8), -2.6, -25); part(new THREE.CapsuleGeometry(1.9, 9, 4, 8), 2.6, -25);
    const armL = part(new THREE.CapsuleGeometry(1.7, 9, 4, 8), -7, -13), armR = part(new THREE.CapsuleGeometry(1.7, 9, 4, 8), 7, -13); armL.rotation.z = -.22; armR.rotation.z = .22;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20), new THREE.MeshLambertMaterial({color: "#1C4A3A"})); hill.scale.set(170, 22, 70); hill.position.set(0, -52, 0); eye.add(hill);
    eye.position.copy(P(210, 387)); }
  const lightMat = new THREE.MeshBasicMaterial({color: "#FFD66B"}); let tube = null;
  const L = {star: st.lab("color:#D9F2E6;font-size:15px"), eye: st.lab("color:#9CC0B0;font-weight:400"), warm: st.lab("color:#FF8C42;font-weight:400"), cool: st.lab("color:#6EC1E4;font-weight:400")};
  const o = {yaw: 0, pitch: 8, yawT: 0, pitchT: 8}; orbitDrag(cv, o, {y0: -70, y1: 70, p0: -20, p1: 60}); st.resize();
  const hint = document.createElement("p"); hint.className = "hint"; hint.style.textAlign = "center"; hint.textContent = "Drag to turn it."; flat.closest("figure").querySelector("figcaption").after(hint);
  function frame(){
    if (onTab("t4")) { o.ease();
      const lvl = +$("air6").value, t = ph6;
      const live = []; POCKETS.forEach((p, i) => { const on = p.on <= lvl / 10, m = pockets[i]; m.visible = on; if (!on) return; const px = ((p.x + p.v * t) % 460 + 460) % 460 - 20; live.push({...p, px});
        m.position.copy(P(px, LAYERS[p.layer], (i % 3 - 1) * 18)); m.scale.set(p.rx, 17, p.rx * .8); });
      let x = 210; const pts = [[x, 60]];
      LAYERS.forEach((ly, k) => { live.forEach(p => { if (p.layer === k) x += (p.warm ? 1 : -1) * 15 * Math.exp(-Math.pow((p.px - x) / 36, 2)); }); pts.push([x, ly]); });
      pts.push([x, 392]); const drift = x - 210; pts.forEach(p => { p[0] -= drift * (p[1] - 60) / (392 - 60); });
      const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(P(pts[i - 1][0], pts[i - 1][1]), P(pts[i][0], pts[i][1])));
      if (tube) { scene.remove(tube); tube.geometry.dispose(); } tube = new THREE.Mesh(new THREE.TubeGeometry(path, 60, 1.8, 8, false), lightMat); scene.add(tube);
      const y = o.yaw * RAD, p = o.pitch * RAD, D = 680; cam.position.set(D * Math.cos(p) * Math.sin(y), D * Math.sin(p), D * Math.cos(p) * Math.cos(y)); cam.lookAt(0, -10, 0);
      st.place(L.star, P(236, 50), cam, "star (a tiny point)", 0, 0, "left"); st.place(L.eye, PERSON ? P(228, 392) : P(240, 392), cam, PERSON ? "you, looking up" : "your eye", 0, 0, "left");
      st.place(L.warm, P(12, 120), cam, lvl > 0 ? "warmer air" : null, 0, 0, "left"); st.place(L.cool, P(100, 120), cam, lvl > 0 ? "cooler air" : null, 0, 0, "left");
      L.warm.style.transform = "translate(12px,12px)"; L.cool.style.transform = "translate(104px,12px)";   // a fixed key in the corner, so it never lands on the wrong color of pocket
      renderer.render(scene, cam);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ================= Tab 5: star or planet? =================
// You stand on a hill at night. Drag to look around. Same twinkle numbers as the flat picture.
function tab5(){
  const flat = $("c4"), st = stage(flat, {}), {renderer, cv} = st; flat.style.visibility = "hidden";
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#06101C");
  const cam = new THREE.PerspectiveCamera(50, 2, .1, 5000); st.cams.push(cam);
  const dir = (az, alt, r) => new THREE.Vector3(Math.sin(az * RAD) * Math.cos(alt * RAD), Math.sin(alt * RAD), -Math.cos(az * RAD) * Math.cos(alt * RAD)).multiplyScalar(r);
  // background stars on a dome, a few twinkle
  const NB = 700, bpos = new Float32Array(NB * 3), bph = []; let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < NB; i++) { const az = R() * 360, alt = Math.asin(R()) / RAD; bpos.set(dir(az, alt, 1000).toArray(), i * 3); bph.push(R() * 6.28); }
  const bmat = new THREE.PointsMaterial({size: 1.6, sizeAttenuation: false, color: "#E6F0FF", transparent: true, opacity: .45}); scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(bpos, 3)), bmat));
  // dark rolling hills all around
  const hillsG = new THREE.CylinderGeometry(600, 600, 1, 180, 1, true), hp = hillsG.attributes.position;
  for (let i = 0; i < hp.count; i++) { if (hp.getY(i) > 0) { const a = Math.atan2(hp.getZ(i), hp.getX(i)); hp.setY(i, 18 + 14 * Math.sin(a * 5) + 9 * Math.sin(a * 13 + 1) + 5 * Math.sin(a * 29)); } else hp.setY(i, -40); }
  scene.add(new THREE.Mesh(hillsG, new THREE.MeshBasicMaterial({color: "#0B1622", side: THREE.DoubleSide})));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(600, 64), new THREE.MeshBasicMaterial({color: "#0B1622"})); ground.rotation.x = -Math.PI / 2; ground.position.y = -2; scene.add(ground);
  // the star and the planet
  const SPOS = dir(-14, 14, 500), PPOS = dir(14, 14, 500);
  const sg = glowSprite("#FFF3D6"); sg.position.copy(SPOS); scene.add(sg);
  const spike = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 64, 128, 64); gr.addColorStop(0, "rgba(255,246,218,0)"); gr.addColorStop(.5, "rgba(255,246,218,1)"); gr.addColorStop(1, "rgba(255,246,218,0)");
    g.fillStyle = gr; g.fillRect(0, 62, 128, 4); const gv = g.createLinearGradient(64, 0, 64, 128); gv.addColorStop(0, "rgba(255,246,218,0)"); gv.addColorStop(.5, "rgba(255,246,218,1)"); gv.addColorStop(1, "rgba(255,246,218,0)"); g.fillStyle = gv; g.fillRect(62, 0, 4, 128);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending})); sp.position.copy(SPOS); scene.add(sp); return sp; })();
  const sdot = glowSprite("#FFFFFF"); sdot.position.copy(SPOS); scene.add(sdot);
  const pg = glowSprite("#BFE3F5"); pg.position.copy(PPOS); pg.scale.setScalar(46); scene.add(pg);
  const pdisk = new THREE.Mesh(new THREE.CircleGeometry(7, 40), new THREE.MeshBasicMaterial({color: "#CDE8F8", transparent: true})); pdisk.position.copy(PPOS); pdisk.lookAt(0, 0, 0); scene.add(pdisk);
  const L = {s: st.lab("color:#D9F2E6;font-size:16px"), p: st.lab("color:#D9F2E6;font-size:16px"), s2: st.lab("color:#FF8C42;font-size:16px"), p2: st.lab("color:#FF8C42;font-size:16px")};
  const o = {yaw: 0, pitch: 9, yawT: 0, pitchT: 9}; orbitDrag(cv, o, {y0: -22, y1: 22, p0: 4, p1: 24, sign: -1});   /* keep both the star and the planet in view */ st.resize();
  const hint = document.createElement("p"); hint.className = "hint"; hint.textContent = "Drag the sky to look around."; st.wrap.after(hint);
  const HUES = ["#FFF3D6", "#D6E8FF", "#FFE0C2", "#FFFFFF"];
  function frame(t){
    if (onTab("t5")) { o.ease();
      const lvl = +$("air4").value, T = ph4, k = lvl / 10, w = wob(T, 1) * .5 + wob(T, 4.2) * .5, sb = Math.max(.15, 1 - k * (.55 + .45 * w));
      const hue = lvl ? HUES[Math.floor((T / 90) % 4)] : HUES[0];
      sg.material.color.set(hue); sg.material.opacity = sb; sg.scale.setScalar(3.2 * (30 * sb + 8)); sdot.material.color.set(hue); sdot.scale.setScalar(7 + 7 * sb);
      spike.visible = sb > .6; spike.material.opacity = (sb - .5) * 1.6; spike.scale.setScalar(80 * sb * .8);
      const pb = 1 - (lvl >= 9 ? .05 * (1 + wob(T, 2.7)) : 0); pdisk.material.opacity = pb; pg.material.opacity = .45 * pb;
      bmat.opacity = lvl ? .35 + .1 * Math.sin(T / 160) : .45;
      const y = o.yaw * RAD, p = o.pitch * RAD; cam.position.set(0, 6, 0); cam.lookAt(Math.sin(y) * Math.cos(p) * 10, 6 + Math.sin(p) * 10, -Math.cos(y) * Math.cos(p) * 10);
      st.place(L.s, SPOS.clone().add(new THREE.Vector3(0, -48, 0)), cam, st.W < 430 ? "star" : "star (a tiny point)"); st.place(L.p, PPOS.clone().add(new THREE.Vector3(0, -48, 0)), cam, st.W < 430 ? "planet" : "planet (a tiny disk)");
      st.place(L.s2, SPOS.clone().add(new THREE.Vector3(0, -78, 0)), cam, lvl ? "twinkles" : "steady"); st.place(L.p2, PPOS.clone().add(new THREE.Vector3(0, -78, 0)), cam, lvl >= 9 ? "mostly steady" : "steady");
      renderer.render(scene, cam);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// ================= Tab 6: near and far (top half) =================
// The top half ("how far away?") becomes 3D; the bottom half ("what you see from Earth") stays as it is.
function tab6(){
  const flat = $("c5"), st = stage(flat, {frac: 212 / 470}), {renderer, cv} = st;
  cv.style.borderRadius = "12px 12px 0 0";
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const cam = new THREE.PerspectiveCamera(30, 600 / 212, 1, 20000); st.cams.push(cam);
  scene.add(new THREE.AmbientLight("#FFFFFF", .5));
  (() => { const n = 900, pos = new Float32Array(n * 3); let s = 9; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u); pos.set([k * Math.cos(a) * 6000, u * 6000, k * Math.sin(a) * 6000], i * 3); }
    scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({size: 1.3, sizeAttenuation: false, color: "#D8E4F4", transparent: true, opacity: .5}))); })();
  const X = (dd) => 120 + Math.log(dd) / Math.log(300) * 440 - 300;   // same log spacing as the flat picture, centered
  const line = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 535, 8), new THREE.MeshBasicMaterial({color: "#9CC0B0", transparent: true, opacity: .35})); line.rotation.z = Math.PI / 2; line.position.x = (40 + 575) / 2 - 300; scene.add(line);
  const ticks = [10, 100].map(m => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.8, .8, 12, 8), new THREE.MeshBasicMaterial({color: "#9CC0B0", transparent: true, opacity: .6})); t.position.x = X(m); scene.add(t); return m; });
  const sunL = new THREE.PointLight("#FFE9B0", 1.2, 0, 0); scene.add(sunL);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(9, 32, 24), new THREE.MeshLambertMaterial({color: "#6EC1E4", emissive: "#1d4a66"})); earth.position.x = 40 - 300; scene.add(earth);
  const ball = (r, c) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), new THREE.MeshBasicMaterial({color: c})); const gl = glowSprite(c); gl.scale.setScalar(r * 4.4); gl.material.opacity = .5; g.add(gl, m); scene.add(g); return g; };
  const sunLike = ball(5, "#FFD66B"); sunLike.position.x = X(1);
  const giant = ball(16, "#FFD66B");
  const refPts = [new THREE.Vector3(X(1), -50, 0), new THREE.Vector3(X(1), 68, 0)];
  const ref = new THREE.Line(new THREE.BufferGeometry().setFromPoints(refPts), new THREE.LineDashedMaterial({color: "#FFD66B", dashSize: 4, gapSize: 4})); ref.computeLineDistances(); scene.add(ref);
  const arrow = arrowMesh("#FF8C42"); scene.add(arrow);
  const L = {title: st.lab("left:16px;top:16px;transform:none;color:#9CC0B0;font-size:13px"), earth: st.lab(""), sun: st.lab("color:#FFD66B"), ref: st.lab("color:#9CC0B0;font-weight:400;font-size:12px"),
    giant: st.lab(""), far: st.lab("color:#FF8C42;font-size:14px"), t10: st.lab("color:#9CC0B0;font-weight:400;font-size:12px"), t100: st.lab("color:#9CC0B0;font-weight:400;font-size:12px")};
  L.title.textContent = "HOW FAR AWAY? (distances not to scale)";
  const o = {yaw: 0, pitch: 12, yawT: 0, pitchT: 12}; orbitDrag(cv, o, {y0: -14, y1: 14, p0: 4, p1: 24}); st.resize();   // a ruler: it only tips a little, so it stays in its strip
  function frame(){
    if (onTab("t6")) { o.ease();
      const dc = d5cur, gx = X(Math.max(1, dc)); L.title.textContent = st.W < 430 ? "HOW FAR AWAY? (not to scale)" : "HOW FAR AWAY? (distances not to scale)"; L.title.style.fontSize = st.W < 430 ? "10px" : "13px"; giant.position.x = gx; sunL.position.x = gx;
      setArrow(arrow, new THREE.Vector3(52 - 300, 34, 0), new THREE.Vector3(gx - 20, 34, 0), 2.6);
      const y = o.yaw * RAD, p = o.pitch * RAD, D = 440; cam.position.set(D * Math.cos(p) * Math.sin(y), D * Math.sin(p), D * Math.cos(p) * Math.cos(y)); cam.lookAt(0, 6, 0);
      const V = (x, yy) => new THREE.Vector3(x, yy, 0);
      st.place(L.earth, V(40 - 300, -26), cam, "Earth"); st.place(L.sun, V(X(1), -66), cam, "Sun-like star"); st.place(L.ref, V(X(1), -82), cam, "reference: 1×");
      st.place(L.giant, V(gx, -36), cam, "giant star", gx - X(1) < 70 ? 62 : 0, gx - X(1) < 70 ? 14 : 0); st.place(L.far, V(Math.max(110 - 300, (52 - 300 + gx) / 2), 48), cam, Math.round(dc) + "× as far");
      st.place(L.t10, V(X(10), -18), cam, "10×"); st.place(L.t100, V(X(100), -18), cam, "100×");
      renderer.render(scene, cam);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (webglOK()) { tab1(); tab2(); tab3(); tab4(); tab5(); tab6(); }
