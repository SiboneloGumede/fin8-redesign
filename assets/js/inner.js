/* ==========================================================================
   Fin8 inner pages: decorative builds + contact forms
   (Animation, header and footer behaviour live in site.js.)
   ========================================================================== */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- hero artwork: soft donut / pie segments ---------- */
  const pt = (r, a) => { const t = ((a - 90) * Math.PI) / 180; return [r * Math.cos(t), r * Math.sin(t)]; };
  function sector(r1, r2, a0, a1) {
    const lg = a1 - a0 > 180 ? 1 : 0, [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1);
    if (r2 <= 0) return `M0 0L${x0.toFixed(1)} ${y0.toFixed(1)}A${r1} ${r1} 0 ${lg} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}Z`;
    const [x2, y2] = pt(r2, a1), [x3, y3] = pt(r2, a0);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r1} ${r1} 0 ${lg} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${r2} ${r2} 0 ${lg} 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`;
  }
  $$("svg[data-chart]").forEach((svg) => {
    const stops = svg.dataset.chart.split(",").map(Number);
    const inner = +svg.dataset.inner || 0;
    const colors = (svg.dataset.colors || "#0a4a37,#06392a").split(",");
    const gap = svg.dataset.gap || "#003d2d";
    svg.setAttribute("viewBox", "-500 -500 1000 1000");
    let out = "";
    for (let i = 0; i < stops.length - 1; i++) out += `<path d="${sector(498, inner, stops[i], stops[i + 1])}" fill="${colors[i % colors.length]}" stroke="${gap}" stroke-width="10"/>`;
    svg.innerHTML = out;
  });

  /* ---------- ball rows on section edges ---------- */
  // three staggered rows: the gaps between circles form the star pattern of the reference section edges
  const ballRow = '<div class="row">' + "<i></i>".repeat(24) + "</div>";
  $$(".balls-edge").forEach((b) => (b.innerHTML = ballRow.repeat(3)));

  /* ---------- Fin8 mark in list cards ---------- */
  $$("[data-mark]").forEach((m) => (m.innerHTML = window.fin8LogoSVG({ markOnly: true })));

  /* ---------- partner logos ---------- */
  const partners = ["Arrow Underwriting Managers", "HCV", "Alexander Forbes", "Momentum", "Acuideas", "ONE", "Senate Transport Underwriters", "SHA Risk Specialists", "FSP Solutions", "Santam", "Absa", "Old Mutual Insure", "Blue", "CIA Building Insurance Specialists", "Echelon Private Client Insurance", "Bryte", "CIB", "Bestmed", "Bonitas", "Medihelp", "KeyHealth", "Discovery", "VAPS HCV", "King Price", "Auto & General", "Discovery Vitality", "Renasa", "Hollard", "Medshield", "EssentialMED", "Medgap", "Sanlam", "Stratum Benefits", "Turnberry", "Momentum Multiply", "Sanlam Reality"];
  $$("[data-partners]").forEach((ul) => {
    ul.innerHTML = partners.map((n, i) => `<li><img src="assets/img/partners/p${String(i + 1).padStart(2, "0")}.jpg" alt="${n.replace("&", "&amp;")}" width="320" height="320" loading="lazy"></li>`).join("");
  });

  /* ---------- contact forms (no backend: open a prepared email) ---------- */
  const params = new URLSearchParams(location.search);
  const typeSel = $("#enq-type");
  if (typeSel && params.get("type")) {
    const map = { personal: "individual", business: "business", join: "adviser", adviser: "adviser", academy: "academy", referral: "referral", consult: "individual" };
    const v = map[params.get("type")];
    if (v) typeSel.value = v;
  }
  const advSel = $("#con-adviser");
  if (advSel && params.get("adviser")) {
    const want = params.get("adviser");
    [...advSel.options].forEach((o) => { if (o.text === want) advSel.value = o.value; });
  }
  const dateIn = $("#con-date");
  if (dateIn) {
    const d = new Date(); d.setDate(d.getDate() + 1);
    dateIn.min = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function mailto(to, subject, lines, cc) {
    const body = lines.filter(Boolean).join("\n");
    let url = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    if (cc) url += `&cc=${encodeURIComponent(cc)}`;
    return url;
  }
  function done(form, msg) {
    const box = $(".form-msg", form);
    box.textContent = msg;
    box.hidden = false;
    box.focus && box.setAttribute("tabindex", "-1");
    box.focus({ preventScroll: true });
  }

  const enq = $("#enquiry-form");
  if (enq) enq.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!enq.reportValidity()) return;
    const f = new FormData(enq);
    const type = typeSel.options[typeSel.selectedIndex].text;
    location.href = mailto("Info@fin8.co.za", `Website enquiry: ${type}`, [
      `Enquiry: ${type}`, `Name: ${f.get("name")}`, `Email: ${f.get("email")}`, f.get("phone") ? `Phone: ${f.get("phone")}` : "", "", f.get("message"),
    ]);
    done(enq, "Your email app should now open with this message ready to send. If it doesn’t, email Info@fin8.co.za directly.");
  });

  const con = $("#consult-form");
  if (con) con.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!con.reportValidity()) return;
    const f = new FormData(con);
    const adv = advSel.options[advSel.selectedIndex];
    location.href = mailto(adv.value || "Info@fin8.co.za", `Free consultation request for ${adv.text}`, [
      `Adviser: ${adv.text}`, `Preferred date: ${f.get("date")}`, `Name: ${f.get("name")}`, `Email: ${f.get("email")}`, f.get("phone") ? `Phone: ${f.get("phone")}` : "", "", f.get("message") || "",
    ], adv.value ? "Info@fin8.co.za" : "");
    done(con, `Your email app should now open with a consultation request to ${adv.text}. If it doesn’t, email Info@fin8.co.za directly.`);
  });
})();
