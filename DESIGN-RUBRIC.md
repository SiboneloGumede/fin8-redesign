# Fin8 design and motion rubric

Use [CHEIFS](https://cheifs.com/) as the quality reference for composition, typography, pacing, and motion while retaining Fin8's identity, content, logo, and imagery.

**Status:** All five local pages are implemented and have been compared with the reference. The statuses below describe the tested local build; the verification record lists browser coverage and limits.

## Reference observations and acceptance criteria

The table separates observed reference traits, Fin8 adaptation goals, and verified status.

| Area | Observed CHEIFS reference | Proposed Fin8 adaptation | Pass criteria | Status |
| --- | --- | --- | --- | --- |
| Opening composition | An inset, rounded, nearly full-height hero with oversized centered display type and oversized circular artwork. Desktop CSS uses a 14px gutter and about 20–27px corner radius. | A confident Fin8 headline and original eight/loop geometry with clear hierarchy, generous space, and an immediately visible next action. | At desktop and mobile sizes, the main message, brand, and action are legible without overlaps; artwork supports the message. | Reviewed on desktop and phone |
| Opening choreography | Title scales from approximately .37 to 1 over 2.5s; navigation enters from above; circular artwork enters from opposite vertical directions. | Coordinate the headline, logo/loop artwork, and header as one entrance with a clear order. Choose timings suited to Fin8; do not copy the sequence verbatim. | No flashing, delayed blank page, or permanently hidden content. The entrance has a clear focal point and reduced-motion equivalent. | Opening reviewed at normal speed |
| Typography | Contrasting serif display faces (Reckless Neue) and geometric sans interface/body faces (Axiforma); large differences between display and body sizes. | Use licensed or freely available serif/sans choices that suit Fin8. Keep large headlines expressive and paragraphs compact enough to scan. | Consistent hierarchy, readable line lengths, body text at least 16px, no cropped text, and stable layout while fonts load. | Reviewed; responsive reflow verified |
| Scene color shifts | Deep green, cream, lime, and royal-blue scenes; header foreground changes to preserve contrast. The designer documents the palette in its case study. | Use Fin8's own brand palette across distinct light and dark chapters; carry one accent through them. | Each chapter has deliberate contrast and consistent accents; header, links, and controls remain readable throughout transitions. | Verified across homepage states |
| Header and menu | Persistent navigation, pill-shaped groups, animated hover backgrounds, SVG-stroke accents, and foreground changes by scene. | Create a polished responsive Fin8 header with clear section links and one primary action. Add restrained hover/focus treatments. | All links work; menu supports keyboard, Escape, focus return, and correct expanded state; no content is trapped behind the header. | Controls, local links and anchors verified |
| Scroll continuity | Desktop uses 23 reversible GSAP scene steps with persistent artwork changing position, scale, and role. | Carry Fin8's loop/eight motif between connected sections using reversible transforms and bounded desktop pins where useful. Native scrolling is preferred to wholesale wheel interception. | Forward and reverse scrolling produce coherent states; resizing or jumping to an anchor does not leave stray layers, blank scenes, or blocked scrolling. | 45 forward/reverse states verified |
| Service storytelling | Circular motifs communicate financial concepts; supporting text and graphic elements change together. A horizontal explanatory sequence is present. | Turn Fin8 services into a clear visual sequence with original circular/loop graphics and concise supporting copy. | Each service has an identifiable message and active state. Motion explains relationships; services remain understandable without animation. | Carousel keyboard/wheel boundaries verified |
| Section pacing | The page moves from introduction to explanation, evidence/comparison, leadership, and contact, mixing large statements with more detailed chapters. | Structure Fin8 as promise → client problem → services/process → evidence/team → contact. Alternate scene density and composition. | Every chapter advances the story, long scroll ranges contain visible development, and no chapter repeats the same reveal pattern without purpose. | Homepage reviewed; inner scroll pass pending |
| Team and photography | Rounded portrait crops; subtle hover image zoom from 1 to 1.05; leadership copy is arranged beside the portraits. | Use Fin8's real team imagery with consistent crops, names, roles, and a quiet hover response. | Faces are not awkwardly cropped at any breakpoint; all names/roles remain visible; hover is supplementary and accessible information is in the page. | Portraits and director dialog verified |
| CTA and footer | Large closing invitation followed by clear contact routes and dense legal/supporting information. | End with a direct Fin8 invitation, working email/phone/contact action, and appropriate company/legal details. | Primary and secondary contact actions work, footer text is readable, and no placeholder destination or invented company claim remains. | Footer reachability and contact routes checked |
| Mobile behavior | At widths ≤1024px, the reference switches from desktop wheel-driven scenes to ordinary scrolling and staged reveals. | Stack Fin8 chapters in native document flow on mobile; simplify pins, decorative overlap, and heavy effects. | Test narrow and wide phones: no horizontal overflow, inaccessible chapters, scroll traps, clipped headings, or unusable controls. | 390/768px layouts and reflow verified |
| Reduced motion and accessibility | These are Fin8 acceptance requirements; the reference's complete accessibility behavior has not been established. | Honor `prefers-reduced-motion`; provide semantic structure, visible focus, accessible names, readable contrast, and meaningful image alternatives. | Main content remains available with JS disabled or animation failure; keyboard navigation works; reduced motion removes long scrubs, parallax, and unnecessary continuous motion. | Keyboard/reduced-motion checks passed; see limits |
| Runtime quality | The reference's source uses coordinated GSAP timelines, transforms, and separate desktop/mobile behavior. | Use the existing local libraries conservatively, initialize each effect once, and clean up breakpoint-specific effects. | No console errors, failed local assets, duplicate triggers, unstable refreshes, or visibly janky scroll sections in desktop/mobile browser checks. | Five pages × three browser configurations checked |

## Evidence and validation

Public sources:

- [CHEIFS reference site](https://cheifs.com/): page structure, navigation, subject-specific circular imagery, leadership, and contact content.
- [eDesign Interactive case study](https://edesigninteractive.com/portfolio/cheifs): designer-confirmed visual identity, palette, narrative scrolling, circular metaphors, coordinated animation, and responsive intent.

Local read-only evidence captured by Claude:

- Base directory: `/private/tmp/claude-501/-Users-sibonelogumede/d0eaf384-03c6-4458-83bd-2ba38e26080a/scratchpad/`.
- `cheifs-app.pretty.js`: desktop Observer scene stepping near lines 46–115; mobile reveal behavior near 725–775; opening timeline near 1320–1435; navigation stroke hover near 2115–2165; circular scene choreography near 2170–2400.
- `dl-cheifs/css/style-desktop.css`: font declarations near 397–433; pill navigation near 1973–2025; inset hero near 3118–3148; team treatment near 5311–5445.
- `cap/home/*.png`: captured visual evidence to compare alongside the running Fin8 build.

Before marking any row passed, inspect the actual Fin8 page at desktop and mobile sizes, scroll both directions, exercise navigation/contact controls, check reduced motion, and inspect browser errors. Record concrete failures and fixes rather than awarding a score from source code alone.

## Review progress — 25 November 2026

The shared interface was exercised in an isolated browser fixture using the actual
Fin8 styles, libraries, logo data, shared script, and automatically loaded
refinements. These checks establish component behavior; they do not certify the
unfinished homepage timeline or inner pages.

- Verified menu and quote-dialog focus containment, Escape, focus return,
  collapsed-content exclusion, background scroll locking, and quote-step focus.
- Verified rapid quote close/reopen stays visible. The shared script now cancels
  previous popup animations and delayed focus before changing state.
- Verified the same controls with reduced motion. Overlay animations now use
  zero durations/staggers for that preference.
- Checked shared header layout at 390, 768, 1025, 1100, 1280, and 1440px widths:
  no logo/control overlap or document overflow in the fixture; body type is 16px.
- Added original drawn navigation outlines with matching keyboard focus,
  accessible overlays/dropdowns, a skip link, and minimum text sizes.
- Reproduced and corrected percentage-based service-card padding: on a 390px
  viewport it stretched a nominal 304px circle to approximately 380 × 779px.
  Bounded viewport/rem padding restores the intended circular layout.
- Corrected footer clipping at 1025 × 600px. The actual scene footer now scrolls
  internally to every legal link, then returns to the preceding scene at its boundary.

## Implemented review refinements

- Original drawn navigation outlines and equivalent keyboard/focus responses.
- Menu, quote, and director-dialog focus management, inert background content,
  Escape/focus return, native scroll locking, and Lenis coordination.
- Reduced-motion overlay durations and appropriate header contrast.
- Minimum body/label sizes, portrait clipping, a skip link, and a compact favicon.
- Responsive SplitText animation ownership for flowing layouts; the inner hero
  is excluded from general reveals so two animations do not target its lines.
- Correct mobile artwork containment, comparison-heading width, circular-card
  padding, journey-chart alignment, and short-screen footer bounds.
- Scene-completion guards and a fresh-wheel requirement at carousel boundaries,
  so the final card can settle before the next chapter.
- Clear email handoff disclosure on both contact forms and a date minimum that
  uses local calendar fields.

## Browser verification record

- Homepage: 23 forward states and 22 reverse states matched their expected active
  section/header theme, with no stranded blank scenes or browser errors. The
  opening was inspected at normal speed; state traversal used an explicitly
  accelerated GSAP clock and does not establish performance on other devices.
- Carousel: keyboard and actual wheel input reach the final consultation card,
  allow it to settle, advance to the next chapter, and reverse back out correctly.
- Footer: at 1025 × 600px, wheel scrolling reaches the final legal link; scrolling
  upward past the top returns to the partners scene.
- Homepage flow: 390 → 768px resizing reflows headings cleanly, preserves square
  service circles, and switches header contrast correctly. All 45 images loaded.
- All five pages: desktop 1440 × 1000, mobile 390 × 844, and mobile reduced motion
  load successfully with one H1, no JavaScript/local asset errors, and valid local
  page/anchor targets. A transient reduced-home width observation was absent in
  two independent settled-font checks.
- Director details and legal-document destinations match the original Fin8
  source. Contact forms prepare an email in the visitor's email app; there is no
  server-side submission or appointment confirmation. No messages were sent.
- Inner-page lower-section reveal/footer checks are the final pending pass.

Verification used the installed Chromium at the sizes and preferences above.
JavaScript-disabled rendering remains unverified.

Local evidence: `/private/tmp/codex-fin8/all-pages-audit/report.json`,
`/private/tmp/codex-fin8/final-mobile/report.json`, and
`/private/tmp/codex-fin8/scenes/state-audit.json` plus their screenshots.
