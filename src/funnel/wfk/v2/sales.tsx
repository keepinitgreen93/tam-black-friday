/* Instant Authority Website and Funnel Kit: sales page v2 (modeled on edit.ryancollinsvideo.com, TAM colours).
   Copy: ./copy.ts, generated verbatim from the approved sales-page-copy.json. Styles: public/static/css/wfk-v2.css.
   Every buy button goes to WFK.PATHS.CHECKOUT with the visitor's query string passed through, fires the Meta Pixel
   InitiateCheckout event, then continues. Prices and the countdown read from salesPhase() in ../config.ts. */
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Check, X } from "lucide-react";

import { IS_PREVIEW } from "../../preview";
import { WFK, WFK_SALES, kitPriceRisesAtMs, salesPhase, salesPrice, type WfkSalesPhase } from "../config";
import { COPY } from "./copy";
import { HERO_MEDIA } from "./hero-media";
import { KitVideo } from "./KitVideo";
import { Builds, FxBook, FxEdit, FxLead, FxNotify, useFx } from "./motion";
import { correctedNow, syncServerClock } from "./clock";
import { startPixel, trackInitiateCheckout } from "./pixel";
import { TmTestimonial } from "./testimonial";

const IMG = "/static/wfk";
const STACK = "/static/wfk/stack";
const MAX_TIMEOUT = 2147483647;

/* ---------- phase, price text, countdown ---------- */

function useSalesPhase(serverNow: number): WfkSalesPhase {
  // First render (server and hydration) uses the loader's server time, so both render the same phase.
  syncServerClock(serverNow);
  const [phase, setPhase] = useState<WfkSalesPhase>(() => salesPhase(serverNow));
  useEffect(() => {
    const check = () => setPhase(salesPhase(correctedNow()));
    check();
    const iv = window.setInterval(check, 30000);
    const delay = kitPriceRisesAtMs() - correctedNow();
    const to = delay > 0 && delay < MAX_TIMEOUT ? window.setTimeout(check, delay + 50) : undefined;
    return () => {
      window.clearInterval(iv);
      if (to) window.clearTimeout(to);
    };
  }, []);
  return phase;
}

/** Keep the deadline date on one line (same words, non breaking spaces). */
const nb = (s: string) => s.replace(/December 31, 2026/g, "December\u00a031,\u00a02026");

/** Copy line for the current phase. The copy is written for the $27 phase. After the switch to $50,
    deadline lines (any line naming the next price or midnight) come down and $27 reads $50. */
function makeT(phase: WfkSalesPhase) {
  const late = phase === "late";
  const nowPrice = `$${WFK_SALES.NOW_PRICE}`;
  const nextPrice = `$${WFK_SALES.NEXT_PRICE}`;
  const price = `$${salesPrice(phase)}`;
  return (s: string): string | null => {
    if (!late) return nb(s);
    if (s.includes(nextPrice) || /midnight/i.test(s)) return null;
    return nb(s.split(nowPrice).join(price));
  };
}
type T = ReturnType<typeof makeT>;

function useLeft(): number | null {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, kitPriceRisesAtMs() - correctedNow()));
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, []);
  return left;
}

const two = (n: number) => String(n).padStart(2, "0");

function Timer({ label, tone = "dark" }: { label: string; tone?: "dark" | "coral" }) {
  const left = useLeft();
  if (left !== null && left <= 0) return null;
  const sec = left === null ? null : Math.floor(left / 1000);
  const units = COPY.sticky_bar.components.timer.units;
  const vals =
    sec === null
      ? ["--", "--", "--", "--"]
      : [
          two(Math.floor(sec / 86400)),
          two(Math.floor((sec % 86400) / 3600)),
          two(Math.floor((sec % 3600) / 60)),
          two(sec % 60),
        ];
  return (
    <div className={`v2-timer v2-timer--${tone}`} role="timer" aria-live="off">
      <span className="v2-timer__lbl">{label}</span>
      <span className="v2-timer__clock">
        {units.map((u, i) => (
          <span key={u} className="v2-timer__u">
            <b>{vals[i]}</b>
            <i>{u}</i>
          </span>
        ))}
      </span>
    </div>
  );
}

/* ---------- buy buttons ---------- */

const checkoutHref = () =>
  typeof window === "undefined"
    ? WFK.PATHS.CHECKOUT
    : `${WFK.PATHS.CHECKOUT}${window.location.search}`;

function onBuy(price: number) {
  return (e: MouseEvent<HTMLAnchorElement>) => {
    trackInitiateCheckout(price);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
      return;
    e.preventDefault();
    const href = checkoutHref();
    // Give the pixel request a moment to leave before the page changes.
    window.setTimeout(() => window.location.assign(href), 250);
  };
}

function Buy({
  label,
  short,
  price,
  className = "",
  where,
}: {
  label: string;
  short?: string;
  price: number;
  className?: string;
  where: string;
}) {
  return (
    <a
      className={`v2-btn ${className}`}
      href={WFK.PATHS.CHECKOUT}
      data-v2-cta={where}
      onClick={onBuy(price)}
    >
      {short ? (
        <>
          <span className="v2-btn__long">{label}</span>
          <span className="v2-btn__short" aria-hidden="true">
            {short}
          </span>
        </>
      ) : (
        label
      )}
    </a>
  );
}

/** Keep the visitor's query string (UTMs, fbclid) on every buy link, also for middle click and copy link. */
function usePassThroughQuery() {
  useEffect(() => {
    if (!window.location.search) return;
    document.querySelectorAll<HTMLAnchorElement>("a[data-v2-cta]").forEach((a) => {
      a.href = checkoutHref();
    });
  });
}

/** Light reveal on scroll. Content is visible without JS and with reduced motion. */
function useReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const els = Array.from(document.querySelectorAll<HTMLElement>(".v2-rv"));
    const vh = window.innerHeight;
    els.forEach((el) => {
      if (el.getBoundingClientRect().top < vh * 0.95) el.classList.add("in");
    });
    root.classList.add("v2-js");
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
    );
    els.forEach((el) => {
      if (!el.classList.contains("in")) io.observe(el);
    });
    return () => {
      io.disconnect();
      root.classList.remove("v2-js");
    };
  }, []);
}

/** Pause the hero loop and the ticker while they are off screen. */
function usePauseOffscreen() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-v2-anim]"));
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) en.target.classList.toggle("is-paused", !en.isIntersecting);
    });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/* ---------- pieces ---------- */

function Lines({ lines, t, className }: { lines: readonly string[]; t: T; className?: string }) {
  return (
    <>
      {lines.map((l) => {
        const s = t(l);
        return s ? (
          <p key={l} className={className}>
            {s}
          </p>
        ) : null;
      })}
    </>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="v2-label">{children}</p>;
}

function HeroLoop() {
  const L = COPY.hero.visual_labels;
  const videoRef = useRef<HTMLVideoElement>(null);
  /* Autoplay only when the visitor has not asked for reduced motion; otherwise the poster stays. */
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    v.muted = true;
    v.play().catch(() => {});
  }, []);
  if (HERO_MEDIA.VIDEO_SRC) {
    return (
      <div className="v2-loop v2-loop--video">
        <video
          ref={videoRef}
          className="v2-loop__video"
          src={HERO_MEDIA.VIDEO_SRC}
          poster={HERO_MEDIA.POSTER_SRC || undefined}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={HERO_MEDIA.ALT}
          data-v2-video
        />
      </div>
    );
  }
  return (
    <div className="v2-loop" role="img" aria-label={HERO_MEDIA.ALT} data-v2-anim>
      <div className="v2-loop__chat v2-loop__chat--a">
        <p className="v2-bub v2-bub--you k-l1">{L[0]}</p>
        <p className="v2-bub v2-bub--bot k-l2">{L[1]}</p>
      </div>
      <div className="v2-site k-site">
        <span className="v2-loop__tag">{L[2]}</span>
        <div className="v2-site__nav k-s1">
          <i />
          <i />
          <i />
          <b />
        </div>
        <div className="v2-site__banner k-s2">
          <span className="k-flash" />
        </div>
        <div className="v2-site__body">
          <div className="v2-site__hero k-s3">
            <i className="w1" />
            <i className="w2" />
            <i className="w3" />
            <b />
          </div>
          <div className="v2-site__img k-s4" />
        </div>
        <div className="v2-site__cards k-s5">
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className="v2-fn v2-fn--1 k-f1">
        <span className="v2-fn__t">{L[3]}</span>
        <i className="ln" />
        <i className="ln s" />
        <i className="fld" />
        <b />
      </div>
      <div className="v2-fn v2-fn--2 k-f2">
        <span className="v2-fn__t">{L[4]}</span>
        <i className="opt on" />
        <i className="opt" />
        <i className="opt" />
      </div>
      <div className="v2-fn v2-fn--3 k-f3">
        <span className="v2-fn__t">{L[5]}</span>
        <i className="box" />
        <i className="ln s" />
        <b />
      </div>
      <p className="v2-loop__toast k-t1">{L[6]}</p>
      <div className="v2-loop__chat v2-loop__chat--b">
        <p className="v2-bub v2-bub--you k-l7">{L[7]}</p>
        <p className="v2-bub v2-bub--bot k-l8">{L[8]}</p>
      </div>
      <p className="v2-loop__chip k-c1">{L[9]}</p>
    </div>
  );
}

/* ---------- page ---------- */

/** serverNow: the route loader's { now } (server time of this render). */
export function SalesPageV2({ serverNow }: { serverNow: number }) {
  const phase = useSalesPhase(serverNow);
  const late = phase === "late";
  const price = salesPrice(phase);
  const t = makeT(phase);
  const tt = (s: string) => t(s) ?? "";
  usePassThroughQuery();
  useReveal();
  usePauseOffscreen();
  useFx();
  useEffect(() => startPixel(), []);

  const C = COPY;
  const sb = C.sticky_bar;
  const h = C.hero;
  const hc = h.components;
  const oc = hc.offer_card;
  const cta = tt(C.hero.cta_label);
  const ctaShort = tt(sb.cta_label_short);
  const timerLabel = sb.components.timer.label;

  // Hero H1: the locked sentence, set as a mixed scale stack. The DOM text reads exactly as the approved H1.
  const stack = h.heading_stack;

  const stepsTitle = C.three_steps.heading.split(" ");

  const tiles = C.what_it_does.components.tiles;
  const V2 = `${IMG}/v2`;
  const tileImg = ["wfk-site", "wfk-workshop", "wfk-quiz", "wfk-product", "wfk-bundle", "wfk-hero"];
  const tileAlt = [
    "A local roofing company website on a laptop and a phone",
    "A workshop registration funnel on a laptop and a phone",
    "A quiz funnel on a phone and a laptop",
    "A product sales page with checkout on a laptop and a phone",
    "A website, a workshop funnel, a quiz funnel and a product funnel on layered screens",
    "A roofing company website on a laptop and its mobile version on a phone",
  ];
  const styleImg = ["wfk-bump", "wfk-own-it", "wfk-guide"];
  const stackThumbs = [
    "stack_01_on_demand_setup_workshop",
    "stack_02_emdash_cloudflare_setup",
    "stack_03_website_builder",
    "stack_04_workshop_funnel",
    "stack_05_quiz_funnel",
    "stack_06_product_funnel",
    "stack_07_crm_connect",
  ];

  const faq = C.faq.components.faq.filter((f) => t(f.q) !== null && t(f.a) !== null);

  return (
    <div className="v2" id="main">
      <a className="v2-skip" href="#v2-content">
        Skip to content
      </a>

      {/* 0. sticky bar */}
      <div className="v2-top">
        {!late ? (
          <div className="v2-strip">
            <div className="v2-wrap v2-strip__in">
              <p className="v2-strip__msg">{tt(sb.heading)}</p>
              <Timer label={timerLabel} tone="coral" />
            </div>
          </div>
        ) : null}
        <nav className="v2-nav" aria-label="Instant Authority Website and Funnel Kit">
          <div className="v2-wrap v2-nav__in">
            <a className="v2-nav__logo" href={WFK.PATHS.SALES}>
              <img
                src="/static/img/tam-logo-white.png"
                alt="Truly Authentic Marketing"
                width={430}
                height={220}
              />
            </a>
            <p className="v2-nav__mid">
              <b>{sb.body_lines[0]}</b>
              <span>{sb.body_lines[1]}</span>
            </p>
            <Buy
              label={tt(sb.cta_label)}
              short={ctaShort}
              price={price}
              className="v2-btn--nav"
              where="sticky"
            />
          </div>
        </nav>
      </div>

      {/* 1. hero */}
      <header className="v2-hero v2-band--a" id="v2-content">
        <div className="v2-wrap">
          <p className="v2-eyebrow">{h.eyebrow}</p>
          <h1 className="v2-h1">
            <span className="v2-h1__s">{stack[0]!.text}</span>{" "}
            <span className="v2-h1__giant">{stack[1]!.text.toLowerCase()}</span>{" "}
            <span className="v2-h1__row">
              <span className="v2-h1__l v2-h1__l--accent">{stack[2]!.text.toLowerCase()}</span>{" "}
              <span className="v2-h1__l">{stack[3]!.text.toLowerCase()}</span>
            </span>{" "}
            <span className="v2-h1__m">{tt(stack[4]!.text)}</span>{" "}
            <span className="v2-h1__tail">{stack[5]!.text}</span>
          </h1>
          <KitVideo slug="iak-sales-vsl" label="Watch: the Instant Authority Website and Funnel Kit" mini />
          <p className="v2-hero__sub">
            {h.body_lines[0]} <span className="v2-chip">{tt(hc.price_chip)}</span>
          </p>
          {t(hc.price_chip_note) ? <p className="v2-hero__note">{tt(hc.price_chip_note)}</p> : null}

          <div className="v2-hero__cta">
            <Buy label={cta} price={price} className="v2-btn--block v2-btn--shine" where="hero" />
          </div>
          <div className="v2-offer">
            <p className="v2-offer__title">{oc.title}</p>
            <p className="v2-offer__line">{oc.line}</p>
            <p className="v2-offer__price">
              <b>{tt(oc.price)}</b>
              <span>{oc.price_note}</span>
            </p>
            {t(oc.after_price) ? <p className="v2-offer__after">{tt(oc.after_price)}</p> : null}
            <Timer label={oc.timer_label} />
          </div>
          <ul className="v2-micro">
            {oc.micro_lines.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          <p className="v2-credit">{hc.brand_credit}</p>
        </div>
      </header>

      {/* 1b. the hero animation gets its own full width band (Chris, 2026-12-12: side by side was too crowded) */}
      <section className="v2-showcase v2-band--b" aria-labelledby="v2-showcase-cap">
        <div className="v2-wrap">
          <figure className="v2-visual">
            <div className="v2-visual__frame">
              <HeroLoop />
            </div>
            <figcaption id="v2-showcase-cap">{hc.visual_caption}</figcaption>
          </figure>
        </div>
      </section>

      <div className="v2-ticker" aria-label="What you get">
        <div className="v2-ticker__track">
          <ul className="v2-ticker__set">
            {hc.ticker.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* 2. the problem */}
      <section className="v2-band v2-band--b" aria-labelledby="v2-problem">
        <div className="v2-wrap v2-narrow v2-rv">
          <Label>{C.problem.label}</Label>
          <h2 className="v2-h2" id="v2-problem">
            {C.problem.heading}
          </h2>
          <div className="v2-copy">
            <Lines lines={C.problem.body_lines.slice(0, 4)} t={t} />
            <p className="v2-strong">{C.problem.body_lines[4]}</p>
            <Lines lines={C.problem.body_lines.slice(5)} t={t} />
          </div>
        </div>
        <div className="v2-wrap v2-narrow">
          <div className="v2-compare v2-rv">
            {C.problem.components.compare_tiles.map((c, i) => (
              <div key={c.column} className={`v2-compare__col${i === 1 ? " is-new" : ""}`}>
                <p className="v2-compare__head">{c.column}</p>
                <div className="v2-compare__cell">
                  <span>{c.time_label}</span>
                  <b>{c.time}</b>
                </div>
                <div className="v2-compare__cell">
                  <span>{c.cost_label}</span>
                  <b>{tt(c.cost)}</b>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. the surprise */}
      <section className="v2-band v2-band--a" aria-labelledby="v2-surprise">
        <div className="v2-wrap v2-narrow v2-rv">
          <Label>{C.surprise.label}</Label>
          <h2 className="v2-h2" id="v2-surprise">
            {C.surprise.heading}
          </h2>
          <div className="v2-copy">
            <p className="v2-lede">{C.surprise.body_lines[0]}</p>
            <Lines lines={C.surprise.body_lines.slice(1)} t={t} />
          </div>
        </div>
      </section>

      {/* 4. the racket */}
      <section className="v2-band v2-band--b" aria-labelledby="v2-enemy">
        <div className="v2-wrap v2-narrow v2-rv">
          <Label>{C.enemy.label}</Label>
          <h2 className="v2-h2" id="v2-enemy">
            {C.enemy.heading}
          </h2>
          <div className="v2-copy">
            <Lines lines={C.enemy.body_lines} t={t} />
          </div>
          <div className="v2-ovn">
            <div className="v2-ovn__col">
              <p className="v2-ovn__head">{C.enemy.components.old_vs_new.old_label}</p>
              <ul>
                {C.enemy.components.old_vs_new.pairs.map((p) => (
                  <li key={p.old}>
                    <X aria-hidden="true" size={18} strokeWidth={2.4} />
                    {p.old}
                  </li>
                ))}
              </ul>
            </div>
            <div className="v2-ovn__col is-new">
              <p className="v2-ovn__head">{C.enemy.components.old_vs_new.new_label}</p>
              <ul>
                {C.enemy.components.old_vs_new.pairs.map((p) => (
                  <li key={p.new}>
                    <Check aria-hidden="true" size={18} strokeWidth={2.6} />
                    {p.new}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 5. three steps */}
      <section className="v2-band v2-band--a" aria-labelledby="v2-steps">
        <div className="v2-wrap">
          <div className="v2-center v2-rv">
            <Label>{C.three_steps.label}</Label>
            <h2 className="v2-h2 v2-h2--caps" id="v2-steps">
              <span className="v2-accent">{stepsTitle[0]}</span> {stepsTitle.slice(1).join(" ")}
            </h2>
            <p className="v2-sub">{C.three_steps.body_lines[0]}</p>
          </div>
          <ol className="v2-steps v2-rv">
            {C.three_steps.components.steps.map((s) => (
              <li key={s.n} className="v2-card v2-step">
                <span className="v2-step__n" aria-hidden="true">
                  {s.n}
                </span>
                <h3>{s.title}</h3>
                <p>{s.line}</p>
              </li>
            ))}
          </ol>
          <div className="v2-fxrow v2-fxrow--one v2-rv">
            <FxEdit />
          </div>
        </div>
      </section>

      {/* 6. CTA band 1 */}
      <section className="v2-ctaband v2-band--b" aria-labelledby="v2-cta1">
        <div className="v2-wrap v2-center v2-rv">
          <h2 className="v2-h2" id="v2-cta1">
            {C.cta_band_1.heading}
          </h2>
          <Lines lines={C.cta_band_1.body_lines} t={t} className="v2-sub" />
          <Timer label={C.cta_band_1.components.timer.label} />
          <Buy label={tt(C.cta_band_1.cta_label)} price={price} where="cta-band-1" />
        </div>
      </section>

      {/* 7. what it does */}
      <section className="v2-band v2-band--a" aria-labelledby="v2-does">
        <div className="v2-wrap">
          <div className="v2-center v2-rv">
            <Label>{C.what_it_does.label}</Label>
            <h2 className="v2-h2" id="v2-does">
              {C.what_it_does.heading}
            </h2>
          </div>
          <ul className="v2-tiles">
            {tiles.map((x, i) => (
              <li key={x.title} className="v2-tile v2-rv">
                <div className="v2-tile__img">
                  <img
                    src={`${V2}/${tileImg[i]}-768.webp`}
                    alt={tileAlt[i]}
                    width={768}
                    height={512}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <h3>{x.title}</h3>
                <p>{x.line}</p>
              </li>
            ))}
          </ul>
          <div className="v2-fxrow v2-rv">
            <FxLead />
            <FxBook />
          </div>
          <p className="v2-closing v2-rv">{C.what_it_does.components.closing_line}</p>
        </div>
      </section>

      {/* 8. your style */}
      <section className="v2-band v2-band--b" aria-labelledby="v2-style">
        <div className="v2-wrap">
          <div className="v2-narrow v2-rv">
            <Label>{C.your_style.label}</Label>
            <h2 className="v2-h2" id="v2-style">
              {C.your_style.heading}
            </h2>
            <div className="v2-copy">
              <Lines lines={C.your_style.body_lines} t={t} />
            </div>
          </div>
          <ul className="v2-boards">
            {C.your_style.components.cards.map((c, i) => (
              <li key={c.title} className={`v2-board v2-rv${i === 1 ? " is-accent" : ""}`}>
                <div className="v2-board__img">
                  <img
                    src={`${V2}/${styleImg[i]}-768.webp`}
                    alt=""
                    width={768}
                    height={512}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <h3>{c.title}</h3>
                <p>{c.line}</p>
              </li>
            ))}
          </ul>
          <Builds />
        </div>
      </section>

      {/* 9. the proof */}
      <section className="v2-band v2-band--a" aria-labelledby="v2-proof">
        <div className="v2-wrap">
          <div className="v2-narrow v2-rv">
            <Label>{C.proof.label}</Label>
            <h2 className="v2-h2" id="v2-proof">
              {C.proof.heading}
            </h2>
            <div className="v2-copy">
              <Lines lines={C.proof.body_lines} t={t} />
            </div>
          </div>
          <div className="v2-frames v2-rv">
            <figure className="v2-frame v2-frame--d">
              <div className="v2-frame__img">
                <img
                  src={`${IMG}/proof-roof-d.webp`}
                  alt="A Connecticut roofing company website, built on EmDash and hosted on Cloudflare"
                  width={1440}
                  height={900}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <figcaption>
                <b>{C.proof.components.frame_captions[0]!.tag}</b>
                {C.proof.components.frame_captions[0]!.line}
              </figcaption>
            </figure>
            <figure className="v2-frame v2-frame--m">
              <div className="v2-frame__img">
                <img
                  src={`${IMG}/proof-roof-m.webp`}
                  alt="The same roofing company website on a phone"
                  width={585}
                  height={1266}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <figcaption>
                <b>{C.proof.components.frame_captions[1]!.tag}</b>
                {C.proof.components.frame_captions[1]!.line}
              </figcaption>
            </figure>
          </div>
          <ul className="v2-stats v2-rv">
            {C.proof.components.stat_tiles.map((s) => (
              <li key={s.label} className="v2-stat">
                <b>{s.value}</b>
                <span>{s.label}</span>
              </li>
            ))}
          </ul>
          <TmTestimonial />
        </div>
      </section>

      {/* 10. CTA band 2 */}
      <section className="v2-ctaband v2-band--b" aria-labelledby="v2-cta2">
        <div className="v2-wrap v2-center v2-rv">
          <h2 className="v2-h2" id="v2-cta2">
            {C.cta_band_2.heading}
          </h2>
          <Lines lines={C.cta_band_2.body_lines} t={t} className="v2-sub" />
          <FxNotify />
          <Timer label={C.cta_band_2.components.timer.label} />
          <Buy label={tt(C.cta_band_2.cta_label)} price={price} where="cta-band-2" />
        </div>
      </section>

      {/* 11. who made this */}
      <section className="v2-band v2-band--a" aria-labelledby="v2-who">
        <div className="v2-wrap">
          <div className="v2-bio">
            <figure className="v2-bio__photo v2-rv">
              <img
                src="/static/img/chris-iglesia.webp"
                alt="Chris Iglesia of Truly Authentic Marketing"
                width={800}
                height={1000}
                loading="lazy"
                decoding="async"
              />
              <figcaption>
                <b>{C.who_made_this.components.name}</b>
                <span>{C.who_made_this.components.location}</span>
              </figcaption>
            </figure>
            <div className="v2-bio__copy v2-rv">
              <Label>{C.who_made_this.label}</Label>
              <h2 className="v2-h2" id="v2-who">
                {C.who_made_this.heading}
              </h2>
              <div className="v2-copy">
                <Lines lines={C.who_made_this.body_lines} t={t} />
                <p className="v2-sign">{C.who_made_this.components.signoff}</p>
              </div>
            </div>
          </div>
          <ul className="v2-cred v2-rv">
            {C.who_made_this.components.credibility_cards.map((c) => (
              <li key={c} className="v2-card">
                {c}
              </li>
            ))}
          </ul>
          <h3 className="v2-h3 v2-rv">{C.who_made_this.components.results_heading}</h3>
          <ul className="v2-results v2-rv">
            {C.who_made_this.components.results.map((r) => (
              <li key={r.line} className="v2-card v2-result">
                <p>{r.line}</p>
                <span>{r.tag}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 12. why this price */}
      <section className="v2-band v2-band--b" aria-labelledby="v2-price">
        <div className="v2-wrap v2-narrow v2-rv">
          <Label>{C.why_this_price.label}</Label>
          <h2 className="v2-h2 v2-h2--price" id="v2-price">
            {tt(C.why_this_price.heading)}
          </h2>
          <div className="v2-copy">
            <Lines lines={C.why_this_price.body_lines} t={t} />
          </div>
          <Buy label={tt(C.why_this_price.cta_label)} price={price} where="why-price" />
        </div>
      </section>

      {/* 13. who it's for */}
      <section className="v2-band v2-band--a" aria-labelledby="v2-fit">
        <div className="v2-wrap">
          <div className="v2-narrow v2-rv">
            <Label>{C.who_its_for.label}</Label>
            <h2 className="v2-h2" id="v2-fit">
              {C.who_its_for.heading}
            </h2>
          </div>
          <div className="v2-fit v2-rv">
            <div className="v2-fit__col is-yes">
              <h3>{C.who_its_for.components.for_you_label}</h3>
              <ul>
                {C.who_its_for.components.for_you.map((x) => (
                  <li key={x}>
                    <Check aria-hidden="true" size={18} strokeWidth={2.6} />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
            <div className="v2-fit__col">
              <h3>{C.who_its_for.components.not_for_you_label}</h3>
              <ul>
                {C.who_its_for.components.not_for_you.map((x) => (
                  <li key={x}>
                    <X aria-hidden="true" size={18} strokeWidth={2.4} />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 14. everything you get */}
      <section className="v2-band v2-band--b" id="offer" aria-labelledby="v2-get">
        <div className="v2-wrap">
          <div className="v2-center v2-rv">
            <Label>{C.everything_you_get.label}</Label>
            <h2 className="v2-h2" id="v2-get">
              {tt(C.everything_you_get.heading)}
            </h2>
          </div>
          <div className="v2-get">
            <ol className="v2-stack">
              {C.everything_you_get.components.stack.map((s, i) => (
                <li key={s.n} className="v2-stack__item v2-rv">
                  <img
                    src={`${STACK}/${stackThumbs[i]}_t.webp`}
                    alt=""
                    width={480}
                    height={320}
                    loading="lazy"
                    decoding="async"
                  />
                  <div>
                    <p className="v2-stack__name">
                      <span>{s.n}</span>
                      {s.name}
                    </p>
                    <h3>{s.headline}</h3>
                    <p>{s.line}</p>
                  </div>
                </li>
              ))}
            </ol>
            <aside className="v2-recap" aria-label="Your order">
              {(() => {
                const r = C.everything_you_get.components.recap_card;
                return (
                  <>
                    <p className="v2-offer__title">{r.title}</p>
                    <ul className="v2-recap__list">
                      {r.items.map((x) => (
                        <li key={x}>
                          <Check aria-hidden="true" size={16} strokeWidth={2.8} />
                          {x}
                        </li>
                      ))}
                    </ul>
                    <p className="v2-offer__price">
                      <b>{tt(r.price)}</b>
                      <span>{r.price_note}</span>
                    </p>
                    {t(r.after_price) ? (
                      <p className="v2-offer__after">{tt(r.after_price)}</p>
                    ) : null}
                    <Timer label={r.timer_label} />
                    <Buy
                      label={tt(C.everything_you_get.cta_label)}
                      price={price}
                      className="v2-btn--block"
                      where="everything"
                    />
                    <ul className="v2-micro">
                      {r.micro_lines.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </>
                );
              })()}
            </aside>
          </div>
        </div>
      </section>

      {/* 15. after you pay */}
      <section className="v2-band v2-band--a" aria-labelledby="v2-after">
        <div className="v2-wrap">
          <div className="v2-narrow v2-center v2-rv">
            <Label>{C.after_you_pay.label}</Label>
            <p className="v2-badge">{C.after_you_pay.components.badge}</p>
            <h2 className="v2-h2" id="v2-after">
              {C.after_you_pay.heading}
            </h2>
          </div>
          <ol className="v2-after v2-rv">
            {C.after_you_pay.components.steps.map((s) => (
              <li key={s.n}>
                <span className="v2-after__n" aria-hidden="true">
                  {s.n}
                </span>
                <h3>{s.title}</h3>
                <p>{tt(s.line)}</p>
              </li>
            ))}
          </ol>
          <div className="v2-narrow v2-center v2-rv">
            <div className="v2-copy">
              <Lines lines={C.after_you_pay.body_lines} t={t} />
            </div>
            <Buy label={tt(C.after_you_pay.cta_label)} price={price} where="after-pay" />
          </div>
        </div>
      </section>

      {/* 16. FAQ */}
      <section className="v2-band v2-band--b" aria-labelledby="v2-faq">
        <div className="v2-wrap v2-narrow">
          <div className="v2-rv">
            <Label>{C.faq.label}</Label>
            <h2 className="v2-h2" id="v2-faq">
              {C.faq.heading}
            </h2>
          </div>
          <div className="v2-faq">
            {faq.map((f) => (
              <details key={f.q}>
                <summary>{tt(f.q)}</summary>
                <p>{tt(f.a)}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 17. last word */}
      <section className="v2-band v2-band--a v2-last" aria-labelledby="v2-last">
        <div className="v2-wrap v2-center v2-rv">
          <Label>{C.last_word.label}</Label>
          <h2 className="v2-h2 v2-h2--huge" id="v2-last">
            {C.last_word.heading}
          </h2>
          <div className="v2-copy v2-narrow">
            <Lines lines={C.last_word.body_lines} t={t} />
          </div>
          <Timer label={C.last_word.components.timer.label} />
          <Buy label={tt(C.last_word.cta_label)} price={price} where="last-word" />
          <p className="v2-microline">{C.last_word.components.micro_line}</p>
          <div className="v2-ps">
            <h3>{C.last_word.components.ps_heading}</h3>
            <Lines lines={C.last_word.components.ps_lines} t={t} />
          </div>
        </div>
      </section>

      {/* 18. footer */}
      <footer className="v2-foot">
        <div className="v2-wrap">
          <img
            src="/static/img/tam-logo-white.png"
            alt="Truly Authentic Marketing"
            width={430}
            height={220}
            loading="lazy"
          />
          <p className="v2-foot__h">{C.footer.heading}</p>
          <Lines lines={C.footer.body_lines} t={t} />
          <nav aria-label="Legal" className="v2-foot__links">
            <a
              href="https://trulyauthenticmarketing.com/privacy-policy"
              target="_blank"
              rel="noopener"
            >
              {C.footer.components.links[0]}
            </a>
            <a
              href="https://trulyauthenticmarketing.com/terms-of-service"
              target="_blank"
              rel="noopener"
            >
              {C.footer.components.links[1]}
            </a>
          </nav>
          {IS_PREVIEW ? (
            <p className="v2-foot__preview">Preview build. No payment is connected.</p>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
