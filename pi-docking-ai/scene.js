// The space scene: stars, Earth, the station, the capsule, exhaust and readouts.
// The drawing code comes from the real Docking AI's web page, wrapped so one page can have more than one canvas.
(function () {
  "use strict";
  const C = Dock.C, nose = Dock.nose, lim = Dock.lim, tilt = Dock.tilt;
  let rnd = 12345; const rand = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;   // the same "random" stars every time
  const stars = Array.from({ length: 260 }, () => [rand(), rand(), rand() * 1.4 + 0.3, rand() * 6.28, ["#ffffff", "#cfe0ff", "#fff1d6", "#ffd9c2"][Math.floor(rand() * 4)]]);
  const milky = Array.from({ length: 500 }, () => { const t = rand(); return [t, 0.15 + t * 0.55 + (rand() - 0.5) * 0.16 * (1 + rand()), rand() * 0.8 + 0.2]; });
  let earthTex = null, nightTex = null;
  function makeEarth() {    // a made-up planet texture: oceans, land, clouds and city lights, drawn once with "noise"
    const w = 768, h = 192, c = document.createElement("canvas"), n = document.createElement("canvas");
    c.width = n.width = w; c.height = n.height = h;
    const cg = c.getContext("2d");
    const grid = (gx, gy) => Array.from({ length: gx * gy }, () => rand());
    const layers = [[6, 3], [12, 6], [24, 12], [48, 24], [96, 48]].map(([gx, gy]) => ({ gx, gy, v: grid(gx, gy) }));
    const smooth = (t) => t * t * (3 - 2 * t);
    const noise = (u, v, L) => {
      const x = u * L.gx, y = v * (L.gy - 1), x0 = Math.floor(x), y0 = Math.min(L.gy - 2, Math.floor(y)), fx = smooth(x - x0), fy = smooth(y - y0);
      const at = (i, j) => L.v[(j * L.gx) + ((i % L.gx) + L.gx) % L.gx];
      const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * fx, b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * fx;
      return a + (b - a) * fy;
    };
    const fbm = (u, v, off) => { let s = 0, amp = 0.5; for (let i = 0; i < 5; i++) { s += amp * noise(u + off * 0.37, v, layers[i]); amp *= 0.5; } return s / 0.97; };
    const img = cg.createImageData(w, h), lights = cg.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, land = fbm(u, v, 0), cloud = fbm(u, v, 1.7), i = (y * w + x) * 4;
      let r, gg, b;
      if (land > 0.53) { const m = fbm(u, v, 3.1); r = 60 + m * 90; gg = 95 + m * 50; b = 45 + m * 20; if (m > 0.6) { r = 165; gg = 140; b = 95; } }
      else { const d = (0.53 - land) * 2.2; r = 18 - d * 10; gg = 70 + 40 * (1 - d); b = 140 + 60 * (1 - d); }
      const cl = Math.max(0, Math.min(1, (cloud - 0.5) * 3.2));
      img.data[i] = r + (245 - r) * cl; img.data[i + 1] = gg + (248 - gg) * cl; img.data[i + 2] = b + (255 - b) * cl; img.data[i + 3] = 255;
      if (land > 0.55 && cl < 0.4 && rand() < 0.05) { lights.data[i] = 255; lights.data[i + 1] = 214; lights.data[i + 2] = 140; lights.data[i + 3] = 230; }
    }
    cg.putImageData(img, 0, 0); n.getContext("2d").putImageData(lights, 0, 0);
    earthTex = c; nightTex = n;
  }

  // one canvas = one scene. size(w) gives the height for a width.
  window.DockScene = function (cv, size) {
    if (!earthTex) makeEarth();
    const g = cv.getContext("2d");
    const V = { cam: { x: 0, y: -20, half: 40 }, rect: [0, 0, 800, 480], shake: 0, ox: 0, oy: 0, parts: [] };
    let W = 800, H = 480;
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || 800;
      W = w; H = Math.round(size(w));
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + "px";
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      V.rect = [0, 0, W, H];
    }
    function aim(points, instant) {   // keep the capsule(s) and the port in view, zooming in for the close-up
      let x1 = -7, x2 = 7, y1 = -7, y2 = 15;
      points.forEach(([x, y]) => { x1 = Math.min(x1, x - 7); x2 = Math.max(x2, x + 7); y1 = Math.min(y1, y - 7); y2 = Math.max(y2, y + 7); });
      const [, , rw, rh] = V.rect;
      const half = Math.max((x2 - x1) / 2, (y2 - y1) / 2 * rw / rh, 13), k = instant ? 1 : 0.06;
      V.cam.x += ((x1 + x2) / 2 - V.cam.x) * k; V.cam.y += ((y1 + y2) / 2 - V.cam.y) * k; V.cam.half += (half - V.cam.half) * k;
    }
    const S = () => V.rect[2] / 2 / V.cam.half;     // pixels per meter
    const sx = (x) => V.rect[0] + V.rect[2] / 2 + (x - V.cam.x) * S() + V.ox;
    const sy = (y) => V.rect[1] + V.rect[3] / 2 - (y - V.cam.y) * S() + V.oy;
    function begin(dt) {
      if (V.shake > 0) { V.shake = Math.max(0, V.shake - dt / 1000); const m = 7 * V.shake; V.ox = (Math.random() - 0.5) * m; V.oy = (Math.random() - 0.5) * m; } else { V.ox = V.oy = 0; }
      g.save(); g.beginPath(); g.rect(...V.rect); g.clip();
    }
    const end = () => g.restore();

    function drawSpace(time) {
      const [rx, ry, rw, rh] = V.rect;
      g.fillStyle = "#01030a"; g.fillRect(rx, ry, rw, rh);
      milky.forEach(([u, v, a]) => { g.fillStyle = `rgba(190,200,255,${a * 0.18})`; g.fillRect(rx + u * rw, ry + v * rh, 1.3, 1.3); });
      stars.forEach(([u, v, r, ph, col]) => { g.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(time * 1.7 + ph * 3)) * (r / 1.7); g.fillStyle = col; g.fillRect(rx + u * rw, ry + v * rh, r, r); });
      g.globalAlpha = 1;
      const sunX = rx + rw * 0.1, sunY = ry + rh * 0.12, sr = Math.min(rw, rh) * 0.3;    // the Sun, top left
      let gr = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, sr);
      gr.addColorStop(0, "rgba(255,255,245,1)"); gr.addColorStop(0.06, "rgba(255,245,210,.95)"); gr.addColorStop(0.2, "rgba(255,220,150,.25)"); gr.addColorStop(1, "rgba(255,200,120,0)");
      g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
      const R = rw * 1.45, cx = rx + rw / 2, cy = ry + rh + R - rh * 0.3 + Math.max(-20, Math.min(20, V.cam.y * 0.05));
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
      const tw = R * 2.6, th = tw / earthTex.width * earthTex.height, off = (time * 9) % tw;    // Earth slides by below (the station is orbiting!)
      for (let k = -1; k <= 1; k++) g.drawImage(earthTex, cx - tw / 2 - off + k * tw, cy - R, tw, th);
      const term = cx + Math.sin(time * 0.02) * rw * 0.6;          // the line between day and night slowly moves
      const ng = g.createLinearGradient(term - rw * 0.25, 0, term + rw * 0.25, 0);
      ng.addColorStop(0, "rgba(0,3,15,.86)"); ng.addColorStop(1, "rgba(0,3,15,0)");
      g.fillStyle = ng; g.fillRect(rx, ry, term + rw * 0.25 - rx, rh);
      g.save(); g.beginPath(); g.rect(rx, ry, Math.max(0, term - rx), rh); g.clip(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.8;
      for (let k = -1; k <= 1; k++) g.drawImage(nightTex, cx - tw / 2 - off + k * tw, cy - R, tw, th);
      g.restore();
      gr = g.createRadialGradient(cx, cy, R * 0.86, cx, cy, R);      // darker toward the edge, like a ball
      gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,8,30,.7)");
      g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
      g.restore();
      gr = g.createRadialGradient(cx, cy, R * 0.985, cx, cy, R * 1.05);   // the thin blue line of the atmosphere
      gr.addColorStop(0, "rgba(120,190,255,.75)"); gr.addColorStop(0.3, "rgba(70,140,255,.35)"); gr.addColorStop(1, "rgba(40,90,255,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 1.05, 0, 7); g.arc(cx, cy, R * 0.985, 0, 7, true); g.fill();
    }

    const px = (m) => Math.max(1, m * S());
    function cylinder(x1, y1, x2, y2, light, dark) {   // a rounded module, lit from the left (where the Sun is)
      const gr = g.createLinearGradient(sx(x1), 0, sx(x2), 0);
      gr.addColorStop(0, light); gr.addColorStop(0.35, light); gr.addColorStop(0.8, dark); gr.addColorStop(1, "#2b3442");
      g.fillStyle = gr; g.fillRect(sx(x1), sy(y2), (x2 - x1) * S(), (y2 - y1) * S());
    }
    function drawStationBack() {   // the solar arrays and radiators are farther away than the docking port (no crashing into them)
      C.panels.forEach(([x1, y1, x2, y2]) => {
        const mid = (x1 + x2) / 2;
        [[x1, mid - 0.6], [mid + 0.6, x2]].forEach(([a, b]) => {
          const gr = g.createLinearGradient(sx(a), sy(y2), sx(b), sy(y1));
          gr.addColorStop(0, "#8a5a1c"); gr.addColorStop(0.5, "#c08a2e"); gr.addColorStop(1, "#6b4216");
          g.fillStyle = gr; g.fillRect(sx(a), sy(y2), (b - a) * S(), (y2 - y1) * S());
          g.strokeStyle = "rgba(40,22,5,.55)"; g.lineWidth = 1;
          for (let x = a; x <= b + 0.01; x += (b - a) / 6) { g.beginPath(); g.moveTo(sx(x), sy(y1)); g.lineTo(sx(x), sy(y2)); g.stroke(); }
          for (let y = y1; y <= y2 + 0.01; y += 1.1) { g.beginPath(); g.moveTo(sx(a), sy(y)); g.lineTo(sx(b), sy(y)); g.stroke(); }
        });
        g.fillStyle = "#9ca3af"; g.fillRect(sx(mid - 0.25), sy(y2 + 0.5), px(0.5), (y2 - y1 + 1) * S());   // the mast
      });
      [[-20, -12], [12, 20]].forEach(([a, b]) => {        // white radiators
        g.fillStyle = "#e8edf3"; g.fillRect(sx(a), sy(19), (b - a) * S(), 6.5 * S());
        g.strokeStyle = "rgba(100,116,139,.6)"; g.lineWidth = 1;
        for (let y = 12.5; y <= 19; y += 1.3) { g.beginPath(); g.moveTo(sx(a), sy(y)); g.lineTo(sx(b), sy(y)); g.stroke(); }
      });
    }
    function drawStation(time, docked) {
      const [tx1, ty1, tx2, ty2] = C.station[1];          // the truss: a long metal frame
      let gr = g.createLinearGradient(0, sy(ty2), 0, sy(ty1));
      gr.addColorStop(0, "#a3acb9"); gr.addColorStop(1, "#4b5563");
      g.fillStyle = gr; g.fillRect(sx(tx1), sy(ty2), (tx2 - tx1) * S(), (ty2 - ty1) * S());
      g.strokeStyle = "rgba(30,41,59,.8)"; g.lineWidth = Math.max(1, 0.12 * S());
      for (let x = tx1; x < tx2 - 0.01; x += 3) {
        g.beginPath(); g.moveTo(sx(x), sy(ty1)); g.lineTo(sx(x + 3), sy(ty2)); g.moveTo(sx(x), sy(ty2)); g.lineTo(sx(x + 3), sy(ty1));
        g.moveTo(sx(x), sy(ty1)); g.lineTo(sx(x), sy(ty2)); g.stroke();
      }
      [-36, -27, 24, 33].forEach((x) => { g.fillStyle = "#d1d5db"; g.fillRect(sx(x), sy(ty2 + 1.4), px(2.4), px(1.4)); });    // equipment boxes
      if (Math.sin(time * 3) > 0.6) {     // navigation lights at the ends
        [[tx1 + 0.5, "#ef4444"], [tx2 - 0.5, "#22c55e"]].forEach(([x, col]) => { g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 12; g.beginPath(); g.arc(sx(x), sy(ty2 + 0.3), Math.max(2, 0.35 * S()), 0, 7); g.fill(); });
        g.shadowBlur = 0;
      }
      const [mx1, my1, mx2, my2] = C.station[0];          // the docking module
      cylinder(mx1, my1 + 0.9, mx2, my2, "#f1f5f9", "#94a3b8");
      g.strokeStyle = "rgba(71,85,105,.7)"; g.lineWidth = Math.max(1, 0.1 * S());
      [3.2, 6.2, 9].forEach((y) => { g.beginPath(); g.moveTo(sx(mx1), sy(y)); g.lineTo(sx(mx2), sy(y)); g.stroke(); });
      g.strokeStyle = "rgba(100,116,139,.25)"; g.lineWidth = 1;
      for (let x = mx1 + 0.75; x < mx2; x += 0.75) { g.beginPath(); g.moveTo(sx(x), sy(my1 + 0.9)); g.lineTo(sx(x), sy(my2)); g.stroke(); }   // the quilted blanket
      g.strokeStyle = "#e0a23a"; g.lineWidth = Math.max(1, 0.12 * S());   // handrails
      [-2.4, 2.4].forEach((x) => { g.beginPath(); g.moveTo(sx(x), sy(1.6)); g.lineTo(sx(x), sy(8.3)); g.stroke(); });
      [-1.1, 1.1].forEach((x) => { g.fillStyle = "#0b1530"; g.beginPath(); g.arc(sx(x), sy(5), Math.max(1.5, 0.45 * S()), 0, 7); g.fill();
        g.fillStyle = "rgba(150,200,255,.5)"; g.beginPath(); g.arc(sx(x - 0.12), sy(5.12), Math.max(0.8, 0.15 * S()), 0, 7); g.fill(); });
      gr = g.createLinearGradient(sx(-2.3), 0, sx(2.3), 0);  // the docking adapter ring
      gr.addColorStop(0, "#cbd5e1"); gr.addColorStop(0.5, "#94a3b8"); gr.addColorStop(1, "#475569");
      g.fillStyle = gr; g.fillRect(sx(-2.3), sy(0.9), 4.6 * S(), 0.9 * S());
      g.fillStyle = "#334155";
      [-1.7, -0.6, 0.6, 1.7].forEach((x) => { g.beginPath(); g.moveTo(sx(x - 0.3), sy(0)); g.lineTo(sx(x + 0.3), sy(0)); g.lineTo(sx(x + 0.15), sy(-0.45)); g.lineTo(sx(x - 0.15), sy(-0.45)); g.fill(); });   // guide petals
      g.fillStyle = docked ? "#4ade80" : "#fbbf24"; g.fillRect(sx(-0.9), sy(0.15), 1.8 * S(), Math.max(2, 0.2 * S()));
      const strobe = (time % 1.6) < 0.08;
      [[-2.6, 0.5], [2.6, 0.5]].forEach(([x, y]) => { if (strobe || docked) { const col = docked ? "#4ade80" : "#ffffff"; g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 14; g.beginPath(); g.arc(sx(x), sy(y), Math.max(1.6, 0.25 * S()), 0, 7); g.fill(); g.shadowBlur = 0; } });
    }
    function drawCorridor(ok) {      // the approach corridor: stay inside the cone when coming in
      g.save(); g.setLineDash([5, 7]); g.lineWidth = 1;
      g.strokeStyle = ok ? "rgba(74,222,128,.35)" : "rgba(251,191,36,.25)";
      [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(sx(s * 0.5), sy(0)); g.lineTo(sx(s * (0.5 + 30 * Math.tan(0.14))), sy(-30)); g.stroke(); });
      g.restore();
    }

    function capsulePath(k) {
      g.beginPath(); g.moveTo(-1.3 * k, 1.35 * k); g.lineTo(1.3 * k, 1.35 * k); g.lineTo(0.75 * k, -1.45 * k);
      g.quadraticCurveTo(0, -2.15 * k, -0.75 * k, -1.45 * k); g.closePath();
    }
    function capsule(s, opt) {
      opt = opt || {};
      const k = Math.max(S(), opt.min || 3.4);
      g.save(); g.translate(sx(s.x), sy(s.y)); g.rotate(-s.a); g.globalAlpha = opt.alpha || 1;
      g.fillStyle = opt.ghost ? "#155e75" : "#3b2a1c"; g.beginPath(); g.ellipse(0, 1.48 * k, 1.35 * k, 0.24 * k, 0, 0, 7); g.fill();   // heat shield
      capsulePath(k);
      const gr = g.createLinearGradient(-1.3 * k, 0, 1.3 * k, 0);
      if (opt.ghost) { gr.addColorStop(0, "#a5f3fc"); gr.addColorStop(1, "#0e7490"); }
      else { gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.45, "#e2e8f0"); gr.addColorStop(1, "#64748b"); }
      g.fillStyle = gr; g.fill();
      g.fillStyle = opt.ghost ? "rgba(8,51,68,.6)" : "#111827"; g.fillRect(-1.18 * k, 0.75 * k, 2.36 * k, 0.32 * k);   // dark tile band
      g.fillStyle = opt.ghost ? "#0e7490" : "#0b1530";                                                                    // windows
      [[-0.62, -0.25], [0.25, 0.62]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a * k, -0.55 * k); g.lineTo(b * k, -0.55 * k); g.lineTo(b * 0.9 * k, -0.95 * k); g.lineTo(a * 0.9 * k, -0.95 * k); g.fill(); });
      g.fillStyle = "rgba(147,197,253,.55)"; g.fillRect(-0.55 * k, -0.9 * k, 0.12 * k, 0.25 * k);
      g.fillStyle = opt.ghost ? "#164e63" : "#334155"; g.fillRect(-0.98 * k, -0.95 * k, 0.24 * k, 0.4 * k); g.fillRect(0.74 * k, -0.95 * k, 0.24 * k, 0.4 * k);   // thruster pods
      g.fillStyle = "#94a3b8"; g.fillRect(-0.32 * k, -2.08 * k, 0.64 * k, 0.16 * k);       // docking hatch
      if (k > 7) { g.fillStyle = opt.ghost ? "#cffafe" : "#0891b2"; g.font = `900 ${0.85 * k}px system-ui`; g.textAlign = "center"; g.fillText("π", 0, 0.45 * k); g.textAlign = "left"; }
      g.restore();
    }
    const local = (s, lx, ly) => { const ca = Math.cos(s.a), sa = Math.sin(s.a); return [s.x + lx * ca - ly * sa, s.y + lx * sa + ly * ca]; };
    const dirw = (s, dx, dy) => { const ca = Math.cos(s.a), sa = Math.sin(s.a); return [dx * ca - dy * sa, dx * sa + dy * ca]; };
    function puff(s, lx, ly, dx, dy, power, kind, dtSim) {   // gas shooting out of a thruster
      const n = Math.min(6, power * dtSim * (kind === "main" ? 40 : 22));
      for (let i = 0; i < n || (i === 0 && Math.random() < n); i++) {
        const [x, y] = local(s, lx + (Math.random() - 0.5) * 0.3, ly), [ex, ey] = dirw(s, dx + (Math.random() - 0.5) * 0.5, dy + (Math.random() - 0.5) * 0.5);
        const sp = kind === "main" ? 7 + Math.random() * 4 : 3 + Math.random() * 2;
        V.parts.push({ x, y, vx: s.vx + ex * sp, vy: s.vy + ey * sp, life: 0, max: kind === "main" ? 0.45 + Math.random() * 0.3 : 0.35 + Math.random() * 0.2, kind });
      }
    }
    function exhaust(s, f, sd, r, dtSim) {
      const on = 0.05;
      if (f > on) { puff(s, -0.55, -1.55, 0, -1, f, "main", dtSim); puff(s, 0.55, -1.55, 0, -1, f, "main", dtSim); }
      if (f < -on) { puff(s, -0.86, -0.95, -0.4, 1, -f, "rcs", dtSim); puff(s, 0.86, -0.95, 0.4, 1, -f, "rcs", dtSim); }
      if (sd > on) puff(s, -1.0, -0.75, -1, 0, sd, "rcs", dtSim);
      if (sd < -on) puff(s, 1.0, -0.75, 1, 0, -sd, "rcs", dtSim);
      if (r > on) { puff(s, 0.98, -0.75, 1, 0, r, "rcs", dtSim); puff(s, -1.2, 1.1, -1, 0, r, "rcs", dtSim); }
      if (r < -on) { puff(s, -0.98, -0.75, -1, 0, -r, "rcs", dtSim); puff(s, 1.2, 1.1, 1, 0, -r, "rcs", dtSim); }
    }
    function sparks(x, y, n) {
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, sp = 1 + Math.random() * 6; V.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 0.5 + Math.random() * 0.8, kind: "spark" }); }
    }
    function parts(dtSim) {
      g.save(); g.globalCompositeOperation = "lighter";
      V.parts = V.parts.filter((p) => (p.life += dtSim) < p.max);
      if (V.parts.length > 900) V.parts = V.parts.slice(-900);
      V.parts.forEach((p) => {
        p.x += p.vx * dtSim; p.y += p.vy * dtSim;
        const t = p.life / p.max, k = S();
        if (p.kind === "main") g.fillStyle = t < 0.25 ? `rgba(255,245,210,${0.9 - t})` : `rgba(255,${Math.round(170 - t * 120)},60,${0.75 * (1 - t)})`;
        else if (p.kind === "spark") g.fillStyle = `rgba(255,${Math.round(200 - t * 150)},80,${1 - t})`;
        else g.fillStyle = `rgba(210,230,255,${0.55 * (1 - t)})`;
        const r = Math.max(1, (p.kind === "main" ? 0.25 + t * 0.6 : p.kind === "spark" ? 0.08 : 0.15 + t * 0.5) * k);
        g.beginPath(); g.arc(sx(p.x), sy(p.y), r, 0, 7); g.fill();
      });
      g.restore();
    }
    function trail(pts, color) {
      if (pts.length < 2) return;
      g.strokeStyle = color; g.lineWidth = 1.5; g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(sx(p[0]), sy(p[1])) : g.moveTo(sx(p[0]), sy(p[1])))); g.stroke();
    }

    const mono = (n, w) => `${w || 600} ${n}px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`;
    function hud(lines, s, banner, opt) {
      opt = opt || {};
      const [nx, ny] = nose(s), dist = Math.hypot(nx, ny), L = lim(s), closing = s.vy, deg = Math.abs(tilt(s)) * 180 / Math.PI;
      const ok = (v, l) => (v <= l ? "#4ade80" : "#e2e8f0");
      const [rx, ry, rw] = V.rect, small = rw < 560, fs = small ? 10 : 12, lh = fs + 5, bw = small ? 206 : 300;
      g.font = mono(fs); g.textBaseline = "top";
      const rows = small
        ? [...lines.map((t) => [t, "#94a3b8"]), [`RANGE ${dist.toFixed(1)} m  T+${s.t.toFixed(0)} s`, "#e2e8f0"],
          [`RATE  ${closing.toFixed(2)} m/s (max ${L.speed})`, ok(Math.max(0, closing), L.speed)],
          [`SIDE ${Math.abs(s.vx).toFixed(2)}  TILT ${deg.toFixed(0)}°`, ok(Math.abs(s.vx), L.side_speed) === "#4ade80" && deg <= L.angle ? "#4ade80" : "#e2e8f0"]]
        : [...lines.map((t) => [t, "#94a3b8"]), [`RANGE     ${dist.toFixed(1).padStart(6)} m`, "#e2e8f0"],
          [`RATE      ${closing.toFixed(2).padStart(6)} m/s   limit ${L.speed}`, ok(Math.max(0, closing), L.speed)],
          [`SIDEWAYS  ${Math.abs(s.vx).toFixed(2).padStart(6)} m/s   limit ${L.side_speed}`, ok(Math.abs(s.vx), L.side_speed)],
          [`TILT      ${deg.toFixed(1).padStart(6)}°     limit ${L.angle}°`, ok(deg, L.angle)], [`TIME      ${s.t.toFixed(1).padStart(6)} s`, "#e2e8f0"]];
      if (!opt.mini) {
        g.fillStyle = "rgba(2,6,16,.62)"; g.fillRect(rx + 6, ry + 6, bw, rows.length * lh + lh + 12);
        g.strokeStyle = "rgba(34,211,238,.35)"; g.strokeRect(rx + 6.5, ry + 6.5, bw - 1, rows.length * lh + lh + 11);
        rows.forEach(([t, c], i) => { g.fillStyle = c; g.fillText(t, rx + 12, ry + 12 + i * lh); });
        const y = ry + 14 + rows.length * lh, gw = bw - 62;     // fuel gauge
        g.fillStyle = "#94a3b8"; g.fillText("FUEL", rx + 12, y);
        g.fillStyle = "#1e293b"; g.fillRect(rx + 52, y + 2, gw, fs - 3);
        g.fillStyle = s.fuel > 25 ? "#22d3ee" : "#f87171"; g.fillRect(rx + 52, y + 2, gw * s.fuel / 100, fs - 3);
      }
      if (banner) {
        g.font = `900 ${small ? 15 : 22}px Inter, system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "top";
        const w = g.measureText(banner).width + 30, bx = rx + rw / 2, by = small && opt.cam ? ry + V.rect[3] * 0.42 : ry + V.rect[3] - (small ? 44 : 58);
        g.fillStyle = "rgba(2,4,11,.78)"; g.fillRect(bx - w / 2, by, w, small ? 30 : 40);
        g.fillStyle = banner.startsWith("✅") || banner.startsWith("🏆") ? "#4ade80" : "#fbbf24"; g.fillText(banner, bx, by + (small ? 7 : 9)); g.textAlign = "left";
      }
    }
    function dockCam(s) {    // what a camera on the capsule's nose would see: the target on the docking port
      const [rx, ry, rw, rh] = V.rect, w = Math.round(Math.min(230, rw * 0.34)), h = Math.round(w * 0.72), x0 = rx + rw - w - 8, y0 = ry + rh - h - 8, cx = x0 + w / 2, cy = y0 + h / 2;
      g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
      g.fillStyle = "#020a08"; g.fillRect(x0, y0, w, h);
      const [nx, ny] = nose(s), d = [-Math.sin(s.a), Math.cos(s.a)], r = [Math.cos(s.a), Math.sin(s.a)], f = w * 0.8;
      const camx = nx - 1.5 * d[0], camy = ny - 1.5 * d[1];        // the camera sits inside the capsule, 1.5 m behind the hatch
      const proj = (X, Y) => { const rx2 = X - camx, ry2 = Y - camy, fwd = rx2 * d[0] + ry2 * d[1], side = rx2 * r[0] + ry2 * r[1]; return fwd > 0.15 ? { x: cx + side / fwd * f, k: f / fwd } : null; };
      const plate = proj(0, 0.25), cross = proj(0, -0.35);
      if (plate && cross && Math.abs(plate.x - cx) < w * 2) {
        const k = Math.min(plate.k, 400);
        g.fillStyle = "#2f3b46"; g.fillRect(plate.x - 3 * k, cy - 3 * k, 6 * k, 6 * k);
        g.strokeStyle = "#94a3b8"; g.lineWidth = Math.max(1, 0.3 * k); g.beginPath(); g.arc(plate.x, cy, 2.3 * k, 0, 7); g.stroke();
        g.fillStyle = "#0b0f14"; g.beginPath(); g.arc(plate.x, cy, 0.55 * k, 0, 7); g.fill();
        g.fillStyle = "#e5e7eb"; g.beginPath(); g.arc(plate.x, cy, Math.max(1, 0.08 * k), 0, 7); g.fill();
        const ck = Math.min(cross.k, 400);
        g.strokeStyle = "#f8fafc"; g.lineWidth = Math.max(1.5, 0.07 * ck);
        g.beginPath(); g.moveTo(cross.x - 0.3 * ck, cy); g.lineTo(cross.x + 0.3 * ck, cy); g.moveTo(cross.x, cy - 0.3 * ck); g.lineTo(cross.x, cy + 0.3 * ck); g.stroke();
      } else { g.fillStyle = "#fbbf24"; g.font = mono(11, 700); g.textAlign = "center"; g.fillText("PORT NOT IN VIEW", cx, cy - 6); g.textAlign = "left"; }
      g.strokeStyle = "rgba(74,222,128,.9)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(cx - w * 0.42, cy); g.lineTo(cx - 8, cy); g.moveTo(cx + 8, cy); g.lineTo(cx + w * 0.42, cy); g.moveTo(cx, cy - h * 0.4); g.lineTo(cx, cy - 8); g.moveTo(cx, cy + 8); g.lineTo(cx, cy + h * 0.4); g.stroke();
      for (let i = -4; i <= 4; i++) if (i) { g.beginPath(); g.moveTo(cx + i * w * 0.09, cy - 3); g.lineTo(cx + i * w * 0.09, cy + 3); g.stroke(); }
      const L = lim(s);
      g.font = mono(10, 700); g.textBaseline = "top"; g.fillStyle = "#4ade80"; g.fillText("DOCKING CAMERA", x0 + 6, y0 + 5);
      g.fillStyle = Math.max(0, s.vy) <= L.speed ? "#4ade80" : "#fbbf24";
      g.fillText(`R ${Math.hypot(nx, ny).toFixed(1)}m  V ${s.vy.toFixed(2)}`, x0 + 6, y0 + h - 15);
      g.restore();
      g.strokeStyle = "rgba(74,222,128,.6)"; g.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    }
    function capture(time0) {     // the moment of docking: a green ring around the port
      const t = (performance.now() - time0) / 1000;
      if (t > 2.5) return;
      g.strokeStyle = `rgba(74,222,128,${1 - t / 2.5})`; g.lineWidth = 3;
      g.beginPath(); g.arc(sx(0), sy(0), (0.8 + t * 3) * S(), 0, 7); g.stroke();
      g.font = "900 13px Inter, system-ui"; g.fillStyle = `rgba(74,222,128,${1 - t / 2.5})`; g.textAlign = "center";
      g.fillText(t < 0.8 ? "SOFT CAPTURE" : "HARD CAPTURE ✓", sx(0), sy(0) + 16 + t * 6); g.textAlign = "left";
    }
    function message(text) {
      g.fillStyle = "rgba(2,6,16,.7)"; g.font = "600 15px Inter, system-ui"; const w = g.measureText(text).width;
      g.fillRect(12, 12, w + 20, 32); g.fillStyle = "#cbd5e1"; g.textBaseline = "top"; g.fillText(text, 22, 20);
    }
    const inCorridor = (s) => { const [nx, ny] = nose(s); return ny < 0 && ny > -30 && Math.abs(nx) <= 0.5 + Math.abs(ny) * Math.tan(0.14) && Math.abs(tilt(s)) < 0.3; };
    function scene(time, docked, s) { drawSpace(time); drawStationBack(); drawCorridor(s ? inCorridor(s) : false); drawStation(time, docked); }

    resize();
    return { V, resize, aim, begin, end, scene, capsule, exhaust, sparks, parts, trail, hud, dockCam, capture, message,
      clearParts: () => { V.parts = []; }, shake: (t) => { V.shake = t; }, size: () => [W, H] };
  };
})();
