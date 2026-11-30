# Verification — 30 November 2026

The new version was served locally from the project root and checked in Google Chrome using real browser rendering.

- Desktop: 1440 × 1000.
- Phones: 390 × 844 and 320 × 740.
- Tablet: 768 × 1024.
- Reduced-motion preference: checked with content visible and scroll animation disabled.

Observed results:

- No JavaScript errors, failed local assets, horizontal document overflow, or clipped headings in the checked layouts.
- Inspected the actual hero, globe, advisory plaque, photography, services, partner section, FAQ, and footer against the supplied Moto reference.
- Hero symbol aligns with the stage on desktop and phone.
- Mobile globe labels fit within the screen. A final 390px check measured their horizontal bounds at 20–201px, 210–370px, and 20–183px.
- Fixed navigation changes contrast between light and dark sections, including the footer.
- Service disclosures keep one active row and switch to the matching photograph.
- FAQ disclosures open and close, keeping one question open per group.
- All 36 supplied partner logos appear in a continuous grayscale strip, with a hidden duplicate group for seamless looping. The full-list toggle and grid have been removed.
- Mobile menu supports keyboard focus, Tab access, Escape, and focus return. Final check confirmed the initial focus moves to “Our services”.
- Consultation dialog opens with the requested cover or Academy/adviser/referral context, focuses the name field, closes with Escape, and restores focus. Opening it from the mobile menu closes that menu and restores focus to the menu button on exit.
- Main content, footer, and scrolling are restored after dialog/menu close.
- Contact handoff uses the existing email address. No enquiry was sent, no appointment was booked, and no external legal document was modified.
- Source checks: one H1, unique IDs, no missing in-page anchor targets, alt attributes on all images, and valid syntax for the site JavaScript files.
- SHA-256 comparison confirmed all **122 pre-existing files** remain present and byte-for-byte unchanged.

Limits: browser checks were performed in Chrome, not Safari or Firefox. Consultation requests prepare an email draft; there is no submission backend. The original published website has not been changed, and this version has not been deployed.

Subsequent edit: removed the entire “More choice / 14 classes of business” section, its decorative background, and its unused CSS and animation. Source checks confirm the advisory plaque now leads directly into the adviser section, with no empty section left behind. JavaScript syntax passes; this small removal was not browser-tested again.

Opening revision: restored the first redesign’s symbol assembly, wordmark reveal, and zoom through the F using the current charcoal and silver palette. The original design files are unchanged. Visual frames at the symbol, wordmark, zoom, and finished hero were checked at 1440 × 1000 and 390 × 844. The full wordmark fits the phone viewport without clipping, and the finished hero restores its headline, sculpture, navigation, and CTA.

The following opening checks passed in Chrome:

- Skip button, Escape, and keyboard skip-link release the overlay and restore page access.
- Initial and dynamically changed reduced-motion settings bypass the opening.
- Resizing during the animation finishes without overflow or a stuck overlay.
- Missing GSAP reveals the content immediately.
- Blocking `opening.js` releases the screen through the 6.5-second fallback.
- Normal section deep links and deep links with `opening.js` blocked land at the services section below the header.
- No JavaScript errors or lingering scroll locks/inert content in these scenarios.

The exact animation frames were inspected with a paused timeline; separate real-time completion and interaction checks verified normal playback and cleanup. Browser coverage remains Chrome only.

Partner strip revision: checked at 1440 × 1000 and 390 × 844 with touch emulation. Both groups contain the same 36 logos; all 72 images loaded. Group widths match at 7776px on desktop and 5760px on phone, and measured positions across the loop boundary differ by less than 0.012px. Continuous movement, permanent grayscale (including hover), pause/resume, hover pause on mouse devices, and the reduced-motion horizontal scrolling fallback passed. No JavaScript errors, full-list controls, grid layout, or document overflow were observed.

Partner motion update: removed the pause control and all hover, focus, and offscreen pause triggers. The normal strip now runs continuously. Source and JavaScript syntax checks passed; the existing logo groups, loop sizing, grayscale treatment, and reduced-motion fallback are preserved.

Globe-to-card handoff update: removed the extra pin spacing, the empty end of the globe timeline, and the negative overlap margin. The card section now rises and fades in during the globe’s exit. Forward and reverse scrolling were checked at 1440 × 1000 and 390 × 844 across 13 positions each: every sampled position contained visible globe, heading, or incoming card content; no JavaScript errors or horizontal overflow were observed. The incoming section is selected directly rather than through the DOM sibling that ScrollTrigger moves into a pin wrapper.
