/* =========================================================================
   gpr.js — Gaussian Process Regression tương tác (1 chiều)
   Kernel giống src/regression/myopia_regressor.py:
     ConstantKernel · Matern(ν = 2.5) + WhiteKernel, normalize_y = True
   ========================================================================= */
(function () {
  const $ = (s) => document.querySelector(s);
  const cv = $("#gprCanvas"), ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const SIMPLE = document.body.classList.contains("simple");
  const pad = { l: 52, r: 16, t: 14, b: 36 };
  const X0 = 0, X1 = 10, Y0 = -0.3, Y1 = 1.9;
  const sx = (x) => pad.l + ((x - X0) / (X1 - X0)) * (W - pad.l - pad.r);
  const sy = (y) => H - pad.b - ((y - Y0) / (Y1 - Y0)) * (H - pad.t - pad.b);
  const ix = (px) => X0 + ((px - pad.l) / (W - pad.l - pad.r)) * (X1 - X0);
  const iy = (py) => Y0 + ((H - pad.b - py) / (H - pad.t - pad.b)) * (Y1 - Y0);

  const SAMPLE = [[0.8, 0.1], [1.9, 0.18], [3.2, 0.42], [4.1, 0.5], [6.0, 0.88], [7.1, 1.12], [8.8, 1.38]];
  let pts = SAMPLE.map((p) => p.slice());
  let hoverX = null;

  const matern52 = (r, l) => { const a = Math.sqrt(5) * r / l; return (1 + a + (a * a) / 3) * Math.exp(-a); };

  function cholesky(A, n) {
    const L = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let s = A[i * n + j];
      for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
      L[i * n + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j * n + j];
    }
    return L;
  }
  const fwd = (L, b, n) => { const y = new Float64Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= L[i * n + k] * y[k]; y[i] = s / L[i * n + i]; } return y; };
  const bwd = (L, y, n) => { const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k]; x[i] = s / L[i * n + i]; } return x; };

  function posterior(xs, l, noise) {
    const n = pts.length;
    if (!n) return xs.map(() => ({ m: 0.6, s: 0.55 }));
    const ys = pts.map((p) => p[1]);
    const mu = ys.reduce((a, b) => a + b, 0) / n;
    const sd = n > 1 ? Math.sqrt(ys.reduce((a, b) => a + (b - mu) ** 2, 0) / n) || 1 : 1;
    const yn = ys.map((y) => (y - mu) / sd);
    const K = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) K[i * n + j] = matern52(Math.abs(pts[i][0] - pts[j][0]), l) + (i === j ? noise : 0);
    const L = cholesky(K, n);
    const alpha = bwd(L, fwd(L, yn, n), n);
    return xs.map((x) => {
      const ks = pts.map((p) => matern52(Math.abs(x - p[0]), l));
      let m = 0; for (let i = 0; i < n; i++) m += ks[i] * alpha[i];
      const v = fwd(L, ks, n); let vv = 0; for (let i = 0; i < n; i++) vv += v[i] * v[i];
      const varr = Math.max(1e-9, 1 + noise - vv);
      return { m: m * sd + mu, s: Math.sqrt(varr) * sd };
    });
  }

  const grade = (d) => (Math.abs(d) < 0.25 ? ["Chậm", "#34d399"] : Math.abs(d) <= 1 ? ["Trung bình", "#fbbf24"] : ["Nhanh", "#f87171"]);

  function draw() {
    const l = $("#gprL") ? +$("#gprL").value : 1.2, noise = $("#gprN") ? +$("#gprN").value : 0.02;
    if ($("#gprLo")) { $("#gprLo").textContent = l.toFixed(1); $("#gprNo").textContent = noise.toFixed(3); }
    ctx.clearRect(0, 0, W, H);
    // zones
    [[Y0, 0.25, "rgba(52,211,153,.07)"], [0.25, 1.0, "rgba(251,191,36,.06)"], [1.0, Y1, "rgba(248,113,113,.07)"]].forEach(([a, b, c]) => {
      ctx.fillStyle = c; ctx.fillRect(pad.l, sy(b), W - pad.l - pad.r, sy(a) - sy(b));
    });
    // grid & axes
    ctx.strokeStyle = "#1f2b45"; ctx.lineWidth = 1; ctx.fillStyle = "#8b9ab8"; ctx.font = "11px Consolas, monospace";
    [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75].forEach((y) => {
      ctx.beginPath(); ctx.moveTo(pad.l, sy(y)); ctx.lineTo(W - pad.r, sy(y)); ctx.stroke();
      ctx.fillText(y.toFixed(2), 8, sy(y) + 4);
    });
    for (let x = 0; x <= 10; x += 2) ctx.fillText(x, sx(x) - 3, H - pad.b + 16);
    ctx.fillText(SIMPLE ? "mức độ của một đặc điểm đo trên ảnh →" : "biomarker (chuẩn hóa)", W / 2 - (SIMPLE ? 120 : 60), H - 4);
    ctx.fillText(SIMPLE ? "↑ độ cận tăng mỗi năm" : "↑ Δ-SE (D/năm)", pad.l + 6, pad.t + 10);
    // posterior
    const xs = []; for (let i = 0; i <= 200; i++) xs.push(X0 + (i / 200) * (X1 - X0));
    const post = posterior(xs, l, noise);
    ctx.beginPath();
    xs.forEach((x, i) => { const y = post[i].m + 1.96 * post[i].s; i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)); });
    for (let i = xs.length - 1; i >= 0; i--) ctx.lineTo(sx(xs[i]), sy(post[i].m - 1.96 * post[i].s));
    ctx.closePath(); ctx.fillStyle = "rgba(124,92,255,.22)"; ctx.fill();
    ctx.strokeStyle = "rgba(124,92,255,.55)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); xs.forEach((x, i) => (i ? ctx.lineTo(sx(x), sy(post[i].m)) : ctx.moveTo(sx(x), sy(post[i].m))));
    ctx.strokeStyle = "#28e6ff"; ctx.lineWidth = 2.2; ctx.stroke();
    // points
    pts.forEach(([x, y]) => {
      ctx.beginPath(); ctx.arc(sx(x), sy(y), 6, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = "#0f1729"; ctx.stroke();
    });
    // hover crosshair
    const tip = $("#gprTip");
    if (hoverX != null) {
      const [p] = posterior([hoverX], l, noise);
      ctx.setLineDash([4, 4]); ctx.strokeStyle = "#8b9ab8"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx(hoverX), pad.t); ctx.lineTo(sx(hoverX), H - pad.b); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(sx(hoverX), sy(p.m), 5, 0, Math.PI * 2); ctx.fillStyle = "#28e6ff"; ctx.fill();
      const [g, col] = grade(p.m);
      tip.style.display = "block";
      tip.innerHTML = SIMPLE
        ? `Dự báo: <b style="color:#28e6ff">${p.m.toFixed(2)}</b> độ/năm<br>Có thể trong khoảng ${Math.max(0, p.m - 1.96 * p.s).toFixed(2)} – ${(p.m + 1.96 * p.s).toFixed(2)}<br><span style="color:${col}">● Tăng ${g.toLowerCase()}</span>`
        : `x = ${hoverX.toFixed(2)}<br>μ = <b style="color:#28e6ff">${p.m.toFixed(2)}</b> D/năm<br>CI95 [${(p.m - 1.96 * p.s).toFixed(2)}, ${(p.m + 1.96 * p.s).toFixed(2)}]<br><span style="color:${col}">● ${g}</span>`;
      const r = cv.getBoundingClientRect(), k = r.width / W;
      let left = sx(hoverX) * k + 16; if (left > r.width - 170) left -= 190;
      tip.style.left = left + "px"; tip.style.top = Math.max(8, sy(p.m) * k - 40) + "px";
    } else tip.style.display = "none";
  }

  const toLocal = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)]; };
  cv.addEventListener("mousemove", (e) => { const [px] = toLocal(e); hoverX = px >= pad.l && px <= W - pad.r ? ix(px) : null; draw(); });
  cv.addEventListener("mouseleave", () => { hoverX = null; draw(); });
  cv.addEventListener("click", (e) => {
    const [px, py] = toLocal(e);
    if (px < pad.l || px > W - pad.r || py < pad.t || py > H - pad.b) return;
    const near = pts.findIndex(([x, y]) => Math.hypot(sx(x) - px, sy(y) - py) < 10);
    if (near >= 0) pts.splice(near, 1); else pts.push([ix(px), iy(py)]);
    draw();
  });
  if ($("#gprL")) { $("#gprL").addEventListener("input", draw); $("#gprN").addEventListener("input", draw); }
  $("#gprReset").addEventListener("click", () => { pts = SAMPLE.map((p) => p.slice()); draw(); });
  $("#gprClear").addEventListener("click", () => { pts = []; draw(); });
  draw();
})();
