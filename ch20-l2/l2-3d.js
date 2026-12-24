// Ch20 L2 Tab 3 "Where is the Sun now?" in 3D (three.js). Drag to turn the solar system.
// The page's main script still runs the slider, Play and the text; this file only replaces the picture.
// It reads the page's own model (ageOf, sunState, PL, AU, NEB, orb) so the 3D view always agrees with the text.
import * as THREE from "../lib/three-pva.min.js";

const $ = (id) => document.getElementById(id);
function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

function tab3(){
  const flat = $("c3"), host = document.createElement("div"); host.className = "g3d"; flat.parentNode.insertBefore(host, flat);
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "three"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + ". Drag to turn it.");
  host.appendChild(cv); flat.remove();   // the page keeps drawing on the detached flat canvas, so its text stays the same
  const mkLab = (css) => { const d = document.createElement("div"); d.className = "lab"; d.setAttribute("aria-hidden", "true"); if (css) d.style.cssText = css; host.appendChild(d); return d; };
  const note = mkLab("left:50%;top:auto;bottom:8px;transform:translateX(-50%);font-weight:400;font-size:12px;color:#9CC0B0");
  note.textContent = "Orbits to scale · Sun drawn larger than scale while it is small"; note.style.whiteSpace = "normal"; note.style.width = "92%"; note.style.textAlign = "center";
  const hint = document.createElement("p"); hint.className = "hint"; hint.innerHTML = 'Drag the picture to turn it. <button class="act" id="v3top" type="button" style="margin-left:6px;padding:4px 10px;font-size:13px">Top view</button>'; host.after(hint);

  const scene = new THREE.Scene(); scene.background = new THREE.Color("#0B1B2B");
  const camera = new THREE.PerspectiveCamera(40, 600 / 460, 1, 30000);
  let s0 = 7; const R = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;
  // faint background stars: the rest of the galaxy
  (() => { const n = 1600, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const u = R() * 2 - 1, a = R() * 6.2832, k = Math.sqrt(1 - u * u); pos.set([k * Math.cos(a) * 8000, u * 8000, k * Math.sin(a) * 8000], i * 3); }
    scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)), new THREE.PointsMaterial({size: 1.4, sizeAttenuation: false, color: "#D8E4F4", transparent: true, opacity: .55}))); })();
  const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.4, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

  // the nebula and, later, the spinning disk: gas (blue-grey) with some dust (brown)
  const N = 5000, base = [], pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const u = R() * 2 - 1, a = R() * 6.2832, d = Math.cbrt(R()); base.push({a, d, u, h: (R() - .5)});
    col.set(R() < .3 ? [.55, .42, .32] : [.5, .62, .6], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const gasMat = new THREE.PointsMaterial({size: 9, map: dot, vertexColors: true, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending});
  const gas = new THREE.Points(geo, gasMat); scene.add(gas);

  // the Sun: a ball with darker edges (limb darkening) and a soft glow
  const sunMat = new THREE.ShaderMaterial({uniforms: {col: {value: new THREE.Color("#FFD66B")}},
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform vec3 col; varying vec3 vN; varying vec3 vV; void main(){ float mu = clamp(dot(vN, vV), 0.0, 1.0); gl_FragColor = vec4(col * (0.5 + 0.6 * pow(mu, 0.5)), 1.0); }"});
  const sun = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), sunMat); scene.add(sun);
  const glowMat = new THREE.SpriteMaterial({map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}), glow = new THREE.Sprite(glowMat); scene.add(glow);
  const sunLab = mkLab("color:#D9F2E6");

  // the planetary nebula: three glowing shells moving out
  const shells = ["#6EC1E4", "#FF6B3D", "#E8553A"].map((c, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({uniforms: {col: {value: new THREE.Color(c)}, op: {value: 1}}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform vec3 col; uniform float op; varying vec3 vN; varying vec3 vV; void main(){ float e = 1.0 - abs(dot(vN, vV)); gl_FragColor = vec4(col * (0.012 + 0.75 * pow(e, 5.0)) * op, 1.0); }"}));
    m.scale.set(1, .9 - i * .05, 1); scene.add(m); return m; });

  // orbits and planets (they appear as the disk clumps into planets)
  const planets = PL.map(([n, a, c, pr]) => {
    const pts = []; for (let i = 0; i <= 128; i++) { const t = i / 128 * 6.2832; pts.push(new THREE.Vector3(Math.cos(t) * a * AU, 0, Math.sin(t) * a * AU)); }
    const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color: "#9CC0B0", transparent: true, opacity: .3})); scene.add(ring);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(pr * .9, 32, 24), new THREE.MeshLambertMaterial({color: c})); scene.add(ball);
    return {n, a, ring, ball, lab: mkLab(), pr}; });
  const light = new THREE.PointLight("#FFFFFF", 3, 0, 0); scene.add(light); scene.add(new THREE.AmbientLight("#FFFFFF", 1.1));

  let yaw = -20, pitch = 32, yawT = -20, pitchT = 32, d0 = null;
  cv.addEventListener("pointerdown", e => { d0 = {x: e.clientX, y: e.clientY}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!d0) return; yawT -= (e.clientX - d0.x) * .4; pitchT = Math.max(-85, Math.min(89, pitchT + (e.clientY - d0.y) * .3)); d0 = {x: e.clientX, y: e.clientY}; });
  const end = () => { d0 = null; }; cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
  $("v3top").addEventListener("click", () => { pitchT = 89; });
  let W = 600, H = 460;
  const resize = () => { W = host.clientWidth || 600; H = Math.round(W * 460 / 600); renderer.setSize(W, H, false); cv.style.width = "100%"; cv.style.height = H + "px"; camera.aspect = W / H; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(host);
  const v = new THREE.Vector3();
  const place = (el, p, dy, text, show) => { if (!show) { el.style.display = "none"; return; } v.copy(p).project(camera);
    if (v.z > 1) { el.style.display = "none"; return; } el.style.display = ""; if (el.textContent !== text) el.textContent = text;
    const k = Math.max(.62, Math.min(1, W / 520)); el.style.transformOrigin = "center bottom"; el.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H + dy * k).toFixed(1)}px) translate(-50%,-100%) scale(${k.toFixed(3)})`; };

  const smooth = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  function frame(){
    if ($("t3").classList.contains("on")) {
      yaw += (yawT - yaw) * .18; pitch += (pitchT - pitch) * .18;
      const age = ageOf(+$("s3").value), s = sunState(age), F = s.form, spin = orb;
      // gas: a round cloud that shrinks and starts to spin, then a flat spinning disk that fades as planets form
      gas.visible = F < 3; if (gas.visible) {
        const k = Math.min(1, Math.max(0, F - 1)), flatK = smooth(k);
        for (let i = 0; i < N; i++) { const b = base[i];
          const Rc = lerp(230, 150, Math.min(1, F)), kk = Math.sqrt(1 - b.u * b.u), rc = Rc * b.d * kk, rd = (.12 + .88 * b.d) * lerp(150, 215, k), r = lerp(rc, rd, flatK);
          const a = b.a + (F < 1 ? spin * .08 * F : spin * 1.4 / Math.sqrt(Math.max(r, 20) / 60));
          const ysph = b.u * Rc * b.d * .85, ydisk = b.h * 14 * (1 - .6 * b.d);
          pos.set([Math.cos(a) * r, lerp(ysph, ydisk, flatK), -Math.sin(a) * r], i * 3); }   // the cloud turns the same way the planets will orbit: counterclockwise seen from above
        geo.attributes.position.needsUpdate = true; gasMat.opacity = F < 2 ? .85 : lerp(.85, .15, F - 2); }
      // the Sun
      const hasSun = F >= 1 && s.pn === undefined, rpx = (s.r || 0) * AU;
      sun.visible = hasSun || !!s.wd || s.pn !== undefined;
      let sr = 0, sc = "#FFD66B";
      if (F >= 1 && F < 2) { sr = lerp(6, 14, Math.min(1, F - 1)); sc = "#FF6B3D"; }
      else if (s.wd || s.pn !== undefined) { sr = 3.5; sc = "#F4F8FF"; }
      else if (F >= 2) { sr = Math.max(rpx, 11); sc = s.c || "#FFD66B"; }
      if (sun.visible) { sun.scale.setScalar(sr); sunMat.uniforms.col.value.set(sc); glowMat.color.set(sc); glow.scale.setScalar(sr * (s.wd || s.pn !== undefined ? 7 : 3.2)); glowMat.opacity = rpx > 60 ? .35 : .8; }
      glow.visible = sun.visible;
      light.color.set(sc);
      // the planetary nebula shells
      shells.forEach((m, i) => { m.visible = s.pn !== undefined; if (m.visible) { // Colin 2026-12-20: thin round shells that start where the red giant's surface was, drift out and fade away (no solid blob, no sudden pop)
        const r = 130 + s.pn * 62 + i * 13;   /* stays inside the picture */ m.scale.setScalar(r); m.material.uniforms.op.value = .5 * Math.pow(1 - s.pn, 1.3) * Math.min(1, s.pn * 8 + .35); } });
      // orbits and planets
      const pAlpha = F < 1.4 ? 0 : Math.min(1, (F - 1.4) / 1.2);
      planets.forEach((p, i) => {
        const gone = (rpx >= p.a * AU * .97 && s.pn === undefined && !s.wd) || ((s.pn !== undefined || s.wd) && p.a < .8);
        p.ring.visible = pAlpha > 0; p.ring.material.opacity = .3 * pAlpha;
        p.ball.visible = pAlpha > 0 && !gone;
        const ang = i * 2.1 + spin * .3 / PL[i][4];
        p.ball.position.set(Math.cos(ang) * p.a * AU, 0, -Math.sin(ang) * p.a * AU); p.ball.scale.setScalar(F < 3 ? lerp(.4, 1, pAlpha) : 1);
        place(p.lab, p.ball.position, -p.pr - 4, p.n, p.ball.visible && pAlpha > .6 && F >= 2.8); });
      place(sunLab, new THREE.Vector3(0, 0, 0), 0, "Sun", false);
      if (age >= .05 && s.pn === undefined && !s.wd) { v.set(0, 0, 0).project(camera); const cy = (1 - v.y) / 2 * H, px = sr * H / (2 * Math.tan(20 * Math.PI / 180) * camera.position.length());
        sunLab.style.display = ""; sunLab.textContent = s.stage === "Red giant" ? "Sun (red giant)" : "Sun";
        const y = cy + px + 20 > H - 28 ? Math.max(24, cy - px - 6) : cy + px + 20; sunLab.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
      else if (s.wd) place(sunLab, new THREE.Vector3(0, 0, 0), -12, "white dwarf", true);
      const y = yaw * Math.PI / 180, pt = pitch * Math.PI / 180, D = 720;
      camera.position.set(D * Math.cos(pt) * Math.sin(y), D * Math.sin(pt), D * Math.cos(pt) * Math.cos(y)); camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__l2t3 = {set(a, b){ yaw = yawT = a; pitch = pitchT = b; }};
}
if (webglOK()) tab3();
