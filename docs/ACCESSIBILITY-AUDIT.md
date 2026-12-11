# Accessibility audit (WCAG 2.2)

Run `python3 scripts/contrast.py` after changing colours; it exits non-zero if any pair drops below AA.

## Colour contrast (measured)
| Pair | Dark theme | Light theme |
|---|---|---|
| Body text on background | 17.7:1 AAA | 18.1:1 AAA |
| Body text on cards | 16.1:1 AAA | 16.6:1 AAA |
| Muted text on background / cards | 10.5 / 9.5 AAA | 8.5 / 7.8 AAA |
| Button text on accent | 8.1:1 AAA | 6.7:1 AA |
| Links on background / cards | 10.9 / 9.9 AAA | 7.6 AAA / 7.0 AA |
| Error text | 9.6:1 AAA | 7.5:1 AAA |
| Success text | 11.8:1 AAA | 6.1:1 AA |
| Focus ring | 13.4:1 | 7.4:1 |
| Input and card borders (needs 3:1) | 5.1 / 4.7 | 4.8 / 4.4 |
The theme follows the device's light/dark setting. Colour is never the only signal: errors have text, password rules have ✓/✕ symbols and words ("Weak/Strong").

## Checklist (what the kit does, and what you must do in your own screens)
- [x] Every page: `lang`, one `<h1>`, `<main>`, skip link, descriptive `<title>`.
- [x] Every form field has a visible `<label>`; errors in `role="alert"`; status messages `aria-live`; invalid fields `aria-invalid`.
- [x] Full keyboard use: logical tab order, 3 px focus ring that is never removed, dialog (`<dialog>`) traps focus and returns it, cookie banner does not hide the focused control (page padding adjusts).
- [x] Touch targets at least 44-48 px.
- [x] Images: informative images have `alt`; decorative images use `alt=""`. **Your app: audit each `<img>`; icon-only buttons need `aria-label`.**
- [x] Zoom/reflow: tested at 320 px wide with no horizontal scroll; text uses `rem`.
- [x] `prefers-reduced-motion` and forced-colors supported.
- [ ] **You:** captions/transcripts for any video or audio; do not rely on hover; keep link text meaningful ("Terms of Service", not "click here").
- [ ] **You:** test with a screen reader (VoiceOver on iPhone, NVDA on Windows) once before launch. Automated tools catch only about a third of problems.

## Dark patterns removed
* "Reject all" cookies is the same size, colour and position weight as "Accept all".
* No pre-ticked boxes. Marketing consent is separate from Terms acceptance.
* Cancel/delete are as easy as sign-up (Account → Delete my account; no phone call, no hidden menu).
* No fake urgency, countdowns, confirmshaming ("No, I hate fitness") or sneaked-in add-ons.
