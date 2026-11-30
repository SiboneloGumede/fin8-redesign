(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const header = document.querySelector('.site-header');
  const menu = document.querySelector('.mobile-menu');
  const menuButton = document.querySelector('.menu-toggle');
  const main = document.querySelector('main');
  const footer = document.querySelector('footer');
  const themes = [...document.querySelectorAll('[data-theme]')];
  let menuOpen = false;
  let scrollTicking = false;
  function updateHeader() {
    if (menuOpen) return;
    const line = header.getBoundingClientRect().height + 1;
    const current = themes.find(section => {
      const rect = section.getBoundingClientRect();
      return rect.top <= line && rect.bottom > line;
    });
    header.classList.toggle('is-scrolled', window.scrollY > 40);
    header.classList.toggle('on-light', current?.dataset.theme === 'light');
    scrollTicking = false;
  }
  function setMenu(open) {
    menuOpen = open;
    document.body.classList.toggle('menu-open', open);
    menu.inert = !open;
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    main.inert = open;
    footer.inert = open;
    if (open) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (menuOpen) menu.querySelector('a').focus();
      }));
    }
    else { menuButton.focus({ preventScroll: true }); updateHeader(); }
  }
  menuButton.addEventListener('click', () => setMenu(!menuOpen));
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (!menuOpen) return;
    if (event.key === 'Escape') { event.preventDefault(); setMenu(false); }
    if (event.key === 'Tab') {
      const focusable = [menuButton, ...menu.querySelectorAll('a, button')];
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 767 && menuOpen) setMenu(false); updateHeader(); });
  window.addEventListener('scroll', () => {
    if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(updateHeader); }
  }, { passive: true });
  updateHeader();

  document.getElementById('year').textContent = new Date().getFullYear();
  const clock = document.querySelector('.local-time');
  const formatTime = new Intl.DateTimeFormat('en-ZA', { timeZone: 'Africa/Johannesburg', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false });
  function showTime() { clock.textContent = `${formatTime.format(new Date())} SAST`; }
  showTime();
  setInterval(showTime, 1000);

  // Keep each service readable in native details elements, with a single active photo.
  const serviceRows = [...document.querySelectorAll('.service-row')];
  const servicePhoto = document.getElementById('service-photo');
  let photoTimer;
  const photoDescriptions = ['A dark, minimal concrete interior with a low bed and a leather chair','Advisers meeting in a boardroom','Reviewing financial documents','Professionals working together','An adviser discussing documents with a client'];
  serviceRows.forEach((row, index) => {
    row.addEventListener('toggle', () => {
      if (!row.open) return;
      serviceRows.forEach(other => { if (other !== row) other.open = false; });
      clearTimeout(photoTimer);
      const swap = () => {
        servicePhoto.src = row.dataset.photo;
        servicePhoto.alt = photoDescriptions[index];
        document.getElementById('service-photo-label').textContent = row.dataset.label;
        servicePhoto.style.opacity = '1';
      };
      if (reduced.matches) swap();
      else { servicePhoto.style.opacity = '0'; photoTimer = setTimeout(swap, 200); }
    });
  });
  document.querySelectorAll('.faq-questions').forEach(group => {
    group.querySelectorAll('details').forEach(item => item.addEventListener('toggle', () => {
      if (item.open) group.querySelectorAll('details').forEach(other => { if (other !== item) other.open = false; });
    }));
  });

  // GSAP is optional: the complete page is visible if scripts fail or motion is reduced.
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  media.add('(prefers-reduced-motion: no-preference)', () => {
    document.querySelectorAll('[data-reveal]:not(.beyond-heading)').forEach(element => {
      gsap.from(element, { y: 32, opacity: 0, duration: 1, ease: 'power2.out', scrollTrigger: { trigger:element, start:'top 90%', once:true } });
    });
    gsap.to('.hero-sculpture', { y: -45, rotateY: 12, ease:'none', scrollTrigger: { trigger:'.hero', start:'top top', end:'bottom top', scrub:1 } });
    gsap.fromTo('.brand-scene-symbol', { rotateY:-12 }, { rotateY:12, ease:'none', scrollTrigger:{trigger:'.brand-scene', start:'top bottom', end:'bottom top', scrub:1} });
  });
  // The next scene moves over the globe as it exits, without adding an empty pin spacer.
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const section = document.querySelector('.earth-section');
    if (!section) return;
    section.classList.add('is-scrolly');
    document.documentElement.classList.add('earth-scrub');
    const canvas = section.querySelector('#earth-canvas');
    const tags = section.querySelectorAll('.globe-tag');
    const spin = { value: 0 };
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: section, start: 'top top', end: () => '+=' + 1.05 * window.innerHeight, pin: true, pinSpacing: false, anticipatePin: 1, scrub: 0.35, invalidateOnRefresh: true }
    });
    const next = document.querySelector('.beyond-section');
    next?.classList.add('earth-next');
    tl.fromTo(spin, { value: -0.22 }, { value: 0.06, duration: 0.6, onUpdate: () => window.motoEarth?.setScrollRotation(spin.value) }, 0)
      .fromTo(canvas, { scale: 1 }, { scale: 0.5, duration: 0.6, ease: 'sine.inOut', transformOrigin: '50% 55%' }, 0)
      .fromTo(canvas, { opacity: 1 }, { opacity: 0, duration: 0.28, ease: 'sine.inOut' }, 0.2)
      .to('.earth-heading', { yPercent: -130, opacity: 0, duration: 0.5 }, 0.08)
      .to(tags, { autoAlpha: 0, y: 24, duration: 0.2, stagger: { amount: 0.2, from: 'random' } }, 0.02)
      .set(tags, { display: 'none', immediateRender: false }, 0.4);
    const incoming = next?.querySelector('.beyond-sticky');
    if (incoming) tl.fromTo(incoming,
      { autoAlpha: 0, y: 32, scale: 0.98 },
      { autoAlpha: 1, y: 0, scale: 1, duration: 0.18, ease: 'power2.out' }, 0.42);
    return () => { section.classList.remove('is-scrolly'); next?.classList.remove('earth-next'); document.documentElement.classList.remove('earth-scrub'); window.motoEarth?.setScrollRotation(0); };
  });
  media.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    gsap.fromTo('.advice-object', { rotateY:-30, rotateZ:-12, y:20 }, { rotateY:18, rotateZ:7, y:-20, ease:'none', scrollTrigger:{trigger:'.beyond-section', start:'top 65%', end:'bottom bottom', scrub:1} });
    gsap.to('.adviser-photo', { yPercent:8, scale:1.15, ease:'none', scrollTrigger:{trigger:'.adviser-section', start:'top bottom', end:'bottom top', scrub:1} });
  });
  window.addEventListener('load', () => {
    ScrollTrigger.refresh();
    const section = document.getElementById(location.hash.slice(1));
    if (section && location.hash !== '#home' && window.scrollY === 0) {
      section.scrollIntoView({ behavior:'instant' });
    }
  }, {once:true});
})();
