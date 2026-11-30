/* ==========================================================================
   Fin8 home
   1. builds decorative SVG/markup (charts, ball rows, partner logos)
   2. canvas preloader: Fin8 mark assembles, wordmark reveals, zoom through the "I"
   3. hero entrance
   4. desktop: 19-step scene machine (wheel / touch / keys), every step reversible
      mobile + reduced motion: native scroll with staged reveals
   ========================================================================== */
(function () {
  "use strict";

  const html = document.documentElement;
  const SCENES = html.classList.contains("scenes");
  const REDUCED = html.classList.contains("reduced");
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const FT = (tl, t, from, to, pos) => tl.fromTo(t, from, Object.assign({ immediateRender: false }, to), pos);

  /* ======================================================================
     1. Static builds
     ====================================================================== */
  const pt = (r, a) => { const t = ((a - 90) * Math.PI) / 180; return [r * Math.cos(t), r * Math.sin(t)]; };
  function sector(r1, r2, a0, a1) {
    const lg = a1 - a0 > 180 ? 1 : 0, [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1);
    if (r2 <= 0) return `M0 0L${x0.toFixed(1)} ${y0.toFixed(1)}A${r1} ${r1} 0 ${lg} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z`;
    const [x2, y2] = pt(r2, a1), [x3, y3] = pt(r2, a0);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r1} ${r1} 0 ${lg} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${r2} ${r2} 0 ${lg} 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`;
  }
  function chart(svg, stops, inner, colors, gapColor, gap = 14) {
    let out = "";
    for (let i = 0; i < stops.length - 1; i++) out += `<path d="${sector(498, inner, stops[i], stops[i + 1])}" fill="${colors[i % colors.length]}" stroke="${gapColor}" stroke-width="${gap}" stroke-linejoin="round"/>`;
    svg.innerHTML = out;
  }
  chart($(".hero-donut"), [0, 64, 150, 206, 292, 360], 214, ["#f0f5dc", "#f0ebf2", "#f0f5dc", "#f0ebf2", "#eef3d2"], "#f4f2f5");
  chart($(".hero-pie"), [0, 84, 170, 252, 360], 0, ["#f0ebf2", "#f0f5dc", "#f0ebf2", "#f0f5dc"], "#f4f2f5");

  function bgCharts(host, specs) {
    host.innerHTML = specs.map((s) => `<svg viewBox="-500 -500 1000 1000" style="${s.style}"></svg>`).join("");
    $$("svg", host).forEach((svg, i) => chart(svg, specs[i].stops, specs[i].inner, specs[i].colors, specs[i].gap, 10));
  }
  bgCharts($(".ind-bg"), [
    { style: "width:80vw;left:-30vw;top:-36vh", stops: [0, 80, 170, 260, 360], inner: 220, colors: ["#f0ebf2", "#f0f5dc", "#f0ebf2", "#eef3d2"], gap: "#f4f2f5" },
    { style: "width:70vw;right:-20vw;bottom:-46vh", stops: [0, 100, 200, 290, 360], inner: 0, colors: ["#f0f5dc", "#f0ebf2", "#eef3d2", "#f0ebf2"], gap: "#f4f2f5" },
  ]);

  $$(".balls").forEach((b) => {
    let rows = "";
    for (let r = 0; r < 3; r++) rows += `<div class="row">${"<i></i>".repeat(22)}</div>`;
    b.innerHTML = rows;
  });

  $$("[data-mark]").forEach((m) => (m.innerHTML = window.fin8LogoSVG({ markOnly: true })));

  const partners = ["Arrow Underwriting Managers", "HCV", "Alexander Forbes", "Momentum", "Acuideas", "ONE", "Senate Transport Underwriters", "SHA Risk Specialists", "FSP Solutions", "Santam", "Absa", "Old Mutual Insure", "Blue", "CIA Building Insurance Specialists", "Echelon Private Client Insurance", "Bryte", "CIB", "Bestmed", "Bonitas", "Medihelp", "KeyHealth", "Discovery", "VAPS HCV", "King Price", "Auto & General", "Discovery Vitality", "Renasa", "Hollard", "Medshield", "EssentialMED", "Medgap", "Sanlam", "Stratum Benefits", "Turnberry", "Momentum Multiply", "Sanlam Reality"];
  // a mosaic of nine partner logos for the third insight card
  const mosaic = $(".ins .pic.logos");
  if (mosaic) mosaic.innerHTML = [10, 12, 22, 28, 32, 4, 11, 24, 19].map((n) => `<span><img src="assets/img/partners/p${String(n).padStart(2, "0")}.jpg" alt="" loading="lazy"></span>`).join("");

  // dots on the "how we work" line, placed at each step label
  function placeJourneyDots() {
    const path = $(".jc-line"), host = $(".jc-dots");
    if (!path || !host) return;
    const L = path.getTotalLength(), pts = [];
    for (let i = 0; i <= 400; i++) pts.push(path.getPointAtLength((L * i) / 400));
    const n = 7;
    host.innerHTML = "";
    for (let k = 0; k < n; k++) {
      const x = Math.min(1188, (k / (n - 1)) * 1200);
      const p = pts.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
      const i = document.createElement("i");
      i.style.left = (p.x / 1200) * 100 + "%";
      i.style.top = (p.y / 600) * 100 + "%";
      host.appendChild(i);
    }
  }
  placeJourneyDots();

  /* ======================================================================
     2. Preloader
     ====================================================================== */
  function preloader() {
    // Same structure as the reference: a canvas inside the hero card paints the
    // brand green; the logo is a stencil cut out of it, so the hero shows through
    // the letters. Mark appears, wordmark wipes open from the centre, then the
    // camera zooms through one letter until the whole card is the hero.
    return new Promise((resolve) => {
      const c = $("#preloader"), card = $(".hero-card");
      const L = window.FIN8_LOGO;
      if (!c || !card || REDUCED || !L) { c && (c.style.display = "none"); html.classList.remove("pl-wait"); resolve(); return; }
      const ctx = c.getContext("2d");
      const P = { blue: new Path2D(L.blue), orange: new Path2D(L.orange), word: new Path2D(L.word), tag: new Path2D(L.tag) };
      const st = { reveal: L.markW / L.w, scale: 1, mark: 0 };
      // zoom target: the middle bar of the F, a horizontal band like the reference's letter
      const ZX = 909 / L.w, ZY = 348 / L.h;
      let W, H, dpr, o, n;

      function size() {
        dpr = Math.min(2, window.devicePixelRatio || 1);
        W = card.offsetWidth; H = card.offsetHeight; // layout size; the card's scale is visual only
        c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
        o = W < 700 ? W * 0.62 : W * 0.25625; // logo width: 25.625% of the screen, as in the reference
        n = (o * L.h) / L.w;
      }
      function draw() {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = "#003d2d";
        ctx.fillRect(0, 0, W, H);
        const rw = st.reveal * o;
        const x0 = W / 2 - rw / 2, y0 = H / 2 - n / 2; // the visible part stays centred while it opens
        const zx = x0 + ZX * o, zy = y0 + ZY * n;
        ctx.save();
        ctx.translate(zx, zy); ctx.scale(st.scale, st.scale); ctx.translate(-zx, -zy);
        ctx.beginPath(); ctx.rect(x0, y0 - n * 0.06, rw, n * 1.12); ctx.clip();
        const k = o / L.w;
        ctx.translate(x0, y0); ctx.scale(k, k);
        ctx.globalCompositeOperation = "destination-out";
        if (st.mark > 0) { ctx.globalAlpha = st.mark; ctx.fill(P.blue); ctx.fill(P.orange); }
        ctx.globalAlpha = 1;
        ctx.fill(P.word); ctx.fill(P.tag);
        ctx.restore();
      }
      size(); draw();
      html.classList.remove("pl-wait");
      const onResize = () => { size(); draw(); };
      window.addEventListener("resize", onResize);

      const Y = 1.3; // the reveal/zoom sequence starts here (after the mark has held)
      const tl = gsap.timeline({ onUpdate: draw, onComplete: () => { c.style.display = "none"; window.removeEventListener("resize", onResize); } });
      tl.to(st, { mark: 1, duration: 0.14, ease: "none" }, 0.45)
        .to(st, { reveal: 1, duration: 1, ease: "power2.inOut" }, Y + 0.3)
        .to(st, { scale: 110, duration: 1.3, ease: "power2.inOut" }, Y + 1.3)
        .add(resolve, Y + 0.88); // hero entrance begins 0.88s in, before the zoom, as in the reference
    });
  }

  /* ======================================================================
     3. Hero entrance
     ====================================================================== */
  const hdrItems = () => $$(".hdr .logo, .hdr .main-nav, .hdr .menu-toggle, .hdr .btn");
  function preHero() {
    if (REDUCED) return;
    gsap.set(".hero-card", { scale: 1.1 }); // bigger than the screen: the frame is hidden until the card settles
    gsap.set(".hero-title", { autoAlpha: 0, scale: 0.37 });
    gsap.set(".hero-art svg", { autoAlpha: 0 });
    gsap.set(".scroll-cue", { autoAlpha: 0 });
    gsap.set(hdrItems(), { yPercent: -200 });
  }
  function heroIntro() {
    // offsets and eases follow the reference's hero timeline
    if (REDUCED) return gsap.timeline();
    const tl = gsap.timeline();
    tl.fromTo(".hero-card", { scale: 1.04 }, { scale: 1, duration: 1.25, ease: "power1.out" }, 0.5)
      .fromTo(".hero-title", { scale: 0.37, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 2.5, ease: "power3.out" }, 0.75)
      .set(".hero-art svg", { autoAlpha: 1 }, 1.05)
      .fromTo(".hero-donut", { y: "-59vh" }, { y: 0, duration: 1.4, ease: "power2.out" }, 1.05)
      .fromTo(".hero-pie", { y: "46vh" }, { y: 0, duration: 1.4, ease: "power2.out" }, 1.05)
      .fromTo(hdrItems(), { yPercent: -200 }, { yPercent: 0, duration: 1.1, ease: "power2.out" }, 1.2)
      .to(".scroll-cue", { autoAlpha: 1, duration: 0.65 }, 1.1)
      .fromTo(".cue-line", { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.8, ease: "expo.out" }, 1.05)
      .fromTo(".cue-dot", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.25, ease: "power3.out" }, 1.1)
      .fromTo(".cue-dot", { y: 10 }, { y: 0, duration: 1, ease: "power1.out" }, 2.3);
    if (SCENES) tl.fromTo(".progress", { x: -30, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 1.2, ease: "power1.out" }, 1.1);
    return tl;
  }

  /* ======================================================================
     4a. Flow mode (mobile, reduced motion)
     ====================================================================== */
  function walletFlow() {
    const big = window.innerWidth >= 1025;
    const e1 = big ? -78 : -68, e2 = big ? 15 : 7;
    gsap.set(".w-pocket", { rotate: 2 });
    gsap.set(".w-cover", { yPercent: -100, autoAlpha: 1 });
    if (REDUCED) { gsap.set(".big-coin", { yPercent: e1, autoAlpha: 1 }); return; }
    const a = gsap.timeline({ scrollTrigger: { trigger: ".sc-wallet", start: "top 85%", end: "top 10%", scrub: 1 } });
    a.fromTo([".w-circle", ".w-pocket-wrap", ".w-black"], { yPercent: 50 }, { yPercent: 0, duration: 1.3, ease: "power1.out" }, 0)
      .fromTo(".w-black-inner", { rotate: 40 }, { rotate: 0, duration: 1.35, ease: "power1.out" }, 0.2)
      .fromTo(".big-coin", { yPercent: -110 }, { yPercent: e1, duration: 1.4, ease: "power1.out" }, 0.1)
      .fromTo(".w-text-box", { yPercent: 100 }, { yPercent: 0, duration: 1.2, ease: "power1.out" }, 0.2)
      .fromTo(".w-text .u-word path", { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.6 }, 1);
    const b = gsap.timeline({ scrollTrigger: { trigger: ".sc-wallet", start: "top top", end: "+=40%", scrub: 1, pin: true } });
    const ir = { immediateRender: false };
    b.fromTo(".w-pocket", { yPercent: 0 }, { yPercent: 28.6, duration: 1.03, ...ir }, 0)
      .fromTo(".big-coin", { scale: 1 }, { scale: 0.39, duration: 0.7, ...ir }, 0)
      .fromTo(".big-coin", { yPercent: e1 }, { yPercent: e2, duration: 1.175, ease: "power1.out", ...ir }, 0)
      .fromTo(".w-black-inner", { yPercent: 0 }, { yPercent: 9.8, duration: 1.05, ...ir }, 0)
      .fromTo(".w-cover", { yPercent: -100 }, { yPercent: 0, duration: 0.45, ease: "power3.out", ...ir }, 0.7);
  }

  function initFlow() {
    walletFlow();
    window.fin8StartLenis && window.fin8StartLenis();
    if (!REDUCED) window.fin8Reveals && window.fin8Reveals($("#stage"));
    window.fin8HeaderTheme && window.fin8HeaderTheme();
    const hash = location.hash.slice(1);
    if (hash && $("#" + CSS.escape(hash))) {
      setTimeout(() => (window.fin8Lenis ? window.fin8Lenis.scrollTo("#" + hash, { offset: -10, duration: 1.4 }) : $("#" + hash).scrollIntoView()), 200);
    }
    $(".scroll-cue").addEventListener("click", () => {
      const t = $(".sc-wallet");
      window.fin8Lenis ? window.fin8Lenis.scrollTo(t, { duration: 1.4 }) : t.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
    });
  }

  /* ======================================================================
     4b. Scene mode (desktop)
     ====================================================================== */
  const TOTAL = 19;
  const THEME = [null, "light", "light", "dark", "dark", "dark", "dark", "cream", "cream", "light", "light", "light", "cream", "cream", "cream", "cream", "dark", "dark", "dark", "cream"];
  const SECTION_OF = [null, "hero", "wallet", "who", "who", "who", "purpose", "client", "client", "indep", "indep", "indep", "strive", "strive", "strive", "strive", "team", "partners", "partners", "footer"];
  const JUMPS = { top: 1, who: 3, how: 6, offering: 8, team: 16, contact: 19 };
  const T = [];
  let step = 1, busy = false, ready = false, transitionId = 0;
  let activeTl = null, queued = 0, stepGesture = -1;
  // Scroll feel: scenes play faster than the reference, a hard flick or a long wheel spin
  // can move several scenes, and moves made mid-transition are kept (up to 3), not dropped.
  const FEEL = { fwd: 1.3, rev: 1.5, rush: 1.7, maxQueue: 3, extraPx: 800, maxExtra: 2 };
  let queuedAt = 0;

  // One swipe moves one scene. A swipe is a burst of wheel events: trackpad momentum keeps
  // streaming after the finger lifts, so a new swipe is a pause in the stream, or a sharp
  // rise in speed once the stream has started to fade. Each touch starts a new swipe.
  const gest = { id: 0, used: -1, last: 0, start: 0, peak: 0, prev: 0, sum: 0, mark: 0, extra: 0, dir: 0 };
  function trackWheel(e) {
    const now = performance.now(), a = Math.abs(e.deltaY);
    const fading = now - gest.start > 250 && gest.prev < gest.peak * 0.5;
    if (now - gest.last > 180 || (fading && a > Math.max(gest.prev * 2.5, 12))) { gest.id++; gest.start = now; gest.peak = 0; }
    gest.peak = Math.max(gest.peak, a);
    gest.prev = a;
    gest.last = now;
    if (gest.start === now) { gest.sum = 0; gest.mark = 0; gest.extra = 0; }
    gest.sum += a;
    gest.dir = Math.sign(e.deltaY);
    // keep going: every extra stretch of the same swipe or wheel spin moves one more scene
    if (gest.used === gest.id && gest.extra < FEEL.maxExtra && gest.sum - gest.mark >= FEEL.extraPx && gest.dir) {
      gest.extra++;
      gest.mark = gest.sum;
      intent(gest.dir, false);
    }
  }

  const lines = (sel) => window.fin8SplitLines($(sel));
  const vw = (n) => () => (window.innerWidth * n) / 100;
  const vh = (n) => () => (window.innerHeight * n) / 100;

  // card stack states
  const CARD = {
    front: { y: 0, yPercent: 0, scale: 1, rotate: 0, autoAlpha: 1 },
    back1: { y: vh(3.6), yPercent: 0, scale: 0.93, rotate: 0, autoAlpha: 1 },
    back2: { y: vh(7.2), yPercent: 0, scale: 0.86, rotate: 0, autoAlpha: 1 },
    gone: { y: 0, yPercent: -125, scale: 1, rotate: -5, autoAlpha: 0 },
    below: { y: 0, yPercent: 115, scale: 1, rotate: 0, autoAlpha: 0 },
  };
  const card = (tl, el, from, to, pos, dur = 1.05, ease = "power2.inOut") => FT(tl, el, { ...CARD[from] }, { ...CARD[to], duration: dur, ease }, pos);

  // coin layouts for "what we strive to be" (positions in vw)
  const COINS = {
    A: [[0, 7.6], [7.6, 7.6], [15.2, 7.6], [22.8, 7.6], [30.4, 7.6, 0], [30.4, 7.6, 0]],
    B: [[0, 7.6], [7.6, 7.6], [15.2, 7.6], [22.8, 7.6], [11.4, 0.4], [30.4, 7.6, 0]],
    C: [[0, 7.6], [7.6, 7.6], [15.2, 7.6], [22.8, 7.6], [3.8, 0.4], [19, 0.4]],
  };
  function coinsTo(tl, from, to, pos) {
    $$(".st-coins .coin").forEach((c, i) => {
      const a = from ? COINS[from][i] : [i * 7.6, 7.6, 0], b = COINS[to][i];
      FT(tl, c, { x: vw(a[0]), y: vw(a[1]), scale: from ? a[2] ?? 1 : 0 }, { x: vw(b[0]), y: vw(b[1]), scale: b[2] ?? 1, duration: 0.9, ease: "back.out(1.4)" }, pos + i * 0.06);
    });
  }

  function ballRows(tl, sec, pos, dur = 1.3) {
    $$(sec + " .balls .row").forEach((row, i) => {
      FT(tl, row.children, { yPercent: 220 + i * 40 }, { yPercent: 0, duration: dur + i * 0.08, ease: "power1.out", stagger: { each: 0.004, from: "random" } }, pos);
    });
  }
  const rise = (tl, el, pos, stagger = 0.08) => FT(tl, el, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.47, ease: "primary", stagger }, pos);
  const sink = (tl, el, pos) => FT(tl, el, { yPercent: 0, opacity: 1 }, { yPercent: -100, opacity: 0, duration: 0.7, ease: "power2.in", stagger: 0.04 }, pos);
  const label = (tl, el, pos) => FT(tl, el, { y: "1em", autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.37, ease: "primary2" }, pos);
  const draw = (tl, el, pos, dur = 1.1, stagger = 0) => FT(tl, el, { drawSVG: "0%" }, { drawSVG: "100%", duration: dur, ease: "power2.out", stagger }, pos);
  const show = (tl, el, pos) => tl.set(el, { autoAlpha: 1 }, pos);
  const hide = (tl, el, pos) => tl.set(el, { autoAlpha: 0 }, pos);
  const TL = () => gsap.timeline({ paused: true });

  function initialStates() {
    gsap.set(".sc:not(.sc-hero)", { autoAlpha: 0 });
    // wallet (layer positions from the reference)
    gsap.set([".w-circle", ".w-pocket-wrap", ".w-black"], { yPercent: 50 });
    gsap.set(".w-pocket", { rotate: 2 });
    gsap.set(".w-black-inner", { rotate: 40, yPercent: 0 });
    gsap.set(".big-coin", { yPercent: -110, scale: 1, autoAlpha: 0 });
    gsap.set(".w-text-box", { yPercent: 100 });
    gsap.set(".w-cover", { yPercent: -100, autoAlpha: 1 });
    gsap.set(".w-text .u-word path", { drawSVG: "0%" });
    gsap.set(".st-title", { xPercent: -50, yPercent: -50 });
    // who
    gsap.set([".who-2", ".who-3"], { autoAlpha: 0 });
    gsap.set(lines(".who-big"), { yPercent: 100, opacity: 0 });
    gsap.set([".who-label"], { autoAlpha: 0 });
    gsap.set(".who-statement svg path", { drawSVG: "0%" });
    // purpose
    gsap.set(".pur-2", { autoAlpha: 0 });
    gsap.set(".sc-purpose", { yPercent: 100 });
    gsap.set(".jc-line", { drawSVG: "0%" });
    gsap.set(lines(".jc-title"), { yPercent: 100, opacity: 0 });
    // client
    gsap.set(".sc-client", { yPercent: 100 });
    gsap.set(lines(".cl-title"), { yPercent: 100, opacity: 0 });
    gsap.set(".cl-coins .coin", { scale: 0 });
    gsap.set(".cl-text", { autoAlpha: 0 });
    gsap.set(".cl-text .u-word path", { drawSVG: "0%" });
    gsap.set(".carousel", { autoAlpha: 0 });
    // independent
    gsap.set(".sc-indep .scard .u-word path", { drawSVG: "0%" });
    gsap.set(".ind-circle", { scale: 0 });
    gsap.set(".indep-title", { autoAlpha: 0 });
    gsap.set(".indep-title .c-word path", { drawSVG: "0%" });
    gsap.set(".sc-indep .scard", CARD.below);
    gsap.set(".ind-bg svg", { autoAlpha: 0 });
    // strive
    gsap.set(".sc-strive", { clipPath: "circle(0% at 50% 100%)" });
    gsap.set(lines(".st-title"), { yPercent: 100, opacity: 0 });
    gsap.set(".st-step", { autoAlpha: 0 });
    gsap.set(".st-step .u-word path", { drawSVG: "0%" });
    gsap.set(".st-coins .coin", { scale: 0 });
    // team
    gsap.set(".sc-team", { yPercent: 100 });
    gsap.set(lines(".team-title"), { yPercent: 100, opacity: 0 });
    gsap.set(".team-text .label, .team-text p", { autoAlpha: 0 });
    gsap.set(".person", { autoAlpha: 0 });
    // partners
    gsap.set(".pt-circle", { scale: 0 });
    gsap.set(lines(".pt-title h2"), { yPercent: 100, opacity: 0 });
    gsap.set(".pt-title .label", { autoAlpha: 0 });
    gsap.set(".ins", { y: 72, autoAlpha: 0 });
    // footer
    gsap.set(".sc-footer", { yPercent: 100 });
    gsap.set(".ft-line", { drawSVG: "0%" });
  }

  function buildTimelines() {
    let t;
    /* 1 → 2  the wallet rises, the slot swings in, the coin comes down from above */
    t = TL(); T[1] = t; t.data = { fwd: 1.125, rev: 1.2 };
    show(t, ".sc-wallet", 0.001);
    show(t, ".big-coin", 0.1);
    FT(t, [".w-circle", ".w-pocket-wrap"], { yPercent: 50 }, { yPercent: 0, duration: 1.3, ease: "power1.out" }, 0);
    FT(t, ".w-black", { yPercent: 50 }, { yPercent: 0, duration: 1.3, ease: "power1.out" }, 0);
    FT(t, ".w-black-inner", { rotate: 40 }, { rotate: 0, duration: 1.35, ease: "power1.out" }, 0.2);
    FT(t, ".big-coin", { yPercent: -110 }, { yPercent: -78, duration: 1.4, ease: "power1.out" }, 0.1);
    FT(t, ".w-text-box", { yPercent: 100 }, { yPercent: 0, duration: 1.2, ease: "power1.out" }, 0.2);
    draw(t, ".w-text .u-word path", 1, 1);
    FT(t, [".hero-art", ".scroll-cue"], { autoAlpha: 1 }, { autoAlpha: 0, duration: 1 }, 0);

    /* 2 → 3  the coin drops into the pocket, then the whole wallet slides away */
    t = TL(); T[2] = t; t.data = { fwd: 0.95, rev: 0.95 };
    FT(t, ".w-pocket", { yPercent: 0 }, { yPercent: 28.6, duration: 1.03, ease: "power1.out" }, 0);
    FT(t, ".big-coin", { scale: 1 }, { scale: 0.39, duration: 0.7, ease: "power1.out" }, 0);
    FT(t, ".big-coin", { yPercent: -78 }, { yPercent: 15, duration: 1.175, ease: "power1.out" }, 0);
    FT(t, ".w-black-inner", { yPercent: 0 }, { yPercent: 9.8, duration: 1.05, ease: "power1.out" }, 0);
    FT(t, ".w-circle", { yPercent: 0 }, { yPercent: -60, duration: 0.95, ease: "power1.out" }, 0);
    FT(t, ".w-cover", { yPercent: -100 }, { yPercent: 0, duration: 0.45, ease: "power3.out" }, 0);
    hide(t, ".w-text", 0.45);
    show(t, ".sc-who", 0.4);
    FT(t, ".sc-wallet", { yPercent: 0 }, { yPercent: -140, duration: 1.1, ease: "power3.inOut" }, 1);
    hide(t, [".sc-wallet", ".sc-hero"], 2.15);
    rise(t, lines(".who-big"), 1.05);
    label(t, ".who-label", 1.6);

    /* 3 → 4  the 8 in our name */
    t = TL(); T[3] = t;
    sink(t, lines(".who-big"), 0);
    FT(t, ".who-label", { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.45 }, 0);
    show(t, ".who-2", 0.45);
    hide(t, ".who-1", 0.8);
    FT(t, ".who-statement", { y: 90, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, ease: "power3.out" }, 0.5);
    draw(t, ".who-statement .c-word path", 1.2, 1.1);
    draw(t, ".who-statement .ul path", 1.45, 0.6, 0.14);

    /* 4 → 5  photo card rises */
    t = TL(); T[4] = t;
    FT(t, ".who-statement", { y: 0, autoAlpha: 1 }, { y: -90, autoAlpha: 0, duration: 0.8, ease: "power2.in" }, 0);
    show(t, ".who-3", 0.3);
    hide(t, ".who-2", 0.8);
    FT(t, ".photo-card", { yPercent: 70, scale: 0.75, autoAlpha: 0 }, { yPercent: 0, scale: 1, autoAlpha: 1, duration: 1.4, ease: "power3.out" }, 0.3);
    FT(t, ".photo-card .pc-btn", { scale: 0 }, { scale: 1, duration: 0.7, ease: "back.out(1.8)" }, 1.1);
    FT(t, ".photo-card figcaption", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8 }, 1.2);

    /* 5 → 6  a wall of balls brings in the extra-mile chart */
    t = TL(); T[5] = t;
    show(t, ".sc-purpose", 0.001);
    FT(t, ".sc-purpose", { yPercent: 100 }, { yPercent: 0, duration: 1.3, ease: "power1.inOut" }, 0.1);
    ballRows(t, ".sc-purpose", 0.1);
    FT(t, ".photo-card", { scale: 1 }, { scale: 0.85, duration: 1.35, ease: "power1.inOut" }, 0);
    FT(t, ".sc-who", { yPercent: 0 }, { yPercent: -35, duration: 1.5, ease: "power1.inOut" }, 0.2);
    hide(t, ".sc-who", 1.5);
    show(t, ".pur-2", 0.55);
    FT(t, ".jc-grid span", { scaleY: 0 }, { scaleY: 1, duration: 0.9, ease: "power2.out", stagger: 0.06 }, 0.55);
    FT(t, ".jc-x li span", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.08 }, 0.7);
    rise(t, lines(".jc-title"), 0.8);
    FT(t, ".jc-line", { drawSVG: "0%" }, { drawSVG: "100%", duration: 2.2, ease: "none" }, 0.95);
    FT(t, ".jc-dots i", { scale: 0 }, { scale: 1, duration: 0.45, ease: "back.out(2)", stagger: 0.33 }, 0.95);
    FT(t, ".jc-cap", { autoAlpha: 0 }, { autoAlpha: 0.7, duration: 0.8 }, 1.6);

    /* 6 → 7  cream panel rises inside the frame */
    t = TL(); T[6] = t;
    show(t, ".sc-client", 0.001);
    FT(t, ".sc-client", { yPercent: 100 }, { yPercent: 0, duration: 1.3, ease: "power2.inOut" }, 0);
    FT(t, ".sc-purpose", { yPercent: 0 }, { yPercent: -25, duration: 1.3, ease: "power2.inOut" }, 0.05);
    hide(t, ".sc-purpose", 1.35);
    rise(t, lines(".cl-title"), 0.75);
    FT(t, ".cl-coins .coin", { scale: 0 }, { scale: 1, duration: 0.6, ease: "back.out(2)", stagger: { each: 0.07, from: "random" } }, 1.1);
    FT(t, ".cl-text", { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: "power2.out" }, 1.1);
    draw(t, ".cl-text .u-word path", 1.7, 0.9);

    /* 7 → 8  service balls roll in */
    t = TL(); T[7] = t;
    FT(t, ".cl-coins .coin", { scale: 1 }, { scale: 0, duration: 0.4, ease: "power2.in", stagger: 0.03 }, 0);
    FT(t, ".cl-text", { y: 0, autoAlpha: 1 }, { y: -30, autoAlpha: 0, duration: 0.5 }, 0);
    FT(t, ".carousel", { autoAlpha: 0, x: vw(70) }, { autoAlpha: 1, x: 0, duration: 1.3, ease: "power3.out" }, 0.3);
    FT(t, ".ball", { rotate: 25 }, { rotate: 0, duration: 1.3, ease: "power3.out", stagger: 0.06 }, 0.3);

    /* 8 → 9  paper circle from the right: independent advice */
    t = TL(); T[8] = t;
    show(t, ".sc-indep", 0.001);
    FT(t, ".ind-circle", { scale: 0 }, { scale: 1, duration: 1.5, ease: "power2.inOut" }, 0);
    hide(t, ".sc-client", 1.5);
    FT(t, ".ind-bg svg", { autoAlpha: 0, rotate: 30, scale: 0.85 }, { autoAlpha: 1, rotate: 0, scale: 1, duration: 1.8, ease: "power2.out", stagger: 0.15 }, 0.6);
    FT(t, ".indep-title", { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.3, ease: "power3.out" }, 0.85);
    draw(t, ".indep-title .c-word path", 1.5, 1.2);
    const iC = $$(".sc-indep .scard");
    card(t, iC[0], "below", "front", 0.9, 1.2, "power3.out");
    card(t, iC[1], "below", "back1", 1.0, 1.2, "power3.out");
    card(t, iC[2], "below", "back2", 1.1, 1.2, "power3.out");
    draw(t, $(".u-word path", iC[0]), 1.8, 0.9);

    /* 9 → 10, 10 → 11 */
    t = TL(); T[9] = t;
    card(t, iC[0], "front", "gone", 0);
    card(t, iC[1], "back1", "front", 0.3, 1);
    card(t, iC[2], "back2", "back1", 0.38, 1);
    draw(t, $(".u-word path", iC[1]), 1.05, 0.9);
    t = TL(); T[10] = t;
    card(t, iC[1], "front", "gone", 0);
    card(t, iC[2], "back1", "front", 0.3, 1);
    draw(t, $(".u-word path", iC[2]), 1.05, 0.9);

    /* 11 → 12  cream opens as a circle; coins will fall */
    t = TL(); T[11] = t;
    show(t, ".sc-strive", 0.001);
    FT(t, ".sc-strive", { clipPath: "circle(0% at 50% 100%)" }, { clipPath: "circle(142% at 50% 100%)", duration: 1.45, ease: "power2.inOut" }, 0);
    hide(t, ".sc-indep", 1.45);
    rise(t, lines(".st-title"), 0.7);

    /* 12 → 13 */
    t = TL(); T[12] = t;
    FT(t, ".phys", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: vh(30), duration: 0.9, ease: "power2.in" }, 0);
    FT(t, ".st-title", { x: 0, y: 0, scale: 1 }, { x: () => $(".st-title").offsetWidth / 2 - window.innerWidth * 0.41, y: vh(-10), scale: 0.48, duration: 1.25, ease: "power3.inOut" }, 0.1);
    FT(t, ".st-step:nth-child(1)", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1, ease: "power2.out" }, 0.8);
    draw(t, ".st-step:nth-child(1) .u-word path", 1.4, 0.9);
    coinsTo(t, null, "A", 0.9);

    /* 13 → 14, 14 → 15 */
    t = TL(); T[13] = t;
    FT(t, ".st-step:nth-child(1)", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.5, ease: "power2.in" }, 0);
    FT(t, ".st-step:nth-child(2)", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1, ease: "power2.out" }, 0.45);
    draw(t, ".st-step:nth-child(2) .u-word path", 1.0, 0.9);
    coinsTo(t, "A", "B", 0.2);
    t = TL(); T[14] = t;
    FT(t, ".st-step:nth-child(2)", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -30, duration: 0.5, ease: "power2.in" }, 0);
    FT(t, ".st-step:nth-child(3)", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1, ease: "power2.out" }, 0.45);
    draw(t, ".st-step:nth-child(3) .u-word path", 1.0, 0.9);
    coinsTo(t, "B", "C", 0.2);

    /* 15 → 16  directors, through a wall of navy balls */
    t = TL(); T[15] = t;
    show(t, ".sc-team", 0.001);
    FT(t, ".sc-team", { yPercent: 100 }, { yPercent: 0, duration: 1.3, ease: "power1.inOut" }, 0);
    ballRows(t, ".sc-team", 0);
    FT(t, ".sc-strive", { yPercent: 0 }, { yPercent: -25, duration: 1.3, ease: "power1.inOut" }, 0.05);
    hide(t, ".sc-strive", 1.35);
    rise(t, lines(".team-title"), 0.65);
    label(t, ".team-text .label", 0.95);
    FT(t, ".team-text p", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1 }, 1.1);
    FT(t, ".person", { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: "power3.out", stagger: 0.06 }, 0.55);
    FT(t, ".person img", { filter: "blur(14px)" }, { filter: "blur(0px)", duration: 1.4, ease: "power2.out", stagger: 0.06 }, 0.6);

    /* 16 → 17  explore: deep-green circle from below */
    t = TL(); T[16] = t;
    show(t, ".sc-partners", 0.001);
    FT(t, ".pt-circle", { scale: 0 }, { scale: 1, duration: 1.45, ease: "power2.inOut" }, 0);
    hide(t, ".sc-team", 1.45);
    rise(t, lines(".pt-title h2"), 0.75);
    label(t, ".pt-title .label", 1.0);

    /* 17 → 18  insight cards rise */
    t = TL(); T[17] = t;
    FT(t, ".pt-title", { yPercent: 0, autoAlpha: 1 }, { yPercent: -8, autoAlpha: 0, duration: 0.55, ease: "power2.inOut" }, 0);
    FT(t, ".ins", { y: 72, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: "power3.out", stagger: 0.12 }, 0.15);

    /* 18 → 19  closing panel */
    t = TL(); T[18] = t;
    show(t, ".sc-footer", 0.001);
    FT(t, ".sc-footer", { yPercent: 100 }, { yPercent: 0, duration: 1.3, ease: "power3.inOut" }, 0);
    FT(t, ".sc-footer .site-footer", { scale: 1.25 }, { scale: 1, duration: 1.6, ease: "power2.out" }, 0.1);
    FT(t, ".sc-partners", { yPercent: 0 }, { yPercent: -20, duration: 1.3, ease: "power3.inOut" }, 0);
    hide(t, ".sc-partners", 1.35);
    FT(t, ".ft-cta > *, .ft-contact > div", { y: 40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1, ease: "power2.out", stagger: 0.05 }, 0.6);
    draw(t, ".ft-line", 1.35, 1.4);
  }

  /* ---------- physics coins (step 12) ---------- */
  const phys = { engine: null, bodies: [], raf: 0, running: false, r: 40 };
  function physSize() {
    const c = $(".phys"), d = Math.min(2, window.devicePixelRatio || 1);
    c.width = window.innerWidth * d; c.height = window.innerHeight * d;
  }
  function physStart() {
    if (typeof Matter === "undefined") return;
    physStop();
    const { Engine, Bodies, Composite } = Matter;
    const W = window.innerWidth, H = window.innerHeight;
    phys.engine = Engine.create({ gravity: { y: 1.1 } });
    phys.r = Math.max(34, Math.min(80, W * 0.043));
    const wall = { isStatic: true };
    Composite.add(phys.engine.world, [Bodies.rectangle(W / 2, H + 40, W * 2, 80, wall), Bodies.rectangle(-40, H / 2, 80, H * 3, wall), Bodies.rectangle(W + 40, H / 2, 80, H * 3, wall)]);
    phys.bodies = [];
    for (let i = 0; i < 16; i++) {
      const side = 0.5 + Math.random() * 0.46; // the pile settles bottom-right, as in the reference
      const b = Bodies.circle(W * side, -phys.r - i * phys.r * 0.9 - Math.random() * 80, phys.r, { restitution: 0.42, friction: 0.04, frictionAir: 0.008, density: 0.002 });
      phys.bodies.push(b);
    }
    Composite.add(phys.engine.world, phys.bodies);
    phys.running = true;
    gsap.set(".phys", { autoAlpha: 1, y: 0 });
    let last = performance.now(), t0 = last;
    const ctx = $(".phys").getContext("2d");
    const loop = (now) => {
      if (!phys.running) return;
      Engine.update(phys.engine, Math.min(1000 / 60, now - last));
      last = now;
      const d = Math.min(2, window.devicePixelRatio || 1);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (const b of phys.bodies) {
        ctx.fillStyle = "#e6ff75";
        ctx.beginPath(); ctx.arc(b.position.x, b.position.y, phys.r, 0, Math.PI * 2); ctx.fill();
      }
      if (now - t0 < 9000) phys.raf = requestAnimationFrame(loop);
      else phys.running = false;
    };
    phys.raf = requestAnimationFrame(loop);
  }
  function physStop() {
    phys.running = false;
    cancelAnimationFrame(phys.raf);
    if (phys.engine) { Matter.Engine.clear(phys.engine); phys.engine = null; }
  }

  /* ---------- carousel (step 8) ---------- */
  const car = { x: 0, max: 0, to: null, edgeGesture: -1 };
  function carMeasure() {
    const tr = $(".car-track");
    car.max = Math.max(0, tr.scrollWidth - window.innerWidth + window.innerWidth * 0.1);
  }
  function carSet(x, instant) {
    const previousX = car.x;
    car.x = Math.max(0, Math.min(car.max, x));
    // the swipe that reaches the first or last card does not also leave the carousel
    if (Math.abs(car.x - previousX) > 0.1 && (car.x < 2 || car.x > car.max - 2)) car.edgeGesture = gest.id;
    if (instant) gsap.set(".car-track", { x: -car.x }); else car.to(-car.x);
    const balls = $$(".ball"), idx = car.max ? Math.round((car.x / car.max) * (balls.length - 1)) : 0;
    balls.forEach((b, i) => b.classList.toggle("is-active", i === idx));
  }

  /* ---------- step changes ---------- */
  function applyStep(s, dir) {
    document.body.dataset.step = s;
    gsap.delayedCall(dir > 0 ? 0.6 : 0.4, () => { if (step === s) document.body.dataset.hdr = THEME[s]; });
    gsap.to(".progress span", { scaleY: s / TOTAL, duration: 1, ease: "power2.out" });
    const cur = SECTION_OF[s];
    $$(".sc").forEach((sec) => { sec.inert = !sec.classList.contains("sc-" + cur); });
    if (s === 12) gsap.delayedCall(dir > 0 ? 1.0 : 0.2, () => step === 12 && physStart());
    else if (phys.running || phys.engine) gsap.delayedCall(0.9, () => step !== 12 && physStop());
    if (s === 8 && dir > 0) { carMeasure(); carSet(0, true); }
    if (s === 8 && dir < 0) { carMeasure(); carSet(car.max, true); }
  }

  // GSAP stores "reversed" as a negative timeScale, so any speed change must keep the sign;
  // otherwise a reversing transition silently flips back to playing forward.
  function speedUp(tl, speed) {
    const cur = tl.timeScale();
    tl.timeScale((cur < 0 ? -1 : 1) * Math.min(Math.max(Math.abs(cur), speed), 6));
  }

  function run(i, dir) {
    const tl = T[i];
    const currentTransition = ++transitionId;
    // A transition still finishing its tail wraps up in 0.3s rather than overlapping the next.
    if (activeTl && activeTl !== tl && activeTl.isActive()) {
      const left = activeTl.reversed() ? activeTl.time() : activeTl.duration() - activeTl.time();
      speedUp(activeTl, left / 0.3);
    }
    activeTl = tl;
    busy = true;
    stepGesture = gest.id;
    const sp = tl.data || {};
    const rush = queued ? FEEL.rush : 1;
    if (dir > 0) { tl.timeScale((sp.fwd || 1) * FEEL.fwd * rush).play(); step = i + 1; } else { tl.timeScale(((sp.rev || 1.2) / 1.2) * FEEL.rev * rush).reverse(); step = i; }
    applyStep(step, dir);
    // Accept the next move once the main motion has landed (under half way), not after the
    // decorative tail; moves made before then are queued and run from here.
    const lock = Math.max(0.4, Math.min((tl.duration() / Math.abs(tl.timeScale())) * 0.42, 0.85));
    gsap.delayedCall(lock, () => {
      if (!busy || currentTransition !== transitionId) return;
      busy = false;
      drain();
    });
  }
  // Run queued moves. A carousel move starts no transition, so keep draining after a beat;
  // moves older than 1.5s are dropped so nothing fires long after the user has stopped.
  function drain() {
    if (!queued || busy) return;
    if (performance.now() - queuedAt > 1500) { queued = 0; return; }
    const d = Math.sign(queued);
    queued -= d;
    const before = transitionId;
    go(d);
    if (transitionId === before && queued) gsap.delayedCall(0.3, drain);
  }
  function next() { if (step < TOTAL) run(step, 1); }
  function prev() { if (step > 1) run(step - 1, -1); }

  function jumpTo(target) {
    target = Math.max(1, Math.min(TOTAL, target));
    if (!ready || busy || target === step) return;
    queued = 0;
    if (target > step) {
      // pause first: a finished timeline left un-paused would start playing again from the new playhead
      for (let i = step; i < target - 1; i++) T[i].pause().progress(1);
      step = target - 1;
      run(target - 1, 1);
    } else {
      for (let i = step - 1; i > target; i--) T[i].pause().progress(0);
      step = target + 1;
      run(target, -1);
    }
  }
  window.fin8GoToStep = (n) => jumpTo(n);

  // Move one scene, or one card while the service carousel still has cards to show.
  function go(dir) {
    if (step === 8) {
      const card = window.innerWidth * 0.52; // two cards per swipe
      if (dir > 0 && car.x < car.max - 2) { carSet(car.x + card); return; }
      if (dir < 0 && car.x > 2) { carSet(car.x - card); return; }
    }
    dir > 0 ? next() : prev();
  }

  function intent(dir, swiped) {
    if (!ready || window.FIN8_LOCK) return;
    if (swiped) {
      if (gest.used === gest.id) return; // this swipe already moved a scene; the rest is momentum
      if (step === 8 && !busy) {
        if (dir > 0 && car.x < car.max - 2) return; // the swipe is scrolling the carousel
        if (dir < 0 && car.x > 2) return;
        if (car.edgeGesture === gest.id) return;
      }
      gest.used = gest.id;
      gest.mark = gest.sum;
    }
    if (busy) {
      queued = Math.sign(queued) === dir ? Math.max(-FEEL.maxQueue, Math.min(FEEL.maxQueue, queued + dir)) : dir;
      queuedAt = performance.now();
      if (activeTl && activeTl.isActive()) speedUp(activeTl, Math.min(Math.abs(activeTl.timeScale()) * FEEL.rush, 4));
      return;
    }
    go(dir);
  }

  function initScenes() {
    initialStates();
    buildTimelines();
    car.to = gsap.quickTo(".car-track", "x", { duration: 1, ease: "power1" });
    carMeasure();
    physSize();
    applyStep(1, 1);
    document.body.dataset.hdr = "light";

    window.addEventListener("wheel", trackWheel, { passive: true, capture: true });
    window.addEventListener("touchstart", () => { gest.id++; }, { passive: true, capture: true });
    Observer.create({
      target: window,
      type: "wheel,touch",
      wheelSpeed: -1,
      tolerance: 10,
      preventDefault: true,
      ignore: ".menu-panel, .popup, .dir-pop",
      onUp: () => intent(1, true),
      onDown: () => intent(-1, true),
      onChange: (self) => {
        // momentum from the swipe that opened the carousel does not scroll it
        if (step === 8 && ready && !busy && !window.FIN8_LOCK && gest.id !== stepGesture) carSet(car.x - self.deltaY * 1.2);
      },
    });

    document.addEventListener("keydown", (e) => {
      if (window.FIN8_LOCK || e.defaultPrevented || e.target.closest("input, textarea, select, [contenteditable]")) return;
      const k = e.key;
      const fwd = k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey);
      const back = k === "ArrowUp" || k === "PageUp" || (k === " " && e.shiftKey);
      if (step === 8 && (k === "ArrowRight" || k === "ArrowLeft")) { e.preventDefault(); carSet(car.x + (k === "ArrowRight" ? 1 : -1) * window.innerWidth * 0.26); return; }
      if (fwd || back) {
        if (k === " " && e.target.closest("button, a")) return;
        e.preventDefault();
        if (step === 8 && fwd && car.x < car.max - 2) { carSet(car.x + window.innerWidth * 0.26); return; }
        if (step === 8 && back && car.x > 2) { carSet(car.x - window.innerWidth * 0.26); return; }
        intent(fwd ? 1 : -1, false);
      } else if (k === "Home") { e.preventDefault(); jumpTo(1); }
      else if (k === "End") { e.preventDefault(); jumpTo(TOTAL); }
    });

    $(".scroll-cue").addEventListener("click", () => intent(1, false));
    // in-page links to home chapters
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"], a[href^="index.html#"]');
      if (!a) return;
      const id = a.getAttribute("href").split("#")[1];
      if (JUMPS[id]) { e.preventDefault(); window.fin8CloseMenu && window.fin8CloseMenu(); setTimeout(() => jumpTo(JUMPS[id]), 200); }
    });
  }

  /* ======================================================================
     Boot
     ====================================================================== */
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  preHero();
  if (!REDUCED) html.style.overflow = "hidden";

  fontsReady.then(() => {
    if (SCENES) initScenes();
    return preloader();
  }).then(() => {
    const intro = heroIntro();
    if (!SCENES) html.style.overflow = "";
    intro.then(() => {
      if (SCENES) {
        ready = true;
        const id = location.hash.slice(1);
        if (JUMPS[id] && JUMPS[id] > 1) jumpTo(JUMPS[id]);
      }
    });
    if (!SCENES) initFlow();
  });

  // leaving/entering the desktop breakpoint swaps layouts: reload into the right one
  let rT;
  window.addEventListener("resize", () => {
    clearTimeout(rT);
    rT = setTimeout(() => {
      const want = !REDUCED && window.innerWidth >= 1025 && window.innerHeight >= 560;
      if (want !== SCENES) { location.reload(); return; }
      if (SCENES) { carMeasure(); carSet(car.x, true); physSize(); placeJourneyDots(); }
    }, 250);
  });
})();
