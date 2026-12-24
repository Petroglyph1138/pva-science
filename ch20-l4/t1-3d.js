// Ch20 L4 Tab 1 "Patterns, not neighbors" in 3D (three.js test).
// Uses the star data (S, FIG, vec) from the page's main script. If WebGL is not available,
// the page keeps the flat 2D drawing.
import * as THREE from "../lib/three-pva.min.js";

const $ = (id) => document.getElementById(id);
const host = $("g1"), flat = $("c1"), slider = $("s1");

function webglOK(){ try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }
if (webglOK()) start();

function start(){
  window.T1_3D = true;
  $("h1").hidden = false;
  $("m1").textContent = "Figure drawings: Stellarium (Free Art License). Model: star positions, brightness and distances come from the HYG star catalog (from the Hipparcos and Gaia space telescopes), rounded; the lines are the standard figures used by Stellarium. Orion's far distances are scientists' estimates, and sources differ. Distances are shown to scale. Stars are drawn much bigger than real so you can see them.";

  // ---------- renderer, scene, camera ----------
  const renderer = new THREE.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const cv = renderer.domElement; cv.className = "three";
  cv.setAttribute("role", "img"); cv.setAttribute("aria-label", flat.getAttribute("aria-label") + ". Drag to turn the view.");
  flat.replaceWith(cv);
  const leads = document.createElementNS("http://www.w3.org/2000/svg", "svg"); leads.setAttribute("aria-hidden", "true");
  leads.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:visible"; host.appendChild(leads);
  const labels = document.createElement("div"); labels.setAttribute("aria-hidden", "true"); host.appendChild(labels);
  const title = document.createElement("div"); title.className = "ttl"; title.setAttribute("aria-hidden", "true"); host.appendChild(title);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#050B14");
  const camera = new THREE.PerspectiveCamera(30, 600 / 440, 0.05, 200000);

  // soft round glow used for every star
  const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d");
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.12, "rgba(255,255,255,.95)"); r.addColorStop(.22, "rgba(255,255,255,.45)");
    r.addColorStop(.45, "rgba(255,255,255,.12)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

  // faint background stars and a hazy Milky Way band, far away in every direction
  (() => { const N = 3200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3); let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const tint = [[.75, .82, 1], [1, 1, 1], [1, .93, .8], [1, .84, .7]];
    for (let i = 0; i < N; i++) { let x, y, z; const band = i < N * .45;
      const u = R() * 2 - 1, a = R() * Math.PI * 2; x = Math.sqrt(1 - u * u) * Math.cos(a); y = u; z = Math.sqrt(1 - u * u) * Math.sin(a);
      if (band) { y = (R() - .5) * .22 + Math.sin(a * 2) * .05; const k = Math.sqrt(1 - y * y); x = k * Math.cos(a); z = k * Math.sin(a); }
      // tilt the band so it crosses the sky at an angle
      const ty = y * Math.cos(1.0) - z * Math.sin(1.0), tz = y * Math.sin(1.0) + z * Math.cos(1.0);
      pos.set([x * 90000, ty * 90000, tz * 90000], i * 3);
      const t = tint[Math.floor(R() * 4)], b = band ? .25 + R() * .35 : .3 + R() * .6; col.set([t[0] * b, t[1] * b, t[2] * b], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false})));
    const hz = document.createElement("canvas"); hz.width = 256; hz.height = 64; const g = hz.getContext("2d");
    const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(120,140,190,0)"); gr.addColorStop(.5, "rgba(120,140,190,.10)"); gr.addColorStop(1, "rgba(120,140,190,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 64); const ht = new THREE.CanvasTexture(hz);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(88000, 88000, 22000, 64, 1, true), new THREE.MeshBasicMaterial({map: ht, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    band.rotation.x = 1.0; scene.add(band); })();

  // Earth: a small lit globe with a soft blue halo
  const earthTex = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 128; const g = c.getContext("2d");
    g.fillStyle = "#1F5FA8"; g.fillRect(0, 0, 256, 128); let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) { const x = R() * 256, y = 20 + R() * 88, r = 4 + R() * 14; g.fillStyle = R() < .6 ? "#3E7A3A" : "#8A7A4E"; g.beginPath(); g.ellipse(x, y, r * 1.4, r, R() * 3, 0, 7); g.fill(); }
    g.fillStyle = "#EEF4F8"; g.fillRect(0, 0, 256, 10); g.fillRect(0, 118, 256, 10);
    for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(R() * 256, R() * 128, 10 + R() * 20, 2 + R() * 3, 0, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const earth = new THREE.Group();
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.MeshStandardMaterial({map: earthTex, roughness: .8, metalness: 0}));
  globe.rotation.z = .41; earth.add(globe);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: "#6EC1E4", transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending}));
  halo.scale.setScalar(4.2); earth.add(halo);
  scene.add(earth);
  scene.add(new THREE.AmbientLight("#8899BB", .35));
  const sunLight = new THREE.DirectionalLight("#FFF4E0", 2.2); sunLight.position.set(1, .5, .6); scene.add(sunLight);

  // real star colors (approximate, from each star's spectral type)
  const TINT = {Betelgeuse:"#FFB27A", Rigel:"#CFE0FF", Bellatrix:"#C3D6FF", Saiph:"#C8DAFF", Alnitak:"#C2D4FF", Alnilam:"#C4D6FF", Mintaka:"#C6D8FF", Meissa:"#C4D6FF",
    Dubhe:"#FFD9A8", Merak:"#E6EEFF", Phecda:"#E8F0FF", Megrez:"#EDF2FF", Alioth:"#EDF2FF", Mizar:"#EAF0FF", Alkaid:"#D2E1FF",
    Polaris:"#FFF6E0", Kochab:"#FFC98A", Pherkad:"#EEF3FF", Antares:"#FF9A6A", Pollux:"#FFCF95", Castor:"#EEF3FF", Spica:"#C6D8FF", Regulus:"#D6E4FF",
    Algieba:"#FFCF95", Rasalas:"#FFCF95", Adhafera:"#FFF6E0", EtaLeo:"#E6EEFF", Enif:"#FFC07A", Scheat:"#FFB27A", Markab:"#D6E4FF", Algenib:"#C6D8FF", Alpheratz:"#D6E4FF",
    Schedar:"#FFCF95", Caph:"#FFF6E0", GamCas:"#C6D8FF", Segin:"#C6D8FF", Acrab:"#C6D8FF", Dschubba:"#C6D8FF", PiSco:"#C6D8FF", TauSco:"#C2D4FF", Shaula:"#C6D8FF", Lesath:"#C6D8FF",
    Sargas:"#FFF1D0", EpsSco:"#FFCF95", Zet2Sco:"#FFCF95", KapSco:"#C6D8FF", Mu1Sco:"#C6D8FF", Iot1Sco:"#FFF6E0", KausAustralis:"#C6D8FF", Nunki:"#C2D4FF", KausMedia:"#FFC98A",
    KausBorealis:"#FFCF95", Alnasl:"#FFCF95", Tejat:"#FFA878", Propus:"#FFA878", Mebsuta:"#FFE2A8", Mekbuda:"#FFE8B8", Minelauva:"#FFA878", Vindemiatrix:"#FFE2A8",
    Alpherg:"#FFE2A8", GamPsc:"#FFE2A8", Alrescha:"#EEF3FF"};
  const nm = n => (typeof NAMES !== "undefined" && NAMES[n]) || n;   // display names come with the star data
  const COLS = {head:"#D9F2E6", muted:"#9CC0B0", near:"#FF8C42", far:"#FFD66B"};

  // ---------- figure drawings ----------
  const ARTD = typeof ART !== "undefined" ? ART : {}, texCache = {}, loader = new THREE.TextureLoader();
  function artTex(file){ if (!texCache[file]) { texCache[file] = loader.load(file, () => { dirty = true; }); texCache[file].colorSpace = THREE.SRGBColorSpace; } return texCache[file]; }
  const artBox = $("art1"), artOn = () => !artBox || artBox.checked;
  if (artBox) { artBox.closest("label").hidden = false; artBox.addEventListener("change", () => { dirty = true; }); }

  // the Dippers are parts of the two bears (Callisto and her son Arcas in the Greek myth)
  const URSA = {
    dip: {sub: "part of Ursa Major, the Great Bear", story: "Story: In a Greek myth, Zeus turned Callisto into a bear and placed her in the sky as Ursa Major, the Great Bear. Her son Arcas became Ursa Minor, the Little Bear, close by."},
    ldip: {sub: "part of Ursa Minor, the Little Bear", story: "Story: In a Greek myth, Arcas, the son of Callisto, became Ursa Minor, the Little Bear. His mother is Ursa Major, the Great Bear, close by."}};
  const myth = $("y1");
  function showStory(key){ if (!myth) return; myth.hidden = !URSA[key]; myth.textContent = URSA[key] ? URSA[key].story : ""; }

  // ---------- one pattern ----------
  let P = null;
  const pat = new THREE.Group(); scene.add(pat);
  function build(key){
    while (pat.children.length) { const o = pat.children.pop(); o.traverse(q => { if (q.geometry) q.geometry.dispose(); if (q.material) q.material.dispose(); }); }
    labels.innerHTML = "";
    const f = FIG[key];
    const vs = f.stars.map(n => vec(S[n][0], S[n][1])), c = [0, 0, 0]; vs.forEach(v => { c[0] += v[0]; c[1] += v[1]; c[2] += v[2]; });
    const cl = Math.hypot(...c), cc = c.map(q => q / cl);
    const eh = Math.hypot(cc[0], cc[1]), east = [-cc[1] / eh, cc[0] / eh, 0];
    const north = [cc[1] * east[2] - cc[2] * east[1], cc[2] * east[0] - cc[0] * east[2], cc[0] * east[1] - cc[1] * east[0]];
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // local frame: x = to the right as seen from Earth (west), y = up (north), -z = straight out toward the pattern
    const stars = f.stars.map((n, i) => { const d = S[n][3], v = vs[i]; return {n, d, mag: S[n][2], p: new THREE.Vector3(-dot(v, east) * d, dot(v, north) * d, -dot(v, cc) * d)}; });
    const ds = stars.map(s => s.d), dmin = Math.min(...ds), dmax = Math.max(...ds);
    const dc = stars.reduce((a, s) => a + -s.p.z, 0) / stars.length;
    // angular size of the pattern decides the zoom
    const ang = Math.max(...stars.map(s => Math.max(Math.abs(Math.atan2(s.p.x, -s.p.z)), Math.abs(Math.atan2(s.p.y, -s.p.z)))));
    const ymin = Math.min(...stars.map(s => s.p.y)), ymax = Math.max(...stars.map(s => s.p.y)), lat = Math.max(...stars.map(s => Math.max(Math.abs(s.p.x), Math.abs(s.p.y))));
    // crowded patterns: only the brightest stars (and the nearest and farthest) get a label; tap any star to show its own
    const byMag = stars.slice().sort((a, b) => a.mag - b.mag); stars.forEach(s => { s.rank = byMag.indexOf(s); });
    const near = stars.reduce((a, b) => a.d < b.d ? a : b), far = stars.reduce((a, b) => a.d > b.d ? a : b);
    const step = [10, 20, 25, 50, 100, 200, 250, 500].find(q => dmax / q <= 10) || 500;   // ruler tick, light-years

    // stars: a bright core plus a wide soft glow, sized on screen by how bright they look from Earth
    stars.forEach(s => { const g = new THREE.Group(); g.position.copy(s.p);
      const col = new THREE.Color(TINT[s.n] || "#FFFFFF"), k = Math.max(.5, 2.6 - s.mag * .55);
      const core = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: col, sizeAttenuation: false, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
      core.scale.setScalar(.034 * k);
      const wide = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: col, sizeAttenuation: false, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending}));
      wide.scale.setScalar(.09 * k); g.add(wide, core); pat.add(g);
      const el = document.createElement("div"); el.className = "lab"; labels.appendChild(el); s.el = el; });

    // the figure drawing (Stellarium, Free Art License), pinned to three real stars the way Stellarium does it:
    // a linear map from image pixels (x, y, 1) to sky directions, solved from the three anchors
    const art = ARTD[key]; let artMesh = null;
    if (art) { const dirOf = (ra, dec) => { const v = vec(ra, dec); return new THREE.Vector3(-dot(v, east), dot(v, north), -dot(v, cc)); };
      const X = new THREE.Matrix3(), A = new THREE.Matrix3(), [a1, a2, a3] = art.anchors, d1 = dirOf(a1[2], a1[3]), d2 = dirOf(a2[2], a2[3]), d3 = dirOf(a3[2], a3[3]);
      X.set(d1.x, d2.x, d3.x, d1.y, d2.y, d3.y, d1.z, d2.z, d3.z); A.set(a1[0], a2[0], a3[0], a1[1], a2[1], a3[1], 1, 1, 1);
      const M = X.multiply(A.invert()), N = 16, [iw, ih] = art.size, pos = [], uv = [], idx = [], D0 = dc;
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const q = new THREE.Vector3(i / N * iw, j / N * ih, 1).applyMatrix3(M).normalize().multiplyScalar(D0);
        pos.push(q.x, q.y, q.z); uv.push(i / N, 1 - j / N); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c2 = a + N + 1, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const tex = artTex(art.file);
      artMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({map: tex, color: "#A9CCEA", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide}));
      artMesh.renderOrder = -1; pat.add(artMesh); }

    // pattern lines
    const lp = []; f.lines.forEach(([a, b]) => { const A = stars.find(s => s.n === a).p, B = stars.find(s => s.n === b).p; lp.push(A.x, A.y, A.z, B.x, B.y, B.z); });
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color: "#6EC1E4", transparent: true, opacity: .75, depthWrite: false})); pat.add(lines);

    // lines of sight from Earth to each star (fade in as you walk away from Earth)
    const sp = []; stars.forEach(s => sp.push(0, 0, 0, s.p.x, s.p.y, s.p.z));
    const sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
    const sight = new THREE.LineSegments(sg, new THREE.LineDashedMaterial({color: "#FFD66B", dashSize: dmax / 60, gapSize: dmax / 80, transparent: true, opacity: 0, depthWrite: false}));
    sight.computeLineDistances(); pat.add(sight);

    // distance ruler under the stars: light-years from Earth, to scale
    const ry = ymin - (ymax - ymin) * .35 - dmax * (host.classList.contains("small") ? .13 : .02), rp = [0, ry, 0, 0, ry, -(Math.ceil(dmax / step) * step)], ticks = [];
    for (let d = 0; d <= dmax + step * .99; d += step) { const big = d % (step * 2) === 0; rp.push(0, ry, -d, 0, ry - dmax * (big ? .018 : .01), -d);
      if (big) { const el = document.createElement("div"); el.className = "lab"; el.style.color = COLS.muted; el.style.fontWeight = "600"; el.textContent = d ? d.toLocaleString() : "0"; labels.appendChild(el); ticks.push({d, el, p: new THREE.Vector3(0, ry - dmax * .045, -d)}); } }
    const rg = new THREE.BufferGeometry(); rg.setAttribute("position", new THREE.Float32BufferAttribute(rp, 3));
    const ruler = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({color: "#9CC0B0", transparent: true, opacity: 0, depthWrite: false})); pat.add(ruler);
    const rulerLab = document.createElement("div"); rulerLab.className = "lab"; rulerLab.style.color = COLS.muted; rulerLab.textContent = "light-years from Earth →"; labels.appendChild(rulerLab);
    const earthLab = document.createElement("div"); earthLab.className = "lab"; earthLab.style.color = "#6EC1E4"; earthLab.style.fontSize = "14px"; earthLab.textContent = "Earth"; labels.appendChild(earthLab);

    earth.scale.setScalar(dmax * .012);
    pinned.clear(); showStory(key);
    P = {artMesh, f, key, stars, dmin, dmax, dc, ang, lat, near, far, sight, ruler, ticks, rulerLab, rulerY: ry, earthLab, step, lines};
    resize(); dirty = true;
  }

  // ---------- view: walk around the pattern ----------
  let th = 0, thT = 0, ph = 0, phT = 0, dirty = true; const pinned = new Set();
  const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  function place(){
    camera.fov = Math.min(60, Math.max(14, P.ang * 2 * 1.45 * 180 / Math.PI));
    const w = smooth(Math.abs(th) / 90), fovH = 2 * Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect);
    // from Earth: pivot on the pattern, camera sits at Earth. From the side: pivot halfway out, camera backs off so Earth and every star fit.
    const pz = -(P.dc * (1 - w) + (P.dmax * .52) * w);
    const rSide = (P.dmax * .62) / Math.tan(fovH / 2) + P.lat * 1.2;
    const R = P.dc * (1 - w) + rSide * w;
    const t = th * Math.PI / 180, p = ph * Math.PI / 180;
    const piv = new THREE.Vector3(0, 0, pz);
    camera.position.set(piv.x + R * Math.sin(t) * Math.cos(p), piv.y + R * Math.sin(p), piv.z + R * Math.cos(t) * Math.cos(p));
    camera.up.set(0, 1, 0); camera.lookAt(piv); camera.updateProjectionMatrix();
    return w;
  }
  const v3 = new THREE.Vector3();
  function toScreen(p){ v3.copy(p).project(camera); const W = cv.clientWidth, H = cv.clientHeight; return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z < 1 && v3.z > -1]; }
  function put(el, p, dx, dy, align){ const [x, y, ok] = toScreen(p); el.style.display = ok ? "" : "none"; if (!ok) return;
    el.style.transform = "translate(" + (x + dx).toFixed(1) + "px," + (y + dy).toFixed(1) + "px) translate(" + (align === "right" ? "-100%" : align === "center" ? "-50%" : "0") + ",-50%)"; }

  function render(){
    if (!P) return;
    const w = place();
    earth.visible = w > .04; P.earthLab.style.display = w > .25 ? "" : "none";
    if (P.artMesh) { P.artMesh.material.opacity = artOn() ? .7 * (1 - smooth(w * 3.2)) : 0; P.artMesh.visible = P.artMesh.material.opacity > .003; }
    P.sight.material.opacity = .45 * Math.min(1, w * 2); P.ruler.material.opacity = .7 * smooth((w - .3) / .5);
    globe.rotation.y += .002;
    sunLight.position.copy(camera.position).add(new THREE.Vector3(P.dmax * .2, P.dmax * .3, 0));
    renderer.render(scene, camera);
    const side = w > .35, off = {Alnilam:[12, 10], Alnitak:[-12, 4], Mintaka:[10, -10], Bellatrix:[-12, 12]};
    // star labels: place beside each star, flip to the left near the right edge, then nudge apart so none overlap
    const W = cv.clientWidth, H = cv.clientHeight, boxes = [];
    P.stars.forEach(s => { const o = side ? [10, -10] : (off[s.n] || [10, -10]);
      // crowded patterns: from Earth, name only the brighter stars; from the side, every star gets its distance
      const quiet = s.rank >= (side ? 7 : 9) && s !== P.near && s !== P.far && !pinned.has(s.n);
      const txt = quiet ? "" : side ? nm(s.n) + (W < 480 ? " " : " · ") + s.d.toLocaleString() + (W < 480 ? "" : " ly") : nm(s.n); if (s.el.textContent !== txt) s.el.textContent = txt;
      if (quiet) { s.el.style.display = "none"; return; }
      s.el.style.color = side && s === P.near ? COLS.near : side && s === P.far ? COLS.far : COLS.head;
      const [x, y, ok] = toScreen(s.p); s.el.style.display = ok ? "" : "none"; if (!ok) return;
      const bw = s.el.offsetWidth, bh = 16; let left = o[0] < 0 ? x + o[0] - bw : x + o[0];
      if (left + bw > W - 4) left = x - 10 - bw; if (left < 4) left = Math.min(x + 10, W - 4 - bw);
      boxes.push({el: s.el, x: left, y: y + o[1] - bh / 2, y0: y + o[1] - bh / 2, w: bw, h: bh, sx: x, sy: y}); });
    boxes.sort((a, b) => a.y - b.y);
    for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) { const a = boxes[j], b = boxes[i];
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) b.y = a.y + a.h + 1; }
    let svg = "";
    boxes.forEach(b => { b.y = Math.min(H - 18, b.y); b.el.style.transform = "translate(" + b.x.toFixed(1) + "px," + b.y.toFixed(1) + "px)";
      if (b.y - b.y0 > 6) { const lx = b.x > b.sx ? b.x - 2 : b.x + b.w + 2; svg += '<line x1="' + b.sx.toFixed(1) + '" y1="' + b.sy.toFixed(1) + '" x2="' + lx.toFixed(1) + '" y2="' + (b.y + b.h / 2).toFixed(1) + '" stroke="rgba(217,242,230,.55)" stroke-width="1"/>'; } });
    if (leads.innerHTML !== svg) leads.innerHTML = svg;
    const showR = w > .6; P.ticks.forEach(t => { t.el.style.opacity = showR ? 1 : 0; put(t.el, t.p, 0, 0, "center"); });
    P.rulerLab.style.opacity = showR ? 1 : 0; P.rulerLab.textContent = th < 0 ? "← light-years from Earth" : "light-years from Earth →"; put(P.rulerLab, new THREE.Vector3(0, P.rulerY - P.dmax * .09, -P.dmax * .5), 0, 0, "center");
    put(P.earthLab, new THREE.Vector3(0, -P.dmax * .045, 0), 0, 0, "center");
    const deg = Math.round(Math.abs(thT));
    const tt = P.f.name + (w < .05 ? ": seen from Earth" : w > .97 ? ": seen from the side" : ""), sub = URSA[P.key] ? URSA[P.key].sub : "";
    if (title.dataset.t !== tt + sub) { title.dataset.t = tt + sub; title.textContent = tt; if (sub) { const sm = document.createElement("div"); sm.className = "sub"; sm.textContent = sub; title.appendChild(sm); } }
    $("r1").textContent = deg < 5 ? "Seen from Earth" : deg > 85 ? "Seen from the side" : "Turning: " + deg + "°";
    const near = P.near, far = P.far;
    const st = deg < 5 ? "From Earth, the stars of " + (/Dipper/.test(P.f.name) ? "the " : "") + P.f.name + " look like neighbors in one flat picture. Turn the view to see how far away each one really is."
      : P.key === "ori" ? "Orion's stars are not neighbors at all. " + nm(near.n) + " is about " + near.d + " light-years away, but " + nm(far.n) + " is about " + far.d.toLocaleString() + ". They only look side by side because we see them in the same direction from Earth. A light-year is how far light travels in one year, about 6 trillion miles."
      : P.key === "dip" ? "Five of the Big Dipper's stars really are neighbors: they are about 80 light-years away and move through space together. Dubhe and Alkaid are farther away and are not part of that group. A light-year is how far light travels in one year, about 6 trillion miles."
      : P.f.name + "'s stars range from about " + near.d.toLocaleString() + " light-years (" + nm(near.n) + ") to about " + far.d.toLocaleString() + " (" + nm(far.n) + "). They look side by side only because they are in the same direction from Earth. A light-year is how far light travels in one year, about 6 trillion miles.";
    if ($("st1").textContent !== st) $("st1").textContent = st;
  }

  function resize(){ const W = host.clientWidth || 600, small = W < 480, H = Math.round(W * (small ? 1.05 : 440 / 600)); const was = host.classList.contains("small"); host.classList.toggle("small", small); if (P && was !== small) { build(P.key); return; } renderer.setSize(W, H, false); cv.style.width = "100%"; cv.style.height = H + "px"; camera.aspect = W / H; dirty = true; }
  new ResizeObserver(resize).observe(host);

  // ---------- controls: the slider and dragging ----------
  slider.addEventListener("input", () => { thT = +slider.value; phT = 16 * smooth(thT / 90); dirty = true; });
  let drag = null;
  cv.addEventListener("pointerdown", e => { drag = {x: e.clientX, y: e.clientY, th: thT, ph: phT}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!drag) return; const k = 180 / Math.max(300, cv.clientWidth);
    thT = Math.max(-90, Math.min(90, drag.th - (e.clientX - drag.x) * k)); phT = Math.max(-35, Math.min(35, drag.ph + (e.clientY - drag.y) * k * .6));
    slider.value = Math.round(Math.abs(thT)); dirty = true; });
  const end = () => { drag = null; }; cv.addEventListener("pointercancel", end);
  cv.addEventListener("pointerup", e => { const moved = drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5; drag = null; if (moved || !P) return;
    // a tap (not a drag): show or hide the label of the star under the finger
    const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top; let best = null, bd = 24;
    P.stars.forEach(s => { const [x, y, ok] = toScreen(s.p); const d = Math.hypot(x - mx, y - my); if (ok && d < bd) { bd = d; best = s; } });
    if (best) { pinned.has(best.n) ? pinned.delete(best.n) : pinned.add(best.n); dirty = true; } });
  document.querySelectorAll("#k1 button").forEach(b => b.addEventListener("click", () => build(b.dataset.v)));

  function frame(){
    const on = document.getElementById("t1").classList.contains("on");
    if (on) { const d1 = thT - th, d2 = phT - ph; if (Math.abs(d1) > .01 || Math.abs(d2) > .01) { th += d1 * .15; ph += d2 * .15; dirty = true; }
      if (dirty || earth.visible) { render(); dirty = false; } }
    requestAnimationFrame(frame);
  }
  thT = th = +slider.value;
  build(kind1());
  requestAnimationFrame(frame);
  window.__t1 = {set(a, b){ thT = th = a; phT = ph = b === undefined ? 16 * smooth(Math.abs(a) / 90) : b; slider.value = Math.round(Math.abs(a)); dirty = true; render(); }, renderer};
}
