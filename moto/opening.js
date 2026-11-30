/* Fin8's original logo assembly and zoom, adapted to the current silver palette. */
(() => {
  'use strict';
  const root = document.documentElement;
  const screen = document.getElementById('opening-screen');
  const canvas = document.getElementById('opening-canvas');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const logo = window.FIN8_LOGO;
  const gsap = window.gsap;
  let timeline;
  let done = false;
  let resizeObserver;
  let heroStarted = false;
  const inertElements = [];
  const headerItems = [...document.querySelectorAll('.site-header .brand, .desktop-nav, .nav-cta, .menu-toggle')];
  const heroItems = [...document.querySelectorAll('.hero h1, .hero-sculpture, .hero-action')];
  const fadeItems = [...headerItems, ...heroItems];
  const backdrop = document.querySelector('.hero-backdrop');

  function finish(skipped = false) {
    if (done) return;
    done = true;
    const restoreFocus = screen?.contains(document.activeElement);
    clearTimeout(window.fin8OpeningTimeout);
    timeline?.kill();
    resizeObserver?.disconnect();
    window.removeEventListener('resize', resize);
    document.removeEventListener('fin8:skip-opening', skip);
    document.removeEventListener('visibilitychange', onVisibility);
    motion.removeEventListener?.('change', onMotion);
    // Restore only the properties this opening owns. Scroll transforms remain intact.
    fadeItems.forEach(element => {
      element.style.removeProperty('opacity');
      element.style.removeProperty('visibility');
    });
    if (heroStarted && gsap) {
      gsap.set('.hero h1, .hero-action', { clearProps:'transform' });
      gsap.set('.hero-sculpture', { scale:1 });
      gsap.set(headerItems, { clearProps:'transform' });
      gsap.set(backdrop, { clearProps:'transform' });
    }
    root.classList.remove('opening-pending');
    inertElements.forEach(element => {
      element.inert = false;
      element.removeAttribute('data-opening-inert');
    });
    if (screen) { screen.hidden = true; screen.dataset.phase = skipped ? 'skipped' : 'complete'; }
    if (canvas) { canvas.width = 1; canvas.height = 1; }
    if (restoreFocus) document.querySelector('.site-header .brand')?.focus({ preventScroll:true });
    window.ScrollTrigger?.refresh();
  }

  function skip() { finish(true); }
  function onVisibility() { if (document.hidden) skip(); }
  function onMotion() { if (motion.matches) skip(); }

  let ctx, paths, width, height, ratio, logoWidth, logoHeight, zoomScale;
  const state = { reveal:0, scale:1, first:0, second:0, firstY:-75, secondY:75, portal:0, veil:1 };

  function resize() {
    if (done || !ctx) return;
    width = window.innerWidth;
    height = window.innerHeight;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    logoWidth = Math.min(width < 700 ? width * .76 : width * .34, 520);
    logoHeight = logoWidth * logo.h / logo.w;
    // Fill the viewport through the middle stroke of the actual F path.
    const unit = logoWidth / logo.w;
    zoomScale = Math.max(110, width / (288 * unit) * 1.2, height / (116 * unit) * 1.2);
    draw();
  }

  function drawPart(path, alpha, offsetY, gradient) {
    ctx.save();
    ctx.translate(0, offsetY);
    if (state.portal < 1) {
      ctx.globalAlpha = alpha * (1 - state.portal);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = gradient;
      ctx.fill(path);
    }
    if (state.portal > 0) {
      ctx.globalAlpha = alpha * state.portal;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fill(path);
    }
    ctx.restore();
  }

  function draw() {
    if (done || !ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, width, height);
    const glow = ctx.createRadialGradient(width * .5, height * .48, 0, width * .5, height * .48, Math.max(width, height) * .7);
    glow.addColorStop(0, '#182126');
    glow.addColorStop(.52, '#0d1215');
    glow.addColorStop(1, '#080a0b');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    const visibleWidth = (logo.markW + (logo.w - logo.markW) * state.reveal) / logo.w * logoWidth;
    const x = (width - visibleWidth) / 2;
    const y = (height - logoHeight) / 2;
    const k = logoWidth / logo.w;
    const focusX = x + 909 * k;
    const focusY = y + 348 * k;
    ctx.save();
    ctx.translate(focusX, focusY);
    ctx.scale(state.scale, state.scale);
    ctx.translate(-focusX, -focusY);
    ctx.beginPath();
    ctx.rect(x - 2, y - logoHeight * .15, visibleWidth + 4, logoHeight * 1.3);
    ctx.clip();
    ctx.translate(x, y);
    ctx.scale(k, k);
    const silver = ctx.createLinearGradient(0, 0, logo.w, logo.h * .7);
    silver.addColorStop(0, '#96a4ac');
    silver.addColorStop(.16, '#f2f5f3');
    silver.addColorStop(.34, '#aab7be');
    silver.addColorStop(.48, '#e4e9e8');
    silver.addColorStop(.64, '#8f9da5');
    silver.addColorStop(.84, '#e9eeed');
    silver.addColorStop(1, '#b5c0c4');
    drawPart(paths.first, state.first, state.firstY, silver);
    drawPart(paths.second, state.second, state.secondY, silver);
    drawPart(paths.word, 1, 0, silver);
    drawPart(paths.tag, 1, 0, silver);
    ctx.restore();
    canvas.style.opacity = String(state.veil);
  }

  if (!screen || !canvas || !root.classList.contains('opening-pending') || motion.matches || !gsap || !logo || !window.Path2D) {
    finish(true);
    return;
  }

  try {
    ctx = canvas.getContext('2d');
    if (!ctx) { finish(true); return; }
    paths = { first:new Path2D(logo.blue), second:new Path2D(logo.orange), word:new Path2D(logo.word), tag:new Path2D(logo.tag) };
    resize();
    screen.classList.add('is-painted');
    document.addEventListener('fin8:skip-opening', skip, { once:true });
    document.addEventListener('visibilitychange', onVisibility);
    motion.addEventListener?.('change', onMotion);
    window.addEventListener('resize', resize, { passive:true });
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(screen);
    }
    document.querySelectorAll('.site-header, main, footer').forEach(element => {
      if (!element.inert) {
        element.inert = true;
        element.setAttribute('data-opening-inert', '');
        inertElements.push(element);
      }
    });

    const imageReady = backdrop?.decode ? backdrop.decode().catch(() => {}) : Promise.resolve();
    Promise.race([imageReady, new Promise(resolve => setTimeout(resolve, 700))]).then(() => {
      if (done) return;
      if (window.scrollY > 80 || motion.matches) { skip(); return; }
      heroStarted = true;
      gsap.set(fadeItems, { autoAlpha:0 });
      gsap.set(headerItems, { y:-24 });
      gsap.set('.hero h1', { y:30, scale:.65 });
      gsap.set('.hero-sculpture', { scale:.88 });
      gsap.set('.hero-action', { y:20 });
      gsap.set(backdrop, { scale:1.08 });
      screen.dataset.phase = 'symbol';

      timeline = gsap.timeline({ onUpdate:draw, onComplete:() => finish() });
      timeline.to(state, { first:1, firstY:0, duration:.65, ease:'power3.out' }, .12)
        .to(state, { second:1, secondY:0, duration:.65, ease:'power3.out' }, .22)
        .call(() => { screen.dataset.phase = 'wordmark'; }, null, 1.1)
        .to(state, { reveal:1, duration:.9, ease:'power2.inOut' }, 1.1)
        .call(() => { screen.dataset.phase = 'reveal'; }, null, 1.95)
        .to(state, { portal:1, duration:.28, ease:'power1.inOut' }, 1.95)
        .to(state, { scale:() => zoomScale, duration:1.2, ease:'power2.inOut' }, 2.05)
        .to(state, { veil:0, duration:.25, ease:'none' }, 3.02)
        .to(backdrop, { scale:1, duration:1.65, ease:'power2.out' }, 2.05)
        .to('.hero h1', { y:0, scale:1, autoAlpha:1, duration:1.6, ease:'power3.out' }, 2.15)
        .to('.hero-sculpture', { scale:1, autoAlpha:1, duration:1.1, ease:'power3.out' }, 2.4)
        .to(headerItems, { y:0, autoAlpha:1, duration:.75, stagger:.06, ease:'power2.out' }, 2.55)
        .to('.hero-action', { y:0, autoAlpha:1, duration:.8, ease:'power2.out' }, 2.7);
    }).catch(skip);
  } catch (_) { finish(true); }
})();
