// Ch20 L1 Tab 1 "Gravity gathers a cloud" in 3D (three.js). Drag to turn the cloud.
// The page's main script still sets the readout and text from the slider; this file only replaces the picture.
import * as THREE from "../lib/three-pva.min.js";

const $ = (id) => document.getElementById(id);
function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

function tab1(){
  const flat = $("c1"), host = document.createElement("div"); host.className = "g3d"; flat.parentNode.insertBefore(host, flat);
  const renderer = new THREE.WebGLRenderer({antialias: true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement; cv.className = "three"; cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + ". Drag to turn the cloud.");
  host.appendChild(cv); flat.remove();
  const lab = document.createElement("div"); lab.className = "lab"; lab.style.cssText = "left:14px;top:12px;transform:none;color:#6EC1E4;font-size:17px"; lab.textContent = "gravity pulls in"; lab.setAttribute("aria-hidden", "true"); host.appendChild(lab);
  const hint = document.createElement("p"); hint.className = "hint"; hint.textContent = "Drag the cloud to turn it. Move the time slider to watch gravity pull it together."; host.after(hint);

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
  const star = new THREE.Mesh(new THREE.SphereGeometry(16, 48, 32), new THREE.ShaderMaterial({vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; void main(){ float mu = clamp(dot(vN, vV), 0.0, 1.0); vec3 c = mix(vec3(1.0, 0.62, 0.25), vec3(1.0, 0.95, 0.72), pow(mu, 0.6)); gl_FragColor = vec4(c * (0.7 + 0.35 * mu), 1.0); }"})); scene.add(star);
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
        glow.visible = p > .1; glowMat.color.set(fusion ? "#FFD66B" : "#FF6B3D"); glowMat.opacity = (.25 + .7 * heat) * (1 - .45 * dk); glow.scale.setScalar(40 + 260 * heat);
        star.visible = fusion; star.scale.setScalar(1 + 1.4 * dk); star.renderOrder = 2;
        arrows.forEach(({ar, d, shaft, head}) => { ar.visible = p < .9; const r = 250 * shrink + 40, L = Math.max(20, 62 * shrink); ar.position.copy(d).multiplyScalar(r);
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
if (webglOK()) tab1();
