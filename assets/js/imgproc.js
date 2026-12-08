/* =========================================================================
   imgproc.js — các thuật toán tiền xử lý của src/preprocessing/ viết lại
   bằng JavaScript để chạy trực tiếp trên canvas.
   ========================================================================= */
(function () {
  const IP = {};

  /** Load a data-URI / url to an HTMLImageElement */
  IP.loadImage = (src) => new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });

  /** Image -> ImageData at size w×h */
  IP.toImageData = (img, w = 512, h = 512) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    return ctx.getImageData(0, 0, w, h);
  };

  /** Extract single channel (0=R,1=G,2=B) or luma (-1) as Float32Array */
  IP.channel = (id, ch) => {
    const { data, width, height } = id;
    const out = new Float32Array(width * height);
    for (let i = 0, p = 0; p < out.length; i += 4, p++) {
      out[p] = ch < 0 ? 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2] : data[i + ch];
    }
    return out;
  };

  /** Gray Float32 -> ImageData (optionally tinted) */
  IP.grayToImageData = (g, w, h, tint) => {
    const id = new ImageData(w, h);
    const d = id.data;
    for (let p = 0, i = 0; p < g.length; p++, i += 4) {
      const v = Math.max(0, Math.min(255, g[p]));
      if (tint) { d[i] = v * tint[0]; d[i + 1] = v * tint[1]; d[i + 2] = v * tint[2]; }
      else { d[i] = d[i + 1] = d[i + 2] = v; }
      d[i + 3] = 255;
    }
    return id;
  };

  /** 256-bin histogram of a Float32 gray image, restricted to mask (Uint8, optional) */
  IP.histogram = (g, mask) => {
    const h = new Float64Array(256);
    for (let p = 0; p < g.length; p++) {
      if (mask && !mask[p]) continue;
      const v = Math.max(0, Math.min(255, g[p] | 0));
      h[v]++;
    }
    return h;
  };

  /** Otsu threshold on histogram */
  IP.otsu = (hist) => {
    let total = 0, sum = 0;
    for (let i = 0; i < 256; i++) { total += hist[i]; sum += i * hist[i]; }
    let sumB = 0, wB = 0, best = 0, thr = 0;
    for (let t = 0; t < 256; t++) {
      wB += hist[t]; if (!wB) continue;
      const wF = total - wB; if (!wF) break;
      sumB += t * hist[t];
      const mB = sumB / wB, mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) { best = between; thr = t; }
    }
    return thr;
  };

  /** CLAHE — contrast limited adaptive histogram equalization (OpenCV-like) */
  IP.clahe = (g, w, h, clipLimit = 2.0, grid = 8, mask) => {
    const tw = w / grid, th = h / grid;
    const luts = [];
    for (let ty = 0; ty < grid; ty++) {
      for (let tx = 0; tx < grid; tx++) {
        const hist = new Float64Array(256);
        const x0 = Math.floor(tx * tw), x1 = Math.floor((tx + 1) * tw);
        const y0 = Math.floor(ty * th), y1 = Math.floor((ty + 1) * th);
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) hist[Math.max(0, Math.min(255, g[y * w + x] | 0))]++;
        const area = (x1 - x0) * (y1 - y0);
        if (clipLimit > 0) {
          const limit = Math.max(1, clipLimit * area / 256);
          let excess = 0;
          for (let i = 0; i < 256; i++) if (hist[i] > limit) { excess += hist[i] - limit; hist[i] = limit; }
          const add = excess / 256;
          for (let i = 0; i < 256; i++) hist[i] += add;
        }
        const lut = new Float32Array(256);
        let c = 0;
        for (let i = 0; i < 256; i++) { c += hist[i]; lut[i] = (c / area) * 255; }
        luts.push(lut);
      }
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const gy = y / th - 0.5;
      let ty0 = Math.floor(gy); const fy = gy - ty0;
      let ty1 = ty0 + 1; ty0 = Math.max(0, ty0); ty1 = Math.min(grid - 1, ty1);
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        if (mask && !mask[p]) { out[p] = 0; continue; }
        const gx = x / tw - 0.5;
        let tx0 = Math.floor(gx); const fx = gx - tx0;
        let tx1 = tx0 + 1; tx0 = Math.max(0, tx0); tx1 = Math.min(grid - 1, tx1);
        const v = Math.max(0, Math.min(255, g[p] | 0));
        const a = luts[ty0 * grid + tx0][v], b = luts[ty0 * grid + tx1][v];
        const c = luts[ty1 * grid + tx0][v], d = luts[ty1 * grid + tx1][v];
        out[p] = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
      }
    }
    return out;
  };

  /** Fast separable box blur (running sum) */
  function boxBlur(src, w, h, r) {
    const tmp = new Float32Array(w * h), out = new Float32Array(w * h);
    const k = 2 * r + 1;
    for (let y = 0; y < h; y++) {
      let acc = 0; const row = y * w;
      for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
      for (let x = 0; x < w; x++) {
        tmp[row + x] = acc / k;
        acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
      }
    }
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
      for (let y = 0; y < h; y++) {
        out[y * w + x] = acc / k;
        acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
      }
    }
    return out;
  }
  /** Gaussian blur ≈ 3 box passes (Wells' approximation) */
  IP.gaussian = (src, w, h, sigma) => {
    const n = 3;
    const wIdeal = Math.sqrt((12 * sigma * sigma / n) + 1);
    let wl = Math.floor(wIdeal); if (wl % 2 === 0) wl--;
    const wu = wl + 2;
    const m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4));
    let cur = src;
    for (let i = 0; i < n; i++) cur = boxBlur(cur, w, h, ((i < m ? wl : wu) - 1) / 2);
    return cur;
  };

  /** Ben Graham illumination equalization: 4·I − 4·Gσ(I) + 128, per channel */
  IP.benGraham = (id, sigma, mask) => {
    const { width: w, height: h } = id;
    const out = new ImageData(w, h);
    for (let ch = 0; ch < 3; ch++) {
      const c = IP.channel(id, ch);
      const b = IP.gaussian(c, w, h, sigma);
      for (let p = 0; p < c.length; p++) {
        out.data[p * 4 + ch] = mask && !mask[p] ? 0 : Math.max(0, Math.min(255, 4 * c[p] - 4 * b[p] + 128));
      }
    }
    for (let p = 0; p < w * h; p++) out.data[p * 4 + 3] = 255;
    return out;
  };

  /** Laplacian (cv2 ksize=1 kernel) → {map, variance} */
  IP.laplacian = (g, w, h, mask) => {
    const L = new Float32Array(w * h);
    let s = 0, s2 = 0, n = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const p = y * w + x;
      const v = g[p - 1] + g[p + 1] + g[p - w] + g[p + w] - 4 * g[p];
      L[p] = v;
      if (mask && !mask[p]) continue;
      s += v; s2 += v * v; n++;
    }
    const mean = s / n;
    return { map: L, variance: s2 / n - mean * mean };
  };

  /** Binary erosion with a square kernel of radius r (separable min filter) */
  IP.erode = (m, w, h, r) => {
    const tmp = new Uint8Array(w * h), out = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = 1;
      for (let k = -r; k <= r && v; k++) { const xx = x + k; if (xx < 0 || xx >= w || !m[y * w + xx]) v = 0; }
      tmp[y * w + x] = v;
    }
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) {
      let v = 1;
      for (let k = -r; k <= r && v; k++) { const yy = y + k; if (yy < 0 || yy >= h || !tmp[yy * w + x]) v = 0; }
      out[y * w + x] = v;
    }
    return out;
  };

  /** Mask from ImageData (any channel > thr) */
  IP.mask = (id, thr = 127) => {
    const m = new Uint8Array(id.width * id.height);
    for (let p = 0; p < m.length; p++) m[p] = id.data[p * 4] > thr || id.data[p * 4 + 1] > thr || id.data[p * 4 + 2] > thr ? 1 : 0;
    return m;
  };

  /** Draw a histogram on a canvas */
  IP.drawHist = (canvas, hist, color = "#28e6ff", markers = []) => {
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    let max = 0;
    for (let i = 1; i < 255; i++) max = Math.max(max, hist[i]);
    ctx.strokeStyle = "#1f2b45"; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { const y = (H - 14) * i / 4; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const bw = W / 256;
    ctx.fillStyle = color;
    for (let i = 0; i < 256; i++) {
      const v = Math.min(1, hist[i] / (max || 1));
      const bh = v * (H - 16);
      ctx.fillRect(i * bw, H - 14 - bh, Math.max(1, bw - 0.3), bh);
    }
    ctx.fillStyle = "#8b9ab8"; ctx.font = "10px Consolas, monospace";
    ctx.fillText("0", 0, H - 2); ctx.fillText("128", W / 2 - 9, H - 2); ctx.fillText("255", W - 20, H - 2);
    markers.forEach(([x, label, col]) => {
      ctx.strokeStyle = col || "#fbbf24"; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(x * bw, 0); ctx.lineTo(x * bw, H - 14); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = col || "#fbbf24"; ctx.fillText(label, Math.min(W - 70, x * bw + 4), 12);
    });
  };

  window.IP = IP;
})();
