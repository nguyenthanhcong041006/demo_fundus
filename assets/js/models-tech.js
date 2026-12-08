/* =========================================================================
   models.js — trực quan hóa cách các mô hình hoạt động
   U-Net / Attention U-Net · Attention gate · Sliding window · CNN classifiers
   ========================================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const NS = "http://www.w3.org/2000/svg";
  const E = window.EMBED;

  /* ---------- colormap (viridis-like) ---------- */
  const STOPS = [[13, 8, 135], [84, 2, 163], [139, 10, 165], [185, 50, 137], [219, 92, 104], [244, 136, 73], [254, 188, 43], [240, 249, 33]];
  function cmap(v) {
    v = Math.max(0, Math.min(1, v)) * (STOPS.length - 1);
    const i = Math.min(STOPS.length - 2, Math.floor(v)), f = v - i, a = STOPS[i], b = STOPS[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  function floatToCanvas(arr, w, h, norm = true, tint) {
    let lo = 0, hi = 255;
    if (norm) { // robust range: 1st–99th percentile
      const s = Float32Array.from(arr).sort();
      lo = s[Math.floor(s.length * 0.01)]; hi = s[Math.floor(s.length * 0.99)];
    }
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d"), id = ctx.createImageData(w, h);
    for (let p = 0; p < arr.length; p++) {
      const v = (arr[p] - lo) / (hi - lo || 1);
      const [r, g, b] = tint ? tint(v) : cmap(v);
      id.data[p * 4] = r; id.data[p * 4 + 1] = g; id.data[p * 4 + 2] = b; id.data[p * 4 + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
    return c;
  }
  /** downsample gray array by averaging */
  function down(arr, w, f) {
    const nw = w / f, out = new Float32Array(nw * nw);
    for (let y = 0; y < nw; y++) for (let x = 0; x < nw; x++) {
      let s = 0;
      for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) s += arr[(y * f + j) * w + x * f + i];
      out[y * nw + x] = s / (f * f);
    }
    return out;
  }
  function sobel(g, w) {
    const out = new Float32Array(w * w);
    for (let y = 1; y < w - 1; y++) for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const gx = -g[p - w - 1] - 2 * g[p - 1] - g[p + w - 1] + g[p - w + 1] + 2 * g[p + 1] + g[p + w + 1];
      const gy = -g[p - w - 1] - 2 * g[p - w] - g[p - w + 1] + g[p + w - 1] + 2 * g[p + w] + g[p + w + 1];
      out[p] = Math.sqrt(gx * gx + gy * gy);
    }
    return out;
  }
  /** draw an image/canvas into a small canvas at res×res with pixelated look, return dataURL */
  function pix(src, res, out = 128) {
    const a = document.createElement("canvas"); a.width = res; a.height = res;
    a.getContext("2d").drawImage(src, 0, 0, res, res);
    const b = document.createElement("canvas"); b.width = out; b.height = out;
    const ctx = b.getContext("2d"); ctx.imageSmoothingEnabled = res >= out; ctx.drawImage(a, 0, 0, out, out);
    return b.toDataURL();
  }

  /* =====================================================================
     U-NET
     ===================================================================== */
  const U = { mode: "M2", thumbs: {}, imgs: {}, runId: 0 };
  const SHAPES = {
    unet: { enc: [[64, 512], [128, 256], [256, 128], [512, 64]], bot: [512, 32], dec: [[256, 64], [128, 128], [64, 256], [64, 512]] },
    att: { enc: [[64, 512], [128, 256], [256, 128], [512, 64]], bot: [1024, 32], dec: [[512, 64], [256, 128], [128, 256], [64, 512]] },
  };
  const OUT = { M1: "2 kênh sigmoid (OD, Cup)", M2: "1 kênh sigmoid (vessel)", M3: "3 lớp softmax (nền, ĐM, TM)", M4: "4 kênh sigmoid (MA, HE, EX, SE)" };
  const OUTK = { M1: 2, M2: 1, M3: 3, M4: 4 };

  async function prepUnet() {
    const [orig, m4o, ves, od, oc, m3, m4p] = await Promise.all([E.original, E.m4orig, E.vessels, E.od, E.oc, E.m3pred, E.m4pred].map(IP.loadImage));
    U.imgs = { orig, m4o, ves, od, oc, m3, m4p };
    // target masks per mode (as canvases)
    const odoc = document.createElement("canvas"); odoc.width = odoc.height = 512;
    {
      const ctx = odoc.getContext("2d");
      const a = IP.toImageData(od), b = IP.toImageData(oc), id = ctx.createImageData(512, 512);
      for (let p = 0; p < 512 * 512; p++) {
        const isC = b.data[p * 4] > 127, isD = a.data[p * 4] > 127;
        const c = isC ? [52, 211, 153] : isD ? [124, 92, 255] : [0, 0, 0];
        id.data.set([...c, 255], p * 4);
      }
      ctx.putImageData(id, 0, 0);
    }
    const vesC = document.createElement("canvas"); vesC.width = vesC.height = 512;
    {
      const ctx = vesC.getContext("2d"), a = IP.toImageData(ves), id = ctx.createImageData(512, 512);
      for (let p = 0; p < 512 * 512; p++) id.data.set(a.data[p * 4] > 127 ? [40, 230, 255, 255] : [0, 0, 0, 255], p * 4);
      ctx.putImageData(id, 0, 0);
    }
    U.targets = { M1: odoc, M2: vesC, M3: m3, M4: m4p };
    U.inputs = { M1: orig, M2: orig, M3: orig, M4: m4o };
    // encoder "feature maps" per input
    U.feat = {};
    for (const [k, im] of [["orig", orig], ["m4o", m4o]]) {
      const g = IP.channel(IP.toImageData(im), 1);
      // FOV (eroded) so the camera-aperture rim does not dominate the "feature maps"
      const fovRaw = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) fovRaw[i] = g[i] > 18 ? 1 : 0;
      const fov = IP.erode(fovRaw, 512, 512, 10);
      const fovF = new Float32Array(g.length); for (let i = 0; i < g.length; i++) fovF[i] = fov[i];
      const inF = (arr, f) => { const m = f === 1 ? fovF : down(fovF, 512, f); return arr.map((v, i) => (m[i] > 0.99 ? v : 0)); };
      // L0: oriented edges (dark vessels = negative 2nd derivative)
      const s0 = inF(sobel(IP.gaussian(g, 512, 512, 1), 512), 1);
      // L1: vessel-like ridges at 256²
      const g1 = down(g, 512, 2), r1 = IP.gaussian(g1, 256, 256, 4), ridge1 = new Float32Array(g1.length);
      for (let i = 0; i < g1.length; i++) ridge1[i] = Math.max(0, r1[i] - g1[i]);
      // L2: band-pass (DoG) at 128²
      const g2 = down(g, 512, 4), d2 = IP.gaussian(g2, 128, 128, 1.2), d2b = IP.gaussian(g2, 128, 128, 5);
      const dog = new Float32Array(d2.length); for (let i = 0; i < d2.length; i++) dog[i] = Math.abs(d2[i] - d2b[i]);
      // L3: bright-blob / structure response at 64²
      const g3 = down(g, 512, 8), b3 = IP.gaussian(g3, 64, 64, 6), act3 = new Float32Array(g3.length);
      for (let i = 0; i < g3.length; i++) act3[i] = Math.max(0, g3[i] - b3[i]) * 2 + Math.max(0, b3[i] - g3[i]);
      // L4: coarse context at 32²
      const g4 = down(g, 512, 16), b4 = IP.gaussian(g4, 32, 32, 2.5), act4 = new Float32Array(g4.length);
      for (let i = 0; i < g4.length; i++) act4[i] = Math.abs(g4[i] - b4[i]) + b4[i] * 0.15;
      const s1 = inF(ridge1, 2), dogM = inF(dog, 4), act3M = inF(act3, 8), act4M = inF(act4, 16);
      U.feat[k] = [
        pix(floatToCanvas(s0, 512, 512), 512), pix(floatToCanvas(s1, 256, 256), 256), pix(floatToCanvas(dogM, 128, 128), 128),
        pix(floatToCanvas(act3M, 64, 64), 64), pix(floatToCanvas(act4M, 32, 32), 32),
      ];
    }
    buildUnet();
  }

  function buildUnet() {
    const svg = $("#unetSvg"); svg.innerHTML = "";
    const isAtt = U.mode === "M4";
    const S = isAtt ? SHAPES.att : SHAPES.unet;
    const featKey = isAtt ? "m4o" : "orig";
    const target = U.targets[U.mode];
    const res = [512, 256, 128, 64, 32];
    const size = (L) => 74 - L * 10;
    const encPos = (L) => ({ x: 130 + L * 74, y: 30 + L * 84, s: size(L) });
    const decPos = (L) => { const e = encPos(L); return { x: 1000 - e.x - e.s, y: e.y, s: e.s }; };
    const g = (cls) => { const el = document.createElementNS(NS, "g"); if (cls) el.setAttribute("class", cls); svg.appendChild(el); return el; };
    const lines = g(), blocks = g(), packets = g();
    const nodes = [];

    const addBlock = (pos, cls, href, title, sub, tipHtml) => {
      const el = document.createElementNS(NS, "g"); el.setAttribute("class", "u-block " + cls);
      const depth = 4;
      let html = "";
      for (let k = depth; k >= 1; k--) html += `<rect class="box" x="${pos.x + k * 4}" y="${pos.y - k * 4}" width="${pos.s}" height="${pos.s}" rx="4" opacity="${0.35 + (depth - k) * 0.12}"/>`;
      html += `<rect class="box" x="${pos.x}" y="${pos.y}" width="${pos.s}" height="${pos.s}" rx="4"/>`;
      html += `<image class="thumb" href="${href}" x="${pos.x + 2}" y="${pos.y + 2}" width="${pos.s - 4}" height="${pos.s - 4}" opacity="0.12" preserveAspectRatio="none" style="transition:opacity .5s"/>`;
      html += `<text x="${pos.x + pos.s / 2 + 8}" y="${pos.y + pos.s + 14}" text-anchor="middle">${title}</text>`;
      html += `<text class="dim" x="${pos.x + pos.s / 2 + 8}" y="${pos.y + pos.s + 26}" text-anchor="middle">${sub}</text>`;
      el.innerHTML = html;
      el.addEventListener("mousemove", (e) => showTip(tipHtml, e));
      el.addEventListener("mouseleave", hideTip);
      blocks.appendChild(el);
      const node = { el, cx: pos.x + pos.s / 2, cy: pos.y + pos.s / 2, pos, tip: tipHtml };
      nodes.push(node);
      return node;
    };

    // input & output
    const inPos = { x: 14, y: 30, s: 84 }, outPos = { x: 1000 - 14 - 84, y: 30, s: 84 };
    const inputURL = pix(U.inputs[U.mode], 512, 168);
    const n_in = addBlock(inPos, "", inputURL, "Ảnh vào", "3 × 512²", `<b>Input</b><br>3 × 512 × 512 (RGB${isAtt ? ", Ben Graham" : ""})`);
    n_in.el.querySelector(".thumb").setAttribute("opacity", 1);

    const enc = S.enc.map(([c, r], L) => addBlock(encPos(L), "enc", U.feat[featKey][L], L === 0 ? "inc" : "down" + L, `${c} × ${r}²`,
      `<b>Encoder ${L === 0 ? "inc" : "down" + L}</b><br>${L ? "MaxPool2d(2) → " : ""}DoubleConv<br>tensor: <b>${c} × ${r} × ${r}</b>`));
    const bot = addBlock(encPos(4), "bot", U.feat[featKey][4], "bottleneck", `${S.bot[0]} × 32²`,
      `<b>Bottleneck · down4</b><br>MaxPool → DoubleConv<br>tensor: <b>${S.bot[0]} × 32 × 32</b><br>trường nhìn rộng nhất, ngữ cảnh toàn cục`);
    const dec = [3, 2, 1, 0].map((L, i) => addBlock(decPos(L), "dec", pix(target, res[L], 168), "up" + (i + 1), `${S.dec[i][0]} × ${res[L]}²`,
      `<b>Decoder up${i + 1}</b><br>Upsample ×2 (bilinear) ⊕ concat skip${isAtt ? " (sau attention gate)" : ""} → DoubleConv<br>tensor: <b>${S.dec[i][0]} × ${res[L]} × ${res[L]}</b>`));
    const outURL = pix(target, 512, 168);
    const n_out = addBlock(outPos, "", outURL, "Đầu ra", `${OUTK[U.mode]} × 512²`, `<b>OutConv 1×1</b><br>${OUT[U.mode]}<br>tensor: <b>${OUTK[U.mode]} × 512 × 512</b>`);

    // connectors
    const path = (d, cls) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("class", cls); lines.appendChild(p); return p; };
    const chain = [n_in, ...enc, bot, ...dec, n_out];
    const segs = [];
    for (let i = 0; i < chain.length - 1; i++) {
      const a = chain[i], b = chain[i + 1];
      segs.push(path(`M${a.cx},${a.cy} L${b.cx},${b.cy}`, "u-arrow"));
    }
    const skips = [];
    [0, 1, 2, 3].forEach((L) => {
      const e = enc[L], d = dec[3 - L];
      const y = e.pos.y + e.pos.s / 2;
      const p = path(`M${e.pos.x + e.pos.s + 18},${y} L${d.pos.x - 4},${y}`, "u-skip");
      let gate = null;
      if (isAtt) {
        const mx = (e.pos.x + e.pos.s + d.pos.x) / 2 + 8;
        gate = document.createElementNS(NS, "g");
        gate.innerHTML = `<rect class="u-gate" x="${mx - 12}" y="${y - 12}" width="24" height="24" rx="4" transform="rotate(45 ${mx} ${y})"/><text class="u-gate-t" x="${mx}" y="${y + 4}" text-anchor="middle">α</text>`;
        gate.style.cursor = "pointer";
        gate.addEventListener("mousemove", (ev) => showTip(`<b>Attention gate L${L}</b><br>α = σ(ψ(ReLU(W_g·g + W_x·x)))<br>lọc skip trước khi concat`, ev));
        gate.addEventListener("mouseleave", hideTip);
        lines.appendChild(gate);
      }
      skips.push({ p, gate });
    });
    // labels
    const lab = (x, y, t, a = "start") => { const el = document.createElementNS(NS, "text"); el.setAttribute("x", x); el.setAttribute("y", y); el.setAttribute("class", "u-label"); el.setAttribute("text-anchor", a); el.textContent = t; svg.appendChild(el); };
    lab(130, 16, "ENCODER · nén không gian, tăng kênh");
    lab(870, 16, "DECODER · phóng lại độ phân giải", "end");
    lab(500, 462, isAtt ? "ATTENTION U-NET · filters 64-128-256-512-1024" : "U-NET · bilinear upsampling · factor 2", "middle");
    lab(500, 120, "SKIP CONNECTIONS →", "middle");

    U.run = async () => {
      const my = ++U.runId;
      packets.innerHTML = "";
      $$(".thumb", svg).forEach((t, i) => i > 0 && t.setAttribute("opacity", 0.12));
      n_in.el.querySelector(".thumb").setAttribute("opacity", 1);
      skips.forEach((s) => s.p.classList.remove("flow"));
      const pk = document.createElementNS(NS, "circle"); pk.setAttribute("r", 7); pk.setAttribute("class", "u-packet"); packets.appendChild(pk);
      const status = $("#unetStatus");
      for (let i = 0; i < chain.length; i++) {
        if (my !== U.runId) { pk.remove(); return; } // superseded by a newer run
        const nd = chain[i];
        nodes.forEach((n) => n.el.classList.toggle("active", n === nd));
        if (i > 0) {
          const a = chain[i - 1];
          const t0 = performance.now(), dur = 520;
          await new Promise((res) => {
            const step = (now) => {
              const t = Math.min(1, (now - t0) / dur), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
              pk.setAttribute("cx", a.cx + (nd.cx - a.cx) * e); pk.setAttribute("cy", a.cy + (nd.cy - a.cy) * e);
              t < 1 ? requestAnimationFrame(step) : res();
            };
            requestAnimationFrame(step);
          });
        } else { pk.setAttribute("cx", nd.cx); pk.setAttribute("cy", nd.cy); }
        nd.el.querySelector(".thumb").setAttribute("opacity", 1);
        const di = dec.indexOf(nd);
        if (di >= 0) {
          const sk = skips[3 - di];
          sk.p.classList.add("flow");
          if (sk.gate) {
            sk.gate.style.transformBox = "fill-box"; sk.gate.style.transformOrigin = "center";
            sk.gate.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 500 });
          }
        }
        status.innerHTML = nd.tip.replace(/<br>/g, " · ");
        await sleep(i === 0 ? 300 : 380);
      }
      pk.remove();
      if (my !== U.runId) return;
      status.innerHTML = `Xong: mask ${OUT[U.mode]} — so sánh với các khối decoder: độ phân giải hồi phục từ 64² → 512² nhờ skip connection.`;
    };
  }
  $$("#unetMode button").forEach((b) => b.addEventListener("click", () => {
    if (!U.targets) return;
    $$("#unetMode button").forEach((x) => x.classList.toggle("on", x === b));
    U.mode = b.dataset.m; buildUnet(); U.run();
  }));
  $("#unetRun").addEventListener("click", () => U.run && U.run());
  onReveal($("#unetSvg"), async () => { await prepUnet(); setTimeout(() => U.run(), 300); });

  /* =====================================================================
     ATTENTION GATE
     ===================================================================== */
  const ATT = {};
  async function prepAtt() {
    const [o, p] = await Promise.all([E.m4orig, E.m4pred].map(IP.loadImage));
    ATT.o = IP.toImageData(o, 200, 200);
    const pd = IP.toImageData(p, 200, 200);
    const lum = new Float32Array(200 * 200);
    for (let i = 0; i < lum.length; i++) lum[i] = Math.max(pd.data[i * 4], pd.data[i * 4 + 1], pd.data[i * 4 + 2]);
    const bl = IP.gaussian(lum, 200, 200, 5);
    let mx = 0; for (const v of bl) mx = Math.max(mx, v);
    ATT.a = bl.map((v) => v / mx);
    $("#attX").getContext("2d").putImageData(ATT.o, 0, 0);
    drawAtt();
  }
  function drawAtt() {
    if (!ATT.a) return;
    const k = +$("#attSharp").value;
    const alpha = ATT.a.map((v) => 1 / (1 + Math.exp(-k * (v * 8 - 0.9))));
    const ca = $("#attA").getContext("2d"), idA = ca.createImageData(200, 200);
    const co = $("#attOut").getContext("2d"), idO = co.createImageData(200, 200);
    for (let p = 0; p < alpha.length; p++) {
      const [r, g, b] = cmap(alpha[p]);
      idA.data.set([r, g, b, 255], p * 4);
      idO.data.set([ATT.o.data[p * 4] * alpha[p], ATT.o.data[p * 4 + 1] * alpha[p], ATT.o.data[p * 4 + 2] * alpha[p], 255], p * 4);
    }
    ca.putImageData(idA, 0, 0); co.putImageData(idO, 0, 0);
  }
  $("#attSharp").addEventListener("input", drawAtt);
  onReveal($("#attX"), prepAtt);

  /* =====================================================================
     SLIDING WINDOW + GAUSSIAN BLENDING
     ===================================================================== */
  const SW = { N: 320 };
  async function prepSW() {
    const [o, p] = await Promise.all([E.m4orig, E.m4pred].map(IP.loadImage));
    SW.o = o; SW.pred = IP.toImageData(p, SW.N, SW.N);
    SW.oData = IP.toImageData(o, SW.N, SW.N);
    resetSW();
  }
  function resetSW() {
    const N = SW.N;
    SW.W = new Float32Array(N * N); SW.P = new Float32Array(N * N * 3);
    const ci = $("#swImg").getContext("2d"); ci.drawImage(SW.o, 0, 0, N, N);
    $("#swW").getContext("2d").fillStyle = "#000"; $("#swW").getContext("2d").fillRect(0, 0, N, N);
    const co = $("#swOut").getContext("2d"); co.globalAlpha = 1; co.drawImage(SW.o, 0, 0, N, N); co.fillStyle = "rgba(0,0,0,.65)"; co.fillRect(0, 0, N, N);
  }
  async function runSW() {
    if (SW.busy || !SW.o) return; SW.busy = true; resetSW();
    const N = SW.N, ps = 80, stride = +$("#swStride").value / 512 * ps * 1; // 512→80 display px
    const sig = ps * 0.25;
    const win = new Float32Array(ps * ps);
    for (let y = 0; y < ps; y++) for (let x = 0; x < ps; x++) {
      const dx = x - ps / 2 + 0.5, dy = y - ps / 2 + 0.5; win[y * ps + x] = Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig));
    }
    const pos = []; for (let y = 0; y + ps <= N; y += stride) for (let x = 0; x + ps <= N; x += stride) pos.push([x, y]);
    const ci = $("#swImg").getContext("2d"), cw = $("#swW").getContext("2d"), co = $("#swOut").getContext("2d");
    const idW = cw.createImageData(N, N), idO = co.createImageData(N, N);
    const maxW = stride < ps ? 1.6 : 1;
    let k = 0;
    for (const [px, py] of pos) {
      k++;
      for (let y = 0; y < ps; y++) for (let x = 0; x < ps; x++) {
        const p = (py + y) * N + px + x, w = win[y * ps + x];
        SW.W[p] += w;
        SW.P[p * 3] += w * SW.pred.data[p * 4]; SW.P[p * 3 + 1] += w * SW.pred.data[p * 4 + 1]; SW.P[p * 3 + 2] += w * SW.pred.data[p * 4 + 2];
      }
      // render
      ci.drawImage(SW.o, 0, 0, N, N);
      ci.fillStyle = "rgba(0,0,0,.35)"; ci.fillRect(0, 0, N, N);
      ci.drawImage(SW.o, px / N * SW.o.width, py / N * SW.o.height, ps / N * SW.o.width, ps / N * SW.o.height, px, py, ps, ps);
      const grd = ci.createRadialGradient(px + ps / 2, py + ps / 2, 2, px + ps / 2, py + ps / 2, ps / 1.6);
      grd.addColorStop(0, "rgba(40,230,255,.28)"); grd.addColorStop(1, "rgba(40,230,255,0)");
      ci.fillStyle = grd; ci.fillRect(px, py, ps, ps);
      ci.strokeStyle = "#28e6ff"; ci.lineWidth = 2; ci.strokeRect(px + 1, py + 1, ps - 2, ps - 2);
      for (let p = 0; p < N * N; p++) {
        const [r, g, b] = cmap(Math.min(1, SW.W[p] / maxW));
        idW.data[p * 4] = SW.W[p] ? r : 0; idW.data[p * 4 + 1] = SW.W[p] ? g : 0; idW.data[p * 4 + 2] = SW.W[p] ? b : 0; idW.data[p * 4 + 3] = 255;
        const base = SW.oData.data, wv = SW.W[p];
        const conf = Math.min(1, wv / 0.35);
        const pr = wv ? SW.P[p * 3] / wv : 0, pg = wv ? SW.P[p * 3 + 1] / wv : 0, pb = wv ? SW.P[p * 3 + 2] / wv : 0;
        const lesion = Math.max(pr, pg, pb) > 40 ? conf : 0;
        const dim = wv ? 0.55 : 0.3;
        idO.data[p * 4] = base[p * 4] * dim * (1 - lesion) + pr * lesion;
        idO.data[p * 4 + 1] = base[p * 4 + 1] * dim * (1 - lesion) + pg * lesion;
        idO.data[p * 4 + 2] = base[p * 4 + 2] * dim * (1 - lesion) + pb * lesion;
        idO.data[p * 4 + 3] = 255;
      }
      cw.putImageData(idW, 0, 0); co.putImageData(idO, 0, 0);
      cw.strokeStyle = "#fff"; cw.lineWidth = 1.5; cw.strokeRect(px + 1, py + 1, ps - 2, ps - 2);
      $("#swStat").textContent = `patch ${k}/${pos.length} · (${Math.round(px / N * 2048)}, ${Math.round(py / N * 2048)})`;
      await sleep(stride < ps ? 70 : 160);
    }
    ci.drawImage(SW.o, 0, 0, N, N); cw.putImageData(idW, 0, 0);
    $("#swStat").textContent = `${pos.length} patch · ${stride < ps ? "vùng chồng lấn được trộn mượt" : "biên patch có trọng số ≈ 0 → lộ đường nối"}`;
    SW.busy = false;
  }
  $("#swRun").addEventListener("click", runSW);
  onReveal($("#swImg"), async () => { await prepSW(); runSW(); });

  /* =====================================================================
     CLASSIFIERS
     ===================================================================== */
  const ARCH = {
    M5: {
      img: "assets/img/res/m5_input.jpg",
      stages: [["Stem conv s2", 32, 256], ["MBConv1", 16, 256], ["MBConv6 ×2", 24, 128], ["MBConv6 ×2", 40, 64], ["MBConv6 ×3·×3", 112, 32], ["MBConv6 ×4·×1", 320, 16], ["Conv1×1", 1280, 16]],
      head: "GAP → 1280 → Dropout 0.3 → FC 5",
      labels: ["0 · No DR", "1 · Mild", "2 · Moderate", "3 · Severe", "4 · Proliferative"],
      probs: window.DR_PROBS, act: "softmax",
      note: "Tổng 5 xác suất = 1. Nhãn thật: cấp 0 → dự đoán đúng (99.0%). Checkpoint tốt nhất QWK 0.9176.",
    },
    M6: {
      img: "assets/img/res/m6_input.jpg",
      stages: [["Conv7 s2 + Pool", 64, 128], ["DenseBlock1 ×6", 256, 128], ["Transition", 128, 64], ["DenseBlock2 ×12", 512, 64], ["DenseBlock3 ×24", 1024, 32], ["DenseBlock4 ×16", 1024, 16]],
      head: "GAP → 1024 → Dropout 0.3 → FC 8",
      labels: Object.keys(window.ODIR_PROBS).map((k) => `${k} · ${window.ODIR_NAMES[k]}`),
      probs: Object.values(window.ODIR_PROBS), act: "sigmoid",
      note: "Mỗi bệnh một sigmoid độc lập, ngưỡng 0.5 (vạch vàng). Nhãn thật: Đục thủy tinh thể (C) → 98.3%.",
    },
  };
  let clsMode = "M5", clsBusy = false;
  function buildCls() {
    const A = ARCH[clsMode];
    const net = $("#clsNet");
    const maxC = Math.log2(1280);
    net.innerHTML = `<div class="cls-stage active"><img src="${A.img}" alt=""><span>3 × 512²</span></div><span class="cls-arrow">→</span>` +
      A.stages.map(([n, c, r]) => {
        const side = 12 + (r / 256) * 46, depth = 2 + Math.round((Math.log2(c) / maxC) * 8);
        let sq = "";
        for (let k = 0; k < depth; k++) sq += `<div style="width:${side}px;height:${side}px;left:${k * 3}px;top:${(depth - k) * 3}px"></div>`;
        return `<div class="cls-stage" data-tip="<b>${n}</b><br>${c} × ${r} × ${r}"><div class="fm" style="width:${side + depth * 3}px;height:${side + depth * 3}px">${sq}</div><span>${n}<br>${c}×${r}²</span></div><span class="cls-arrow">→</span>`;
      }).join("") +
      `<div class="cls-stage" data-tip="<b>${A.head}</b>"><div class="fm" style="width:16px;height:110px"><div style="width:14px;height:108px;left:0;top:0"></div></div><span>${A.head.split("→")[0]}<br>vector</span></div><span class="cls-arrow">→</span>
       <div class="cls-stage"><div class="fm" style="width:16px;height:${A.probs.length * 12}px"><div style="width:14px;height:${A.probs.length * 12 - 2}px;left:0;top:0"></div></div><span>${A.act}<br>${A.probs.length} lớp</span></div>`;
    $$(".cls-stage[data-tip]", net).forEach((s) => { s.addEventListener("mousemove", (e) => showTip(s.dataset.tip, e)); s.addEventListener("mouseleave", hideTip); });
    $("#clsHeadL").textContent = A.act === "softmax" ? "Softmax · 5 cấp ICDR" : "Sigmoid · 8 bệnh ODIR";
    $("#clsHeadR").textContent = A.act === "softmax" ? "Σp = 1" : "mỗi p ∈ [0,1] độc lập";
    const top = A.probs.indexOf(Math.max(...A.probs));
    $("#clsBars").innerHTML = A.labels.map((l, i) => `<div class="pbar ${i === top ? "top" : ""} ${A.act === "sigmoid" ? "thr" : ""}"><span>${l}</span><div class="track"><div class="fill"></div></div><span class="v">—</span></div>`).join("");
    $("#clsNote").textContent = A.note;
  }
  async function runCls() {
    if (clsBusy) return; clsBusy = true;
    const A = ARCH[clsMode];
    const stages = $$("#clsNet .cls-stage");
    $$("#clsBars .fill").forEach((f) => (f.style.width = 0)); $$("#clsBars .v").forEach((v) => (v.textContent = "—"));
    for (let i = 0; i < stages.length; i++) {
      stages.forEach((s, j) => s.classList.toggle("active", j === i));
      await sleep(260);
    }
    $$("#clsBars .pbar").forEach((row, i) => {
      setTimeout(() => {
        $(".fill", row).style.width = Math.max(0.6, A.probs[i] * 100) + "%";
        $(".v", row).textContent = (A.probs[i] * 100).toFixed(1) + "%";
      }, i * 90);
    });
    clsBusy = false;
  }
  $$("#clsMode button").forEach((b) => b.addEventListener("click", () => {
    if (clsBusy) return;
    $$("#clsMode button").forEach((x) => x.classList.toggle("on", x === b));
    clsMode = b.dataset.m; buildCls(); runCls();
  }));
  $("#clsRun").addEventListener("click", runCls);
  buildCls();
  onReveal($("#clsNet"), runCls);
})();
