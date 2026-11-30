/* Additive keyboard and interaction polish; shared GSAP timelines retain motion ownership. */
(function () {
  "use strict";

  if (window.FIN8_REFINEMENTS) return;
  window.FIN8_REFINEMENTS = true;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches) document.documentElement.classList.add("reduced");

  function init() {
    const menu = document.querySelector(".menu-panel");
    const popup = document.querySelector(".popup");
    const panels = [menu, popup].filter(Boolean);
    const registeredDirectors = new WeakSet();
    const focusSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const openState = new Map();
    const returnFocus = new Map();
    const backgroundInert = new Map();
    let topPanel = null;
    let lastControl = null;
    let scrollLock = null;
    let uid = 0;

    function ensureId(el, prefix) {
      if (!el.id) el.id = prefix + (++uid);
      return el.id;
    }

    function visible(el) {
      return Boolean(el && el.isConnected && !el.closest("[hidden], [inert]") && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).display !== "none");
    }

    function focusable(panel) {
      return [...panel.querySelectorAll(focusSelector)].filter(visible);
    }

    function focusFirst(panel) {
      const first = focusable(panel)[0] || panel;
      if (first === panel && !panel.hasAttribute("tabindex")) panel.tabIndex = -1;
      first.focus({ preventScroll: true });
    }

    function inertBackground(active) {
      const desired = new Set();
      if (active) {
        for (let branch = active; branch.parentElement && branch.parentElement !== document.documentElement; branch = branch.parentElement) {
          for (const sibling of branch.parentElement.children) {
            if (sibling !== branch && !sibling.matches("script, style, link, .menu-scrim")) desired.add(sibling);
          }
        }
      }
      for (const [el, original] of backgroundInert) {
        if (!desired.has(el)) {
          el.inert = original;
          backgroundInert.delete(el);
        }
      }
      for (const el of desired) {
        if (!backgroundInert.has(el)) backgroundInert.set(el, el.inert);
        if (!el.inert) el.inert = true;
      }
    }

    function lockBackgroundScroll(active) {
      if (active && !scrollLock) {
        scrollLock = {
          styles: [document.documentElement, document.body].map(el => ({
            el,
            overflow: el.style.getPropertyValue("overflow"),
            priority: el.style.getPropertyPriority("overflow")
          })),
          gutter: document.documentElement.style.scrollbarGutter,
          lenis: window.fin8Lenis || null,
          lenisStopped: Boolean(window.fin8Lenis?.isStopped)
        };
        for (const { el } of scrollLock.styles) el.style.setProperty("overflow", "hidden");
        document.documentElement.style.scrollbarGutter = "stable";
        if (scrollLock.lenis && !scrollLock.lenisStopped) scrollLock.lenis.stop();
      } else if (!active && scrollLock) {
        for (const { el, overflow, priority } of scrollLock.styles) {
          if (el.style.getPropertyValue("overflow") === "hidden") {
            if (overflow) el.style.setProperty("overflow", overflow, priority);
            else el.style.removeProperty("overflow");
          }
        }
        document.documentElement.style.scrollbarGutter = scrollLock.gutter;
        if (scrollLock.lenis && !scrollLock.lenisStopped) scrollLock.lenis.start();
        scrollLock = null;
      }
    }

    function syncPanels() {
      const previousTop = topPanel;
      const newlyOpened = [];
      for (const panel of panels) {
        const hidden = panel.getAttribute("aria-hidden");
        const style = hidden === null ? getComputedStyle(panel) : null;
        const isOpen = hidden === null
          ? style.visibility !== "hidden" && style.display !== "none" && parseFloat(style.opacity) > .001
          : hidden === "false";
        if (isOpen && !openState.get(panel)) {
          const current = document.activeElement;
          returnFocus.set(panel, current && current !== document.body && !panel.contains(current) ? current : lastControl);
          newlyOpened.push(panel);
        }
        openState.set(panel, isOpen);
        if (isOpen) panel.setAttribute("aria-modal", "true");
        else panel.removeAttribute("aria-modal");
      }
      topPanel = [...panels].reverse().find(panel => openState.get(panel)) || null;
      inertBackground(topPanel);
      panels.forEach(panel => { panel.inert = panel !== topPanel; });
      lockBackgroundScroll(topPanel);
      for (const button of document.querySelectorAll(".quote-open")) {
        button.setAttribute("aria-expanded", String(Boolean(popup && openState.get(popup))));
      }
      if (topPanel && (topPanel !== previousTop || newlyOpened.includes(topPanel))) {
        requestAnimationFrame(() => { if (topPanel && !topPanel.contains(document.activeElement)) focusFirst(topPanel); });
      } else if (!topPanel && previousTop) {
        const target = returnFocus.get(previousTop);
        requestAnimationFrame(() => {
          if (topPanel) return;
          const fallback = document.querySelector(".menu-toggle");
          if (visible(target)) target.focus({ preventScroll: true });
          else if (visible(fallback)) fallback.focus({ preventScroll: true });
        });
      }
    }

    if (menu) {
      const id = ensureId(menu, "fin8-menu-");
      menu.setAttribute("role", "dialog");
      if (!menu.hasAttribute("aria-label")) menu.setAttribute("aria-label", "Menu");
      document.querySelectorAll(".menu-toggle").forEach(button => {
        button.setAttribute("aria-controls", id);
        button.setAttribute("aria-haspopup", "dialog");
      });
    }
    if (popup) {
      const id = ensureId(popup, "fin8-quote-");
      popup.setAttribute("role", "dialog");
      document.querySelectorAll(".quote-open").forEach(button => {
        button.setAttribute("aria-controls", id);
        button.setAttribute("aria-haspopup", "dialog");
      });
    }

    // Record the opener before the existing click handlers move focus or close a menu.
    document.addEventListener("click", event => {
      const control = event.target.closest("a, button");
      if (control) lastControl = control;
    }, true);

    document.addEventListener("keydown", event => {
      if (event.key !== "Tab" || !topPanel || event.defaultPrevented) return;
      const items = focusable(topPanel);
      if (!items.length) {
        event.preventDefault();
        focusFirst(topPanel);
        return;
      }
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || !topPanel.contains(document.activeElement))) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && (document.activeElement === last || !topPanel.contains(document.activeElement))) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    });

    document.addEventListener("focusin", event => {
      if (topPanel && !topPanel.contains(event.target)) focusFirst(topPanel);
    });

    const panelObserver = new MutationObserver(records => {
      syncPanels();
      for (const record of records) {
        const step = record.target;
        const advancedStep = lastControl?.hasAttribute("data-next") && popup?.contains(lastControl);
        if (record.attributeName === "hidden" && step.matches(".popup-step") && !step.hidden && topPanel === popup && advancedStep) {
          requestAnimationFrame(() => { if (topPanel === popup && !step.hidden) focusFirst(step); });
        }
      }
    });
    panels.forEach(panel => panelObserver.observe(panel, { attributes: true, attributeFilter: ["aria-hidden", "hidden"], subtree: true }));
    panels.forEach(panel => panel.setAttribute("data-lenis-prevent", ""));

    function registerDirector(panel) {
      if (registeredDirectors.has(panel)) return;
      registeredDirectors.add(panel);
      panels.push(panel);
      const id = ensureId(panel, "fin8-director-");
      panel.setAttribute("role", "dialog");
      panel.setAttribute("data-lenis-prevent", "");
      const title = panel.querySelector(".dir-body h2");
      if (title && !panel.hasAttribute("aria-labelledby")) panel.setAttribute("aria-labelledby", ensureId(title, "fin8-director-name-"));
      else if (!title && !panel.hasAttribute("aria-label")) panel.setAttribute("aria-label", "Director details");
      const close = panel.querySelector(".dir-close");
      if (close && !close.hasAttribute("aria-label")) close.setAttribute("aria-label", "Close director details");
      document.querySelectorAll("button.person, a.person, .person[role='button']").forEach(button => {
        button.setAttribute("aria-controls", id);
        button.setAttribute("aria-haspopup", "dialog");
      });
      panelObserver.observe(panel, {
        attributes: true,
        attributeFilter: panel.hasAttribute("aria-hidden") ? ["aria-hidden", "hidden"] : ["aria-hidden", "hidden", "style"]
      });
      syncPanels();
    }
    document.querySelectorAll(".dir-pop").forEach(registerDirector);
    // Homepage scripts may create the director dialog after this shared module.
    new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof Element)) continue;
          if (node.matches(".dir-pop")) registerDirector(node);
          node.querySelectorAll(".dir-pop").forEach(registerDirector);
        }
      }
    }).observe(document.body, { childList: true });
    syncPanels();

    document.querySelectorAll(".menu-group").forEach(group => {
      const button = group.querySelector(":scope > button");
      const content = group.querySelector(".mg-box");
      if (!button || !content) return;
      button.setAttribute("aria-controls", ensureId(content, "fin8-menu-group-"));
      function sync() {
        const expanded = group.classList.contains("open");
        button.setAttribute("aria-expanded", String(expanded));
        content.setAttribute("aria-hidden", String(!expanded));
        content.inert = !expanded;
      }
      new MutationObserver(sync).observe(group, { attributes: true, attributeFilter: ["class"] });
      sync();
    });

    document.querySelectorAll(".dd").forEach(dropdown => {
      const button = dropdown.querySelector(".dd-title");
      const content = dropdown.querySelector(".dd-box");
      if (!button || !content) return;
      button.setAttribute("aria-controls", ensureId(content, "fin8-dropdown-"));
      function close() {
        dropdown.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
      }
      dropdown.addEventListener("keydown", event => {
        if (event.key === "Escape" && dropdown.classList.contains("open")) {
          event.preventDefault();
          close();
          button.focus({ preventScroll: true });
        } else if (event.target === button && ["ArrowDown", "ArrowUp"].includes(event.key)) {
          event.preventDefault();
          dropdown.classList.add("open");
          button.setAttribute("aria-expanded", "true");
          sync();
          const items = focusable(content);
          (event.key === "ArrowUp" ? items.at(-1) : items[0])?.focus({ preventScroll: true });
        }
      });
      dropdown.addEventListener("focusout", event => {
        if (!dropdown.contains(event.relatedTarget)) close();
      });
      function sync() {
        const expanded = dropdown.classList.contains("open");
        content.inert = !expanded;
        content.setAttribute("aria-hidden", String(!expanded));
      }
      new MutationObserver(sync).observe(dropdown, { attributes: true, attributeFilter: ["class"] });
      sync();
    });

    const main = document.querySelector('main, [role="main"], #main, #home');
    if (main && !document.querySelector(".ref-skip-link")) {
      const link = document.createElement("a");
      link.className = "ref-skip-link";
      link.href = "#" + ensureId(main, "fin8-main-");
      link.textContent = "Skip to content";
      link.addEventListener("click", event => {
        event.preventDefault();
        if (!main.hasAttribute("tabindex")) main.tabIndex = -1;
        main.focus({ preventScroll: true });
      });
      document.body.prepend(link);
    }

    function footerFor(target) {
      if (!(target instanceof Element)) return null;
      const footer = target.closest(".site-footer");
      return footer?.closest(".scenes") && footer.scrollHeight > footer.clientHeight + 1 ? footer : null;
    }
    function footerCanScroll(footer, direction) {
      if (!footer || !direction) return false;
      return direction > 0
        ? footer.scrollTop + footer.clientHeight < footer.scrollHeight - 1
        : footer.scrollTop > 1;
    }
    // Let an overflowing footer consume native scrolling before the scene wheel
    // controller. At either boundary, normal scene navigation receives the event.
    window.addEventListener("wheel", event => {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const footer = footerFor(event.target);
      if (footerCanScroll(footer, event.deltaY)) event.stopPropagation();
    }, { capture: true, passive: true });

    let footerTouch = null;
    window.addEventListener("touchstart", event => {
      footerTouch = event.touches.length === 1 ? { footer: footerFor(event.target), y: event.touches[0].clientY } : null;
    }, { capture: true, passive: true });
    window.addEventListener("touchmove", event => {
      if (!footerTouch || event.touches.length !== 1) return;
      const y = event.touches[0].clientY;
      const direction = footerTouch.y - y;
      footerTouch.y = y;
      if (footerCanScroll(footerTouch.footer, direction)) event.stopPropagation();
    }, { capture: true, passive: true });
    window.addEventListener("touchend", () => { footerTouch = null; }, { capture: true, passive: true });
    window.addEventListener("touchcancel", () => { footerTouch = null; }, { capture: true, passive: true });
    document.addEventListener("focusin", event => {
      const footer = footerFor(event.target);
      if (footer && !topPanel) event.target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    });

    // Reduced-motion pages do not initialize the animated header scene controller.
    // Sample the section behind the logo to retain the same deliberate contrast.
    let themeQueued = false;
    function syncReducedHeader() {
      themeQueued = false;
      if (!motion.matches) return;
      const logo = document.querySelector(".hdr .logo");
      if (!logo) return;
      const rect = logo.getBoundingClientRect();
      const x = Math.max(1, Math.min(innerWidth - 1, rect.left + rect.width / 2));
      const y = Math.max(1, Math.min(innerHeight - 1, rect.top + rect.height / 2));
      const section = document.elementsFromPoint(x, y)
        .map(el => el.closest("[data-hdr]"))
        .find(el => el && el !== document.body && el !== document.documentElement && !el.closest(".hdr, .menu-panel, .popup"));
      if (section && document.body.dataset.hdr !== section.dataset.hdr) document.body.dataset.hdr = section.dataset.hdr;
    }
    function queueTheme() {
      if (!themeQueued && motion.matches) {
        themeQueued = true;
        requestAnimationFrame(syncReducedHeader);
      }
    }
    window.addEventListener("scroll", queueTheme, { passive: true });
    window.addEventListener("resize", queueTheme, { passive: true });
    window.addEventListener("load", queueTheme, { once: true });
    window.addEventListener("fin8:ready", queueTheme);
    motion.addEventListener("change", () => {
      if (motion.matches) document.documentElement.classList.add("reduced");
      queueTheme();
    });
    queueTheme();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
