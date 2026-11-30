# Fin8 redesign: sources and open items

Concept redesign of [fin8.co.za](https://fin8.co.za/), with layout, palette, motion and interaction modelled closely on [cheifs.com](https://cheifs.com/). Sizes, colours and animation timings were measured from the reference. The code was written fresh, and none of the reference's font files, illustrations, photos or video are used.

## Pages

| File | Content |
| --- | --- |
| `index.html` | Home. On desktop (≥1025px wide, ≥560px tall) it is a 22-step scene sequence driven by wheel, touch or keys (↓/↑, PageDown/PageUp, Space, Home/End). On smaller screens or with reduced motion it scrolls normally. |
| `about.html` | Who we are, vision/mission/values, "We strive to be…", the 8 directors, testimonial. |
| `services.html` | Service offering, the 14 classes of business, how we work, 36 partner logos. |
| `academy.html` | Fin8 Academy (INSETA, IISA, FIA), funded programmes, ways to join. |
| `contact.html` | General enquiry form and free-consultation form (adviser picker + date). |

## What comes from Fin8

- **Copy:** fin8.co.za home, About Us, Academy and Contact Us pages (fetched 2026-11-25). Wording was lightly edited for length.
- **Logo:** traced to vector paths from `Fin-8-logo-.png` (`assets/js/logo-data.js`). It appears in one colour, like the reference's own mark: dark green on light sections, and cream with a lime "8" on dark ones. In the preloader it is cut out of the green screen as a stencil.
- **Images:** office photos, director headshots and line icons from Fin8's WordPress media library.
- **Partner logos:** the 36 insurer and medical-scheme logos from Fin8's own homepage carousel. They are the trademarks of their owners.
- **Legal documents:** links go to the live PDFs on fin8.co.za: PAIA manual, POPIA statement, complaints policy and conflict-of-interest policy.

## Third-party code and fonts

- GSAP 3.13 with ScrollTrigger, Observer, SplitText, DrawSVG and CustomEase (free under the GSAP standard licence), Lenis (MIT) and Matter.js (MIT). All are stored locally in `assets/vendor/`.
- Fonts: Gambetta, from Fontshare (free for commercial use under the ITF Free Font License), self-hosted in `assets/fonts/`; and Urbanist, from Google Fonts (OFL). They are the closest free matches to the reference's licensed Reckless Neue and Axiforma.

## Open items before launch

- **Colours:** the site uses the reference's palette (dark green, lime, lilac, cream, navy), not Fin8's navy and orange. Every colour is a variable at the top of `assets/css/site.css`, so switching back to Fin8's brand colours is one edit. Confirm which the client wants.
- **Forms:** there is no backend. Both forms open the visitor's email app with a prepared message to Info@fin8.co.za, or to the chosen director with Info@ in copy.
- **Contact details:** Fin8's site lists no street address or general phone number, so none are shown. Directors' numbers are on About and in the director pop-up.
- **Testimonial:** the only one on the live site is credited to "Satisfied client". A named testimonial would be stronger.
- **"How we work" line:** the drawn line in home scene 7 is illustrative, not data. Its labels come from Fin8's own copy ("We listen. We weigh all sides." / "We respond. Follow through.").
- **Academy interns:** the live Academy page says "FIN8 are responsible for these current interns:" but lists no one, so that line was left out.
- **Social links:** the live footer links all point to `#`, so they were omitted.
- **Partner logos:** confirm that every logo is still a current partner.
- **Refinement files:** `assets/css/refinements.css` and `assets/js/refinements.js` come from the parallel design review (see `CLAUDE.md` / `DESIGN-RUBRIC.md`). Keep them loaded after the page styles and scripts.

## Run locally

```
cd ~/fin8-redesign && python3 -m http.server 8765
```

Then open http://localhost:8765/. Opening the files directly also works, but a local server matches production better.
