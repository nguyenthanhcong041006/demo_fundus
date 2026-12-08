/* =========================================================================
   main.js — trang tổng quan FUNDUS AI
   ========================================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------------- tooltip ---------------- */
  const tip = $("#tooltip");
  window.showTip = (html, e) => {
    tip.innerHTML = html; tip.style.opacity = 1;
    tip.style.left = Math.min(window.innerWidth - tip.offsetWidth - 12, e.clientX + 14) + "px";
    tip.style.top = Math.min(window.innerHeight - tip.offsetHeight - 12, e.clientY + 14) + "px";
  };
  window.hideTip = () => { tip.style.opacity = 0; };

  /* ---------------- nav + reveal ---------------- */
  const navLinks = $$(".nav nav a");
  const sections = navLinks.map((a) => $(a.getAttribute("href")));
  window.addEventListener("scroll", () => {
    const h = document.documentElement;
    $("#navProgress").style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100 + "%";
    let cur = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < 140) cur = i; });
    navLinks.forEach((a, i) => a.classList.toggle("on", i === cur));
  }, { passive: true });
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }), { threshold: 0.12 });
  $$(".sec-head, .card, .pillar, .pipe-stage").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
  window.onReveal = (el, fn) => {
    const o = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { fn(); o.disconnect(); } }), { threshold: 0.25 });
    o.observe(el);
  };

  /* ---------------- hero ---------------- */
  $$("[data-count]").forEach((el) => {
    const target = +el.dataset.count; let v = 0;
    const t = setInterval(() => { v++; el.textContent = v; if (v >= target) clearInterval(t); }, 900 / target);
  });
  (function heroScan() {
    const reveal = $("#heroReveal"), line = $("#heroLine"), box = $("#heroScanner"), tags = $$(".hero-tag");
    const t0 = performance.now();
    function frame(now) {
      const p = ((now - t0) % 6000) / 6000;
      let x = Math.min(1, p / 0.55);
      x = x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
      reveal.style.clipPath = `inset(0 ${100 - x * 100}% 0 0)`;
      line.style.left = x * box.clientWidth + "px";
      line.style.opacity = p < 0.56 ? 0.9 : 0;
      reveal.style.opacity = p > 0.88 ? 1 - (p - 0.88) / 0.12 : 1;
      tags.forEach((t, i) => t.classList.toggle("show", p > 0.15 + i * 0.17 && p < 0.9));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* ---------------- flowmap ---------------- */
  (function flowmap() {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 1000 470");
    const ds = [["REFUGE2", "1.200 ảnh"], ["DRIVE", "40 ảnh"], ["RITE", "40 ảnh"], ["IDRiD", "81 ảnh"], ["APTOS", "3.662 ảnh"], ["ODIR-5K", "3.500 bệnh nhân"], ["Số đo từ ảnh", "gai thị, mạch máu…"]];
    const md = [["Gai thị & lõm gai", "M1"], ["Mạch máu", "M2"], ["Động / tĩnh mạch", "M3"], ["Tổn thương tiểu đường", "M4"], ["Mức độ bệnh tiểu đường", "M5"], ["Sàng lọc 8 nhóm bệnh", "M6"], ["Dự báo cận thị", "M7"]];
    const outs = [["Số đo", "kích thước, tỷ lệ, mật độ"], ["Cảnh báo bệnh", "tiểu đường, Glôcôm, huyết áp…"], ["Dự báo", "tốc độ tăng cận"]];
    const rowY = (i) => 40 + i * 60;
    const nodes = {}, edges = [];
    const mk = (id, x, y, w, t, s, col) => {
      const g = document.createElementNS(NS, "g"); g.classList.add("fm-node"); g.dataset.id = id;
      g.innerHTML = `<rect x="${x}" y="${y}" width="${w}" height="48" rx="12"></rect>
        <rect x="${x}" y="${y + 10}" width="3" height="28" rx="1.5" style="fill:${col};stroke:none"></rect>
        <text x="${x + 14}" y="${y + 21}">${t}</text><text class="sub" x="${x + 14}" y="${y + 38}">${s}</text>`;
      nodes[id] = { x, y, w, g };
      return g;
    };
    const head = (x, t) => { const e = document.createElementNS(NS, "text"); e.setAttribute("x", x); e.setAttribute("y", 22); e.classList.add("fm-col"); e.textContent = t; svg.appendChild(e); };
    head(20, "Học từ"); head(300, "AI chuyên trách"); head(600, "Cho ra"); head(830, "Kết quả cuối");
    const edgeLayer = document.createElementNS(NS, "g"); svg.appendChild(edgeLayer);
    const nodeLayer = document.createElementNS(NS, "g"); svg.appendChild(nodeLayer);
    ds.forEach((d, i) => nodeLayer.appendChild(mk("d" + i, 20, rowY(i), 190, d[0], d[1], "#64748b")));
    md.forEach((d, i) => nodeLayer.appendChild(mk("m" + i, 300, rowY(i), 220, d[0], d[1], "#28e6ff")));
    outs.forEach((d, i) => nodeLayer.appendChild(mk("o" + i, 600, rowY(i * 2 + 1) - 10, 190, d[0], d[1], "#7c5cff")));
    nodeLayer.appendChild(mk("r", 830, rowY(3), 150, "Báo cáo", "cho bác sĩ xem lại", "#f472b6"));
    const link = (a, b) => {
      const A = nodes[a], B = nodes[b];
      const x1 = A.x + A.w, y1 = A.y + 24, x2 = B.x, y2 = B.y + 24, mx = (x1 + x2) / 2;
      const d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
      const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); p.classList.add("fm-edge"); edgeLayer.appendChild(p);
      const dot = document.createElementNS(NS, "circle"); dot.setAttribute("r", 3); dot.classList.add("fm-dot");
      dot.setAttribute("cx", x1); dot.setAttribute("cy", y1);
      const am = document.createElementNS(NS, "animateMotion");
      am.setAttribute("dur", (2.2 + Math.random() * 1.6).toFixed(2) + "s"); am.setAttribute("repeatCount", "indefinite");
      am.setAttribute("path", d); am.setAttribute("begin", (Math.random() * 2).toFixed(2) + "s");
      dot.appendChild(am); edgeLayer.appendChild(dot);
      edges.push({ a, b, p, dot });
    };
    for (let i = 0; i < 7; i++) link("d" + i, "m" + i);
    [["m0", "o0"], ["m1", "o0"], ["m2", "o0"], ["m3", "o0"], ["m0", "o1"], ["m2", "o1"], ["m3", "o1"], ["m4", "o1"], ["m5", "o1"], ["m6", "o2"]].forEach(([a, b]) => link(a, b));
    ["o0", "o1", "o2"].forEach((o) => link(o, "r"));
    const connected = (id) => {
      const set = new Set([id]);
      const fwd = (n) => edges.forEach((e) => { if (e.a === n && !set.has(e.b)) { set.add(e.b); fwd(e.b); } });
      const back = (n) => edges.forEach((e) => { if (e.b === n && !set.has(e.a)) { set.add(e.a); back(e.a); } });
      fwd(id); back(id);
      return set;
    };
    Object.values(nodes).forEach((n) => {
      n.g.addEventListener("mouseenter", () => {
        const s = connected(n.g.dataset.id);
        Object.values(nodes).forEach((m) => { m.g.classList.toggle("dim", !s.has(m.g.dataset.id)); m.g.classList.toggle("hi", m === n); });
        edges.forEach((e) => { const on = s.has(e.a) && s.has(e.b); e.p.classList.toggle("hi", on); e.p.classList.toggle("dim", !on); e.dot.style.opacity = on ? 1 : 0.1; });
      });
      n.g.addEventListener("mouseleave", () => {
        Object.values(nodes).forEach((m) => m.g.classList.remove("dim", "hi"));
        edges.forEach((e) => { e.p.classList.remove("hi", "dim"); e.dot.style.opacity = 1; });
      });
      n.g.addEventListener("click", () => {
        const id = n.g.dataset.id;
        if (id[0] === "m" || id[0] === "d") { selectModule(+id.slice(1)); $("#modules").scrollIntoView(); }
      });
    });
    $("#flowmap").appendChild(svg);
  })();

  /* ---------------- PIPELINE (6 bước) ---------------- */
  const R = window.REPORT;
  const steps = window.PIPELINE_STEPS;
  const viewer = $("#viewer");
  const layers = Object.fromEntries($$(".layer", viewer).map((l) => [l.dataset.l, l]));
  const LEG = {
    vessels: ["#28e6ff", "Mạch máu"], od: ["#7c5cff", "Gai thị"], oc: ["#34d399", "Lõm gai"], fovea: ["#fbbf24", "Hoàng điểm"],
    av: ["#ef4444", "Động mạch (đỏ) · tĩnh mạch (xanh)"], m4pred: ["#facc15", "Xuất tiết (vàng) · xuất huyết (cam) · vi phình mạch (đỏ)"],
  };
  const STEP_LAYERS = [
    { L: [["original", 0], ["quality", 300]], label: "Ảnh chụp đáy mắt" },
    { L: [["fov", 0, true], ["green", 1200, true], ["clahe", 2400, true]], label: "Ảnh sau khi làm rõ" },
    { L: [["original", 0], ["vessels", 200, true], ["od", 1200], ["oc", 1600], ["fovea", 2100]], label: "Các cấu trúc AI tìm được" },
    { L: [["m4orig", 0], ["m4pred", 600, true]], label: "Ảnh khác: có tổn thương do tiểu đường" },
    { L: [["original", 0], ["od", 0], ["oc", 0], ["fovea", 300]], label: "Đo trên các vùng đã khoanh" },
    { L: [["annot", 0, true]], label: "Ảnh tổng hợp trong báo cáo" },
  ];
  const q = R.quality, a = R.anatomical_structures, d = R.disease_predictions;
  const m = (lbl, val, cls = "") => `<div class="metric ${cls}"><span>${lbl}</span><b>${val}</b></div>`;
  const EXTRA = {
    quality: `<div class="metric-grid">${m("Độ nét", "Hơi mờ", "bad")}${m("Độ sáng", "Tốt", "ok")}${m("Vùng võng mạc", "Đủ", "ok")}</div>
      <p class="note">Ảnh mẫu bị đánh giá <b>hơi mờ</b> (do đã qua xử lý lại), nên hệ thống gắn cờ <b>"cần chụp lại"</b>. Đây là cơ chế an toàn. Trang demo vẫn chạy tiếp để minh họa các bước sau.</p>`,
    enhance: `<p class="muted small">Ảnh chuyển sang tông xám xanh vì mạch máu nổi rõ nhất ở kênh màu xanh lá.</p>`,
    anat: `<div class="metric-grid">${m("Gai thị", "✓ Tìm thấy", "ok")}${m("Lõm gai", "✓ Tìm thấy", "ok")}${m("Hoàng điểm", "✓ Xác định", "ok")}</div>
      <button class="btn ghost sm" id="avToggle">⇄ Xem động mạch / tĩnh mạch</button>`,
    lesion: `<div class="metric-grid">${m("Xuất tiết cứng", "Tìm tốt", "ok")}${m("Xuất huyết", "Khá", "warn")}${m("Vi phình mạch", "Khó (rất nhỏ)", "warn")}</div>`,
    measure: `<div class="metric-grid">
        ${m("Tỷ lệ lõm gai / gai thị", a.optic_cup.vertical_cdr)}${m("Kích thước gai thị", a.optic_disc.area_mm2 + " mm²")}${m("Mật độ mạch máu", Math.round(a.blood_vessels.density_percent) + "%")}
      </div>
      <div class="metric-grid">
        ${m("Tiểu đường võng mạc", "Không thấy dấu hiệu", "ok")}${m("Glôcôm", "Ranh giới, nên theo dõi", "warn")}
        ${m("Tăng huyết áp", "Bình thường", "ok")}${m("Thoái hóa hoàng điểm", "Nguy cơ thấp", "ok")}
      </div>`,
    report: `<div class="metric-grid">${m("Ảnh đánh dấu", "✓")}${m("Báo cáo PDF", "✓")}${m("Bảng số đo", "✓")}</div><a href="#read">Xem phiếu kết quả ↓</a>`,
  };
  let cur = -1, timers = [], playing = false;
  const stepList = $("#pipeSteps");
  steps.forEach((s, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<b>${i + 1}</b>${s.title}`;
    li.addEventListener("click", () => { stopPlay(); setStep(i); });
    stepList.appendChild(li);
  });
  function setStep(i) {
    if (i === cur) return;
    cur = i;
    timers.forEach(clearTimeout); timers = [];
    const conf = STEP_LAYERS[i];
    const want = new Set(conf.L.map((x) => x[0]));
    Object.entries(layers).forEach(([k, el]) => { if (!want.has(k)) el.classList.remove("show"); });
    conf.L.forEach(([k, delay, wipe]) => {
      const el = layers[k];
      const already = el.classList.contains("show");
      timers.push(setTimeout(() => {
        if (wipe && !already) {
          el.style.transition = "none"; el.classList.add("wipe", "show");
          void el.offsetWidth; el.style.transition = ""; el.classList.remove("wipe");
        } else el.classList.add("show");
        if (k === "green") layers.fov.classList.remove("show");
        if (k === "clahe") layers.green.classList.remove("show");
      }, delay));
    });
    const sc = $("#viewerScan"); sc.classList.remove("go"); void sc.offsetWidth; sc.classList.add("go");
    $("#viewerLabel").textContent = conf.label;
    $("#viewerLegend").innerHTML = conf.L.filter(([k]) => LEG[k]).map(([k]) => `<span><i style="background:${LEG[k][0]}"></i>${LEG[k][1]}</span>`).join("");
    $$("li", stepList).forEach((li, j) => { li.classList.toggle("on", j === i); li.classList.toggle("done", j < i); });
    $("#pipeBar").style.width = ((i + 1) / steps.length) * 100 + "%";
    const s = steps[i];
    $("#pipeInfo").innerHTML = `<div class="step-n">BƯỚC ${i + 1} / ${steps.length}</div><h3>${s.title}</h3><p>${s.desc}</p>${EXTRA[s.key] || ""}`;
    $("#pipeInfo").animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 400 });
    const av = $("#avToggle");
    if (av) av.addEventListener("click", () => {
      const on = layers.av.classList.toggle("show");
      layers.vessels.classList.toggle("show", !on);
      $("#viewerLegend").innerHTML = [on ? "av" : "vessels", "od", "oc", "fovea"].map((k) => `<span><i style="background:${LEG[k][0]}"></i>${LEG[k][1]}</span>`).join("");
      av.textContent = on ? "⇄ Xem lại toàn bộ mạch máu" : "⇄ Xem động mạch / tĩnh mạch";
    });
  }
  async function play() {
    if (playing) { stopPlay(); return; }
    playing = true; $("#pipePlay").textContent = "❚❚ Tạm dừng";
    if (cur >= steps.length - 1) cur = -1;
    for (let i = cur + 1; i < steps.length && playing; i++) { setStep(i); await sleep(i === 0 ? 5000 : 4200); }
    stopPlay();
  }
  function stopPlay() { playing = false; $("#pipePlay").textContent = "▶ Chạy"; }
  $("#pipePlay").addEventListener("click", play);
  $("#pipePrev").addEventListener("click", () => { stopPlay(); setStep(Math.max(0, cur - 1)); });
  $("#pipeNext").addEventListener("click", () => { stopPlay(); setStep(Math.min(steps.length - 1, cur + 1)); });
  setStep(0);
  onReveal($("#viewer"), () => { if (!playing && cur === 0) { cur = -1; play(); } });

  /* ---------------- LÀM RÕ ẢNH (trước / sau) ---------------- */
  const LAB = {};
  const labCanvas = $("#labCanvas"), lctx = labCanvas.getContext("2d");
  const W = 512, H = 512;
  let labOp = "clahe", split = 0.5, before = null, after = null;
  const DESC = {
    clahe: "Tăng độ tương phản theo từng vùng nhỏ của ảnh, để cả những mạch máu li ti cũng hiện rõ.",
    ben: "Bù lại chỗ tối ở rìa ảnh và chỗ lóa ở giữa, giúp các tổn thương nhỏ nổi bật. Dùng trước khi tìm tổn thương.",
    lap: "Hệ thống đo độ nét bằng cách tìm các đường viền trong ảnh: ảnh nét có nhiều viền rõ (bên phải). Thử kéo thanh <b>làm mờ</b> để xem ảnh mờ bị loại ra sao.",
  };
  function drawSplit() {
    if (!after) return;
    lctx.putImageData(after, 0, 0);
    if (before) lctx.putImageData(before, 0, 0, 0, 0, Math.round(split * W), H);
  }
  async function initLab() {
    const E = window.EMBED;
    const [o, f] = await Promise.all([IP.loadImage(E.original), IP.loadImage(E.fov)]);
    LAB.orig = IP.toImageData(o);
    LAB.fov = IP.mask(IP.toImageData(f));
    LAB.G = IP.channel(LAB.orig, 1);
    renderLab();
  }
  function renderLab() {
    if (!LAB.orig) return;
    $("#labDesc").innerHTML = DESC[labOp];
    if (labOp === "clahe") {
      $("#labParams").innerHTML = "";
      before = LAB.orig;
      after = IP.grayToImageData(IP.clahe(LAB.G, W, H, 2, 8, LAB.fov), W, H);
    } else if (labOp === "ben") {
      $("#labParams").innerHTML = "";
      before = LAB.orig; after = IP.benGraham(LAB.orig, 10, LAB.fov);
    } else {
      if (!$("#pBlur")) {
        $("#labParams").innerHTML = `<label class="slider">Làm mờ ảnh <input id="pBlur" type="range" min="0" max="4" step="0.25" value="0"></label><div id="sharpOut"></div>`;
        $("#pBlur").addEventListener("input", renderLab);
      }
      const s = +$("#pBlur").value;
      const g = s > 0 ? IP.gaussian(LAB.G, W, H, s) : LAB.G;
      const { map, variance } = IP.laplacian(g, W, H, LAB.fov);
      const vis = new Float32Array(W * H);
      for (let p = 0; p < vis.length; p++) vis[p] = LAB.fov[p] ? Math.min(255, Math.abs(map[p]) * 12) : 0;
      before = IP.grayToImageData(g, W, H); after = IP.grayToImageData(vis, W, H, [0.4, 1, 1]);
      const [cls, lbl] = variance < 40 ? ["bad", "Quá mờ → yêu cầu chụp lại"] : variance < 80 ? ["warn", "Hơi mờ → vẫn phân tích, kèm cảnh báo"] : ["ok", "Đủ nét"];
      $("#sharpOut").innerHTML = `<span class="status-pill ${cls}">${lbl}</span>`;
    }
    drawSplit();
  }
  $$("#labTabs button").forEach((b) => b.addEventListener("click", () => {
    $$("#labTabs button").forEach((x) => x.classList.toggle("on", x === b));
    labOp = b.dataset.op; $("#labParams").innerHTML = ""; renderLab();
  }));
  (function dragSplit() {
    const wrap = $(".lab-canvas-wrap"); let drag = false;
    const move = (e) => {
      if (!drag) return;
      const r = wrap.getBoundingClientRect();
      split = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      $("#labCompare").style.left = split * 100 + "%"; drawSplit();
    };
    wrap.addEventListener("pointerdown", (e) => { drag = true; move(e); });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", () => (drag = false));
  })();
  onReveal(labCanvas, async () => {
    await initLab();
    // gentle intro sweep so viewers see it's draggable
    for (let t = 0; t <= 1; t += 0.025) { split = 0.5 + 0.3 * Math.sin(t * Math.PI * 2); $("#labCompare").style.left = split * 100 + "%"; drawSplit(); await sleep(25); }
    split = 0.5; $("#labCompare").style.left = "50%"; drawSplit();
  });

  /* ---------------- MODULES ---------------- */
  const MODS = window.MODULES;
  const modTabs = $("#modTabs");
  MODS.forEach((mo, i) => {
    const b = document.createElement("button");
    b.innerHTML = `<i>${mo.icon}</i>${mo.name}`;
    b.addEventListener("click", () => selectModule(i));
    modTabs.appendChild(b);
  });
  function selectModule(i) {
    const mo = MODS[i];
    $$("button", modTabs).forEach((b, j) => b.classList.toggle("on", i === j));
    const left = mo.images
      ? `<div><div class="cmp" id="cmp">
          <img src="${mo.images.orig}" alt=""><img src="${mo.images.pred}" alt="Kết quả AI">
          <div class="cmp-top" style="position:absolute;inset:0"><img src="${mo.images.orig}" alt=""><img class="cmp-gt" src="${mo.images.gt}" alt="Nhãn chuyên gia"></div>
          <div class="bar"></div><span class="tagL">AI</span><span class="tagR">Ảnh gốc</span>
        </div>
        <div class="cmp-tools"><label class="toggle"><input type="checkbox" id="gtTog"> So với nhãn do chuyên gia vẽ</label></div></div>`
      : `<figure class="panel-fig" style="margin:0"><img src="${mo.side}" alt="" class="zoom"><figcaption>${mo.sideCap}</figcaption></figure>`;
    $("#modBody").innerHTML = `${left}
      <div class="mod-info">
        <div class="mod-icon">${mo.icon}</div>
        <h3>${mo.name}</h3>
        <p class="mod-what">${mo.what}</p>
        <div class="mod-facts">
          <div><span>Học từ</span><b>${mo.learned}</b></div>
          <div><span>Kết quả</span><b>${mo.result}</b></div>
        </div>
      </div>
      <figure class="mod-extra panel-fig"><img src="${mo.extra}" alt="" class="zoom"><figcaption>${mo.extraCap} · bấm để phóng to</figcaption></figure>`;
    $("#modBody").style.animation = "none"; void $("#modBody").offsetWidth; $("#modBody").style.animation = "";
    const cmp = $("#cmp");
    if (cmp) {
      let drag = false;
      const set = (x) => {
        const r = cmp.getBoundingClientRect(); const p = Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100));
        $(".cmp-top", cmp).style.clipPath = `inset(0 0 0 ${p}%)`; $(".bar", cmp).style.left = p + "%";
      };
      cmp.addEventListener("pointerdown", (e) => { drag = true; cmp.setPointerCapture(e.pointerId); set(e.clientX); });
      cmp.addEventListener("pointermove", (e) => drag && set(e.clientX));
      cmp.addEventListener("pointerup", () => (drag = false));
      $("#gtTog").addEventListener("change", (e) => { cmp.classList.toggle("gt", e.target.checked); $(".tagR", cmp).textContent = e.target.checked ? "Chuyên gia" : "Ảnh gốc"; });
      let t = 0; const iv = setInterval(() => { t += 0.04; const r = cmp.getBoundingClientRect(); set(r.left + r.width * (0.5 + 0.35 * Math.sin(t * Math.PI))); if (t >= 2) { clearInterval(iv); set(r.left + r.width / 2); } }, 30);
    }
    $$("#modBody img.zoom").forEach((im) => im.addEventListener("click", () => lightbox(im.src)));
  }
  window.selectModule = selectModule;
  selectModule(0);

  function lightbox(src) {
    const dlg = document.createElement("div"); dlg.className = "lightbox"; dlg.innerHTML = `<img src="${src}" alt="">`;
    dlg.addEventListener("click", () => dlg.remove()); document.body.appendChild(dlg);
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $$(".lightbox").forEach((l) => l.remove()); });

  /* ---------------- Glôcôm ---------------- */
  (function cdr() {
    const svg = $("#cdrSvg");
    function draw() {
      const c = +$("#cdrCup").value, ov = +$("#cdrOval").value;
      const dh = 100, dw = dh * ov, ch = dh * c, cw = Math.min(dw * 0.95, dw * c * 1.04);
      svg.innerHTML = `
        <defs><radialGradient id="dg" cx="45%" cy="45%"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>
        <radialGradient id="bg2"><stop offset="0" stop-color="#9a3412"/><stop offset="1" stop-color="#431407"/></radialGradient></defs>
        <rect width="260" height="260" rx="16" fill="url(#bg2)"/>
        <ellipse cx="130" cy="130" rx="${dw}" ry="${dh}" fill="url(#dg)" stroke="#7c5cff" stroke-width="3"/>
        <ellipse cx="134" cy="128" rx="${cw}" ry="${ch}" fill="#fffbeb" stroke="#34d399" stroke-width="3"/>
        <path d="M26 ${130 - dh}V${130 + dh}M20 ${130 - dh}h12M20 ${130 + dh}h12" stroke="#a78bfa" stroke-width="2"/>
        <path d="M236 ${128 - ch}V${128 + ch}M230 ${128 - ch}h12M230 ${128 + ch}h12" stroke="#34d399" stroke-width="2"/>
        <text x="8" y="16" fill="#c4b5fd" font-size="11">gai thị</text><text x="200" y="16" fill="#6ee7b7" font-size="11">lõm gai</text>`;
      $("#cdrV").textContent = c.toFixed(2);
      const [cls, txt] = c < 0.5 ? ["ok", "✓ Bình thường"] : c < 0.65 ? ["warn", "⚠ Ranh giới — nên theo dõi"] : ["bad", "⛔ Nguy cơ cao — cần khám chuyên khoa"];
      $("#cdrRisk").innerHTML = `<span class="status-pill ${cls}">${txt}</span>`;
      $("#cdrMark").style.left = `calc(${c * 100}% - 2px)`;
    }
    $("#cdrCup").addEventListener("input", draw); draw();
  })();

  /* ---------------- Phiếu kết quả ---------------- */
  (function resultCard() {
    const row = (icon, k, v, cls) => `<div class="rc-row"><span class="rc-ic ${cls}">${icon}</span><span class="rc-k">${k}</span><span class="rc-v">${v}</span></div>`;
    $("#resultCard").innerHTML = `
      <div class="rc-head"><img src="assets/img/pipe/annotated.png" alt=""><div><b>Ảnh mẫu</b><span>Ảnh chụp đáy mắt từ bộ dữ liệu DRIVE</span>
        <span class="status-pill warn" style="margin-top:8px">⚠ Ảnh hơi mờ — khuyến nghị chụp lại</span></div></div>
      ${row("◎", "Gai thị & lõm gai", `Tỷ lệ ${a.optic_cup.vertical_cdr} — ranh giới`, "warn")}
      ${row("≋", "Mạch máu", `Mật độ ${Math.round(a.blood_vessels.density_percent)}% diện tích võng mạc`, "ok")}
      ${row("✶", "Tổn thương tiểu đường", "Không phát hiện", "ok")}
      ${row("▤", "Bệnh võng mạc tiểu đường", "Mức 0 — không có dấu hiệu", "ok")}
      ${row("♥", "Tăng huyết áp", "Trong giới hạn bình thường", "ok")}
      ${row("◉", "Thoái hóa hoàng điểm", "Nguy cơ thấp", "ok")}
      <p class="muted small" style="margin:12px 0 0">Vì ảnh không đạt chuẩn chất lượng, kết luận cuối của hệ thống là <b>"cần chụp lại ảnh"</b>, không đưa ra chẩn đoán.</p>`;
  })();

  /* ---------------- Độ chính xác ---------------- */
  (function headChart() {
    const el = $("#headChart");
    el.innerHTML = window.HEADLINE.map((h) => `<div class="hrow" data-tip="<b>${h.label}</b>: ${h.v.toFixed(2)}<br>${h.tip}">
        <div class="lbl">${h.label}</div><div class="track"><div class="fill" data-w="${h.v * 100}"></div></div><div class="v">${h.v.toFixed(2)}</div></div>`).join("") +
      `<div class="hgrid"><span></span><div class="ticks"><span>0</span><span>0.25</span><span>0.5</span><span>0.75</span><span>1</span></div><span></span></div>`;
    $$(".hrow", el).forEach((r) => { r.addEventListener("mousemove", (e) => showTip(r.dataset.tip, e)); r.addEventListener("mouseleave", hideTip); });
    onReveal(el, () => $$(".fill", el).forEach((f, i) => setTimeout(() => (f.style.width = f.dataset.w + "%"), i * 70)));
  })();
})();
