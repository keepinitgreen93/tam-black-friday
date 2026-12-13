/* Truly Medicinals client testimonial (kit v2 proof section and the Growth Accelerator price block).
   Quotes are verbatim from the video's captions; data lives in copy.ts (TM_TESTIMONIAL) and
   accelerator-copy.ts (GA_COPY.testimonial). Styles: public/static/css/wfk-v2.css ("v2-tm" block).

   Lite embed: the page ships only a button with our own still frame. Nothing loads from YouTube
   until the visitor clicks; then a youtube-nocookie iframe replaces the button and autoplays. */
import { useState } from "react";
import { TM_TESTIMONIAL as T } from "./copy";

/* FRAME: Briana's round avatar beside her quote. COVER: the video poster, a 16:9 two shot of Briana and Ryan
   (frame 2:30 of the video, caption band blurred out), 1280w plus a 640w srcset. */
const FRAME = "/static/wfk/v2/tm-briana.webp";
export const TM_COVER = "/static/wfk/v2/tm-briana-ryan-1280.webp";
export const TM_COVER_SRCSET =
  "/static/wfk/v2/tm-briana-ryan-640.webp 640w, /static/wfk/v2/tm-briana-ryan-1280.webp 1280w";
export const TM_COVER_SIZES = "(min-width: 900px) 620px, 92vw";

export function LiteYouTube({ id, title, label }: { id: string; title: string; label: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="v2-yt">
      {on ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" className="v2-yt__btn" onClick={() => setOn(true)} aria-label={label}>
          <img
            src={TM_COVER}
            srcSet={TM_COVER_SRCSET}
            sizes={TM_COVER_SIZES}
            alt=""
            width={1280}
            height={720}
            loading="lazy"
            decoding="async"
          />
          <span className="v2-yt__play" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="28" height="28">
              <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
            </svg>
          </span>
          <span className="v2-yt__cta" aria-hidden="true">
            {T.play_cta}
          </span>
        </button>
      )}
    </div>
  );
}

/* Kit sales page: frame plus click to play video beside the quote. */
export function TmTestimonial() {
  return (
    <figure className="v2-tm v2-rv" aria-label={T.aria}>
      <LiteYouTube id={T.video_id} title={T.video_title} label={T.play_label} />
      <div className="v2-tm__body">
        <p className="v2-tm__tag">{T.tag}</p>
        <blockquote className="v2-tm__quote">
          <p>{T.quote}</p>
        </blockquote>
        <figcaption className="v2-tm__who">
          <img src={FRAME} alt="" width={580} height={460} loading="lazy" decoding="async" />
          <span>
            <b>{T.name}</b>
            {T.role}
          </span>
        </figcaption>
      </div>
    </figure>
  );
}

/* Growth Accelerator: one short quote near the price. */
export function TmQuote({ quote }: { quote: string }) {
  return (
    <figure className="v2-tmq" aria-label={T.aria}>
      <blockquote>
        <p>{quote}</p>
      </blockquote>
      <figcaption className="v2-tm__who">
        <img src={FRAME} alt="" width={580} height={460} loading="lazy" decoding="async" />
        <span>
          <b>{T.name}</b>
          {T.role}
        </span>
      </figcaption>
    </figure>
  );
}
