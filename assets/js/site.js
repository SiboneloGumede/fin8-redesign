/* ==========================================================================
   Fin8 redesign: shared behaviour (all pages)
   Header, side menu, quote popup, footer, Lenis smooth scroll, and the
   inner-page intro + scroll reveals (modelled on cheifs.com).
   ========================================================================== */
(function () {
  "use strict";

  const doc = document.documentElement;
  doc.classList.remove("no-js");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) doc.classList.add("reduced");
  const isMobile = () => window.innerWidth < 1025;
  const page = document.body.dataset.page || "";
  const isHome = page === "home";

  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, CustomEase, Observer);
  // The two custom eases used throughout the reference site
  CustomEase.create("primary", "M0,0 C0.62,0.05 0.1,0.99 1,1");
  CustomEase.create("primary2", "M0,0 C0.304,0.284 0.114,1.106 1,1.01");

  /* ---------------------------------------------------------------------
     Icons + logo
     --------------------------------------------------------------------- */
  const I = {
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chev: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" fill="none" stroke-linecap="round"/></svg>',
    burger: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="b-top" d="M5 9.5h14" stroke-linecap="round"/><path class="b-bot" d="M5 14.5h14" stroke-linecap="round"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12M6.5 10.5 12 16l5.5-5.5M5 20h14" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    out: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  window.FIN8_ICONS = I;

  function logoSVG(opts = {}) {
    const L = window.FIN8_LOGO;
    const vbW = opts.markOnly ? L.markW : L.w;
    return `<svg class="logo-svg" viewBox="0 0 ${vbW} ${L.h}" role="img" aria-label="Fin8 Independent Financial Advisers">
      <path class="lg-b" d="${L.blue}"/><path class="lg-o" d="${L.orange}"/>
      ${opts.markOnly ? "" : `<path class="lg-word" d="${L.word}"/><path class="lg-tag" d="${L.tag}"/>`}</svg>`;
  }
  window.fin8LogoSVG = logoSVG;

  /* ---------------------------------------------------------------------
     Shared content
     --------------------------------------------------------------------- */
  const PDF = "https://fin8.co.za/wp-content/uploads/2025/08/";
  const legal = [
    ["PAIA manual", PDF + "FIN8-PAIA.pdf"],
    ["Personal Information Protection (POPIA)", PDF + "POPIA-Privacy-Statement.pdf"],
    ["Complaints Management Policy", PDF + "COMPLAINTS-MANAGEMENT.pdf"],
    ["Conflict of Interest Policy", PDF + "CONFLICT-OF-INTEREST.pdf"],
  ];
  const audience = [
    ["Clients", "services.html"],
    ["Independent advisers", "academy.html#join"],
    ["Learners &amp; interns", "academy.html"],
    ["Referral agents", "contact.html?type=referral#enquiry"],
  ];
  const homeJumps = [
    ["Who we are", 3, "who"],
    ["How we work", 6, "how"],
    ["Our offering", 8, "offering"],
    ["Our team", 16, "team"],
    ["Contact us", 19, "contact"],
  ];

  function header() {
    const cur = (p) => (page === p ? ' aria-current="page"' : "");
    return `
    <header class="hdr" id="hdr">
      <a class="logo" href="index.html" aria-label="Fin8 home">${logoSVG()}</a>
      <div class="hdr-right">
        <nav class="main-nav" aria-label="Main">
          <div class="dd">
            <button class="dd-title" aria-expanded="false"><span>Fin8 For</span>${I.chev}</button>
            <div class="dd-box">${audience.map(([t, h]) => `<a href="${h}">${t}</a>`).join("")}</div>
          </div>
          <a href="about.html"${cur("about")}>About us</a>
          <a href="services.html"${cur("services")}>Our services</a>
          <a href="academy.html"${cur("academy")}>Academy</a>
          <a href="contact.html"${cur("contact")}>Contact us</a>
        </nav>
        <button class="icon-btn menu-toggle" aria-label="Open menu" aria-expanded="false">${I.burger}</button>
        <button class="btn quote-open" type="button"><span>Get a Quote</span><i class="btn-ico">${I.arrow}</i></button>
      </div>
    </header>
    <div class="menu-scrim"></div>
    <nav class="menu-panel" aria-label="Menu" aria-hidden="true">
      <button class="menu-close" aria-label="Close menu">${I.close}</button>
      <div class="menu-links">
        ${homeJumps.map(([t, s, h]) => `<a href="index.html#${h}" data-step="${s}"><span class="ml-t">${t}<svg class="ml-ul" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M1 5.4C34 6.6 70 3.9 108 4.6S170 6.2 199 4"/></svg></span></a>`).join("")}
      </div>
      <div class="menu-group"><button>Fin8 for ${I.chev}</button><div class="mg-box"><div>${audience.map(([t, h]) => `<a href="${h}">${t}</a>`).join("")}</div></div></div>
      <div class="menu-group"><button>Pages ${I.chev}</button><div class="mg-box"><div>
        <a href="index.html">Home</a><a href="about.html">About us</a><a href="services.html">Our services</a><a href="academy.html">Fin8 Academy</a><a href="contact.html">Contact us</a></div></div></div>
      <div class="menu-group"><button>Downloads ${I.chev}</button><div class="mg-box"><div>${legal.map(([t, h]) => `<a href="${h}" target="_blank" rel="noopener">${t}${I.down}</a>`).join("")}</div></div></div>
      <div class="menu-foot">
        <button class="btn quote-open" type="button"><span>Get a Quote</span><i class="btn-ico">${I.arrow}</i></button>
        <a class="small" href="mailto:Info@fin8.co.za">or email Info@fin8.co.za</a>
      </div>
    </nav>`;
  }

  function popup() {
    return `
    <div class="popup" id="popup" role="dialog" aria-modal="true" aria-labelledby="popup-title" aria-hidden="true">
      <div class="popup-inner">
        <div class="popup-top"><span class="logo">${logoSVG()}</span><button class="popup-close" aria-label="Close">${I.close}</button></div>
        <div class="popup-body">
          <p class="popup-title serif" id="popup-title">Let’s take the next step<span class="dot">.</span></p>
          <p class="popup-sub">You’re one step away from independent advice. Choose the option that fits you best.</p>
          <div class="popup-step" data-step="1">
            <button class="choice" data-next="2"><span class="circle">${I.arrow}</span>I’m an individual</button>
            <a class="choice" href="contact.html?type=business#enquiry"><span class="circle">${I.arrow}</span>I’m a business or organisation</a>
            <a class="choice" href="contact.html?type=join#enquiry"><span class="circle">${I.arrow}</span>I want to join Fin8</a>
          </div>
          <div class="popup-step" data-step="2" hidden>
            <p class="popup-q">Do you already have a Fin8 adviser?</p>
            <a class="choice" href="contact.html?type=consult#consult"><span class="circle">${I.arrow}</span>Yes</a>
            <a class="choice" href="contact.html?type=personal#enquiry"><span class="circle">${I.arrow}</span>No</a>
          </div>
        </div>
        <p class="popup-note">Please see our <a href="${legal[1][1]}" target="_blank" rel="noopener">POPIA privacy statement</a> to learn how we treat your personal information.</p>
      </div>
    </div>`;
  }

  function footer() {
    const y = new Date().getFullYear();
    return `
    <footer class="site-footer" data-hdr="cream">
      <div class="ft-top">
        <div class="ft-cta">
          <h2 class="serif-light ft-title">Talk to us about insurance advice that goes the <span class="u-word u-ink">extra mile<svg viewBox="0 0 200 20" preserveAspectRatio="none"><path class="ft-line" d="M2 12 C 40 6, 90 4, 198 9"/></svg></span>.</h2>
          <a class="btn reverse" href="contact.html"><i class="btn-ico">${I.arrow}</i><span>Get in touch</span></a>
          <p class="note">Please see our <a href="${legal[1][1]}" target="_blank" rel="noopener">POPIA privacy statement</a> to learn how we treat your personal information.</p>
        </div>
        <div class="ft-contact">
          <div><p class="k">General enquiries</p><p class="v"><a href="mailto:Info@fin8.co.za">Info@fin8.co.za</a></p></div>
          <div><p class="k">Free consultation</p><p class="v"><a href="contact.html#consult">Book with an accredited financial adviser</a></p></div>
          <div><p class="k">Operating hours</p><p class="v">Mon – Fri: 8am – 5pm<br>Sat: 10am – 2pm<br>Sun: Closed</p></div>
        </div>
      </div>
      <div class="ft-bottom">
        <div class="ft-col">
          <p>© ${y} FIN8 Independent Financial Advisers (Pty) Ltd.</p>
          <p>We are a level 2 B-BBEE company.</p>
          <p class="ft-badge"><b>8</b><span>An Authorised Financial Services Provider | FSP 52380</span></p>
        </div>
        <div class="ft-col">
          <p>FIN8 Independent Financial Services (Pty) Ltd is a level 2 B-BBEE, 100% South African owned independent FSP offering a full suite of advisory services in personal and commercial short-term, health and wellness, life and investment insurance for private companies and public sector organisations.</p>
          <p>FIN8 Independent Financial Advisers (Pty) Ltd specialises in value added solutions for today’s clients. Contracts and agencies are held with all major insurance companies.</p>
          <nav class="ft-links" aria-label="Legal">${legal.map(([t, h]) => `<a href="${h}" target="_blank" rel="noopener">${t}</a>`).join("")}</nav>
        </div>
        <div class="ft-col">
          <h3>Want to be part of our growing family?</h3>
          <ul>
            <li><a href="contact.html?type=personal#enquiry">Become a client</a></li>
            <li><a href="academy.html#join">Become an independent financial adviser</a></li>
            <li><a href="academy.html">Join our adviser academy</a></li>
            <li><a href="contact.html?type=referral#enquiry">Become a referral agent</a></li>
          </ul>
        </div>
      </div>
    </footer>`;
  }

  // Inject chrome
  document.body.insertAdjacentHTML("afterbegin", header());
  document.body.insertAdjacentHTML("beforeend", popup());
  document.querySelectorAll("[data-footer]").forEach((el) => (el.innerHTML = footer()));

  /* ---------------------------------------------------------------------
     Header dropdown
     --------------------------------------------------------------------- */
  document.querySelectorAll(".dd").forEach((dd) => {
    const btn = dd.querySelector(".dd-title");
    let t;
    const open = (v) => { dd.classList.toggle("open", v); btn.setAttribute("aria-expanded", v); };
    dd.addEventListener("mouseenter", () => { clearTimeout(t); open(true); });
    dd.addEventListener("mouseleave", () => { t = setTimeout(() => open(false), 180); });
    btn.addEventListener("click", () => open(!dd.classList.contains("open")));
  });

  /* ---------------------------------------------------------------------
     Side menu (slides in from the right, like the reference)
     --------------------------------------------------------------------- */
  const panel = document.querySelector(".menu-panel");
  const toggle = document.querySelector(".menu-toggle");
  let menuOpen = false;
  function openMenu() {
    if (menuOpen) return;
    menuOpen = true;
    document.body.classList.add("menu-open");
    panel.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    gsap.to(panel, { xPercent: -100, x: -14, duration: reduced ? 0 : 0.5, ease: "power2.inOut" });
    gsap.fromTo(panel.querySelectorAll(".menu-links a, .menu-group, .menu-foot"), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: reduced ? 0 : 0.6, stagger: reduced ? 0 : 0.04, ease: "power2.out", delay: reduced ? 0 : 0.15 });
    window.FIN8_LOCK = true;
  }
  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    document.body.classList.remove("menu-open");
    panel.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    gsap.to(panel, { xPercent: 0, x: 0, duration: reduced ? 0 : 0.45, ease: "power2.inOut" });
    window.FIN8_LOCK = false;
  }
  window.fin8CloseMenu = closeMenu;
  toggle.addEventListener("click", (e) => { e.stopPropagation(); openMenu(); });
  panel.querySelector(".menu-close").addEventListener("click", closeMenu);
  document.querySelector(".menu-scrim").addEventListener("click", closeMenu);
  panel.querySelectorAll(".menu-group > button").forEach((b) => b.addEventListener("click", () => b.parentElement.classList.toggle("open")));
  panel.querySelectorAll(".menu-links a[data-step]").forEach((a) => {
    a.addEventListener("click", (e) => {
      if (isHome && typeof window.fin8GoToStep === "function") {
        e.preventDefault();
        closeMenu();
        setTimeout(() => window.fin8GoToStep(+a.dataset.step, a.getAttribute("href").split("#")[1]), 250);
      }
    });
  });

  /* ---------------------------------------------------------------------
     Quote popup (circle reveal from the CTA corner)
     --------------------------------------------------------------------- */
  const pop = document.getElementById("popup");
  let popOpen = false;
  let popupAnimation = null;
  let popupFocusTimer = null;
  function openPopup() {
    if (popOpen) return;
    popupAnimation?.kill();
    clearTimeout(popupFocusTimer);
    closeMenu();
    popOpen = true;
    window.FIN8_LOCK = true;
    pop.setAttribute("aria-hidden", "false");
    pop.querySelectorAll(".popup-step").forEach((s) => (s.hidden = s.dataset.step !== "1"));
    gsap.set(pop, { visibility: "visible" });
    const tl = popupAnimation = gsap.timeline();
    tl.fromTo(pop, { clipPath: "circle(0% at 92% 6%)" }, { clipPath: "circle(150% at 92% 6%)", duration: reduced ? 0 : 1.05, ease: "power2.inOut" })
      .fromTo(pop.querySelectorAll(".popup-title, .popup-sub, .popup-step:not([hidden]) > *, .popup-note"), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: reduced ? 0 : 0.9, stagger: reduced ? 0 : 0.06, ease: "power3.out" }, reduced ? 0 : 0.45);
    popupFocusTimer = setTimeout(() => {
      if (popOpen) pop.querySelector(".popup-close").focus();
    }, reduced ? 0 : 400);
  }
  function closePopup() {
    if (!popOpen) return;
    popOpen = false;
    popupAnimation?.kill();
    clearTimeout(popupFocusTimer);
    popupAnimation = gsap.to(pop, { clipPath: "circle(0% at 92% 6%)", duration: reduced ? 0 : 0.8, ease: "power2.inOut", onComplete: () => { gsap.set(pop, { visibility: "hidden" }); pop.setAttribute("aria-hidden", "true"); window.FIN8_LOCK = false; } });
  }
  document.querySelectorAll(".quote-open").forEach((b) => b.addEventListener("click", openPopup));
  window.fin8OpenPopup = openPopup;
  pop.querySelector(".popup-close").addEventListener("click", closePopup);
  pop.querySelector('[data-next="2"]').addEventListener("click", () => {
    const s1 = pop.querySelector('[data-step="1"]'), s2 = pop.querySelector('[data-step="2"]');
    gsap.to(s1.children, { y: -20, opacity: 0, duration: reduced ? 0 : 0.35, stagger: reduced ? 0 : 0.04, onComplete: () => {
      s1.hidden = true; s2.hidden = false;
      gsap.fromTo(s2.children, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: reduced ? 0 : 0.6, stagger: reduced ? 0 : 0.06, ease: "power3.out" });
    } });
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closePopup(); closeMenu(); } });

  /* ---------------------------------------------------------------------
     Split-line helper (lines slide up out of a mask)
     --------------------------------------------------------------------- */
  function splitLines(el) {
    if (el._split) return el._split.lines;
    el._split = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "sl", autoSplit: false });
    return el._split.lines;
  }
  window.fin8SplitLines = splitLines;

  // Flowing pages may rewrap without switching layout modes. SplitText owns the
  // replacement lines and returned tween so resizing never leaves stale targets.
  function responsiveLines(el, animate) {
    el._split?.revert();
    el._split = SplitText.create(el, {
      type: "lines", mask: "lines", linesClass: "sl", autoSplit: true,
      onSplit(self) { return animate(self.lines); },
    });
  }

  /* ---------------------------------------------------------------------
     Footer: draw the hand-drawn underline on hover of the CTA area
     --------------------------------------------------------------------- */
  document.querySelectorAll(".ft-line").forEach((p) => gsap.set(p, { drawSVG: "0%" }));

  /* ---------------------------------------------------------------------
     Inner pages: Lenis, intro, reveals, header colour, footer reveal
     --------------------------------------------------------------------- */
  let lenis = null;
  function startLenis() {
    if (reduced || typeof Lenis === "undefined") return;
    lenis = new Lenis({ duration: 1.05, wheelMultiplier: 1.3, touchMultiplier: 1.3, smoothWheel: true, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.fin8Lenis = lenis;
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const t = document.querySelector(a.getAttribute("href"));
      if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -20, duration: 1.5 }); }
    }));
  }
  window.fin8StartLenis = startLenis;

  function headerIntro(delay = 0.1) {
    const items = document.querySelectorAll(".hdr .logo, .hdr .main-nav, .hdr .menu-toggle, .hdr .btn");
    gsap.fromTo(items, { yPercent: -200 }, { yPercent: 0, duration: 1.1, delay, ease: "power2.out" });
  }
  window.fin8HeaderIntro = headerIntro;

  function headerTheme() {
    const secs = document.querySelectorAll("[data-hdr]");
    const set = (v) => (document.body.dataset.hdr = v);
    secs.forEach((s) => {
      ScrollTrigger.create({
        trigger: s, start: "top 60px", end: "bottom 60px",
        onEnter: () => set(s.dataset.hdr), onEnterBack: () => set(s.dataset.hdr),
      });
    });
  }

  window.fin8HeaderTheme = headerTheme;

  // a backed header once the page scrolls (narrow screens; see site.css)
  const onScrollHdr = () => document.body.classList.toggle("is-scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScrollHdr, { passive: true });
  onScrollHdr();

  /* ---------------------------------------------------------------------
     Director contact dialog (home + about)
     --------------------------------------------------------------------- */
  function directorDialog() {
    const people = document.querySelectorAll(".person[data-name]");
    if (!people.length) return;
    document.body.insertAdjacentHTML("beforeend", `
      <div class="dir-pop" role="dialog" aria-modal="true" aria-labelledby="dir-name" aria-hidden="true">
        <div class="dir-card">
          <img alt="" width="400" height="446">
          <div class="dir-body">
            <h2 class="serif" id="dir-name"></h2>
            <p class="rl">Director, FIN8 Independent Financial Advisers</p>
            <a class="ln ln-tel" href="#"></a>
            <a class="ln ln-mail" href="#"></a>
            <a class="btn ln-book" href="contact.html#consult"><span>Book a free consultation</span><i class="btn-ico">${I.arrow}</i></a>
          </div>
          <button class="dir-close" type="button" aria-label="Close">${I.close}</button>
        </div>
      </div>`);
    const pop = document.querySelector(".dir-pop");
    let opener = null;
    function open(p) {
      gsap.killTweensOf([pop, pop.querySelector(".dir-card")]);
      opener = p;
      const d = p.dataset;
      pop.querySelector("img").src = d.img;
      pop.querySelector("img").alt = "Portrait of " + d.name;
      pop.querySelector("#dir-name").textContent = d.name;
      const tel = pop.querySelector(".ln-tel"), mail = pop.querySelector(".ln-mail");
      tel.href = "tel:" + d.phone.replace(/\s+/g, "");
      tel.textContent = "Call " + d.phone;
      mail.href = "mailto:" + d.email;
      mail.textContent = d.email;
      pop.querySelector(".ln-book").href = "contact.html?adviser=" + encodeURIComponent(d.name) + "#consult";
      pop.setAttribute("aria-hidden", "false");
      window.FIN8_LOCK = true;
      window.fin8Lenis && window.fin8Lenis.stop();
      gsap.to(pop, { autoAlpha: 1, duration: reduced ? 0 : 0.35 });
      gsap.fromTo(pop.querySelector(".dir-card"), { y: 60, scale: 0.96 }, { y: 0, scale: 1, duration: reduced ? 0 : 0.7, ease: "power3.out" });
      setTimeout(() => {
        if (pop.getAttribute("aria-hidden") === "false") pop.querySelector(".dir-close").focus();
      }, reduced ? 0 : 50);
    }
    function close() {
      if (pop.getAttribute("aria-hidden") === "true") return;
      gsap.killTweensOf([pop, pop.querySelector(".dir-card")]);
      pop.setAttribute("aria-hidden", "true");
      gsap.to(pop, { autoAlpha: 0, duration: reduced ? 0 : 0.3, onComplete: () => { window.FIN8_LOCK = false; window.fin8Lenis && window.fin8Lenis.start(); } });
      opener && opener.focus({ preventScroll: true });
    }
    people.forEach((p) => p.addEventListener("click", () => open(p)));
    pop.querySelector(".dir-close").addEventListener("click", close);
    pop.addEventListener("click", (e) => { if (e.target === pop) close(); });
    document.addEventListener("keydown", (e) => {
      if (pop.getAttribute("aria-hidden") === "true") return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { // keep focus inside
        const f = [...pop.querySelectorAll("a, button")];
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }
  directorDialog();

  function reveals(root = document) {
    // headings: lines rise from a mask
    root.querySelectorAll("[data-split]").forEach((el) => {
      if (!isHome && el.matches(".ip-title")) return; // owned by the hero entrance
      const animate = (lines) => gsap.fromTo(lines, { yPercent: 105, opacity: 0 }, {
        yPercent: 0, opacity: 1, duration: 1.37, ease: "primary", stagger: 0.08,
        scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" },
      });
      if (isHome && doc.classList.contains("scenes")) animate(splitLines(el));
      else responsiveLines(el, animate);
    });
    // labels: up 1em and fade
    root.querySelectorAll("[data-rise]").forEach((el) => {
      gsap.fromTo(el, { y: "1em", autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.37, ease: "primary2", scrollTrigger: { trigger: el, start: "top 90%", toggleActions: "play none none reverse" } });
    });
    // general fades
    root.querySelectorAll("[data-fade]").forEach((el) => {
      gsap.fromTo(el, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, ease: "power2.out", delay: +el.dataset.fade || 0, scrollTrigger: { trigger: el, start: "top 90%", toggleActions: "play none none reverse" } });
    });
    // staggered groups
    root.querySelectorAll("[data-stagger]").forEach((el) => {
      gsap.fromTo(el.children, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1, ease: "power3.out", stagger: 0.07, scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" } });
    });
    // hand-drawn lines
    root.querySelectorAll(".u-word svg path, .c-word svg path, .w-word svg path").forEach((p) => {
      if (p.closest("[data-no-auto]")) return;
      gsap.fromTo(p, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.2, ease: "power2.out", delay: 0.5, scrollTrigger: { trigger: p.closest("h1,h2,h3,p,div"), start: "top 85%", toggleActions: "play none none reverse" } });
    });
    // coin rows pop
    root.querySelectorAll("[data-coins]").forEach((el) => {
      gsap.fromTo(el.children, { scale: 0 }, { scale: 1, duration: 0.7, ease: "back.out(1.8)", stagger: 0.09, scrollTrigger: { trigger: el, start: "top 90%", toggleActions: "play none none reverse" } });
    });
    // rows of balls rising on the top edge of sections
    root.querySelectorAll(".balls-edge").forEach((el) => {
      gsap.fromTo(el.querySelectorAll("i"), { yPercent: 100 }, { yPercent: 0, ease: "none", stagger: { each: 0.02, from: "random" }, scrollTrigger: { trigger: el, start: "top bottom", end: "top 55%", scrub: 1 } });
    });
    // parallax images
    root.querySelectorAll("[data-parallax]").forEach((el) => {
      gsap.fromTo(el, { yPercent: -8, scale: 1.15 }, { yPercent: 8, scale: 1.15, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
  }
  window.fin8Reveals = reveals;

  function footerReveal() {
    const wrap = document.querySelector(".footer-wrap");
    if (!wrap) return;
    const f = wrap.querySelector(".site-footer");
    gsap.fromTo(f, { yPercent: 35, scale: 1.18 }, { yPercent: 0, scale: 1, ease: "power1.out", scrollTrigger: { trigger: wrap, start: "top bottom", end: "bottom bottom", scrub: 1 } });
    const ln = f.querySelector(".ft-line");
    if (ln) gsap.fromTo(ln, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.6, ease: "power2.out", scrollTrigger: { trigger: f, start: "top 40%", toggleActions: "play none none reverse" } });
  }

  function innerIntro() {
    const hero = document.querySelector(".ip-hero");
    if (!hero) return;
    const tl = gsap.timeline({ delay: 0.15 });
    const title = hero.querySelector(".ip-title");
    gsap.set(title, { autoAlpha: 1 });
    responsiveLines(title, (lines) => gsap.fromTo(lines,
      { yPercent: 120, opacity: 0 },
      { yPercent: 0, opacity: 1, ease: "power4.out", duration: 1.37, stagger: 0.08, delay: 0.35 }
    ));
    tl.fromTo(hero.querySelectorAll(".ip-shape"), { scale: 0.6, rotate: -25, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 1.8, ease: "power3.out", stagger: 0.12 }, 0)
      .fromTo(hero.querySelectorAll(".ip-coins i"), { scale: 0, x: (i) => -i * 40 }, { scale: 1, x: 0, duration: 0.9, ease: "back.out(1.6)", stagger: 0.14 }, 0.75)
      .fromTo(hero.querySelectorAll(".ip-text > *"), { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, ease: "power1.out", duration: 1.2, stagger: 0.08 }, 0.9);
    const u = hero.querySelectorAll(".u-word svg path");
    if (u.length) tl.fromTo(u, { drawSVG: "0%" }, { drawSVG: "100%", duration: 1.1, ease: "power2.out" }, 1.6);
  }

  function initInner() {
    startLenis();
    headerIntro(0.1);
    document.body.dataset.hdr = document.querySelector("[data-hdr]")?.dataset.hdr || "dark";
    innerIntro();
    reveals();
    headerTheme();
    footerReveal();
    // contact form pre-selection from ?type=
    window.dispatchEvent(new Event("fin8:ready"));
  }

  // wait for web fonts (stable line splits) and for page scripts that build markup
  const domReady = new Promise((r) => (document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", r, { once: true }) : r()));
  const ready = () => Promise.all([document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(), domReady]);
  if (!isHome) {
    // Hide hero title until split (prevents a flash of unsplit text)
    document.querySelectorAll(".ip-title").forEach((t) => gsap.set(t, { autoAlpha: 0 }));
    if (reduced) {
      document.body.dataset.hdr = "dark";
      ready().then(() => { document.querySelectorAll(".ip-title").forEach((t) => gsap.set(t, { autoAlpha: 1 })); window.dispatchEvent(new Event("fin8:ready")); });
    } else {
      ready().then(initInner);
    }
  }

  // Refresh ScrollTrigger after images load (layout shifts)
  window.addEventListener("load", () => ScrollTrigger.refresh());
})();

// Keep the shared review refinements available on every page, including pages
// still being authored. Explicit page includes are detected to avoid duplicates.
(function loadRefinements() {
  const source = document.currentScript?.src;
  if (!source) return;
  const css = new URL("../css/refinements.css", source).href;
  if (![...document.querySelectorAll('link[rel="stylesheet"]')].some(link => link.href === css)) {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = css;
    link.dataset.fin8Refinements = "";
    document.head.append(link);
  }
  const js = new URL("refinements.js", source).href;
  if (!window.FIN8_REFINEMENTS && ![...document.scripts].some(script => script.src === js)) {
    const script = document.createElement("script");
    script.src = js;
    script.async = false;
    document.body.append(script);
  }
})();
