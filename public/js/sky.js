// App-wide night sky: twinkling stars and a drifting cloud sea, the same look the opening animation ends on.
// The gradient itself is plain CSS (html[data-theme=dark]), so the page still looks right if this script fails.
(() => {
  if (document.getElementById('sky')) return;
  const cv = document.createElement('canvas');
  cv.id = 'sky'; cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const cx = cv.getContext('2d');
  if (!cx) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const stars = Array.from({ length: 150 }, () => ({ x: rnd(), y: rnd() * 0.85, r: rnd() * 1.2 + 0.3, ph: rnd() * 6.28, sp: rnd() * 1.4 + 0.3 }));
  let W = 0, H = 0, D = 1, sheets = [];

  function sheet(w, h, n, tone, alpha, size) { // soft blobs, wrapped horizontally so the sheet tiles without seams
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = h * (0.3 + rnd() * 0.5), r = size * (0.6 + rnd());
      for (const dx of [-w, 0, w]) {
        const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        gr.addColorStop(0, `rgba(${tone},${alpha})`); gr.addColorStop(1, `rgba(${tone},0)`);
        g.fillStyle = gr; g.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
    g.globalCompositeOperation = 'destination-in'; // feather top and bottom so no cloud has a hard edge
    const m = g.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.5, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m; g.fillRect(0, 0, w, h);
    return c;
  }
  function build() {
    D = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    cv.width = W * D; cv.height = H * D; cx.setTransform(D, 0, 0, D, 0, 0);
    const w = Math.max(W, 700) * 1.6, h = Math.round(H * 0.45), s = w * 0.12;
    sheets = [[sheet(w, h, 14, '120,104,230', 0.2, s), 6], [sheet(w, h, 12, '190,180,255', 0.14, s * 1.1), 11]];
    draw(performance.now());
  }
  function draw(now) {
    cx.clearRect(0, 0, W, H);
    const t = now / 1000;
    for (const s of stars) {
      cx.globalAlpha = reduce ? 0.7 : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      cx.fillStyle = '#e9e5ff'; cx.beginPath(); cx.arc(s.x * W, s.y * H, s.r, 0, 6.2832); cx.fill();
    }
    cx.globalAlpha = 1;
    for (const [c, speed] of sheets) { // clouds sit low, like the sea the intro dives through
      const off = reduce ? 0 : (t * speed) % c.width;
      for (let x = -off; x < W; x += c.width) cx.drawImage(c, x, H - c.height * 0.8, c.width, c.height);
    }
  }
  let raf = 0;
  let lastDraw = 0;
  const loop = (now) => {
    raf = 0;
    if (document.hidden || reduce) return;
    if (now - lastDraw > 33 && document.documentElement.dataset.theme !== 'light') { lastDraw = now; draw(now); } // 30 fps is plenty for slow clouds and twinkling; the light theme hides the canvas, so skip the work
    raf = requestAnimationFrame(loop);
  };
  const start = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', start);
  addEventListener('resize', build);
  build(); start();
})();
