/* Sales page v2: real build showcase and four small coded animations of "stuff happening".
   Styles: public/static/css/wfk-v2.css ("v2-builds" and "v2-fx" blocks).

   Animations are CSS only, transform / opacity / clip-path, inside fixed aspect-ratio boxes (no layout shift).
   useFx() adds .is-on when a box scrolls into view (plays once, then holds the finished frame) and pauses
   any box that leaves the screen. The base styles ARE the finished frame, so visitors with reduced motion
   or without JavaScript see the end state. All names and data are generic placeholders. */
import { useEffect } from "react";

const V2 = "/static/wfk/v2";

export function useFx() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-v2-fx]"));
    if (!els.length || !("IntersectionObserver" in window)) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    els.forEach((el) => el.classList.add("is-armed"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          const el = en.target as HTMLElement;
          if (en.isIntersecting && en.intersectionRatio >= 0.35) {
            el.classList.add("is-on");
            el.classList.remove("is-paused");
          } else if (!en.isIntersecting && el.classList.contains("is-on")) {
            el.classList.add("is-paused");
          }
        }
      },
      { threshold: [0, 0.35] },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/* ---------- real builds (your style section) ---------- */

const BUILDS = [
  { key: "roof", label: "Roofing", alt: "A roofing company website" },
  { key: "tm", label: "Integrative health", alt: "An integrative health practice website" },
  { key: "bh", label: "Holistic wellness", alt: "A holistic wellness website" },
] as const;

export function Builds() {
  return (
    <ul className="v2-builds" aria-label="Real builds">
      {BUILDS.map((b) => (
        <li key={b.key} className="v2-build v2-rv">
          <div className="v2-build__stage">
            <div className="v2-build__d">
              <img
                src={`${V2}/build-${b.key}-d.webp`}
                alt={`${b.alt}, on a laptop screen`}
                width={960}
                height={600}
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="v2-build__m">
              <img
                src={`${V2}/build-${b.key}-m.webp`}
                alt={`${b.alt}, on a phone`}
                width={294}
                height={636}
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
          <p className="v2-build__tag">{b.label}</p>
        </li>
      ))}
    </ul>
  );
}

/* ---------- 1. three steps: "Talk to it" (a text changes the page) ---------- */

export function FxEdit() {
  return (
    <div
      className="v2-fx v2-fx--edit"
      data-v2-fx
      role="img"
      aria-label="You text your agent from your phone and the button on your page changes to match"
    >
      <div className="fxe-phone">
        <i className="fxe-ph-top" />
        <div className="fxe-chat">
          <p className="fxe-bub fxe-bub--you k1">Make the button say Book a visit</p>
          <p className="fxe-bub fxe-bub--bot k2">Done. Preview is ready.</p>
        </div>
        <i className="fxe-ph-input" />
      </div>
      <div className="fxe-page">
        <i className="fxe-nav" />
        <i className="fxe-h fxe-h--1" />
        <i className="fxe-h fxe-h--2" />
        <i className="fxe-p" />
        <span className="fxe-row">
          <span className="fxe-btn">
            <span className="fxe-btn__old k3">Contact us</span>
            <span className="fxe-btn__new k4">Book a visit</span>
            <span className="fxe-ring k5" />
          </span>
          <span className="fxe-tick k6">Updated</span>
        </span>
        <i className="fxe-img" />
      </div>
    </div>
  );
}

/* ---------- 2. what it does: a lead form fills in and lands in the pipeline ---------- */

export function FxLead() {
  return (
    <div
      className="v2-fx v2-fx--lead"
      data-v2-fx
      role="img"
      aria-label="A visitor fills in your website form, the lead is saved and lands in the New column of your pipeline"
    >
      <div className="fxl-form">
        <p className="fxl-h">Get a free estimate</p>
        <p className="fxl-f">
          <span>Name</span>
          <b>
            <span className="fxl-type k1">Sam Taylor</span>
          </b>
        </p>
        <p className="fxl-f">
          <span>Service</span>
          <b>
            <span className="fxl-type k2">Roof inspection</span>
          </b>
        </p>
        <p className="fxl-f">
          <span>Best time</span>
          <b>
            <span className="fxl-type k3">Tuesday morning</span>
          </b>
        </p>
        <span className="fxl-btn k4">Send</span>
        <span className="fxl-saved k5">Lead saved</span>
      </div>
      <div className="fxl-pipe">
        <div className="fxl-col">
          <p>New</p>
          <span className="fxl-card fxl-card--new k6">
            <b>Sam T.</b>
            <i>Estimate</i>
          </span>
          <span className="fxl-card fxl-card--ghost" />
        </div>
        <div className="fxl-col">
          <p>Contacted</p>
          <span className="fxl-card fxl-card--ghost" />
          <span className="fxl-card fxl-card--ghost" />
        </div>
        <div className="fxl-col">
          <p>Booked</p>
          <span className="fxl-card fxl-card--ghost" />
          <span className="fxl-card fxl-card--ghost" />
        </div>
      </div>
    </div>
  );
}

/* ---------- 3. what it does: a workshop seat lands on the calendar ---------- */

export function FxBook() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  return (
    <div
      className="v2-fx v2-fx--book"
      data-v2-fx
      role="img"
      aria-label="A new workshop registration appears on your calendar and a reminder is set"
    >
      <div className="fxb-cal">
        {days.map((d) => (
          <p key={d} className="fxb-day">
            {d}
          </p>
        ))}
        <i className="fxb-slot" style={{ gridColumn: 1, gridRow: "2 / span 2" }} />
        <i className="fxb-slot" style={{ gridColumn: 2, gridRow: "4 / span 1" }} />
        <i className="fxb-slot" style={{ gridColumn: 4, gridRow: "2 / span 1" }} />
        <i className="fxb-slot" style={{ gridColumn: 5, gridRow: "3 / span 2" }} />
        <span className="fxb-new k1" style={{ gridColumn: 3, gridRow: "3 / span 2" }}>
          <b>Workshop</b>
          <i>Booked</i>
        </span>
      </div>
      <p className="fxb-toast k2">New registration. Reminder set.</p>
    </div>
  );
}

/* ---------- 4. CTA band 2: notifications arrive ---------- */

export function FxNotify() {
  return (
    <div
      className="v2-fx v2-fx--note"
      data-v2-fx
      role="img"
      aria-label="Phone notifications arrive: a new lead from your website, a finished quiz and a new workshop registration"
    >
      <p className="fxn k1">
        <b>New lead</b>
        <span>From your website form</span>
        <i>now</i>
      </p>
      <p className="fxn k2">
        <b>Quiz finished</b>
        <span>Sent to the right offer</span>
        <i>now</i>
      </p>
      <p className="fxn k3">
        <b>New registration</b>
        <span>Workshop seat booked</span>
        <i>now</i>
      </p>
    </div>
  );
}
