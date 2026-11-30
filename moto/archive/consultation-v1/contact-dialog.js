(function () {
  "use strict";

  function initialiseConsultation() {
    if (document.getElementById("fin8-consultation")) return;

    const dialog = document.createElement("dialog");
    dialog.id = "fin8-consultation";
    dialog.className = "consultation-dialog";
    dialog.setAttribute("aria-labelledby", "consultation-title");
    dialog.setAttribute("aria-describedby", "consultation-intro");
    dialog.innerHTML = `
      <div class="consultation-content">
        <div class="consultation-topline">
          <img class="consultation-logo" src="../assets/img/fin8-logo.svg" width="112" height="36" alt="Fin8 Independent Financial Advisers">
          <button class="consultation-close" type="button" aria-label="Close consultation form"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button>
        </div>
        <p class="consultation-eyebrow">A conversation comes first</p>
        <h2 id="consultation-title" class="consultation-title">Let’s find your<br>way forward.</h2>
        <p id="consultation-intro" class="consultation-intro">Book a free consultation with a Fin8 adviser. Tell us a little about what you need.</p>
        <form class="consultation-form">
          <div class="consultation-fields">
            <div class="consultation-field">
              <label for="consultation-name">Your name <span aria-hidden="true">*</span></label>
              <input id="consultation-name" name="name" autocomplete="name" placeholder="Full name" maxlength="120" required>
            </div>
            <div class="consultation-field">
              <label for="consultation-email">Email address <span aria-hidden="true">*</span></label>
              <input id="consultation-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" maxlength="254" required>
            </div>
          </div>
          <div class="consultation-field">
            <label for="consultation-cover">What can we help you with? <span aria-hidden="true">*</span></label>
            <div class="consultation-select-wrap">
              <select id="consultation-cover" name="cover" required>
                <option value="" disabled selected>Select your area of interest</option>
                <option value="Personal insurance">Personal insurance</option>
                <option value="Commercial insurance">Commercial insurance</option>
                <option value="Specialist risks">Specialist risks</option>
                <option value="Health and wellness">Health and wellness</option>
                <option value="Life and investments">Life and investments</option>
                <option value="Fin8 Academy">Fin8 Academy</option>
                <option value="Independent adviser">Joining as an independent adviser</option>
                <option value="Referral agent">Becoming a referral agent</option>
                <option value="General advice">I’d like some guidance</option>
              </select>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>
            </div>
          </div>
          <div class="consultation-field">
            <label for="consultation-message">A little more detail <span class="consultation-optional">(optional)</span></label>
            <textarea id="consultation-message" name="message" rows="3" placeholder="Tell us what matters to you." maxlength="3000"></textarea>
          </div>
          <p class="consultation-handoff">The next step opens an email draft to <a href="mailto:Info@fin8.co.za">Info@fin8.co.za</a>. You can review it before sending.</p>
          <button class="consultation-submit" type="submit">Continue in email</button>
          <p class="consultation-status" role="status" aria-live="polite" aria-atomic="true"></p>
          <p class="consultation-privacy">By contacting us, your information is handled in line with our <a href="https://fin8.co.za/wp-content/uploads/2025/08/POPIA-Privacy-Statement.pdf" target="_blank" rel="noopener noreferrer">POPIA privacy statement</a>.</p>
        </form>
        <div class="consultation-footnote"><span>Independent advice. Personal attention.</span><span>FSP 52380</span></div>
      </div>`;
    document.body.appendChild(dialog);

    const form = dialog.querySelector("form");
    const cover = form.elements.cover;
    const status = dialog.querySelector(".consultation-status");
    let returnFocus = null;
    let previousOverflow = "";

    function openConsultation(trigger) {
      if (dialog.open) return;
      returnFocus = trigger;
      const requested = (trigger.dataset.consult || "").toLowerCase();
      if (requested) {
        const matches = [
          [/personal|individual|home|motor/, "Personal insurance"],
          [/commercial|business/, "Commercial insurance"],
          [/specialist|risk/, "Specialist risks"],
          [/health|wellness|medical/, "Health and wellness"],
          [/life|invest/, "Life and investments"],
          [/academy|learn|intern/, "Fin8 Academy"],
          [/independent adviser/, "Independent adviser"],
          [/referral/, "Referral agent"],
          [/general|guidance/, "General advice"],
        ];
        const match = matches.find(([pattern]) => pattern.test(requested));
        if (match) cover.value = match[1];
      }
      status.textContent = "";
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      dialog.showModal();
      form.elements.name.focus({ preventScroll: true });
    }

    document.addEventListener("click", function (event) {
      const trigger = event.target.closest("[data-consult]");
      if (!trigger) return;
      event.preventDefault();
      openConsultation(trigger);
    });

    dialog.querySelector(".consultation-close").addEventListener("click", function () {
      dialog.close();
    });

    dialog.addEventListener("click", function (event) {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        dialog.close();
      }
    });

    dialog.addEventListener("close", function () {
      document.body.style.overflow = previousOverflow;
      if (returnFocus && returnFocus.isConnected) {
        const focusTarget = returnFocus.closest(".mobile-menu") && !document.body.classList.contains("menu-open")
          ? document.querySelector(".menu-toggle") : returnFocus;
        focusTarget?.focus({ preventScroll: true });
      }
    });

    form.addEventListener("input", function () {
      status.textContent = "";
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const name = String(data.get("name")).trim();
      const email = String(data.get("email")).trim();
      const selectedCover = String(data.get("cover"));
      const message = String(data.get("message")).trim();
      const subject = "Free consultation enquiry — " + selectedCover;
      const body = [
        "Hello Fin8,",
        "",
        "I would like to arrange a free consultation.",
        "",
        "Name: " + name,
        "Email: " + email,
        "Area of interest: " + selectedCover,
        "",
        message,
        "",
        "Kind regards,",
        name,
      ].join("\r\n");
      window.location.href = "mailto:Info@fin8.co.za?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      status.textContent = "Your email app has been asked to open a draft. Your enquiry has not been sent yet — please send it from your email app. If no draft opens, email Info@fin8.co.za directly.";
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialiseConsultation, { once: true });
  } else {
    initialiseConsultation();
  }
})();
