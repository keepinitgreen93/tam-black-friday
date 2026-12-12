# Image and font sources

| File | Source |
|---|---|
| `assets/img/chris-lunch-zoom-host-*.webp` | AI illustration of Chris Iglesia. FAL `openai/gpt-image-2.6/sunburst/edit`, quality high, 1536x1024 |
| `assets/img/chris-hands-off-work-*.webp` | Same model and settings |
| `assets/img/chris-frees-busy-owner-*.webp` | Same model and settings. The business owner is a fictional person |
| `assets/img/chris-zoom-room-owners-*.webp` | Same model and settings. The people on the screen are fictional |
| `assets/img/chris-maps-company-brain-*.webp` | Same model and settings |
| `assets/img/chris-coaches-owner-teammate-*.webp` | Same model and settings. The owner and teammate are fictional people |
| `assets/img/chris-iglesia.webp` | Real photo. TAM Company Brain, `brain/assets/people/chris-iglesia/` |
| `assets/img/tam-logo-white.png`, `tam-logo-indigo.png`, `favicon.svg` | TAM design system package, trimmed and resized only |

Identity references for the illustrations were two approved brand photos of Chris from the TAM Company Brain (`chris-iglesia-casual-outdoor-headshot.jpg`, `chris-iglesia-blazer-front-presentation-portrait.jpg`). No family photos and no other real person's likeness were used. The images contain no text. Every word on the page is HTML.

Each page footer says the scene images are AI illustrations.

Fonts: Barlow Condensed, Manrope and Open Sans (SIL Open Font License), self hosted from Google Fonts.

Kit sales page v2 (src/funnel/wfk/v2): Inter Tight and JetBrains Mono (SIL Open Font License), self hosted from Google Fonts (public/static/fonts/intertight-*.woff2, jetbrainsmono-500-latin.woff2). public/static/wfk/v2/*-768.webp are 768px resizes of the existing kit mockups in public/static/wfk/. The hero visual is a coded CSS loop (no image); swap in a filmed 4:5 MP4 via src/funnel/wfk/v2/hero-media.ts.
