# Fin8 — Moto-inspired alternative

This is a separate new design. The original `index.html`, inner pages, scripts, styles, assets, and videos are preserved without modifications.

From the project root, run:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Open **http://127.0.0.1:4173/moto/** for the new version, or **http://127.0.0.1:4173/** for the existing version. Serve the project root so shared Fin8 images and libraries resolve. No dependency installation or build step is required.

The new version follows [Moto](https://www.moto-card.com/)'s dark cinematic opening, spare navigation, uppercase sans-serif headings, metal product treatment, globe, photographic chapters, pale service list, FAQ, and dark closing layout. All company text, logo geometry, directors, insurer logos, and contact information come from the existing Fin8 site. Arial/Helvetica replace the reference's proprietary font. The globe and motion code are original implementations.

## Interactions

- The opening assembles the original Fin8 symbol in silver, reveals the full wordmark, and zooms through the logo into the hero over roughly four seconds. The heading, sculpture, and navigation enter together. “Skip intro”, Escape, and the keyboard skip link reveal the page immediately. Reduced motion, direct section links, and browser back/forward navigation bypass the opening. A timed fallback prevents a failed animation script from leaving the page covered.
- Service rows expand and change the accompanying photo.
- All 36 supplied partner logos move in a seamless, continuous grayscale strip, including while hovered or focused. There is no pause control. Reduced motion uses a single horizontal strip that can be scrolled manually.
- FAQ groups use native, keyboard-accessible disclosures.
- Responsive menu supports keyboard focus, Escape, and focus return.
- Consultation buttons open a native dialog; service-specific buttons preselect an interest.
- The form validates required fields and prepares an email addressed to `Info@fin8.co.za`. The visitor reviews and sends it from their email app. It does not send to a server or confirm appointments.
- Director portraits open an email to that director.
- Reduced motion disables the moving globe and scroll animations. The content remains visible without the animation libraries.

## Asset provenance

- Fin8 photos, portraits, insurer logos, logo shapes, and GSAP libraries: reused from `../assets/`.
- `assets/fin8-white.svg`: monochrome adaptation of Fin8's existing vector logo.
- `assets/fin8-symbol.svg`: existing Fin8 symbol paths with a metallic gradient; no generated or substituted logo geometry.
- `assets/earth-map.jpg`: the Three.js Earth texture; see `assets/earth-map-source.txt`.
- `assets/hero-stage.jpg`: original generated background, delivered using the built-in image generation tool. The original PNG is retained at `assets/hero-stage.png`. The actual Fin8 vector symbol is composited in HTML over the empty stage.

Final image prompt:

> Use case: stylized-concept. Asset type: original premium financial advisory website hero background, landscape 1920x1200. Create a photorealistic cinematic architectural product stage: a wide low rectangular brushed dark titanium plinth / podium centered at the bottom third of a cavernous charcoal black volcanic stone wall. Rough natural charcoal basalt rock, subtle vertical ridges, deep shadows. A restrained thin silver rim light at the top edge of the podium. Faint warm amber light from the right side and cool steel reflections at the left. Entire upper 60% of the image is dark textured negative space for large white text. Podium top at approximately 72% down the image with enough empty space immediately above to later composite a small brand sculpture. Podium extends from 28% to 72% of width. Ultra high end understated luxury art direction, almost monochromatic black and silver with the faintest bronze accent. Level frontal camera, symmetrical composition, believable rough stone detail, subtle atmosphere. IMPORTANT the podium is EMPTY. No card, no logos, no sculpture, no writing, no text, no letters, no people, no watermarks. Image is a background only.

## Verification

See `QA.md` for checks and any verification limits. This alternative is a local implementation and has not replaced or published the existing site.
