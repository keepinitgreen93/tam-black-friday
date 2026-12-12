/* Hero 4:5 media slot. THE ONE FILE TO EDIT when Chris's filmed 4:5 MP4 is ready.

   Today: VIDEO_SRC is empty, so the hero shows the coded motion loop (HeroLoop in sales.tsx,
   styles in public/static/css/wfk-v2.css under ".v2-loop").

   To swap in a filmed video:
   1. Export a 4:5 MP4 (1080x1350, H.264, muted or with sound, about 2 to 6 MB) and a poster frame.
   2. Put them in public/static/wfk/v2/ (for example hero-4x5.mp4 and hero-4x5-poster.webp).
   3. Fill in the two paths below. The slot plays it muted, looping, inline, and shows the poster
      only (no autoplay) for visitors who ask for reduced motion. */
export const HERO_MEDIA = {
  VIDEO_SRC: "", // e.g. "/static/wfk/v2/hero-4x5.mp4"
  POSTER_SRC: "", // e.g. "/static/wfk/v2/hero-4x5-poster.webp"
  ALT: "Your AI agent building a website and three funnels while you answer a few questions",
} as const;
