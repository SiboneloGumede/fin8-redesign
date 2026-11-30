# Fin8 build coordination

Continue the existing Fin8 implementation and reuse the prepared Fin8 assets.
The user has asked that https://cheifs.com/ serve as the design and animation
quality rubric. Read `DESIGN-RUBRIC.md` before declaring the build finished.

Claude is building the core pages and shared styles/scripts. Codex is reviewing
the reference and owns `DESIGN-RUBRIC.md`, `assets/css/refinements.css`, and
`assets/js/refinements.js`. Preserve these additive review files. Load the
refinements stylesheet after the page styles and the refinements script after
the application scripts on each page once those files exist.

Match the reference's expressive serif/sans hierarchy, inset rounded scenes,
coordinated opening, circular visual continuity, changing chapter palettes,
polished navigation, and detailed closing section using Fin8's identity.
Verify the actual rendered pages, including reverse scrolling, mobile,
keyboard navigation, reduced motion, real contact actions, and missing assets.
Keep rubric items unverified until observed. Fix defects before marking a row
passed. Avoid copying proprietary fonts or reference artwork.

The review has also applied targeted fixes in the shared/home code: popup
animation cancellation, reduced-motion overlay durations, responsive SplitText
for flowing layouts, a scene-transition completion guard, bounded service-card
padding, comparison-heading sizing, and correctly anchored mobile artwork.
Preserve these when extending the pages. The additive refinements include a
bounded scrolling desktop footer and director-dialog accessibility.
