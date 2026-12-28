/* Scroll-driven photoreal cheesecake.
   Each flavor is a turntable frame sequence (assets/cakes/<key>/f000.webp ...).
   Scrolling spins the cake one turn per flavor and cross-fades into the next flavor
   at the same angle, so the cake appears to transform as it rotates. */
(function () {
  const track = document.querySelector(".stage-track");
  const wrap = document.querySelector(".cake-wrap");
  if (!track || !wrap) return;

  const panels = [...document.querySelectorAll(".panel")];
  const props = [...document.querySelectorAll(".prop")];
  const hint = document.querySelector(".scroll-hint");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Panel 0 is the hero; panels 1..5 are these flavors in order.
  // `frames` is how many turntable frames exist; 1 = still photo only (f000).
  const FRAMES = window.CAKE_FRAMES || {};
  const FLAVORS = ["guava", "banana", "mint", "smore", "apple"].map((key) => ({ key, frames: FRAMES[key] || 1, imgs: [] }));
  const TINTS = ["#fff3ec", "#ffe3ea", "#fff6d8", "#dff5e9", "#f6e6d8", "#fbe7cc"];

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- scroll progress ---------- */
  let progress = 0; // 0 .. panels.length - 1
  function readScroll() {
    const r = track.getBoundingClientRect();
    progress = clamp(-r.top / (r.height - innerHeight), 0, 1) * (panels.length - 1);
  }
  addEventListener("scroll", readScroll, { passive: true });
  addEventListener("resize", readScroll);
  readScroll();

  function hexLerp(a, b, t) {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    const ch = (s) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  }

  function tintAt(p) {
    const i = Math.min(Math.floor(p), TINTS.length - 2);
    return hexLerp(TINTS[i], TINTS[i + 1], smooth(0.2, 0.8, p - i));
  }

  function updateDom(p) {
    panels.forEach((el, i) => {
      const w = 1 - smooth(0.18, 0.5, Math.abs(p - i));
      el.style.opacity = w.toFixed(3);
      el.style.transform = `translateY(${((p - i) * -46).toFixed(1)}px)`;
      el.classList.toggle("active", w > 0.5);
    });
    // Flavor k belongs to panel k + 1: its ingredient fades in as a large, soft backdrop and drifts with the scroll.
    props.forEach((el, k) => {
      const d = p - (k + 1), w = 1 - smooth(0.1, 0.6, Math.abs(d));
      el.style.opacity = (w * 0.2).toFixed(3);
      el.style.transform = `translate(-50%, -50%) translateY(${(d * -60).toFixed(1)}px) rotate(${(d * -10).toFixed(1)}deg) scale(${(0.9 + 0.1 * w).toFixed(3)})`;
    });
    track.style.setProperty("--tint", tintAt(p));
    if (hint) hint.style.opacity = p < 0.15 ? 1 : 0;
  }

  /* ---------- frames ---------- */
  const canvas = document.createElement("canvas");
  wrap.prepend(canvas);
  const ctx = canvas.getContext("2d");
  // Frame 0 (the pose at every stop) is a full-resolution still; the spin frames come from video.
  const src = (f, n) => n === 0 ? `assets/cakes/${f.key}/hero.webp` : `assets/cakes/${f.key}/f${String(n).padStart(3, "0")}.webp`;
  let dirty = true;
  // Soft silhouette of each cake + stand: everything outside it is cut away so the hero backdrop shows through.
  const mcan = document.createElement("canvas"), mctx = mcan.getContext("2d");
  FLAVORS.forEach((f) => { const m = new Image(); m.onload = () => { m.ready = true; dirty = true; }; m.src = `assets/cakes/${f.key}/mask.webp`; f.mask = m; });

  function load(f, n) {
    if (f.imgs[n]) return;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { img.ready = true; dirty = true; };
    img.src = src(f, n);
    f.imgs[n] = img;
  }
  // Stills first so every flavor can show immediately, then the spins, nearest flavor first.
  FLAVORS.forEach((f) => load(f, 0));
  function loadSpins() {
    let k = 0;
    const order = FLAVORS.flatMap((f) => Array.from({ length: f.frames - 1 }, (_, n) => [f, n + 1]));
    (function next() {
      for (let b = 0; b < 6 && k < order.length; b++, k++) load(order[k][0], order[k][1]);
      if (k < order.length) setTimeout(next, 60);
    })();
  }
  if (document.readyState === "complete") loadSpins(); else addEventListener("load", loadSpins);

  // Best available frame at or before n (falls back toward the still while loading).
  function frameAt(f, n) {
    for (let k = n; k >= 0; k--) { const im = f.imgs[k]; if (im && im.ready) return im; }
    return null;
  }

  function resize() {
    const s = Math.min(wrap.clientWidth, wrap.clientHeight);
    if (!s) return;
    const px = Math.round(s * Math.min(devicePixelRatio || 1, 2));
    canvas.style.width = canvas.style.height = s + 'px';
    wrap.style.setProperty('--s', s + 'px');
    if (canvas.width !== px) { canvas.width = canvas.height = px; dirty = true; }
  }
  new ResizeObserver(resize).observe(wrap); resize();

  /* ---------- frame loop ---------- */
  let shown = progress, last = performance.now(), lastKey = "";
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    shown += (progress - shown) * (reduceMotion ? 1 : Math.min(1, dt * 7)); // eased follow
    if (Math.abs(progress - shown) < 0.0005) shown = progress;

    const fp = clamp(shown - 1, 0, FLAVORS.length - 1);
    const i = Math.min(Math.floor(fp), FLAVORS.length - 2);
    const t = smooth(0.3, 0.7, fp - i);
    // one turn per scroll step; `turn` is 0 at every stop so the cut slice faces you there
    const turn = shown - Math.floor(shown);
    const a = FLAVORS[i], b = FLAVORS[i + 1];
    const fa = Math.round(turn * a.frames) % a.frames, fb = Math.round(turn * b.frames) % b.frames;

    const tint = tintAt(shown);
    const key = `${i}|${fa}|${fb}|${t.toFixed(3)}|${tint}`;
    if (key !== lastKey || dirty) {
      lastKey = key; dirty = false;
      const w = canvas.width;
      ctx.clearRect(0, 0, w, w);
      const ia = frameAt(a, fa), ib = frameAt(b, fb);
      if (ia && t < 1) { ctx.globalAlpha = 1; ctx.drawImage(ia, 0, 0, w, w); }
      if (ib && t > 0) { ctx.globalAlpha = ia && t < 1 ? t : 1; ctx.drawImage(ib, 0, 0, w, w); }
      ctx.globalAlpha = 1;
      // Multiply the page tint into the photo so its white backdrop becomes the page colour.
      ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = tint; ctx.fillRect(0, 0, w, w);
      // Keep only the cake: blend the two flavors' silhouettes, then cut the canvas to them.
      if (a.mask.ready && b.mask.ready) {
        if (mcan.width !== w) mcan.width = mcan.height = w;
        mctx.globalCompositeOperation = "copy"; mctx.globalAlpha = 1 - t; mctx.drawImage(a.mask, 0, 0, w, w);
        mctx.globalCompositeOperation = "lighter"; mctx.globalAlpha = t; mctx.drawImage(b.mask, 0, 0, w, w);
        ctx.globalCompositeOperation = "destination-in"; ctx.drawImage(mcan, 0, 0);
      }
      ctx.globalCompositeOperation = "source-over";
    }
    updateDom(shown);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
