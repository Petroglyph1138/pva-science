// Dorito math card for the lesson apps: one operation per line, a colored V under the part being worked out
// that points down to its result, every line centered so the stack narrows to the answer.
// Same layout, colors and timing as the Rust card used in the videos (rust-card-test/dorito_card_lib.rs),
// but live: the numbers can change, and each step waits for the scholar to press the button.
//
//   const card = makeDorito(host, {title, lines, say, done});   card.set({lines, say, done});
//   lines: [[token, ...], ...]   a token is text, or {t: text, c: color} to give a quantity its own color
//   say:   one sentence per step, shown when that step has been worked
//   work:  [[a, b], ...] optional: which tokens of line i are worked (default: found by comparing with the next line)
(function(){
  const STEP = ["#C2540A", "#0D7C8A", "#7A3EA8", "#1C6FB8"], INK = "#14213D";
  const FONT = '"Segoe UI",Inter,Roboto,Arial,sans-serif', SIZE = 25, LH = 58, TOP = 32;
  // seconds from the start of a step (from the Rust card)
  const T = {lit:[0, .45], v:[.5, 1.25], next:[1.3, 1.8], dim:[1.5, 2.1], line:[2.0, 2.6], end:2.6};
  const NS = "http://www.w3.org/2000/svg";
  const ramp = (t, a, b) => 1 - Math.pow(1 - Math.max(0, Math.min(1, (t - a) / (b - a))), 3);
  const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, p) => { const A = rgb(a), B = rgb(b); return "rgb(" + A.map((v, i) => Math.round(v + (B[i] - v) * p)).join(",") + ")"; };
  const meas = document.createElement("canvas").getContext("2d");
  const width = (s) => { meas.font = "600 " + SIZE + "px " + FONT; return meas.measureText(s).width; };
  const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!document.getElementById("pva-dorito-css")) { const st = document.createElement("style"); st.id = "pva-dorito-css";
    st.textContent = ".dcard{border:1px solid #D5DCE4;border-radius:14px;background:#fff;padding:10px 12px 12px;margin:12px 0 6px;text-align:center}" +
      ".dcard h3{margin:0 0 2px;font-size:15px;font-weight:700}.dcard svg{display:block;margin:0 auto;max-width:100%;height:auto}" +
      ".dcard .dsay{font-size:15px;min-height:1.6em;margin:2px 0 8px}.dcard button{background:#1C2733;color:#fff;border:0;border-radius:10px;padding:8px 16px;font:600 15px inherit;font-family:inherit;cursor:pointer}";
    document.head.appendChild(st); }

  function makeDorito(host, opts){
    const box = document.createElement("div"); box.className = "dcard";
    box.innerHTML = "<h3></h3><div class=dpic></div><div class=dsay aria-live=polite></div><button type=button></button>";
    host.appendChild(box);
    const h = box.querySelector("h3"), pic = box.querySelector(".dpic"), say = box.querySelector(".dsay"), btn = box.querySelector("button");
    let O = {}, L = [], step = 0, t0 = 0, raf = 0, W = 300, H = 100;

    function layout(){
      const sp = width("0 0") - 2 * width("0");
      L = O.lines.map(l => { const k = l.map(x => typeof x === "string" ? {t: x} : {t: x.t, c: x.c}); k.forEach(o => o.w = width(o.t)); k.tot = k.reduce((s, o) => s + o.w, 0) + sp * (k.length - 1); return k; });
      W = Math.max(240, Math.ceil(Math.max(...L.map(l => l.tot)) + 28)); H = TOP + LH * (L.length - 1) + 20;
      L.forEach((l, i) => { let x = (W - l.tot) / 2; l.forEach(o => { o.x = x; x += o.w + sp; }); l.y = TOP + LH * i; });
      for (let i = 0; i + 1 < L.length; i++) { const A = L[i], B = L[i + 1]; let p = 0, q = 0;
        if (O.work && O.work[i]) { A.a = O.work[i][0]; A.b = O.work[i][1]; p = A.a; q = A.length - 1 - A.b; }
        else { while (p < A.length - 1 && p < B.length - 1 && A[p].t === B[p].t) p++; while (q < A.length - p - 1 && q < B.length - p - 1 && A[A.length - 1 - q].t === B[B.length - 1 - q].t) q++; A.a = p; A.b = A.length - 1 - q; }
        B.ra = p; B.rb = B.length - 1 - q; }
    }
    // draw the card with `step` steps finished and the current one `t` seconds in (t = null: nothing running)
    function paint(t){
      const n = L.length - 1; let g = "";
      const at = (i) => i < step ? T.end : i === step && t !== null ? t : -1;      // how far into step i we are
      L.forEach((l, i) => { const shown = i === 0 ? 1 : ramp(at(i - 1), ...T.next); if (shown <= 0) return;
        const me = at(i), dim = i < n ? ramp(me, ...T.dim) : 0, lit = i < n ? ramp(me, ...T.lit) : 0;
        l.forEach((o, j) => { let col = o.c || INK, inW = i < n && j >= l.a && j <= l.b;
          if (i > 0 && j >= l.ra && j <= l.rb) col = o.c || mix(STEP[(i - 1) % 4], INK, i < n ? lit : 0);
          if (inW && lit > 0 && !o.c) col = mix(INK, STEP[i % 4], lit);
          g += `<text x="${o.x.toFixed(1)}" y="${(l.y + (1 - shown) * 10).toFixed(1)}" font-size="${SIZE}" font-weight="600" fill="${col}" opacity="${(shown * (inW ? 1 - .2 * dim : 1 - .45 * dim)).toFixed(2)}">${o.t.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`; });
        if (i < n) { const d = ramp(me, ...T.v); if (d > 0) { const B = L[i + 1], x0 = l[l.a].x - 2, x1 = l[l.b].x + l[l.b].w + 2, tx = (B[B.ra].x + B[B.rb].x + B[B.rb].w) / 2, y0 = l.y + 9, y1 = B.y - 24, y = y0 + (y1 - y0) * d;
          g += `<path d="M${x0} ${y0}L${x0 + (tx - x0) * d} ${y}M${x1} ${y0}L${x1 + (tx - x1) * d} ${y}" fill="none" stroke="${STEP[i % 4]}" stroke-width="3" stroke-linecap="round"/>`; } }
        else { const u = ramp(at(n - 1), ...T.line); if (u > 0) { const hw = (l.tot / 2 + 5) * u; g += `<rect x="${W / 2 - hw}" y="${l.y + 9}" width="${hw * 2}" height="3" rx="1.5" fill="${STEP[(n - 1) % 4]}"/>`; } } });
      pic.innerHTML = `<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" font-family='${FONT}' aria-label="${L.slice(0, step + 1).map(l => l.map(o => o.t).join(" ")).join(", then ")}">${g}</svg>`;
    }
    function words(){ const n = L.length - 1; say.textContent = step === 0 ? (O.start || "") : (O.say && O.say[step - 1]) || ""; btn.textContent = step >= n ? "Hide the steps" : step === 0 ? "Work it out" : "Next step"; }
    function tick(now){ if (!t0) t0 = now; const t = (now - t0) / 1000;
      if (t >= T.end) { raf = 0; step++; paint(null); words(); if (step >= L.length - 1 && O.done) O.done(); return; }
      paint(t); raf = requestAnimationFrame(tick); }
    btn.addEventListener("click", () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; step++; paint(null); words(); return; }       // a second press finishes the step at once
      if (step >= L.length - 1) { step = 0; paint(null); words(); return; }
      if (calm()) { step++; paint(null); words(); return; }
      t0 = 0; raf = requestAnimationFrame(tick); });
    const api = {el: box,
      // new numbers keep the steps that are already open, so a slider can be moved while the card is showing
      set(o, keep){ if (raf) { cancelAnimationFrame(raf); raf = 0; step++; } O = Object.assign({}, O, o); if (!keep) step = 0; h.textContent = O.title || ""; layout(); step = Math.min(step, L.length - 1); paint(null); words(); },
      get step(){ return step; }};
    api.set(opts); return api; }
  window.makeDorito = makeDorito;
})();
