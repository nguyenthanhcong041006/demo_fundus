/* =========================================================================
   models.js — hình động minh họa cách AI làm việc (bản tổng quan)
   ========================================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const NS = "http://www.w3.org/2000/svg";
  const E = window.EMBED;

  /* ---------- colormap ---------- */
  const STOPS = [[13, 8, 135], [84, 2, 163], [139, 10, 165], [185, 50, 137], [219, 92, 104], [244, 136, 73], [254, 188, 43], [240, 249, 33]];
  function cmap(v) {
    v = Math.max(0, Math.min(1, v)) * (STOPS.length - 1);
    const i = Math.min(STOPS.length - 2, Math.floor(v)), f = v - i, a = STOPS[i], b = STOPS[i + 1];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  function floatToCanvas(arr, w, h) {
    const s = Float32Array.from(arr).sort();
    const lo = s[Math.floor(s.length * 0.01)], hi = s[Math.floor(s.length * 0.99)];
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d"), id = ctx.createImageData(w, h);
    for (let p = 0; p < arr.length; p++) {
      const [r, g, b] = cmap((arr[p] - lo) / (hi - lo || 1));
      id.data[p * 4] = r; id.data[p * 4 + 1] = g; id.data[p * 4 + 2] = b; id.data[p * 4 + 3] = 255;
    }
    ctx.putImageData(id, 0, 0);
    return c;
  }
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
  function pix(src, res, out = 168) {
    const a = document.createElement("canvas"); a.width = res; a.height = res;
    a.getContext("2d").drawImage(src, 0, 0, res, res);
    const b = document.createElement("canvas"); b.width = out; b.height = out;
    const ctx = b.getContext("2d"); ctx.imageSmoothingEnabled = res >= out; ctx.drawImage(a, 0, 0, out, out);
    return b.toDataURL();
  }

  /* =====================================================================
     THU NHỎ ĐỂ HIỂU, PHÓNG TO ĐỂ VẼ (U-Net)
     ===================================================================== */
  const U = { mode: "M2", runId: 0 };
  const WHAT = { M1: "gai thị & lõm gai", M2: "mạch máu", M3: "động mạch & tĩnh mạch", M4: "tổn thương" };
  const ENC = [["Nhìn chi tiết", "đường nét nhỏ"], ["Nhìn đường nét", "1/2 kích thước"], ["Nhìn hình dạng", "1/4 kích thước"], ["Nhìn từng vùng", "1/8 kích thước"]];
  const DEC = [["Phác thảo", "vẽ thô"], ["Vẽ rõ hơn", "×2"], ["Thêm chi tiết", "×4"], ["Hoàn thiện", "kích thước gốc"]];

  async function prepUnet() {
    const [orig, m4o, ves, od, oc, m3, m4p] = await Promise.all([E.original, E.m4orig, E.vessels, E.od, E.oc, E.m3pred, E.m4pred].map(IP.loadImage));
    const odoc = document.createElement("canvas"); odoc.width = odoc.height = 512;
    {
      const ctx = odoc.getContext("2d"), A = IP.toImageData(od), B = IP.toImageData(oc), id = ctx.createImageData(512, 512);
      for (let p = 0; p < 512 * 512; p++) id.data.set([...(B.data[p * 4] > 127 ? [52, 211, 153] : A.data[p * 4] > 127 ? [124, 92, 255] : [0, 0, 0]), 255], p * 4);
      ctx.putImageData(id, 0, 0);
    }
    const vesC = document.createElement("canvas"); vesC.width = vesC.height = 512;
    {
      const ctx = vesC.getContext("2d"), A = IP.toImageData(ves), id = ctx.createImageData(512, 512);
      for (let p = 0; p < 512 * 512; p++) id.data.set(A.data[p * 4] > 127 ? [40, 230, 255, 255] : [0, 0, 0, 255], p * 4);
      ctx.putImageData(id, 0, 0);
    }
    U.targets = { M1: odoc, M2: vesC, M3: m3, M4: m4p };
    U.inputs = { M1: orig, M2: orig, M3: orig, M4: m4o };
    U.feat = {};
    for (const [k, im] of [["orig", orig], ["m4o", m4o]]) {
      const g = IP.channel(IP.toImageData(im), 1);
      const fovRaw = new Uint8Array(g.length); for (let i = 0; i < g.length; i++) fovRaw[i] = g[i] > 18 ? 1 : 0;
      const fov = IP.erode(fovRaw, 512, 512, 10);
      const fovF = new Float32Array(g.length); for (let i = 0; i < g.length; i++) fovF[i] = fov[i];
      const inF = (arr, f) => { const mm = f === 1 ? fovF : down(fovF, 512, f); return arr.map((v, i) => (mm[i] > 0.99 ? v : 0)); };
      const s0 = inF(sobel(IP.gaussian(g, 512, 512, 1), 512), 1);
      const g1 = down(g, 512, 2), r1 = IP.gaussian(g1, 256, 256, 4), ridge1 = new Float32Array(g1.length);
      for (let i = 0; i < g1.length; i++) ridge1[i] = Math.max(0, r1[i] - g1[i]);
      const g2 = down(g, 512, 4), d2 = IP.gaussian(g2, 128, 128, 1.2), d2b = IP.gaussian(g2, 128, 128, 5), dog = new Float32Array(d2.length);
      for (let i = 0; i < d2.length; i++) dog[i] = Math.abs(d2[i] - d2b[i]);
      const g3 = down(g, 512, 8), b3 = IP.gaussian(g3, 64, 64, 6), act3 = new Float32Array(g3.length);
      for (let i = 0; i < g3.length; i++) act3[i] = Math.max(0, g3[i] - b3[i]) * 2 + Math.max(0, b3[i] - g3[i]);
      const g4 = down(g, 512, 16), b4 = IP.gaussian(g4, 32, 32, 2.5), act4 = new Float32Array(g4.length);
      for (let i = 0; i < g4.length; i++) act4[i] = Math.abs(g4[i] - b4[i]) + b4[i] * 0.15;
      U.feat[k] = [
        pix(floatToCanvas(s0, 512, 512), 512), pix(floatToCanvas(inF(ridge1, 2), 256, 256), 256), pix(floatToCanvas(inF(dog, 4), 128, 128), 128),
        pix(floatToCanvas(inF(act3, 8), 64, 64), 64), pix(floatToCanvas(inF(act4, 16), 32, 32), 32),
      ];
    }
    buildUnet();
  }

  function buildUnet() {
    const svg = $("#unetSvg"); svg.innerHTML = "";
    const isLesion = U.mode === "M4";
    const featKey = isLesion ? "m4o" : "orig";
    const target = U.targets[U.mode];
    const res = [512, 256, 128, 64, 32];
    const size = (L) => 74 - L * 10;
    const encPos = (L) => ({ x: 130 + L * 74, y: 30 + L * 84, s: size(L) });
    const decPos = (L) => { const e = encPos(L); return { x: 1000 - e.x - e.s, y: e.y, s: e.s }; };
    const g = () => { const el = document.createElementNS(NS, "g"); svg.appendChild(el); return el; };
    const lines = g(), blocks = g(), packets = g();
    const nodes = [];
    const addBlock = (pos, cls, href, title, sub, msg) => {
      const el = document.createElementNS(NS, "g"); el.setAttribute("class", "u-block " + cls);
      let html = "";
      for (let k = 4; k >= 1; k--) html += `<rect class="box" x="${pos.x + k * 4}" y="${pos.y - k * 4}" width="${pos.s}" height="${pos.s}" rx="4" opacity="${0.35 + (4 - k) * 0.12}"/>`;
      html += `<rect class="box" x="${pos.x}" y="${pos.y}" width="${pos.s}" height="${pos.s}" rx="4"/>`;
      html += `<image class="thumb" href="${href}" x="${pos.x + 2}" y="${pos.y + 2}" width="${pos.s - 4}" height="${pos.s - 4}" opacity="0.12" preserveAspectRatio="none" style="transition:opacity .5s"/>`;
      html += `<text x="${pos.x + pos.s / 2 + 8}" y="${pos.y + pos.s + 14}" text-anchor="middle">${title}</text>`;
      html += `<text class="dim" x="${pos.x + pos.s / 2 + 8}" y="${pos.y + pos.s + 26}" text-anchor="middle">${sub}</text>`;
      el.innerHTML = html;
      el.addEventListener("mousemove", (e) => showTip(msg, e));
      el.addEventListener("mouseleave", hideTip);
      blocks.appendChild(el);
      const node = { el, cx: pos.x + pos.s / 2, cy: pos.y + pos.s / 2, pos, msg };
      nodes.push(node);
      return node;
    };
    const n_in = addBlock({ x: 14, y: 30, s: 84 }, "", pix(U.inputs[U.mode], 512), "Ảnh vào", "", "AI nhận ảnh đáy mắt");
    n_in.el.querySelector(".thumb").setAttribute("opacity", 1);
    const enc = ENC.map(([t, s], L) => addBlock(encPos(L), "enc", U.feat[featKey][L], t, s,
      L === 0 ? "AI bắt đầu bằng việc nhận ra các đường nét nhỏ nhất" : `Ảnh được thu nhỏ còn 1/${2 ** L}: AI thấy ít chi tiết hơn nhưng hiểu bối cảnh rộng hơn`));
    const bot = addBlock(encPos(4), "bot", U.feat[featKey][4], "Hiểu tổng thể", "1/16 kích thước", `Ở mức nhỏ nhất, AI "hiểu" cả bức ảnh: đâu là ${WHAT[U.mode]}`);
    const dec = [3, 2, 1, 0].map((L, i) => addBlock(decPos(L), "dec", pix(target, res[L]), DEC[i][0], DEC[i][1],
      `AI phóng to dần và vẽ lại ${WHAT[U.mode]}, ghép thêm chi tiết từ bên trái`));
    const n_out = addBlock({ x: 1000 - 14 - 84, y: 30, s: 84 }, "", pix(target, 512), "Kết quả", WHAT[U.mode], `Bản đồ ${WHAT[U.mode]} hoàn chỉnh, cùng kích thước với ảnh gốc`);

    const path = (d, cls) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.setAttribute("class", cls); lines.appendChild(p); return p; };
    const chain = [n_in, ...enc, bot, ...dec, n_out];
    for (let i = 0; i < chain.length - 1; i++) path(`M${chain[i].cx},${chain[i].cy} L${chain[i + 1].cx},${chain[i + 1].cy}`, "u-arrow");
    const skips = [0, 1, 2, 3].map((L) => {
      const e = enc[L], d = dec[3 - L], y = e.pos.y + e.pos.s / 2;
      const p = path(`M${e.pos.x + e.pos.s + 18},${y} L${d.pos.x - 4},${y}`, "u-skip");
      let gate = null;
      if (isLesion) {
        const mx = (e.pos.x + e.pos.s + d.pos.x) / 2 + 8;
        gate = document.createElementNS(NS, "g");
        gate.innerHTML = `<rect class="u-gate" x="${mx - 11}" y="${y - 11}" width="22" height="22" rx="4" transform="rotate(45 ${mx} ${y})"/><text class="u-gate-t" x="${mx}" y="${y + 4}" text-anchor="middle">!</text>`;
        gate.addEventListener("mousemove", (ev) => showTip("Bộ lọc chú ý: bỏ qua nền võng mạc, chỉ giữ lại vùng nghi có tổn thương", ev));
        gate.addEventListener("mouseleave", hideTip);
        lines.appendChild(gate);
      }
      return { p, gate };
    });
    const lab = (x, y, t, a = "start") => { const el = document.createElementNS(NS, "text"); el.setAttribute("x", x); el.setAttribute("y", y); el.setAttribute("class", "u-label"); el.setAttribute("text-anchor", a); el.textContent = t; svg.appendChild(el); };
    lab(130, 16, "THU NHỎ · nắm bức tranh tổng thể");
    lab(870, 16, "PHÓNG TO · vẽ lại chi tiết", "end");
    lab(500, 120, "chi tiết được chuyển sang →", "middle");
    lab(500, 462, isLesion ? "◆ = bộ lọc chú ý: giúp AI tập trung vào vùng nghi ngờ" : "rê chuột lên từng khối để xem giải thích", "middle");

    U.run = async () => {
      const my = ++U.runId;
      packets.innerHTML = "";
      $$(".thumb", svg).forEach((t, i) => i > 0 && t.setAttribute("opacity", 0.12));
      skips.forEach((s) => s.p.classList.remove("flow"));
      const pk = document.createElementNS(NS, "circle"); pk.setAttribute("r", 7); pk.setAttribute("class", "u-packet"); packets.appendChild(pk);
      const status = $("#unetStatus");
      for (let i = 0; i < chain.length; i++) {
        if (my !== U.runId) { pk.remove(); return; }
        const nd = chain[i];
        nodes.forEach((n) => n.el.classList.toggle("active", n === nd));
        if (i > 0) {
          const a = chain[i - 1], t0 = performance.now(), dur = 520;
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
        status.textContent = nd.msg;
        await sleep(i === 0 ? 300 : 420);
      }
      pk.remove();
      if (my === U.runId) status.textContent = `Xong! Để ý ảnh bên phải sắc nét dần từ phác thảo đến kết quả cuối cùng.`;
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
     SOI TỪNG Ô (sliding window)
     ===================================================================== */
  const SW = { N: 320 };
  async function prepSW() {
    const [o, p] = await Promise.all([E.m4orig, E.m4pred].map(IP.loadImage));
    SW.o = o; SW.pred = IP.toImageData(p, SW.N, SW.N); SW.oData = IP.toImageData(o, SW.N, SW.N);
  }
  async function runSW() {
    if (SW.busy || !SW.o) return; SW.busy = true;
    const N = SW.N, ps = 80, stride = 40, sig = ps * 0.25;
    const Wt = new Float32Array(N * N), P = new Float32Array(N * N * 3);
    const win = new Float32Array(ps * ps);
    for (let y = 0; y < ps; y++) for (let x = 0; x < ps; x++) { const dx = x - ps / 2 + 0.5, dy = y - ps / 2 + 0.5; win[y * ps + x] = Math.exp(-(dx * dx + dy * dy) / (2 * sig * sig)); }
    const pos = []; for (let y = 0; y + ps <= N; y += stride) for (let x = 0; x + ps <= N; x += stride) pos.push([x, y]);
    const ci = $("#swImg").getContext("2d"), co = $("#swOut").getContext("2d"), idO = co.createImageData(N, N);
    let k = 0;
    for (const [px, py] of pos) {
      k++;
      for (let y = 0; y < ps; y++) for (let x = 0; x < ps; x++) {
        const p = (py + y) * N + px + x, w = win[y * ps + x];
        Wt[p] += w; P[p * 3] += w * SW.pred.data[p * 4]; P[p * 3 + 1] += w * SW.pred.data[p * 4 + 1]; P[p * 3 + 2] += w * SW.pred.data[p * 4 + 2];
      }
      ci.drawImage(SW.o, 0, 0, N, N);
      ci.fillStyle = "rgba(0,0,0,.45)"; ci.fillRect(0, 0, N, N);
      ci.drawImage(SW.o, px / N * SW.o.width, py / N * SW.o.height, ps / N * SW.o.width, ps / N * SW.o.height, px, py, ps, ps);
      ci.strokeStyle = "#28e6ff"; ci.lineWidth = 2; ci.strokeRect(px + 1, py + 1, ps - 2, ps - 2);
      const base = SW.oData.data;
      for (let p = 0; p < N * N; p++) {
        const wv = Wt[p], conf = Math.min(1, wv / 0.35);
        const pr = wv ? P[p * 3] / wv : 0, pg = wv ? P[p * 3 + 1] / wv : 0, pb = wv ? P[p * 3 + 2] / wv : 0;
        const les = Math.max(pr, pg, pb) > 40 ? conf : 0, dim = wv ? 0.55 : 0.25;
        idO.data[p * 4] = base[p * 4] * dim * (1 - les) + pr * les;
        idO.data[p * 4 + 1] = base[p * 4 + 1] * dim * (1 - les) + pg * les;
        idO.data[p * 4 + 2] = base[p * 4 + 2] * dim * (1 - les) + pb * les;
        idO.data[p * 4 + 3] = 255;
      }
      co.putImageData(idO, 0, 0);
      $("#swStat").textContent = `Đang soi ô ${k} / ${pos.length}`;
      await sleep(75);
    }
    ci.drawImage(SW.o, 0, 0, N, N);
    $("#swStat").textContent = `Đã soi ${pos.length} ô (các ô chồng lên nhau để không bỏ sót ở mép)`;
    SW.busy = false;
  }
  $("#swRun").addEventListener("click", runSW);
  onReveal($("#swImg"), async () => { await prepSW(); runSW(); });

  /* =====================================================================
     CHẤM ĐIỂM
     ===================================================================== */
  const CLS = {
    M5: { img: "assets/img/res/m5_input.jpg", labels: window.DR_LABELS, probs: window.DR_PROBS,
      note: "AI chọn đúng 1 mức (tổng các điểm = 100%). Ảnh này được chuyên gia xếp mức 0, và AI cũng chọn mức 0 với 99%." },
    M6: { img: "assets/img/res/m6_input.jpg", labels: Object.keys(window.ODIR_PROBS).map((k) => window.ODIR_NAMES[k]), probs: Object.values(window.ODIR_PROBS),
      note: "Mỗi bệnh được chấm riêng, nên một mắt có thể mang nhiều bệnh cùng lúc. Vượt vạch vàng (50%) được coi là có dấu hiệu. Ảnh này được chuyên gia chẩn đoán đục thủy tinh thể, và AI chấm 98%." },
  };
  let clsMode = "M5";
  function buildCls() {
    const C = CLS[clsMode];
    $("#clsImg").src = C.img;
    const top = C.probs.indexOf(Math.max(...C.probs));
    $("#clsBars").innerHTML = C.labels.map((l, i) => `<div class="pbar ${i === top ? "top" : ""} ${clsMode === "M6" ? "thr" : ""}"><span>${l}</span><div class="track"><div class="fill"></div></div><span class="v">—</span></div>`).join("");
    $("#clsNote").textContent = C.note;
  }
  async function runCls() {
    const C = CLS[clsMode];
    $$("#clsBars .fill").forEach((f) => (f.style.width = 0)); $$("#clsBars .v").forEach((v) => (v.textContent = "—"));
    $("#clsImg").classList.remove("scan"); void $("#clsImg").offsetWidth; $("#clsImg").classList.add("scan");
    await sleep(900);
    $$("#clsBars .pbar").forEach((row, i) => setTimeout(() => {
      $(".fill", row).style.width = Math.max(0.6, C.probs[i] * 100) + "%";
      $(".v", row).textContent = Math.round(C.probs[i] * 100) + "%";
    }, i * 90));
  }
  $$("#clsMode button").forEach((b) => b.addEventListener("click", () => {
    $$("#clsMode button").forEach((x) => x.classList.toggle("on", x === b));
    clsMode = b.dataset.m; buildCls(); runCls();
  }));
  $("#clsRun").addEventListener("click", runCls);
  buildCls();
  onReveal($("#clsBars"), runCls);
})();
