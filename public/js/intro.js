// Orbit opening sequence (home page, once per browser session). Scroll, swipe, press a key or click
// "Enter Orbit" to fly through the O into the app. CSP-safe: no inline script or style attributes.
(() => {
  const KEY = 'orbit.intro';
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) { return; }
  if (navigator.webdriver) return; // automated tests and crawlers go straight to the app
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  const el = document.createElement('div');
  el.className = 'intro';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Welcome to Orbit');
  el.innerHTML = `<canvas class="intro-back" aria-hidden="true"></canvas>
    <div class="intro-top"><div class="intro-brand"><i aria-hidden="true"></i>orbit</div><button class="intro-skip" type="button">Skip intro</button></div>
    <div class="intro-center">
      <div class="intro-in d1"><div class="intro-kicker">Career guidance</div></div>
      <div class="intro-in d2"><h1 class="intro-word" aria-label="Orbit"><span class="intro-ring" aria-hidden="true"></span><span class="ltr" aria-hidden="true">RBIT</span></h1></div>
      <div class="intro-in d3"><p class="intro-tag">Find a career that fits, then follow a plan to reach it.</p></div>
    </div>
    <canvas class="intro-front" aria-hidden="true"></canvas>
    <div class="intro-bottom"><button class="intro-btn intro-in d4" type="button">Enter Orbit <span class="arr" aria-hidden="true">→</span></button><div class="intro-hint" aria-hidden="true">Scroll<i></i></div></div>`;
  const layout = document.querySelector('.layout');
  document.body.append(el);
  document.body.classList.add('intro-lock');
  if (layout) layout.inert = true;

  const bail = () => { document.body.classList.remove('intro-lock'); if (layout) layout.inert = false; el.remove(); };
  try {
  const $ = (s) => el.querySelector(s);
  const back = $('.intro-back'), front = $('.intro-front'), bx = back.getContext('2d'), fx = front.getContext('2d');
  const word = $('.intro-word'), ring = $('.intro-ring'), btn = $('.intro-btn');
  let W = 0, H = 0, D = 1, target = 0, p = 0, auto = 0, done = false, last = performance.now(), ringR = 1;
  const mist = (() => { const c = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); return /^#[0-9a-f]{6}$/i.test(c) ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : [246, 247, 251]; })();

  // --- scene data ---
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const stars = Array.from({ length: 240 }, () => ({ x: rnd(), y: rnd() * 0.78, r: rnd() * 1.3 + 0.3, ph: rnd() * 6.28, sp: rnd() * 1.6 + 0.4 }));
  let layers = [];
  function blobSheet(w, h, n, tone, alpha, size) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    for (let i = 0; i < n; i++) {
      const x = rnd() * w, y = h * (0.25 + rnd() * 0.6), r = size * (0.5 + rnd());
      for (const dx of [-w, 0, w]) { // wrap horizontally so the sheet tiles without seams
        const grd = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
        grd.addColorStop(0, `rgba(${tone},${alpha})`); grd.addColorStop(1, `rgba(${tone},0)`);
        g.fillStyle = grd; g.fillRect(x + dx - r, y - r, r * 2, r * 2);
      }
    }
    g.globalCompositeOperation = 'destination-in'; // feather top and bottom: no hard cloud edges
    const m = g.createLinearGradient(0, 0, 0, h); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(0.45, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = m; g.fillRect(0, 0, w, h);
    return c;
  }
  function build() {
    D = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight;
    for (const c of [back, front]) { c.width = W * D; c.height = H * D; }
    bx.setTransform(D, 0, 0, D, 0, 0); fx.setTransform(D, 0, 0, D, 0, 0);
    const s = Math.max(W, 700);
    // [sheet, depth (parallax/zoom strength), vertical anchor, canvas it paints to]
    layers = [
      [blobSheet(s * 1.8, H * 0.5, 34, '120,104,230', 0.3, s * 0.16), 0.5, 0.58, 'back'],
      [blobSheet(s * 1.9, H * 0.5, 36, '190,180,255', 0.34, s * 0.19), 1.1, 0.7, 'back'],
      [blobSheet(s * 2.1, H * 0.5, 30, '232,228,255', 0.42, s * 0.24), 2.2, 0.82, 'front'],
    ];
    word.style.setProperty('--ws', '1'); // measure unscaled, then pivot the zoom on the ring centre
    const r = ring.getBoundingClientRect(), wr = word.getBoundingClientRect();
    ringR = Math.max(r.width * 0.5 - parseFloat(getComputedStyle(ring).borderTopWidth), 20);
    word.style.transformOrigin = `${r.left + r.width / 2 - wr.left}px ${r.top + r.height / 2 - wr.top}px`;
  }
  build(); addEventListener('resize', build);

  function paintSky(t) {
    const g = bx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#04041a'); g.addColorStop(0.5, '#15104a'); g.addColorStop(0.78, '#3d2f98'); g.addColorStop(1, '#8a78e8');
    bx.fillStyle = g; bx.fillRect(0, 0, W, H);
    const sa = clamp(1 - p * 1.5);
    for (const s of stars) { bx.globalAlpha = sa * (0.45 + 0.55 * Math.sin(t * s.sp + s.ph) ** 2); bx.fillStyle = '#fff'; bx.beginPath(); bx.arc(s.x * W, s.y * H, s.r, 0, 6.283); bx.fill(); }
    bx.globalAlpha = 1;
    // planet rising behind the clouds
    const R = Math.min(W, H) * 0.5 * (1 + p * 0.5), cx = W / 2, cy = H * (1.02 - p * 0.1);
    const pg = bx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.18); pg.addColorStop(0, 'rgba(169,157,255,.55)'); pg.addColorStop(1, 'rgba(169,157,255,0)');
    bx.fillStyle = pg; bx.beginPath(); bx.arc(cx, cy, R * 1.18, 0, 6.283); bx.fill();
    const bg = bx.createRadialGradient(cx - R * 0.3, cy - R * 0.5, R * 0.1, cx, cy, R); bg.addColorStop(0, '#6e5ce6'); bg.addColorStop(0.6, '#2a2178'); bg.addColorStop(1, '#0d0a33');
    bx.fillStyle = bg; bx.beginPath(); bx.arc(cx, cy, R, 0, 6.283); bx.fill();
    bx.strokeStyle = 'rgba(207,200,255,.7)'; bx.lineWidth = 2; bx.beginPath(); bx.arc(cx, cy, R, 4.1, 5.3); bx.stroke();
  }
  function paintClouds(t) {
    for (const [sheet, depth, anchor, which] of layers) {
      const g = which === 'back' ? bx : fx, w = sheet.width, h = sheet.height;
      const z = 1 + p * depth * 1.4, drift = (t * 6 * (0.4 + depth * 0.5)) % w;
      const y = H * anchor + p * H * 0.28 * depth - h * z * 0.5;
      g.save(); g.translate(W / 2, H * 0.55); g.scale(z, z); g.translate(-W / 2, -H * 0.55);
      for (let k = -1; k <= 1; k++) g.drawImage(sheet, (W - w) / 2 - drift + k * w, y, w, h);
      g.restore();
    }
  }
  function frame(now) { try { step(now); } catch (e) { finish(); } } // never leave the user stuck behind a broken animation
  function step(now) {
    if (done) return;
    const dt = Math.min((now - last) / 1000, 0.25); // wall-clock based so a slow device still finishes the dive on time last = now;
    if (auto) target = clamp(target + dt / auto);
    p += (target - p) * Math.min(1, dt * 5);
    if (Math.abs(target - p) < 0.0005) p = target;
    el.style.setProperty('--p', p.toFixed(4));
    const s = Math.exp(Math.log(Math.hypot(W, H) / ringR * 0.62) * Math.pow(smooth(0, 0.92, p), 1.35));
    word.style.setProperty('--ws', s.toFixed(4));
    const t = now / 1000;
    paintSky(t); fx.clearRect(0, 0, W, H); paintClouds(t);
    // everything dissolves into the app's own background colour
    const m = smooth(0.6, 0.97, p);
    if (m > 0) { fx.fillStyle = `rgba(${mist[0]},${mist[1]},${mist[2]},${m})`; fx.fillRect(0, 0, W, H); }
    if (p >= 0.998) return finish();
    requestAnimationFrame(frame);
  }

  function finish() {
    if (done) return; done = true;
    try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* private mode: replays next visit */ }
    document.body.classList.remove('intro-lock'); if (layout) layout.inert = false;
    el.remove(); removeEventListener('resize', build); removeEventListener('keydown', onKey);
    if (!reduce) { document.body.classList.add('intro-reveal'); setTimeout(() => document.body.classList.remove('intro-reveal'), 1400); } // app eases in over the matching background
    const main = document.getElementById('main'); if (main) main.focus({ preventScroll: true });
  }
  const enter = (secs) => { if (reduce) return finish(); auto = secs; }; // keep the dive animated for every exit so there is never a hard cut
  btn.addEventListener('click', () => enter(2.6));
  $('.intro-skip').addEventListener('click', () => enter(0.9));
  el.addEventListener('wheel', (e) => { e.preventDefault(); auto = 0; target = clamp(target + e.deltaY * 0.0011); if (reduce && target > 0.3) finish(); }, { passive: false });
  let ty = null;
  el.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchmove', (e) => { if (ty === null) return; const y = e.touches[0].clientY; auto = 0; target = clamp(target + (ty - y) * 0.0035); ty = y; if (reduce && target > 0.3) finish(); }, { passive: true });
  function onKey(e) {
    if (e.key === 'Escape') return enter(0.9);
    if (['ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && document.activeElement !== btn)) { e.preventDefault(); auto = 0; target = clamp(target + 0.18); }
    if (e.key === 'ArrowUp') { auto = 0; target = clamp(target - 0.18); }
  }
  addEventListener('keydown', onKey);

  // Ripple on the main button, matching the global .btn feedback.
  btn.addEventListener('pointerdown', (e) => { const r = btn.getBoundingClientRect(); btn.style.setProperty('--rx', `${e.clientX - r.left}px`); btn.style.setProperty('--ry', `${e.clientY - r.top}px`); btn.classList.remove('rip'); void btn.offsetWidth; btn.classList.add('rip'); });
  btn.focus({ preventScroll: true });
  if (reduce) { paintSky(0); paintClouds(0); } else requestAnimationFrame(frame);
} catch (e) { bail(); }
})();
