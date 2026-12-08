/* =========================================================================
   main.js — điều khiển trang demo FUNDUS AI
   ========================================================================= */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const fmt = (v, d = 3) => (typeof v === "number" ? v.toFixed(d) : v);

  /* ---------------- tooltip ---------------- */
  const tip = $("#tooltip");
  window.showTip = (html, e) => {
    tip.innerHTML = html; tip.style.opacity = 1;
    const x = Math.min(window.innerWidth - tip.offsetWidth - 12, e.clientX + 14);
    const y = Math.min(window.innerHeight - tip.offsetHeight - 12, e.clientY + 14);
    tip.style.left = x + "px"; tip.style.top = y + "px";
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
    if (en.isIntersecting) { en.target.classList.add("in"); en.target.dispatchEvent(new Event("reveal")); io.unobserve(en.target); }
  }), { threshold: 0.15 });
  $$(".sec-head, .card, .flowmap, .phase, .gallery figure, .pipe-stage, .lab").forEach((el) => { el.classList.add("reveal"); io.observe(el); });
  window.onReveal = (el, fn) => {
    const o = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { fn(); o.disconnect(); } }), { threshold: 0.25 });
    o.observe(el);
  };

  /* ---------------- hero ---------------- */
  $$("[data-count]").forEach((el) => {
    const target = +el.dataset.count; let v = 0;
    const t = setInterval(() => { v++; el.textContent = v; if (v >= target) clearInterval(t); }, 1100 / target);
  });
  (function heroScan() {
    const reveal = $("#heroReveal"), line = $("#heroLine"), box = $("#heroScanner");
    const tags = $$(".hero-tag");
    let t0 = performance.now();
    function frame(now) {
      const T = 6000, p = ((now - t0) % T) / T;
      // 0→0.55 sweep in, hold, 0.85→1 fade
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
    const ds = [
      ["REFUGE2", "1.200 ảnh · OD/Cup"], ["DRIVE", "40 ảnh · mạch máu"], ["RITE", "40 ảnh · A/V"],
      ["IDRiD", "81 ảnh · 2048px"], ["APTOS 2019", "3.662 ảnh"], ["ODIR-5K", "3.500 bệnh nhân"], ["Biomarkers", "từ M1·M2·M3 + PPA, FTD"],
    ];
    const md = [
      ["M1 · U-Net", "Đĩa thị & Lõm gai"], ["M2 · U-Net", "Mạch máu"], ["M3 · U-Net 3 lớp", "Động / Tĩnh mạch"],
      ["M4 · Attention U-Net", "MA · HE · EX · SE"], ["M5 · EfficientNet-B0", "DR 5 cấp ICDR"], ["M6 · DenseNet-121", "8 bệnh đa nhãn"], ["M7 · Gaussian Process", "Δ-SE cận thị"],
    ];
    const outs = [["Chỉ số định lượng", "vCDR · mật độ mạch · A/V"], ["Sàng lọc bệnh", "DR · Glôcôm · THA · AMD"], ["Tiên lượng cận thị", "D/năm + CI 95%"]];
    const rowY = (i) => 40 + i * 60;
    const nodes = {};
    const mk = (id, x, y, w, t, s, col) => {
      const g = document.createElementNS(NS, "g"); g.classList.add("fm-node"); g.dataset.id = id;
      g.innerHTML = `<rect x="${x}" y="${y}" width="${w}" height="48" rx="12"></rect>
        <rect x="${x}" y="${y + 10}" width="3" height="28" rx="1.5" style="fill:${col};stroke:none"></rect>
        <text x="${x + 14}" y="${y + 21}">${t}</text><text class="sub" x="${x + 14}" y="${y + 38}">${s}</text>`;
      nodes[id] = { x, y, w, g };
      return g;
    };
    const edges = [];
    const head = (x, t) => { const e = document.createElementNS(NS, "text"); e.setAttribute("x", x); e.setAttribute("y", 22); e.classList.add("fm-col"); e.textContent = t; svg.appendChild(e); };
    head(20, "Bộ dữ liệu"); head(300, "Phân hệ AI"); head(600, "Đầu ra"); head(830, "Báo cáo");
    const edgeLayer = document.createElementNS(NS, "g"); svg.appendChild(edgeLayer);
    const nodeLayer = document.createElementNS(NS, "g"); svg.appendChild(nodeLayer);
    ds.forEach((d, i) => nodeLayer.appendChild(mk("d" + i, 20, rowY(i), 190, d[0], d[1], "#64748b")));
    md.forEach((d, i) => nodeLayer.appendChild(mk("m" + i, 300, rowY(i), 220, d[0], d[1], "#28e6ff")));
    outs.forEach((d, i) => nodeLayer.appendChild(mk("o" + i, 600, rowY(i * 2 + 1) - 10, 190, d[0], d[1], "#7c5cff")));
    nodeLayer.appendChild(mk("r", 830, rowY(3), 150, "Clinical Report", "JSON · CSV · PDF", "#f472b6"));
    const link = (a, b) => {
      const A = nodes[a], B = nodes[b];
      const x1 = A.x + A.w, y1 = A.y + 24, x2 = B.x, y2 = B.y + 24, mx = (x1 + x2) / 2;
      const p = document.createElementNS(NS, "path");
      p.setAttribute("d", `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
      p.classList.add("fm-edge"); edgeLayer.appendChild(p);
      const dot = document.createElementNS(NS, "circle"); dot.setAttribute("r", 3); dot.classList.add("fm-dot");
      dot.setAttribute("cx", x1); dot.setAttribute("cy", y1);
      const am = document.createElementNS(NS, "animateMotion");
      am.setAttribute("dur", (2.2 + Math.random() * 1.6).toFixed(2) + "s"); am.setAttribute("repeatCount", "indefinite");
      am.setAttribute("path", p.getAttribute("d")); am.setAttribute("begin", (Math.random() * 2).toFixed(2) + "s");
      dot.appendChild(am); edgeLayer.appendChild(dot);
      edges.push({ a, b, p, dot });
    };
    for (let i = 0; i < 7; i++) link("d" + i, "m" + i);
    [["m0", "o0"], ["m1", "o0"], ["m2", "o0"], ["m3", "o0"], ["m0", "o1"], ["m2", "o1"], ["m3", "o1"], ["m4", "o1"], ["m5", "o1"], ["m6", "o2"], ["m5", "o2"]]
      .forEach(([a, b]) => link(a, b));
    ["o0", "o1", "o2"].forEach((o) => link(o, "r"));
    // highlight connected subgraph on hover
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

  /* ---------------- PIPELINE ---------------- */
  const R = window.REPORT;
  const steps = window.PIPELINE_STEPS;
  const viewer = $("#viewer");
  const layers = Object.fromEntries($$(".layer", viewer).map((l) => [l.dataset.l, l]));
  const LEG = {
    vessels: ["#28e6ff", "Mạch máu (M2)"], od: ["#7c5cff", "Đĩa thị (M1)"], oc: ["#34d399", "Lõm gai (M1)"],
    fovea: ["#fbbf24", "Hoàng điểm"], av: ["#ef4444", "Động mạch · xanh dương = tĩnh mạch (M3)"],
    m4pred: ["#facc15", "EX vàng · HE cam · MA đỏ · SE xanh (M4)"],
  };
  // each step: list of [layer, delay]
  const STEP_LAYERS = [
    { L: [["original", 0]], label: "Ảnh gốc · 512×512 RGB" },
    { L: [["original", 0], ["quality", 300]], label: "Đánh giá chất lượng" },
    { L: [["fov", 0, true]], label: "fov_mask.png" },
    { L: [["green", 0, true], ["clahe", 1300, true]], label: "Green → CLAHE (enhanced_green.png)" },
    { L: [["original", 0], ["vessels", 200, true], ["od", 1200], ["oc", 1600], ["fovea", 2100]], label: "Phân đoạn giải phẫu" },
    { L: [["m4orig", 0], ["m4pred", 600, true]], label: "IDRiD_55 · Ben Graham 2048px" },
    { L: [["original", 0], ["od", 0], ["oc", 0], ["fovea", 300]], label: "Đo đạc trên mask" },
    { L: [["original", 0], ["vessels", 0], ["od", 0], ["oc", 0]], label: "Sàng lọc" },
    { L: [["annot", 0, true]], label: "annotated.png" },
    { L: [["annot", 0]], label: "report.json" },
  ];
  let cur = -1, timers = [], playing = false;
  const stepList = $("#pipeSteps");
  steps.forEach((s, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<b>${String(s.n).padStart(2, "0")}</b>${s.title}`;
    li.addEventListener("click", () => { stopPlay(); setStep(i); });
    stepList.appendChild(li);
  });

  function infoHTML(i) {
    const s = steps[i];
    const q = R.quality, a = R.anatomical_structures, d = R.disease_predictions;
    let extra = "";
    const m = (lbl, val, cls = "") => `<div class="metric ${cls}"><span>${lbl}</span><b>${val}</b></div>`;
    if (s.key === "load") extra = `<div class="metric-grid">${m("Nguồn", "DRIVE 01_test")}${m("Kích thước", "512×512")}${m("Kênh", "RGB × 3")}</div>`;
    if (s.key === "quality") extra = `
      <div class="metric-grid">
        ${m("Blur (Var. Laplacian)", q.blur_score, "bad")}${m("Độ sáng TB", q.mean_brightness, "ok")}
        ${m("Tương phản σ", q.contrast_std, "warn")}${m("Tỷ lệ phủ FOV", q.fov_coverage_ratio, "ok")}
      </div>
      <div class="gauge" title="blur / 80"><i style="width:${Math.min(100, q.blur_score / 80 * 100)}%;background:var(--red)"></i></div>
      <p class="muted small" style="margin-top:6px">Blur ${q.blur_score} &lt; 40 (½ ngưỡng 80) → <b>${q.warnings.join(" · ")}</b></p>
      <span class="status-pill bad">⚠ ${q.status} → ${R.screening_status}</span>
      <p class="note">Ảnh mẫu là bản render lại từ panel đánh giá nên bị mất nét. Pipeline vẫn chạy để minh họa, nhưng gắn cờ <code>ungradable_repeat_image</code> — hệ thống không đưa ra kết luận giả.</p>`;
    if (s.key === "fov") extra = `<div class="metric-grid">${m("FOV coverage", (q.fov_coverage_ratio * 100).toFixed(1) + "%")}${m("Thuật toán", "Otsu + CLOSE")}</div>`;
    if (s.key === "anat") extra = `
      <div class="metric-grid">${m("Đĩa thị", a.optic_disc.detected ? "✓ phát hiện" : "—", "ok")}${m("Lõm gai", a.optic_cup.detected ? "✓ phát hiện" : "—", "ok")}
      ${m("Fovea (x, y)", `${a.fovea.x}, ${a.fovea.y}`)}${m("Vi phạm Cup⊄Disc", String(a.optic_cup.anatomical_violation))}</div>
      <button class="btn ghost sm" id="avToggle">⇄ Chuyển sang lớp Động/Tĩnh mạch (M3)</button>`;
    if (s.key === "lesion") extra = `<div class="metric-grid">${m("01_test: tổn thương", R.lesions.length + " vùng", "ok")}${m("IDRiD_55 Dice EX", "0.838")}${m("IDRiD_55 Dice HE", "0.545")}${m("IDRiD_55 Dice MA", "0.468")}</div>`;
    if (s.key === "measure") extra = `
      <div class="metric-grid">
        ${m("vCDR", a.optic_cup.vertical_cdr)}${m("hCDR", a.optic_cup.horizontal_cdr)}${m("Area ratio", a.optic_cup.cup_disc_area_ratio)}
        ${m("Diện tích đĩa", a.optic_disc.area_mm2 + " mm²")}${m("VDD / HDD", a.optic_disc.vertical_diameter_mm + " / " + a.optic_disc.horizontal_diameter_mm + " mm")}
        ${m("Mật độ mạch", a.blood_vessels.density_percent + "%")}${m("Chiều dài mạch", a.blood_vessels.total_length_px + " px")}
        ${m("Độ rộng mạch TB", a.blood_vessels.estimated_mean_width_px + " px")}${m("Đĩa → Fovea", a.fovea.disc_fovea_distance_px + " px")}
      </div>`;
    if (s.key === "screen") {
      const row = (n, lv, sc, cls) => `<div class="metric ${cls}"><span>${n}</span><b style="font-size:16px">${lv}</b><div class="gauge"><i style="width:${sc * 100}%;background:${cls === "ok" ? "var(--green)" : "var(--amber)"}"></i></div></div>`;
      extra = `<div class="metric-grid">
        ${row("Võng mạc ĐTĐ", "Cấp " + d.diabetic_retinopathy.grade + " · " + d.diabetic_retinopathy.grade_label, d.diabetic_retinopathy.confidence, "ok")}
        ${row("Glôcôm (vCDR " + d.glaucoma.vertical_cdr + ")", d.glaucoma.risk_level + " · " + d.glaucoma.risk_score, d.glaucoma.risk_score, "warn")}
        ${row("Tăng huyết áp", d.hypertensive_retinopathy.risk_level, d.hypertensive_retinopathy.risk_score, "ok")}
        ${row("AMD", d.amd.risk_level, d.amd.risk_score, "ok")}
      </div><p class="muted small">Thanh = risk score / confidence. Vì ảnh ungradable, trạng thái tổng là <code>${R.screening_status}</code>.</p>`;
    }
    if (s.key === "viz") extra = `<div class="metric-grid">${m("report_panel.png", "6 khung")}${m("annotated.png", "đa tầng")}${m("masks/", "7 file")}</div>`;
    if (s.key === "report") extra = `<pre class="formula">{ "image_id": "${R.image_id}",
  "quality": { "status": "${q.status}", "blur_score": ${q.blur_score} },
  "optic_cup": { "vertical_cdr": ${a.optic_cup.vertical_cdr} },
  "glaucoma": { "risk_level": "${d.glaucoma.risk_level}" },
  "screening_status": "${R.screening_status}" … }</pre><a href="#report">Xem report.json đầy đủ ↓</a>`;
    return `<div class="step-n">BƯỚC ${String(s.n).padStart(2, "0")} / 10</div><h3>${s.title}</h3><div class="en">${s.en}</div>
      <p>${s.desc}</p><ul>${s.bullets.map((b) => `<li>${b}</li>`).join("")}</ul>${extra}<div class="code-path">📄 <code>${s.code}</code></div>`;
  }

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
          el.style.transition = "none"; el.classList.add("wipe"); el.classList.add("show");
          void el.offsetWidth; el.style.transition = ""; el.classList.remove("wipe");
        } else el.classList.add("show");
        if (k === "clahe") layers.green.classList.remove("show");
      }, delay));
    });
    const sc = $("#viewerScan"); sc.classList.remove("go"); void sc.offsetWidth; sc.classList.add("go");
    $("#viewerLabel").textContent = conf.label;
    $("#viewerLegend").innerHTML = conf.L.filter(([k]) => LEG[k]).map(([k]) => `<span><i style="background:${LEG[k][0]}"></i>${LEG[k][1]}</span>`).join("");
    $$("li", stepList).forEach((li, j) => { li.classList.toggle("on", j === i); li.classList.toggle("done", j < i); });
    $("#pipeBar").style.width = ((i + 1) / steps.length) * 100 + "%";
    $("#pipeInfo").innerHTML = infoHTML(i);
    $("#pipeInfo").animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 400 });
    const av = $("#avToggle");
    if (av) av.addEventListener("click", () => {
      const on = layers.av.classList.toggle("show");
      layers.vessels.classList.toggle("show", !on);
      $("#viewerLegend").innerHTML = [on ? "av" : "vessels", "od", "oc", "fovea"].map((k) => `<span><i style="background:${LEG[k][0]}"></i>${LEG[k][1]}</span>`).join("");
      av.textContent = on ? "⇄ Quay lại lớp mạch máu nhị phân (M2)" : "⇄ Chuyển sang lớp Động/Tĩnh mạch (M3)";
    });
  }
  async function play() {
    if (playing) { stopPlay(); return; }
    playing = true; $("#pipePlay").textContent = "❚❚ Tạm dừng";
    if (cur >= steps.length - 1) cur = -1;
    for (let i = cur + 1; i < steps.length && playing; i++) {
      setStep(i);
      await sleep(i === 1 ? 5200 : 3600);
    }
    stopPlay();
  }
  function stopPlay() { playing = false; $("#pipePlay").textContent = "▶ Chạy pipeline"; }
  $("#pipePlay").addEventListener("click", play);
  $("#pipePrev").addEventListener("click", () => { stopPlay(); setStep(Math.max(0, cur - 1)); });
  $("#pipeNext").addEventListener("click", () => { stopPlay(); setStep(Math.min(steps.length - 1, cur + 1)); });
  setStep(0);
  onReveal($("#viewer"), () => { if (!playing && cur === 0) play(); });

  /* ---------------- LAB ---------------- */
  const LAB = {};
  const labCanvas = $("#labCanvas"), lctx = labCanvas.getContext("2d");
  const W = 512, H = 512;
  let labOp = "rgb", split = 0.5, before = null, after = null;
  const OPS = {
    rgb: { t: "Ảnh RGB gốc", d: "Ảnh màu đáy mắt sau khi chuẩn hóa 512×512. Đĩa thị là vùng sáng bên trái, hoàng điểm là vùng tối ở giữa.", f: "I(x, y) = [R, G, B] ∈ [0, 255]³" },
    channels: { t: "Tách kênh màu", d: "Kênh đỏ gần như bão hòa, kênh xanh dương tối và nhiễu. Kênh <b>xanh lá</b> cho tương phản mạch máu tốt nhất vì hemoglobin hấp thụ mạnh ánh sáng xanh lá — đó là lý do pipeline dùng kênh G.", f: "G(x, y) = I(x, y)[1]" },
    clahe: { t: "CLAHE trên kênh Green", d: "Ảnh được chia thành lưới ô; mỗi ô cân bằng histogram riêng nhưng bị <b>cắt</b> ở clipLimit để không khuếch đại nhiễu, rồi nội suy song tuyến giữa các ô để không lộ đường biên. Kéo thanh chia trên ảnh để so sánh với kênh G gốc.", f: "h'(i) = min(h(i), clip) + excess/256\nLUT(i) = 255 · CDF(h')(i) / N_tile\nout = bilinear(LUT₄ ô lân cận)" },
    ben: { t: "Ben Graham equalization", d: "Trừ đi nền chiếu sáng (ảnh làm mờ Gauss) để khử hiện tượng tối rìa (vignetting) và tăng tương phản chi tiết tần số cao. M4 dùng bước này trước khi cắt patch 2048px.", f: "I_norm = clip( 4·I − 4·Gσ(I) + 128 , 0, 255 )" },
    fov: { t: "Tách FOV bằng Otsu", d: "Otsu tìm ngưỡng t tối đa hóa phương sai giữa hai lớp (nền đen / võng mạc). Pipeline thật còn đóng hình thái học và giữ contour lớn nhất.", f: "t* = argmax_t  ω₀(t)·ω₁(t)·[μ₀(t) − μ₁(t)]²" },
    lap: { t: "Laplacian — đo độ nét", d: "Toán tử Laplacian phản ứng mạnh ở biên. Ảnh nét → nhiều biên → phương sai lớn. Tăng độ mờ để thấy điểm số tụt dưới ngưỡng và ảnh bị đánh dấu <i>ungradable</i>.", f: "∇²I = I(x−1,y) + I(x+1,y) + I(x,y−1) + I(x,y+1) − 4·I(x,y)\nblur_score = Var(∇²I)   (< 40 ungradable · < 80 cảnh báo)" },
  };

  function drawSplit() {
    if (!after) return;
    lctx.putImageData(after, 0, 0);
    if (before) lctx.putImageData(before, 0, 0, 0, 0, Math.round(split * W), H);
  }
  function setCompare(on) { $("#labCompare").classList.toggle("on", on); $("#labCompare").style.left = split * 100 + "%"; }

  async function initLab() {
    const E = window.EMBED;
    const [o, f] = await Promise.all([IP.loadImage(E.original), IP.loadImage(E.fov)]);
    LAB.orig = IP.toImageData(o);
    LAB.fov = IP.mask(IP.toImageData(f));
    LAB.R = IP.channel(LAB.orig, 0); LAB.G = IP.channel(LAB.orig, 1); LAB.B = IP.channel(LAB.orig, 2);
    LAB.Y = IP.channel(LAB.orig, -1);
    renderLab();
  }
  function std(a, m) { let s = 0, s2 = 0, n = 0; for (let p = 0; p < a.length; p++) if (m[p]) { s += a[p]; s2 += a[p] * a[p]; n++; } const mu = s / n; return Math.sqrt(s2 / n - mu * mu); }

  function params(html) { $("#labParams").innerHTML = html; $$("#labParams input, #labParams select").forEach((el) => el.addEventListener("input", () => { syncOut(); renderLab(true); })); syncOut(); }
  function syncOut() { $$("#labParams label").forEach((l) => { const i = $("input", l), o = $("output", l); if (i && o) o.textContent = i.value; }); }
  const P = (id) => +($("#" + id) || {}).value;

  function renderLab(fromParam) {
    if (!LAB.orig) return;
    const op = OPS[labOp];
    if (!fromParam) {
      $("#labTitle").textContent = op.t; $("#labDesc").innerHTML = op.d; $("#labFormula").textContent = op.f;
      ({
        rgb: () => params(""),
        channels: () => params(`<label class="slider">Kênh hiển thị <select id="pCh"><option value="1">Green (G)</option><option value="0">Red (R)</option><option value="2">Blue (B)</option></select></label>`),
        clahe: () => params(`<label class="slider">clipLimit <output></output><input id="pClip" type="range" min="0.5" max="8" step="0.5" value="2"></label>
                             <label class="slider">tileGridSize <output></output><input id="pGrid" type="range" min="2" max="16" step="1" value="8"></label>`),
        ben: () => params(`<label class="slider">σ Gaussian (px ở 512²) <output></output><input id="pSig" type="range" min="2" max="40" step="1" value="10"></label>`),
        fov: () => params(`<label class="slider">Ngưỡng t <output></output><input id="pThr" type="range" min="1" max="120" step="1" value="${IP.otsu(IP.histogram(LAB.Y))}"></label>`),
        lap: () => params(`<label class="slider">Làm mờ thêm σ <output></output><input id="pBlur" type="range" min="0" max="4" step="0.25" value="0"></label>`),
      })[labOp]();
    }
    let hist, stat = "", markers = [], histColor = "#28e6ff";
    before = null; split = split || 0.5;
    if (labOp === "rgb") {
      after = LAB.orig; hist = IP.histogram(LAB.Y, LAB.fov); setCompare(false);
      stat = "μ = " + (LAB.Y.reduce((a, v, p) => a + (LAB.fov[p] ? v : 0), 0) / LAB.fov.reduce((a, v) => a + v, 0)).toFixed(1);
    } else if (labOp === "channels") {
      const ch = P("pCh"); const arr = [LAB.R, LAB.G, LAB.B][ch];
      after = IP.grayToImageData(arr, W, H); hist = IP.histogram(arr, LAB.fov); setCompare(false);
      histColor = ["#f87171", "#34d399", "#60a5fa"][ch];
      stat = `σ R=${std(LAB.R, LAB.fov).toFixed(1)} · G=${std(LAB.G, LAB.fov).toFixed(1)} · B=${std(LAB.B, LAB.fov).toFixed(1)}`;
    } else if (labOp === "clahe") {
      const out = IP.clahe(LAB.G, W, H, P("pClip"), P("pGrid"), LAB.fov);
      before = IP.grayToImageData(LAB.G, W, H); after = IP.grayToImageData(out, W, H);
      hist = IP.histogram(out, LAB.fov); setCompare(true);
      stat = `σ: ${std(LAB.G, LAB.fov).toFixed(1)} → ${std(out, LAB.fov).toFixed(1)}`;
    } else if (labOp === "ben") {
      const out = IP.benGraham(LAB.orig, P("pSig"), LAB.fov);
      before = LAB.orig; after = out; setCompare(true);
      const g = IP.channel(out, 1); hist = IP.histogram(g, LAB.fov); stat = "kênh G sau xử lý";
    } else if (labOp === "fov") {
      const t = P("pThr"); const id = new ImageData(W, H); let n = 0;
      for (let p = 0; p < W * H; p++) {
        const on = LAB.Y[p] > t; n += on;
        const i = p * 4;
        id.data[i] = on ? LAB.orig.data[i] * 0.35 + 30 : 80; id.data[i + 1] = on ? LAB.orig.data[i + 1] * 0.35 + 160 : 10;
        id.data[i + 2] = on ? LAB.orig.data[i + 2] * 0.35 + 170 : 30; id.data[i + 3] = 255;
      }
      after = id; setCompare(false);
      hist = IP.histogram(LAB.Y); const otsu = IP.otsu(hist);
      markers = [[otsu, "Otsu = " + otsu, "#fbbf24"], [t, "t = " + t, "#f472b6"]];
      stat = `FOV phủ ${(n / (W * H) * 100).toFixed(1)}%`;
    } else if (labOp === "lap") {
      const s = P("pBlur");
      const g = s > 0 ? IP.gaussian(LAB.G, W, H, s) : LAB.G;
      const { map, variance } = IP.laplacian(g, W, H, LAB.fov);
      const vis = new Float32Array(W * H);
      for (let p = 0; p < vis.length; p++) vis[p] = LAB.fov[p] ? Math.min(255, Math.abs(map[p]) * 12) : 0;
      before = IP.grayToImageData(g, W, H); after = IP.grayToImageData(vis, W, H, [0.4, 1, 1]); setCompare(true);
      const h = new Float64Array(256); for (let p = 0; p < map.length; p++) if (LAB.fov[p]) h[Math.max(0, Math.min(255, Math.round(map[p] * 4 + 128)))]++;
      hist = h; histColor = "#7c5cff";
      const cls = variance < 40 ? "bad" : variance < 80 ? "warn" : "ok";
      const lbl = variance < 40 ? "ungradable" : variance < 80 ? "cảnh báo mờ" : "gradable";
      stat = `Var(∇²G) = ${variance.toFixed(1)}`;
      $("#labParams").querySelector(".status-pill")?.remove();
      $("#labParams").insertAdjacentHTML("beforeend", `<span class="status-pill ${cls}">${lbl} · ${variance.toFixed(1)}</span><p class="muted small" style="margin:0">Pipeline Python đo trên ảnh xám: 39.12 → ungradable. Giá trị JS tính trên kênh G nên lệch đôi chút.</p>`);
    }
    drawSplit();
    IP.drawHist($("#labHist"), hist, histColor, markers);
    $("#labStat").textContent = stat;
  }
  $$("#labTabs button").forEach((b) => b.addEventListener("click", () => {
    $$("#labTabs button").forEach((x) => x.classList.toggle("on", x === b));
    labOp = b.dataset.op; renderLab();
  }));
  (function dragSplit() {
    const wrap = $(".lab-canvas-wrap"); let drag = false;
    const move = (e) => {
      if (!drag || !$("#labCompare").classList.contains("on")) return;
      const r = wrap.getBoundingClientRect(); const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      split = Math.max(0, Math.min(1, x / r.width)); $("#labCompare").style.left = split * 100 + "%"; drawSplit();
    };
    wrap.addEventListener("pointerdown", (e) => { drag = true; move(e); });
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", () => (drag = false));
  })();
  onReveal($("#lab"), initLab);

  /* ---------------- MODULES ---------------- */
  const MODS = window.MODULES;
  const modTabs = $("#modTabs");
  MODS.forEach((m, i) => {
    const b = document.createElement("button");
    b.innerHTML = `<b>${m.id}</b>${m.name}`;
    b.addEventListener("click", () => selectModule(i));
    modTabs.appendChild(b);
  });
  function selectModule(i) {
    const m = MODS[i];
    $$("button", modTabs).forEach((b, j) => b.classList.toggle("on", i === j));
    let left;
    if (m.images) {
      left = `<div><div class="cmp" id="cmp">
          <img src="${m.images.orig}" alt=""><img src="${m.images.pred}" alt="Dự đoán ${m.id}">
          <div class="cmp-top" style="position:absolute;inset:0"><img src="${m.images.orig}" alt=""><img class="cmp-gt" src="${m.images.gt}" alt="Ground truth"></div>
          <div class="bar"></div><span class="tagL">Dự đoán ${m.id}</span><span class="tagR">Ảnh gốc</span>
        </div>
        <div class="cmp-tools"><label class="toggle"><input type="checkbox" id="gtTog"> Hiện Ground truth bên phải</label><span>· Kéo để so sánh</span></div></div>`;
    } else {
      const img = { M5: "assets/img/res/m5_bench.jpg", M6: "assets/img/res/m6_bench1.jpg", M7: "assets/img/res/m7_radar.jpg" }[m.id];
      const cap = { M5: "Benchmark APTOS — mẫu cấp 0, p = 0.990", M6: "ODIR-5K — mẫu bình thường (N = 84.9%)", M7: "Hồ sơ radar 14 biomarker chuẩn hóa" }[m.id];
      left = `<figure class="panel-fig" style="margin:0"><img src="${img}" alt="" style="cursor:zoom-in"><figcaption>${cap}</figcaption></figure>`;
    }
    $("#modBody").innerHTML = `${left}
      <div class="mod-info">
        <h3>${m.id} · ${m.name}</h3><div class="en">${m.en}</div>
        <dl class="kvs"><dt>Bộ dữ liệu</dt><dd>${m.dataset}</dd><dt>Kiến trúc</dt><dd>${m.arch}</dd><dt>Hàm mất mát</dt><dd>${m.loss}</dd></dl>
        <div class="hp-grid">${Object.entries(m.hp).map(([k, v]) => `<div><span>${k}</span>${v}</div>`).join("")}</div>
        <div class="mod-metrics">${m.metrics.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join("")}</div>
        <p class="note">${m.post}</p>
        <div class="ckpt">💾 <code>${m.ckpt}</code></div>
      </div>
      <figure class="mod-extra panel-fig"><img src="${m.extra}" alt="" style="cursor:zoom-in"><figcaption>${m.extraCap}</figcaption></figure>`;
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
      $("#gtTog").addEventListener("change", (e) => { cmp.classList.toggle("gt", e.target.checked); $(".tagR", cmp).textContent = e.target.checked ? "Ground truth" : "Ảnh gốc"; });
      // intro sweep
      let t = 0; const iv = setInterval(() => { t += 0.04; const r = cmp.getBoundingClientRect(); set(r.left + r.width * (0.5 + 0.35 * Math.sin(t * Math.PI))); if (t >= 2) { clearInterval(iv); set(r.left + r.width / 2); } }, 30);
    }
    $$("#modBody img[style*=zoom-in]").forEach((im) => im.addEventListener("click", () => lightbox(im.src)));
  }
  window.selectModule = selectModule;
  selectModule(0);

  /* ---------------- lightbox ---------------- */
  function lightbox(src) {
    const d = document.createElement("div"); d.className = "lightbox"; d.innerHTML = `<img src="${src}" alt="">`;
    d.addEventListener("click", () => d.remove()); document.body.appendChild(d);
  }
  $$(".gallery figure, .panel-fig").forEach((f) => { const im = $("img", f); if (im && !f.closest("#modBody")) f.addEventListener("click", () => lightbox(im.src)); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $$(".lightbox").forEach((l) => l.remove()); });

  /* ---------------- vCDR calculator ---------------- */
  (function cdr() {
    const svg = $("#cdrSvg");
    function draw() {
      const c = +$("#cdrCup").value, ov = +$("#cdrOval").value;
      const dh = 100, dw = dh * ov; // disc half-height/width
      const ch = dh * c, cw = Math.min(dw * 0.95, dw * c * 1.04);
      svg.innerHTML = `
        <defs><radialGradient id="dg" cx="45%" cy="45%"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#f59e0b"/></radialGradient>
        <radialGradient id="bg2"><stop offset="0" stop-color="#9a3412"/><stop offset="1" stop-color="#431407"/></radialGradient></defs>
        <rect width="260" height="260" rx="16" fill="url(#bg2)"/>
        <ellipse cx="130" cy="130" rx="${dw}" ry="${dh}" fill="url(#dg)" stroke="#7c5cff" stroke-width="3"/>
        <ellipse cx="134" cy="128" rx="${cw}" ry="${ch}" fill="#fffbeb" stroke="#34d399" stroke-width="3"/>
        <path d="M26 ${130 - dh}V${130 + dh}" stroke="#7c5cff" stroke-width="2"/><path d="M20 ${130 - dh}h12M20 ${130 + dh}h12" stroke="#7c5cff" stroke-width="2"/>
        <path d="M236 ${128 - ch}V${128 + ch}" stroke="#34d399" stroke-width="2"/><path d="M230 ${128 - ch}h12M230 ${128 + ch}h12" stroke="#34d399" stroke-width="2"/>
        <text x="8" y="16" fill="#c4b5fd" font-size="11" font-family="Consolas">H_disc</text><text x="200" y="16" fill="#6ee7b7" font-size="11" font-family="Consolas">H_cup</text>`;
      $("#cdrV").textContent = c.toFixed(2); $("#cdrO").textContent = ov.toFixed(2);
      const [cls, txt] = c < 0.5 ? ["ok", "✓ Nguy cơ thấp (bình thường)"] : c < 0.65 ? ["warn", "⚠ Nghi ngờ (suspicious) — theo dõi"] : ["bad", "⛔ Nguy cơ cao (glaucomatous)"];
      $("#cdrRisk").innerHTML = `<span class="status-pill ${cls}">${txt}</span>` + (ov < 0.8 ? ` <span class="status-pill warn">Đĩa nghiêng (ovality &lt; 0.80)</span>` : "");
      $("#cdrMark").style.left = `calc(${c * 100}% - 2px)`;
    }
    $("#cdrCup").addEventListener("input", draw); $("#cdrOval").addEventListener("input", draw); draw();
  })();

  /* ---------------- exclusion mask ---------------- */
  (function excl() {
    const cv = $("#exclCanvas"), ctx = cv.getContext("2d");
    let D = null;
    async function init() {
      const E = window.EMBED;
      const [o, f, v, d] = await Promise.all([E.original, E.fov, E.vessels, E.od].map(IP.loadImage));
      D = { orig: IP.toImageData(o), fov: IP.mask(IP.toImageData(f)), ves: IP.mask(IP.toImageData(v)), od: IP.mask(IP.toImageData(d)) };
      D.fovE = IP.erode(D.fov, 512, 512, 7);
      draw();
    }
    function draw() {
      if (!D) return;
      const on = Object.fromEntries($$("#exclToggles input").map((i) => [i.dataset.k, i.checked]));
      const id = new ImageData(512, 512); let valid = 0;
      for (let p = 0; p < 512 * 512; p++) {
        const i = p * 4;
        let ok = on.fov ? D.fovE[p] : 1;
        let why = ok ? 0 : 1;
        if (ok && on.ves && D.ves[p]) { ok = 0; why = 2; }
        if (ok && on.od && D.od[p]) { ok = 0; why = 3; }
        valid += ok;
        const r = D.orig.data[i], g = D.orig.data[i + 1], b = D.orig.data[i + 2];
        if (ok) { id.data[i] = r * 0.55; id.data[i + 1] = g * 0.55 + 70; id.data[i + 2] = b * 0.55 + 40; }
        else if (why === 2) { id.data[i] = 230; id.data[i + 1] = 60; id.data[i + 2] = 80; }
        else if (why === 3) { id.data[i] = 150; id.data[i + 1] = 90; id.data[i + 2] = 255; }
        else { const fovRim = D.fov[p]; id.data[i] = fovRim ? 200 : 10; id.data[i + 1] = fovRim ? 120 : 10; id.data[i + 2] = fovRim ? 20 : 16; }
        id.data[i + 3] = 255;
      }
      ctx.putImageData(id, 0, 0);
      $("#exclStat").innerHTML = `Vùng hợp lệ (xanh): <b>${(valid / 2621.44).toFixed(1)}%</b> ảnh · đỏ = mạch máu · tím = đĩa thị · cam = viền FOV bị co 7px`;
    }
    $$("#exclToggles input").forEach((i) => i.addEventListener("change", draw));
    onReveal(cv, init);
  })();

  /* ---------------- biomarkers ---------------- */
  $("#bioGrid").innerHTML = window.BIOMARKERS.map(([k, v], i) => `<div><i>${String(i + 1).padStart(2, "0")}</i>${v}<code>${k}</code></div>`).join("");

  /* ---------------- charts ---------------- */
  function hbar(el, rows, max, opts = {}) {
    const ticks = opts.ticks || [0, max / 4, max / 2, (3 * max) / 4, max];
    el.innerHTML = rows.map((r) => `<div class="hrow ${r.best ? "best" : ""}" data-tip="${r.tip || ""}">
        <div class="lbl">${r.pre ? `<small>${r.pre}</small>` : ""}${r.label}</div>
        <div class="track"><div class="fill" data-w="${(r.v / max) * 100}"></div></div>
        <div class="v">${r.text || fmt(r.v)}</div></div>`).join("") +
      `<div class="hgrid"><span></span><div class="ticks">${ticks.map((t) => `<span>${opts.tf ? opts.tf(t) : t}</span>`).join("")}</div><span></span></div>`;
    $$(".hrow", el).forEach((r) => {
      r.addEventListener("mousemove", (e) => r.dataset.tip && showTip(r.dataset.tip, e));
      r.addEventListener("mouseleave", hideTip);
    });
    onReveal(el, () => $$(".fill", el).forEach((f, i) => setTimeout(() => (f.style.width = f.dataset.w + "%"), i * 60)));
  }
  hbar($("#headChart"), window.HEADLINE.map((h) => ({ pre: h.m, label: h.label, v: h.v, tip: `<b>${h.m} · ${h.label}</b> = ${h.v}<br>${h.src}` })), 1);
  $("#headTable").innerHTML = `<table><thead><tr><th>Phân hệ</th><th>Chỉ số</th><th>Giá trị</th><th>Nguồn</th></tr></thead><tbody>${window.HEADLINE.map((h) => `<tr><td>${h.m}</td><td>${h.label}</td><td>${h.v}</td><td>${h.src}</td></tr>`).join("")}</tbody></table>`;
  hbar($("#regChart"), window.REGRESSORS.map((r) => ({ label: r.name, v: r.mae, best: r.best, text: r.mae.toFixed(3), tip: `<b>${r.name}</b><br>MAE ${r.mae} · RMSE ${r.rmse} · R² ${r.r2}` })), 0.2, { tf: (t) => t.toFixed(2) });
  $("#regBody").innerHTML = window.REGRESSORS.map((r) => `<tr class="${r.best ? "best" : ""}"><td>${r.name}</td><td>${r.mae}</td><td>${r.rmse}</td><td>${r.r2}</td><td>${r.acc}%</td></tr>`).join("");
  hbar($("#batchChart"), [["M1 · OD/Cup", 4], ["M2 · Vessels", 2], ["M3 · A/V", 2], ["M4 · Lesions", 2], ["M5 · DR grading", 12], ["M6 · ODIR", 8]]
    .map(([l, v]) => ({ label: l, v, text: v + "", tip: `<b>${l}</b>: batch ${v}` })), 12, { ticks: [0, 3, 6, 9, 12] });
  $$("[data-table]").forEach((b) => b.addEventListener("click", () => {
    const t = $("#" + b.dataset.table); t.classList.toggle("hidden"); b.textContent = t.classList.contains("hidden") ? (b.dataset.table === "m4Table" ? "Bảng" : "Xem dạng bảng") : "Ẩn bảng";
  }));

  // M4 strip plot
  (function m4strip() {
    const data = window.M4_RESULTS;
    const keys = [["ma_dice", "MA · vi phình mạch"], ["he_dice", "HE · xuất huyết"], ["ex_dice", "EX · xuất tiết cứng"], ["se_dice", "SE · đốm bông"], ["mean_dice", "Trung bình 4 lớp"]];
    const Wd = 620, rowH = 54, L = 150, Rr = 20, Hh = keys.length * rowH + 30;
    const x = (v) => L + v * (Wd - L - Rr);
    let s = `<svg viewBox="0 0 ${Wd} ${Hh}">`;
    [0, 0.25, 0.5, 0.75, 1].forEach((t) => { s += `<line class="grid" x1="${x(t)}" x2="${x(t)}" y1="6" y2="${Hh - 22}"/><text class="ax" x="${x(t)}" y="${Hh - 6}" text-anchor="middle">${t}</text>`; });
    keys.forEach(([k, lbl], r) => {
      const y = 14 + r * rowH;
      const mean = data.reduce((a, d) => a + d[k], 0) / data.length;
      s += `<text x="0" y="${y + 20}">${lbl}</text>`;
      s += `<rect class="mean m4bar" x="${L}" y="${y + 8}" height="16" width="0" data-w="${x(mean) - L}" rx="0"/><text x="${x(mean) + 6}" y="${y + 21}" style="font-family:Consolas;font-size:11px">${mean.toFixed(3)}</text>`;
      data.forEach((d, j) => {
        const jit = ((j * 37) % 17) / 17 - 0.5;
        s += `<circle class="dot" cx="${x(d[k])}" cy="${y + 38 + jit * 12}" r="4.5" data-tip="<b>${d.image_id}</b><br>${lbl}: ${d[k].toFixed(3)}"/>`;
      });
    });
    s += "</svg>";
    $("#m4Chart").innerHTML = s;
    $$("#m4Chart .dot").forEach((c) => { c.addEventListener("mousemove", (e) => showTip(c.dataset.tip, e)); c.addEventListener("mouseleave", hideTip); });
    onReveal($("#m4Chart"), () => $$("#m4Chart .m4bar").forEach((b) => b.animate([{ width: 0 }, { width: b.dataset.w + "px" }], { duration: 1000, fill: "forwards", easing: "cubic-bezier(.3,.8,.3,1)" })));
    $("#m4Table").innerHTML = `<table><thead><tr><th>Ảnh</th><th>MA</th><th>HE</th><th>EX</th><th>SE</th><th>Mean</th></tr></thead><tbody>${data.map((d) => `<tr><td>${d.image_id}</td><td>${d.ma_dice}</td><td>${d.he_dice}</td><td>${d.ex_dice}</td><td>${d.se_dice}</td><td>${d.mean_dice}</td></tr>`).join("")}</tbody></table>`;
  })();

  /* ---------------- training terminal (mô phỏng) ---------------- */
  (function term() {
    const t = $("#term"); let run = 0, stopFlag = false, resumeEpoch = 0, running = false;
    const out = (html) => { t.insertAdjacentHTML("beforeend", html + "\n"); t.scrollTop = t.scrollHeight; };
    const phases = $$(".phase");
    const lit = (i) => phases.forEach((p, j) => p.classList.toggle("lit", j === i));
    async function go() {
      if (running) return; running = true; stopFlag = false;
      $("#termRun").disabled = true; $("#termStop").disabled = false;
      if (!resumeEpoch) {
        t.innerHTML = "";
        out(`<span class="m"># (mô phỏng giao diện — số liệu minh họa)</span>`);
        out(`<span class="c">C:\\eyes&gt;</span> train.bat --tasks M1`); lit(1); await sleep(500);
        out(`[preflight] python OK · torch OK · <span class="g">CUDA: RTX 4060 Laptop 8GB</span>`); await sleep(350);
        out(`[preflight] manifests/optic_disc_cup/refuge2_train.csv  400/400 ảnh+mask <span class="g">OK</span>`); await sleep(350);
        out(`[preflight] disk free 212 GB <span class="g">OK</span>`); await sleep(300);
        out(`[run] runs/20261127_201500/  · M1 batch 4 @ 512px`); lit(2); await sleep(400);
      } else {
        out(`<span class="c">C:\\eyes&gt;</span> train.bat`); await sleep(300);
        out(`<span class="y">[resume]</span> run dở: 20261127_201500 · M1 INTERRUPTED → nạp best_od_oc_model_last.pth`); await sleep(400);
        out(`<span class="y">[resume]</span> tiếp tục từ epoch ${resumeEpoch + 1}/25 (optimizer, scheduler, RNG, early-stop counter khôi phục)`); lit(2); await sleep(400);
      }
      let best = 0.70 + resumeEpoch * 0.012;
      for (let e = resumeEpoch + 1; e <= 25; e++) {
        if (stopFlag) {
          out(`<span class="r">^C KeyboardInterrupt</span>`);
          out(`<span class="y">[state]</span> M1 → INTERRUPTED · đã lưu epoch ${e - 1} vào _last.pth (tmp + rename)`);
          out(`<span class="m">Chạy lại train.bat để tự tiếp tục.</span>`);
          resumeEpoch = e - 1; running = false; $("#termRun").disabled = false; $("#termRun").textContent = "▶ Chạy lại (resume)"; $("#termStop").disabled = true; lit(-1);
          return;
        }
        const dice = Math.min(0.905, 0.62 + 0.3 * (1 - Math.exp(-e / 6)) + (Math.random() - 0.5) * 0.01);
        const loss = (0.62 * Math.exp(-e / 7) + 0.11 + Math.random() * 0.01).toFixed(4);
        const nb = dice > best; if (nb) best = dice;
        out(`[M1] epoch ${String(e).padStart(2)}/25 │ loss ${loss} │ val dice ${dice.toFixed(4)} │ 41s │ ETA ${((25 - e) * 41 / 60).toFixed(0)}m │ VRAM 6.1GB 97% 71°C${nb ? ' <span class="g">★ best</span>' : ""}`);
        await sleep(e > 8 && e < 22 ? 110 : 330);
      }
      out(`<span class="g">[done]</span> M1 DONE · best val dice ${best.toFixed(4)} → runs/20261127_201500/checkpoints/`); lit(3); await sleep(600);
      out(`<span class="m">Xem SUMMARY.md rồi duyệt:</span>`);
      out(`<span class="c">C:\\eyes&gt;</span> train.bat --approve 20261127_201500 --tasks M1`); lit(4); await sleep(500);
      out(`[approve] backup → runs/…/approved_backup/ · copy → checkpoints/optic_disc_cup/best_od_oc_model.pth <span class="g">✓</span>`);
      resumeEpoch = 0; running = false; $("#termRun").disabled = false; $("#termRun").textContent = "▶ Chạy train.bat"; $("#termStop").disabled = true;
    }
    $("#termRun").addEventListener("click", go);
    $("#termStop").addEventListener("click", () => (stopFlag = true));
    t.innerHTML = `<span class="m">Bấm "Chạy train.bat", rồi thử bấm Ctrl+C giữa chừng để xem cơ chế resume.</span>`;
  })();

  /* ---------------- report JSON ---------------- */
  (function json() {
    const txt = JSON.stringify(window.REPORT, null, 2)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+\.?\d*(?:e[+-]?\d+)?)/g, (m, s, colon, b, n) =>
        s ? (colon ? `<span class="k">${s}</span>${colon}` : `<span class="s">${s}</span>`) : b ? `<span class="b">${b}</span>` : `<span class="n">${n}</span>`);
    const lines = txt.split("\n");
    const el = $("#jsonView");
    onReveal(el, async () => { for (let i = 0; i < lines.length; i += 3) { el.innerHTML = lines.slice(0, i + 3).join("\n"); await sleep(18); } });
  })();
})();
