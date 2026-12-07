/* Instant Authority Website and Funnel Kit pages (sales, checkout, upsell, thank-you).
   Copy source: TAM Deliverables/tam/low-ticket-entry-offer/website-funnel-kit-sales-page-copy.docx.
   Design: the Black Friday system (public/static/css/styles.css) plus public/static/css/wfk.css (classes start with "wfk-").
   Mockups: GPT Image 2.5 edits built from real screenshots of TAM pages (public/static/wfk). */
import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";

import {
  PaymentCheckoutBlock,
  PaymentUpsellBlock,
  isCheckoutReturn,
  listCatalogProducts,
  readCheckoutOrder,
} from "../../integrations/payments";
import { IS_PREVIEW } from "../preview";
import { PaymentStyles, paymentTheme } from "../theme";
import {
  WFK,
  currentPhase,
  currentUpsell,
  isDownloadReady,
  kitPrice,
  kitPriceId,
  upsellRef,
  type WfkPhase,
} from "./config";

const SELECTION_KEY = "vibe.checkout.selection.v1";
const IMG = "/static/wfk";
const STACK = "/static/wfk/stack";
const tx = (name: string) => ({ ["--tx" as string]: `url(${IMG}/${name}.webp)` }) as CSSProperties;

/* ---------- shared ---------- */

export function usePhase(): WfkPhase {
  const [phase, setPhase] = useState<WfkPhase>(() => currentPhase());
  useEffect(() => {
    setPhase(currentPhase());
    const t = window.setInterval(() => setPhase(currentPhase()), 30000);
    return () => window.clearInterval(t);
  }, []);
  return phase;
}

/** Scroll reveal (BF .rv pattern) and the mobile sticky bar. Content stays visible without JS. */
function useStagecraft() {
  useEffect(() => {
    const root = document.documentElement;
    const els = Array.from(document.querySelectorAll<HTMLElement>(".rv, .wfk-rise"));
    let io: IntersectionObserver | null = null;
    if (els.length && "IntersectionObserver" in window) {
      const vh = window.innerHeight;
      els.forEach((el) => {
        if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add("in");
      });
      root.classList.add("js");
      io = new IntersectionObserver(
        (entries) => {
          for (const en of entries) {
            if (en.isIntersecting) {
              en.target.classList.add("in");
              io?.unobserve(en.target);
            }
          }
        },
        { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
      );
      els.forEach((el) => {
        if (!el.classList.contains("in")) io?.observe(el);
      });
    }
    const bar = document.querySelector<HTMLElement>(".wfk-sticky");
    const first = document.querySelector<HTMLElement>("[data-wfk-cta]");
    let io2: IntersectionObserver | null = null;
    if (bar && first && "IntersectionObserver" in window) {
      io2 = new IntersectionObserver(([en]) => {
        if (en) bar.classList.toggle("is-on", !en.isIntersecting && en.boundingClientRect.top < 0);
      });
      io2.observe(first);
    }
    return () => {
      io?.disconnect();
      io2?.disconnect();
      root.classList.remove("js");
    };
  }, []);
}

/** Countdown to the end of the $27 price. Hidden once the date logic moves to the regular phase. */
function useCountdown(active: boolean): number | null {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!active) return;
    const tick = () => setLeft(Math.max(0, Date.parse(WFK.EARLY_ENDS_AT) - Date.now()));
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [active]);
  return left;
}

const two = (n: number) => String(n).padStart(2, "0");

function PriceTimer({ phase }: { phase: WfkPhase }) {
  const early = phase === "early";
  const left = useCountdown(early);
  if (!early) return null;
  const sec = left === null ? null : Math.floor(left / 1000);
  const parts: [string, string][] = [
    [sec === null ? "--" : two(Math.floor(sec / 86400)), "days"],
    [sec === null ? "--" : two(Math.floor((sec % 86400) / 3600)), "hrs"],
    [sec === null ? "--" : two(Math.floor((sec % 3600) / 60)), "min"],
    [sec === null ? "--" : two(sec % 60), "sec"],
  ];
  return (
    <div className="wfk-timer" role="timer" aria-label="Time left at the $27 price">
      <span className="wfk-timer__lbl">The $27 price ends in</span>
      <span className="wfk-timer__clock">
        {parts.map(([v, u]) => (
          <span key={u}><b>{v}</b><i>{u}</i></span>
        ))}
      </span>
      <span className="wfk-timer__when">Sunday, Dec 6 at 11:59 PM ET</span>
    </div>
  );
}

function Shell({ children, sticky, phase }: { children: ReactNode; sticky?: ReactNode; phase?: WfkPhase }) {
  useStagecraft();
  return (
    <div className="wfk" id="main">
      {phase ? <PriceTimer phase={phase} /> : null}
      {children}
      <footer className={`site-foot${sticky ? " wfk-foot-pad" : ""}`}>
        <div className="wrap">
          <img src="/static/img/tam-logo-white.png" alt="Truly Authentic Marketing" width={430} height={220} loading="lazy" />
          <p>Truly Authentic Marketing, Bethel, Connecticut.</p>
          <nav aria-label="Legal">
            <a href="https://trulyauthenticmarketing.com/terms-of-service" target="_blank" rel="noopener">Terms</a>
            <a href="https://trulyauthenticmarketing.com/privacy-policy" target="_blank" rel="noopener">Privacy</a>
          </nav>
          {IS_PREVIEW ? <p className="preview-note">Preview build. No payment is connected.</p> : null}
        </div>
      </footer>
      {sticky}
    </div>
  );
}

function Brand() {
  return (
    <div className="site-head">
      <a href={WFK.PATHS.SALES} aria-label="Instant Authority Kit">
        <img src="/static/img/tam-logo-white.png" alt="Truly Authentic Marketing" width={430} height={220} />
      </a>
    </div>
  );
}

/* ---------- copy ---------- */

type El = { name: string; value: number; h: string; d: string; img: string; alt: string; cap: string };

/** The seven named pieces, in the order they are built. Values are proposed and pending Chris's confirmation. */
const ELEMENTS: El[] = [
  { name: "On Demand Setup Workshop", value: 297, img: "stack_01_on_demand_setup_workshop", alt: "The On Demand Setup Workshop open on a laptop, with the six build chapters listed beside the video",
    h: "Afraid you will get stuck? Watch me do it first, then follow along.",
    d: "I set the whole thing up start to finish on video, so you see it done right before you do it yourself. Press play, pause when you need to, and build alongside me.",
    cap: "Watch me set it up start to finish, then do it right alongside me." },
  { name: "EmDash + Cloudflare Setup", value: 497, img: "stack_02_emdash_cloudflare_setup", alt: "A local business website on a laptop and a phone, with your code, your host and your domain listed underneath",
    h: "Tired of renting a site you do not own? Now it is yours, with nothing to update.",
    d: "EmDash is the engine and Cloudflare is the fast home it lives in. You get a quick site you own, with no plugins to update and no page builder bill. Your agent connects each account with you.",
    cap: "A site you own: your code, your host, your domain." },
  { name: "Website Builder", value: 1997, img: "stack_03_website_builder", alt: "A local roofing company website on a laptop and a phone",
    h: "Does your website make you look smaller than you are? Now it looks as good as you do.",
    d: "This is the website builder skill we build client sites with. It asks about your business, then builds pages written for you and designed so people see a business they want to call.",
    cap: "A professional site for a local business, built by your agent." },
  { name: "Workshop Funnel", value: 997, img: "stack_04_workshop_funnel", alt: "A workshop registration funnel on a laptop and a phone",
    h: "Hosting a workshop to a half empty room? Give it a page that fills the seats.",
    d: "A registration page, a thank you page that says what happens next, reminders, and a replay page with your offer. People sign up, show up, and know what to do after.",
    cap: "Registration, thank you and replay pages that fill your event." },
  { name: "Quiz Funnel", value: 997, img: "stack_05_quiz_funnel", alt: "A quiz funnel on a phone and a laptop",
    h: "Visitors leaving without a word? Now they tell you what they need.",
    d: "A short quiz asks the right questions, then sends each person to the result and next step that fits them. You learn what they want, and every one is pointed to the right offer.",
    cap: "A quiz that sorts your best buyers and points each one to the right offer." },
  { name: "Product Funnel", value: 997, img: "stack_06_product_funnel", alt: "A product sales funnel for a wellness brand on a laptop and a phone",
    h: "Great product, no clean way to sell it? Now every sale has a path.",
    d: "A sales page, checkout, order bump, one click upsell and thank you page, laid out the way low ticket products sell best. Every price sits above the button, so nobody is surprised.",
    cap: "A product page, checkout, order bump and thank you page, built to sell." },
  { name: "CRM Connect", value: 497, img: "stack_07_crm_connect", alt: "A workshop funnel, a website, a product funnel and a quiz funnel on layered screens and a phone, all feeding one CRM",
    h: "Leads slipping through the cracks? Now every one lands where you can follow up.",
    d: "Every form and funnel feeds the CRM you already use, HighLevel or Product Champ. Contacts are created, tags added and follow up started, so no lead gets lost.",
    cap: "Every form and every funnel feeds the CRM you already use." },
];

const PACK = ELEMENTS.map((e) => e.name);
const TOTAL_VALUE = ELEMENTS.reduce((n, e) => n + e.value, 0);
const money = (n: number) => `$${n.toLocaleString("en-US")}`;

type Beat = { t: string; d: string; shot: "guide" | "ask" | "built" | "say" | "help" };
const BEATS: Beat[] = [
  { t: "Install it.", d: "Paste one prompt into your agent. That is the whole install.", shot: "guide" },
  { t: "Answer a few questions.", d: "It asks about your business, one question at a time. You answer the way you would talk to a friend.", shot: "ask" },
  { t: "It sets everything up for you.", d: "Your site, your funnels, the accounts. You watch your preview take shape while it does the work.", shot: "built" },
  { t: "Then it works with you.", d: "Pick up your phone and say what you want. Your website gets edited. Change a headline, add a page, done.", shot: "say" },
  { t: "Got a question? Just ask.", d: "It answers in plain words and gets you unstuck, so you never sit there wondering what comes next.", shot: "help" },
];

const VS: { k: string; o: [string, string]; n: [string, string] }[] = [
  { k: "Efficiency", o: ["More steps for every change", "Log in, find the block, check it on a phone, repeat."], n: ["Say it and it is done", "Tell your agent what you want and your page gets edited."] },
  { k: "Flexibility", o: ["Stuck inside the template", "You work within what the builder allows, then pay for add ons."], n: ["Built your way", "Any page, any funnel, with no template walls."] },
  { k: "Upkeep", o: ["Plugins and updates to keep patched", "One more thing to maintain, every month."], n: ["Fewer moving parts", "No plugin stack to babysit, so there is less to patch."] },
  { k: "Cost", o: ["A bill that never ends", "Monthly builder fees, plus add ons for forms and funnels."], n: ["A few dollars a month", "You own it. Hosting on Cloudflare is about $5 a month."] },
];

const FAQ = (phase: WfkPhase): [string, string][] => [
  ["What platforms do I need?", "Two are required: Cloudflare, which hosts your site, and GitHub, which stores your code. Both are accounts you own, and a free GitHub account works. HighLevel or Product Champ is optional. I recommend it if you want to sell products instantly. You also need your AI agent. The On Demand Setup Workshop walks you through each account."],
  ["How much does it cost?", phase === "early"
    ? "The kit is $27 until Sunday, Dec 6 at 11:59 PM ET, and it is one time. Building and designing is free, with no hosting bill while you work. When you are ready to launch, hosting on Cloudflare is about $5 a month, and you point your domain at it. You bring your own domain and your own AI agent subscription. Product Champ is optional."
    : "The kit is $50, one time. Building and designing is free, with no hosting bill while you work. When you are ready to launch, hosting on Cloudflare is about $5 a month, and you point your domain at it. You bring your own domain and your own AI agent subscription. Product Champ is optional."],
  ...(phase === "early" ? [["Is $27 the regular price?", "$27 is my early Cyber Monday price. It ends Sunday, Dec 6 at 11:59 PM ET, so grab it now."] as [string, string]] : []),
  ["Can I sync with GitHub and Google AI Studio?", "Yes. Google AI Studio can build the first version of your pages and funnels. You connect it to your GitHub with its Git sync, so the code lives in your own repository. Your AI agent then edits the same code in GitHub, and Cloudflare publishes what is in GitHub. One home for your code, three tools working on it. The workshop walks you through each connection."],
  ["Does it work with my CRM?", "Yes. The skills work with any CRM that accepts a form post or a webhook. CRM Connect is written for HighLevel and Product Champ first, so that is where setup is smoothest right now."],
  ["What if I want my money back?", "All sales are final. You get everything in your private client area the moment you pay, so there are no refunds. I say it plainly so you know before you buy."],
  ["How fast can I be live?", "Set up within a day, often within an hour. Within 24 to 48 hours you are ready to keep editing and to add your integrations."],
  ["Do I need to be technical?", "No. Your AI agent does the building. You answer questions in plain words and approve each step. The workshop and the pack walk you through it."],
  ["Do I have to replace my current website?", "No. Build and design first, with your current site still live. When you love the new one, launch it and point your domain. You choose the day."],
  ["Which AI agent do I need?", "The pack is written for Hermes running on your own Claude subscription. The On Demand Setup Workshop shows you how to install it."],
  ["Do I get Product Champ?", "Product Champ access is included inside your client area. The kit works without it, and I recommend it if you want to sell products instantly."],
];

/* ---------- SALES ---------- */

function Cta({ phase, className = "" }: { phase: WfkPhase; className?: string }) {
  return (
    <a className={`btn ${className}`} href={WFK.PATHS.CHECKOUT} data-wfk-cta>
      Get My Website and Funnel for ${kitPrice(phase)}
    </a>
  );
}

function ProductChamp() {
  return (
    <div className="wfk-pc">
      <h2 className="display rv">
        <span className="a">Want to sell products the moment someone says yes?</span>
        <span className="b">Add Product Champ</span>
      </h2>
      <div className="rv">
        <p>
          Product Champ is TAM&apos;s white label HighLevel. It runs your checkout, your follow up and your CRM in one place, so a sale can happen the moment someone is ready. The kit works without it. If you want to sell products instantly, I recommend it.
        </p>
        <p className="fine">Product Champ access is included inside your client area.</p>
      </div>
    </div>
  );
}

/** Pinned scenes (old way vs new way, the seven pieces, how it works). A scene is a tall section with a sticky stage.
    While the section is on screen one passive scroll listener turns scroll position into progress (0 to 1), and the
    scene reacts with transform and opacity only. Off screen there is no listener. Reduced motion and no JS keep the
    plain stacked layout. */
function usePinned() {
  useEffect(() => {
    if (typeof window.matchMedia !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    root.classList.add("wfk-pin");
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const ease = (v: number) => v * v * (3 - 2 * v);
    const qa = (el: Element, sel: string) => Array.from(el.querySelectorAll<HTMLElement>(sel));
    const vertical = window.matchMedia("(max-width: 859px)");
    const offTop = () => {
      const t = document.querySelector<HTMLElement>(".wfk-timer");
      root.style.setProperty("--wfk-top", `${t ? t.offsetHeight : 0}px`);
    };
    offTop();
    const stops: Array<() => void> = [];

    document.querySelectorAll<HTMLElement>("[data-pin]").forEach((sec) => {
      const kind = sec.dataset["pin"];
      const stage = sec.querySelector<HTMLElement>(".wfk-pinstage");
      if (!stage) return;

      let handler: (p: number) => void = () => {};
      if (kind === "steps") {
        const txt = qa(sec, "[data-beat]");
        const vis = qa(sec, "[data-shot]");
        const marks = qa(sec, ".wfk-rail__m");
        const fill = sec.querySelector<HTMLElement>(".wfk-rail__fill");
        let cur = -1;
        handler = (p) => {
          const n = txt.length;
          const idx = Math.min(n - 1, Math.floor(p * n));
          const lp = clamp(p * n - idx);
          if (idx !== cur) {
            cur = idx;
            [txt, vis, marks].forEach((arr) =>
              arr.forEach((el, k) => {
                el.classList.toggle("is-on", k === idx);
                el.classList.toggle("is-past", k < idx);
              }),
            );
          }
          if (fill) fill.style.transform = `scaleX(${p.toFixed(4)})`;
          const inner = vis[idx]?.querySelector<HTMLElement>(".wfk-shot__in");
          if (inner) inner.style.transform = `translate3d(0, ${((0.5 - lp) * 20).toFixed(2)}px, 0) scale(${(1 + lp * 0.03).toFixed(4)})`;
        };
      } else if (kind === "vs") {
        const nw = sec.querySelector<HTMLElement>(".wfk-vs__new");
        const nwIn = sec.querySelector<HTMLElement>(".wfk-vs__newin");
        const oldIn = sec.querySelector<HTMLElement>(".wfk-vs__old .wfk-vs__in");
        const oldTitle = sec.querySelector<HTMLElement>(".wfk-vs__old .wfk-vs__title");
        const oldRows = qa(sec, ".wfk-vs__old .wfk-vsrow");
        const newRows = qa(sec, ".wfk-vs__new .wfk-vsrow");
        const line = sec.querySelector<HTMLElement>(".wfk-vs__line");
        const fill = sec.querySelector<HTMLElement>(".wfk-rail__fill");
        handler = (p) => {
          const w = ease(clamp((p - 0.26) / 0.3));
          const ax = vertical.matches ? "Y" : "X";
          if (nw) nw.style.transform = `translate3d(${ax === "X" ? `${(-(1 - w) * 100).toFixed(3)}%,0` : `0,${(-(1 - w) * 100).toFixed(3)}%`},0)`;
          if (nwIn) nwIn.style.transform = `translate3d(${ax === "X" ? `${((1 - w) * 100).toFixed(3)}%,0` : `0,${((1 - w) * 100).toFixed(3)}%`},0)`;
          if (oldTitle) oldTitle.style.opacity = (1 - clamp(w * 6)).toFixed(3);
          if (oldIn) oldIn.style.setProperty("--rows", (1 - w * 0.85).toFixed(3));
          oldRows.forEach((el, k) => el.classList.toggle("is-in", p >= k * 0.012));
          newRows.forEach((el, k) => el.classList.toggle("is-in", p > 0.34 + k * 0.03));
          if (nw) nw.dataset["done"] = w >= 0.995 ? "1" : w <= 0.003 ? "0" : "";
          if (line) line.classList.toggle("is-on", p > 0.74);
          if (fill) fill.style.transform = `scaleX(${p.toFixed(4)})`;
        };
      }

      let on = false;
      let ticking = false;
      const run = () => {
        const r = sec.getBoundingClientRect();
        const top = parseFloat(getComputedStyle(stage).top) || 0;
        const total = r.height - stage.offsetHeight;
        handler(total > 0 ? clamp((top - r.top) / total) : 0);
      };
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          run();
        });
      };
      const io = new IntersectionObserver(
        ([en]) => {
          if (!en) return;
          if (en.isIntersecting && !on) {
            on = true;
            window.addEventListener("scroll", onScroll, { passive: true });
            window.addEventListener("resize", onScroll);
          } else if (!en.isIntersecting && on) {
            on = false;
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
          }
          run();
        },
        { rootMargin: "60% 0px 60% 0px" },
      );
      io.observe(sec);
      run();
      stops.push(() => {
        io.disconnect();
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      });
    });

    window.addEventListener("resize", offTop);
    return () => {
      stops.forEach((f) => f());
      window.removeEventListener("resize", offTop);
      root.classList.remove("wfk-pin");
      root.style.removeProperty("--wfk-top");
    };
  }, []);
}

function Rail({ n }: { n: number }) {
  return (
    <div className="wfk-rail" aria-hidden="true">
      <i className="wfk-rail__fill" />
      {Array.from({ length: n }, (_, k) => (
        <b key={k} className={`wfk-rail__m${k === 0 ? " is-on" : ""}`}>{k + 1}</b>
      ))}
    </div>
  );
}

function VsRows({ side }: { side: "o" | "n" }) {
  return (
    <ul className="wfk-vsrows">
      {VS.map((r) => {
        const [t, d] = r[side];
        return (
          <li key={r.k} className="wfk-vsrow is-in">
            <span className="wfk-vsrow__k">{r.k}</span>
            <div><strong>{t}</strong><p>{d}</p></div>
          </li>
        );
      })}
    </ul>
  );
}

function OldNew() {
  return (
    <section className="wfk-vs" data-pin="vs" aria-labelledby="vs-h">
      <div className="wfk-pinstage">
        <div className="wfk-vs__old">
          <div className="wrap wfk-vs__in">
            <div className="wfk-vs__title">
              <h2 className="display" id="vs-h">
                <span className="a">The old way</span>
                <span className="b">Great tools. More work than you need.</span>
              </h2>
              <p className="wfk-vs__sub">WordPress, Wix and Squarespace</p>
            </div>
            <VsRows side="o" />
          </div>
        </div>
        <div className="wfk-vs__new">
          <div className="wfk-vs__newin">
            <div className="wrap wfk-vs__in">
              <div className="wfk-vs__title">
                <h2 className="display">
                  <span className="a">The new way</span>
                  <span className="b">A fast site you own, edited by talking.</span>
                </h2>
                <p className="wfk-vs__sub">EmDash on Cloudflare, through your AI agent</p>
                <div className="wfk-vs__art wfk-lit">
                  <img className="wfk-fade" src={`${IMG}/wfk-site.webp`} alt="A roofing company website on a laptop and its mobile version on a phone" width={1536} height={1024} loading="lazy" />
                </div>
              </div>
              <VsRows side="n" />
            </div>
          </div>
        </div>
        <div className="wfk-vs__line">
          <div className="wrap">
            <p>
              Specialists charge thousands of dollars to build sites like this.{" "}
              <em>Now you can do it right from your phone or your laptop.</em>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function SalesPage() {
  const phase = usePhase();
  const early = phase === "early";
  usePinned();
  return (
    <Shell
      phase={phase}
      sticky={
        <div className="wfk-sticky" role="complementary">
          <span>{early ? "$27 one time" : "$50 one time"}</span>
          <a href={WFK.PATHS.CHECKOUT}>Get My Website and Funnel</a>
        </div>
      }
    >
      <header className="wfk-hero band--d1 wfk-tx" style={tx("tex-roof")}>
        <div className="wrap">
          <Brand />
          <div className="wfk-hero__head">
            <span className="wfk-flag">Instant Authority Website and Funnel Kit</span>
            <h1 className="display">
              <span className="a">Get a website and funnel</span>{" "}
              <span className="b">for <em>${kitPrice(phase)}</em></span>{" "}
              <span className="c">without drag and drop builders, developer bills, or page builder subscriptions.</span>
            </h1>
          </div>
          <div className="wfk-hero__grid">
            <div className="wfk-hero__copy">
              <div className="cta-row">
                <Cta phase={phase} />
                <p className="wfk-under">
                  {early
                    ? "Early Cyber Monday price. Instant delivery. All sales final."
                    : "$50 one time. Instant delivery. All sales final."}
                </p>
              </div>
              <p className="wfk-hero__body">Your AI agent builds a professional website and three funnels on accounts you own. Set up within a day.</p>
            </div>
            <div className="wfk-hero__art wfk-lit">
              <img className="wfk-fade" src={`${IMG}/wfk-hero.webp`} alt="A roofing company website on a laptop and its mobile version on a phone" width={1536} height={1024} fetchPriority="high" />
            </div>
          </div>
        </div>
      </header>

      <div className="ribbon" aria-hidden="true">
        <div className="ribbon__track">
          {[0, 1].map((k) => (
            <span key={k} style={{ display: "contents" }}>
              <span>Website</span><span>Workshop funnel</span><span>Quiz funnel</span><span>Product funnel</span><span>CRM connect</span><span>Live within a day</span>
            </span>
          ))}
        </div>
      </div>

      {early ? (
        <div className="wfk-strip">
          <div className="wrap">
            <p><strong>Grab it now.</strong> The $27 price ends Sunday, Dec 6 at 11:59 PM ET, the same night the $97 Black Friday price on your next step ends.</p>
          </div>
        </div>
      ) : null}

      <section className="band band--d3 wfk-tx wfk-tx--soft" style={tx("tex-aurora")}>
        <div className="wrap wfk-gap">
          <div className="wfk-gap__head rv">
            <h2 className="display">
              <span className="a">You are great at what you do...</span>
              <span className="b">and still the best kept secret in town</span>
            </h2>
          </div>
          <div>
            <div className="wfk-gap__intro rv">
              <p className="lede">Someone near you needs exactly what you do. They pick up their phone and ask Google, or they ask ChatGPT, who to call.</p>
              <p>If your name does not come up, they call someone else. That business is simply easier to find, easier to trust and easier to say yes to.</p>
            </div>
            <div className="reasons">
              <div className="reason rv">
                <span className="tag">The first gap</span>
                <h3 className="wfk-h3">Getting found and recommended</h3>
                <p>And if your name does come up, they land on a website that looks like it was built years ago, or a page that says nothing, or a form that goes nowhere. They leave. You never even know they were there.</p>
              </div>
              <div className="reason rv">
                <span className="tag">The second gap</span>
                <h3 className="wfk-h3">No clean way to sell</h3>
                <p>You have services and products people would buy. A workshop that needs a registration page. A quiz that needs results and follow up. A product that needs a sales page, a checkout and a thank you page. Five tools, three logins, and nothing connected to anything else.</p>
              </div>
            </div>
            <p className="closer rv" style={{ textAlign: "left", margin: "30px 0 0" }}>So you do what everyone does... you put it off. And the people who were ready to buy go to the business that made it easy.</p>
          </div>
        </div>
      </section>

      <OldNew />

      <section className="band band--light">
        <div className="wrap">
          <div className="card wfk-pic">
            <div className="rv">
              <h2 className="display">
                <span className="a">Picture this instead</span>
                <span className="b">A site that gets found. Funnels that sell.</span>
              </h2>
              <p className="lede" style={{ marginTop: 18 }}>Get found. Get recommended. Then sell your services and products with funnels that work.</p>
              <p>You have a professional website, live on your own domain, that says clearly what you do, who you do it for and what to do next. Behind it sit the three funnels that do the selling: a workshop funnel that signs people up for your event, a quiz funnel that sorts your best buyers, and a product funnel that takes the order. Every form saves the lead first. Every lead lands in your CRM.</p>
              <p>You did not hire a developer, a designer or an agency. Your AI agent built it, following skills I wrote and tested on my own business and on client sites. Designed to the standards of web designers with 10 years of experience, so people see a business they want to call. You approved each step. That is all.</p>
              <div className="cta-row" style={{ alignItems: "flex-start" }}><Cta phase={phase} /></div>
            </div>
            <div className="wfk-prints">
              <figure className="snap wfk-rise">
                <img src={`${IMG}/wfk-web-funnel.webp`} alt="A website on a laptop and a funnel on a phone" width={1536} height={1024} loading="lazy" />
                <figcaption>The website and the funnels behind it</figcaption>
              </figure>
              <figure className="snap snap--phone wfk-rise" aria-hidden="true">
                <img src={`${IMG}/proof-roof-m.webp`} alt="" width={585} height={1266} loading="lazy" />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section className="band band--d1 wfk-reelband" id="inside">
        <div className="wrap wfk-reelhead rv">
          <h2 className="display">
            <span className="a">What you get</span>
            <span className="b">Seven pieces. One private client area.</span>
          </h2>
          <p className="lede">Everything lives in your own private client area. Each piece removes one reason a website and funnels have felt out of reach.</p>
        </div>
        <div className="wfk-scene wfk-scene--reel" data-pin="steps" style={{ ["--n" as string]: ELEMENTS.length } as CSSProperties}>
          <div className="wfk-pinstage">
            <div className="wrap wfk-scene__in">
              <Rail n={ELEMENTS.length} />
              <div className="wfk-scene__txt">
                {ELEMENTS.map((o, i) => (
                  <article key={o.name} className={`wfk-beat wfk-el${i === 0 ? " is-on" : ""}`} data-beat>
                    <div className="wfk-el__top">
                      <span className="wfk-el__n">{i + 1}</span>
                      <h3>{o.name}</h3>
                      <p className="wfk-el__val"><span>Value</span> <b>{money(o.value)}</b></p>
                    </div>
                    <p className="wfk-el__h">{o.h}</p>
                    <p className="wfk-el__d"><b>What it does for you.</b> {o.d}</p>
                    <figure className="wfk-el__static">
                      <img src={`${STACK}/${o.img}.webp`} alt={o.alt} width={1536} height={1024} loading="lazy" />
                      <figcaption>{o.cap}</figcaption>
                    </figure>
                  </article>
                ))}
              </div>
              <div className="wfk-scene__vis" aria-hidden="true">
                {ELEMENTS.map((o, i) => (
                  <figure key={o.img} className={`wfk-shot${i === 0 ? " is-on" : ""}`} data-shot>
                    <span className="wfk-shot__num">{i + 1}</span>
                    <div className="wfk-shot__in">
                      <img className="wfk-stackimg" src={`${STACK}/${o.img}.webp`} alt="" width={1536} height={1024} loading={i < 2 ? "eager" : "lazy"} />
                    </div>
                    <figcaption>{o.cap}</figcaption>
                  </figure>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="wrap"><div className="cta-row"><Cta phase={phase} /></div></div>
      </section>

      <section className="band band--light wfk-storyband">
        <div className="wrap wfk-storyhead rv">
          <h2 className="display">
            <span className="a">How it works</span>
            <span className="b">Install it. Answer a few questions. Then just talk to it.</span>
          </h2>
          <p className="wfk-how__note">It is a lot simpler than it sounds. Set up within a day, often within an hour.</p>
        </div>
        <div className="wfk-scene wfk-scene--story" data-pin="steps" style={{ ["--n" as string]: BEATS.length } as CSSProperties}>
          <div className="wfk-pinstage">
            <div className="wrap wfk-scene__in">
              <Rail n={BEATS.length} />
              <div className="wfk-scene__txt">
                {BEATS.map((b, i) => (
                  <article key={b.t} className={`wfk-beat wfk-story${i === 0 ? " is-on" : ""}`} data-beat>
                    <p className="wfk-story__t">{b.t}</p>
                    <p className="wfk-story__d">{b.d}</p>
                  </article>
                ))}
              </div>
              <div className="wfk-scene__vis" aria-hidden="true">
                {BEATS.map((b, i) => (
                  <figure key={b.shot} className={`wfk-shot${i === 0 ? " is-on" : ""}`} data-shot>
                    <div className="wfk-shot__in">
                      {b.shot === "guide" ? (
                        <div className="snap"><img src={`${IMG}/wfk-guide.webp`} alt="" width={1536} height={1024} loading="lazy" /></div>
                      ) : b.shot === "built" ? (
                        <div className="snap snap--r"><img src={`${IMG}/wfk-web-funnel.webp`} alt="" width={1536} height={1024} loading="lazy" /></div>
                      ) : (
                        <div className="wfk-talk">
                          <div className="wfk-phone"><img src={`${IMG}/proof-roof-m.webp`} alt="" width={585} height={1266} loading="lazy" /></div>
                          <div className="wfk-talk__msgs">
                            {b.shot === "ask" ? (
                              <>
                                <p className="wfk-msg wfk-msg--bot"><i>Your agent</i>What do you do, and who do you do it for?</p>
                                <p className="wfk-msg wfk-msg--you"><i>You</i>I fix roofs for homeowners in my area.</p>
                              </>
                            ) : b.shot === "say" ? (
                              <>
                                <p className="wfk-msg wfk-msg--you"><i>You</i>Change the banner to say free inspections this month.</p>
                                <p className="wfk-msg wfk-msg--bot"><i>Your agent</i>Done. Take a look on your phone.</p>
                              </>
                            ) : (
                              <>
                                <p className="wfk-msg wfk-msg--you"><i>You</i>How do I add a page for a new town?</p>
                                <p className="wfk-msg wfk-msg--bot"><i>Your agent</i>Here is how. Want me to build it for you?</p>
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </figure>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="wrap"><div className="cta-row"><Cta phase={phase} /></div></div>
      </section>

      <section className="band band--d3 wfk-tx" style={tx("tex-roof")}>
        <div className="wrap wfk-proof">
          <div className="rv">
            <h2 className="display">
              <span className="a">Why I build on EmDash</span>
              <span className="b">The setup behind a real result</span>
            </h2>
            <p style={{ marginTop: 18 }}>We have built plenty of client sites on WordPress, and it works. But a WordPress site is hosting, a theme and a stack of plugins, and every one of them needs updates. Today I build on EmDash. It is a clean, modern site with fewer moving parts, and your AI agent can edit it directly. Less to maintain, more time for your business.</p>
            <blockquote className="wfk-quote">A Connecticut roofing company told us the website we built for them brought in two jobs, and that ChatGPT found and recommended their business. We built that site on EmDash and host it on Cloudflare. The kit puts that same setup in your agent&apos;s hands.</blockquote>
          </div>
          <div className="wfk-shots">
            <figure className="snap snap--r wfk-rise">
              <img src={`${IMG}/proof-roof-d.webp`} alt="A Connecticut roofing company website, built on EmDash and hosted on Cloudflare" width={1440} height={900} loading="lazy" />
              <figcaption>A Connecticut roofing company site, built on EmDash</figcaption>
            </figure>
            <figure className="snap snap--phone wfk-rise" aria-hidden="true">
              <img src={`${IMG}/proof-roof-m.webp`} alt="" width={585} height={1266} loading="lazy" />
            </figure>
          </div>
        </div>
      </section>

      <section className="band band--light">
        <div className="wrap"><ProductChamp /></div>
      </section>

      <section className="band band--brand" id="offer">
        <div className="wrap wfk-offer">
          <div className="rv">
            <h2 className="display">
              <span className="a">Add it up</span>
              <span className="b">Everything in your order</span>
            </h2>
            <ol className="wfk-incl wfk-incl--val" aria-label="Everything in your order and its value">
              {ELEMENTS.map((e) => <li key={e.name}><img className="wfk-incl__th" src={`${STACK}/${e.img}_t.webp`} alt="" width={480} height={320} loading="lazy" /><span>{e.name}</span><b>{money(e.value)}</b></li>)}
            </ol>
            <p className="wfk-incl__total"><span>Total value</span><b>{money(TOTAL_VALUE)}</b></p>
            <p className="fine" style={{ marginTop: 14, color: "var(--white)" }}>All of it lives in your own private client area. Instant delivery the moment you pay. Add Local Pages for $17 at checkout.</p>
          </div>
          <div className="wfk-buy rv">
            <p className="wfk-buy__was">Yours today for</p>
            <p className="wfk-price">${kitPrice(phase)}<small>one time</small></p>
            {early ? <p className="dates">Early Cyber Monday deal. The $27 price ends Sunday, Dec 6 at 11:59 PM ET.</p> : null}
            <div className="cta-row"><Cta phase={phase} /></div>
            <p className="fine">All sales final. You get everything in your client area the moment you pay, so there are no refunds. Buy it because you are ready to build.</p>
            {early ? <p className="fine">The $97 Black Friday price on your next step ends the same night, and you see it right after checkout.</p> : null}
          </div>
        </div>
      </section>

      <section className="band band--d1 wfk-tx wfk-tx--soft" style={tx("tex-aurora")}>
        <div className="wrap read wfk-faqwrap">
          <h2 className="display rv"><span className="a">Questions</span></h2>
          <div className="faq">
            {FAQ(phase).map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="band band--d1 wfk-tx" style={tx("tex-studio")}>
        <div className="wrap wfk-final">
          <div className="wfk-final__copy rv">
            <h2 className="display">
              <span className="a">Someone in your town is looking for what you do right now.</span>
            </h2>
            <p>
              Get found. Get recommended. Get paid. Your AI agent builds it, you approve it, and you launch when you love it.{" "}
              {early ? "Grab it now. The $27 price ends Sunday, Dec 6 at 11:59 PM ET." : "One time, $50."}
            </p>
            <div className="cta-row">
              <Cta phase={phase} />
              <p className="wfk-under">{early ? "$27 one time. Instant delivery. All sales final." : "Instant delivery. All sales final."}</p>
            </div>
          </div>
          <div className="wfk-final__art wfk-rise wfk-lit">
            <img className="wfk-fade" src={`${IMG}/wfk-bundle.webp`} alt="The Instant Authority Kit: a workshop funnel, a roofing website, a product funnel and a quiz funnel on layered screens and a phone" width={1536} height={1024} loading="lazy" />
          </div>
          <p className="wfk-final__cap rv"><b>Instant Authority Website and Funnel Kit</b>{PACK.join(", ")}.</p>
        </div>
      </section>
    </Shell>
  );
}

/* ---------- CHECKOUT ---------- */

type CatalogState = { ok: boolean; prices: Set<string> } | null;

function useCatalog(): CatalogState {
  const [state, setState] = useState<CatalogState>(null);
  useEffect(() => {
    if (IS_PREVIEW) return;
    let live = true;
    listCatalogProducts({ limit: 100 })
      .then((page) => {
        const prices = new Set<string>();
        for (const p of page.products ?? []) for (const pr of p.prices ?? []) prices.add(pr.id);
        if (live) setState({ ok: true, prices });
      })
      .catch(() => live && setState({ ok: false, prices: new Set() }));
    return () => {
      live = false;
    };
  }, []);
  return state;
}

function BumpBox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className={`wfk-bump${checked ? " is-on" : ""}`}>
      <span className="wfk-bump__head">Optional add on</span>
      <span className="wfk-bump__row">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="wfk-bump__txt">
          <strong>Yes, add Local Pages to my order for just $17.</strong>
          <span>Maximize your local pages. Your agent builds a real page for every town you serve and every service you offer, so each place and each service you cover has a page written for it.</span>
          <span className="wfk-bump__list">
            <span>One page per town and per service, each written for that place, not the same page with the town name swapped.</span>
            <span>Built in the same clean design and with the same lead saving form as your main site.</span>
            <span>Added in the same session, ready to launch with the rest of your site.</span>
          </span>
          <em>One time. Instant delivery. All sales final.</em>
        </span>
        <img className="wfk-bump__img" src={`${IMG}/wfk-bump.webp`} alt="A local town page on a laptop and a phone" width={1536} height={1024} loading="lazy" />
      </span>
    </label>
  );
}

function StepHero({ children, flag, title, long }: { children?: ReactNode; flag: string; title: ReactNode; long?: boolean }) {
  return (
    <header className="wfk-stephero band--d1 wfk-tx" style={tx("tex-aurora")}>
      <div className="wrap">
        <Brand />
        <span className="wfk-flag">{flag}</span>
        <h1 className={`display${long ? " wfk-h1--kick" : ""}`}>{title}</h1>
        {children}
      </div>
    </header>
  );
}

/** Split hero: copy on the left, a large lit product mockup on the right. */
function SplitHero({ flag, title, children, art, alt }: { flag: string; title: ReactNode; children?: ReactNode; art: string; alt: string }) {
  return (
    <header className="wfk-sh band--d1 wfk-tx" style={tx("tex-aurora")}>
      <div className="wrap">
        <Brand />
        <div className="wfk-sh__grid">
          <div className="wfk-sh__copy">
            <span className="wfk-flag">{flag}</span>
            <h1 className="display">{title}</h1>
            {children}
          </div>
          <div className="wfk-sh__art">
            <div className="wfk-lit">
              <img className="wfk-fade" src={`${IMG}/${art}.webp`} alt={alt} width={1536} height={1024} fetchPriority="high" />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export function CheckoutPage() {
  const phase = usePhase();
  const catalog = useCatalog();
  const [bump, setBump] = useState(false);
  const [isReturn] = useState(() => (typeof window === "undefined" ? false : isCheckoutReturn()));
  const kitId = kitPriceId(phase);
  const bumpInCatalog = !catalog?.ok || catalog.prices.has(WFK.BUMP_PRICE_ID);
  const useBump = bump && bumpInCatalog;

  useLayoutEffect(() => {
    if (IS_PREVIEW || isReturn) return;
    const items = [{ priceId: kitId, quantity: 1 }, ...(useBump ? [{ priceId: WFK.BUMP_PRICE_ID, quantity: 1 }] : [])];
    try {
      localStorage.setItem(SELECTION_KEY, JSON.stringify({ items }));
    } catch {
      /* storage refused: the block reports an empty cart */
    }
  }, [kitId, useBump, isReturn]);

  const total = kitPrice(phase) + (bump ? 17 : 0);
  const missing = !IS_PREVIEW && catalog?.ok && !catalog.prices.has(kitId);

  return (
    <Shell phase={phase}>
      <SplitHero
        flag="Instant Authority Website and Funnel Kit"
        title={<><span className="a">Checkout</span><span className="b">${kitPrice(phase)} one time</span></>}
        art="wfk-bundle"
        alt="The Instant Authority Kit: a workshop funnel, a roofing website, a product funnel and a quiz funnel on layered screens and a phone"
      >
        <p className="hero__sub">Instant delivery. All sales final.</p>
        {phase === "early" ? <p className="wfk-deadline">The $27 price ends Sunday, Dec 6 at 11:59 PM ET.</p> : null}
      </SplitHero>
      <section className="band band--d3 wfk-tx wfk-cobody" style={tx("tex-studio")}>
        <div className="wrap">
          <div className="wfk-co">
            <section className="wfk-co__order" aria-label="Your order">
              <h2 className="wfk-co__h">Your order</h2>
              <div className="wfk-co__line">
                <div>
                  <strong>Instant Authority Website and Funnel Kit</strong>
                  <span>Seven skills in one pack. Instant delivery.</span>
                </div>
                <p className="wfk-price wfk-price--sm wfk-price--ink">${kitPrice(phase)}<small>one time</small></p>
              </div>
              <ol className="wfk-co__list">
                {PACK.map((p, i) => (
                  <li key={p}><b>{i + 1}</b><span>{p}</span></li>
                ))}
              </ol>
            </section>
            <div className="wfk-co__form">
              {!IS_PREVIEW && catalog === null ? <p className="fine">Loading your order...</p> : null}
              {bumpInCatalog || IS_PREVIEW ? <BumpBox checked={bump} onChange={setBump} /> : null}
              <p className="wfk-total"><span>Total today</span><b>${total}</b></p>
              {IS_PREVIEW ? (
                <p className="wfk-note"><strong>Preview build.</strong> The order form is not connected on this preview page, so no payment can be taken here.</p>
              ) : missing ? (
                <p className="wfk-note" data-setup-needed="kit">
                  <strong>Setup needed.</strong> Add the kit products to this project in More, then Payments (IDs are in <code>src/funnel/wfk/config.ts</code>).
                </p>
              ) : catalog ? (
                <div className="tam-checkout tam-checkout--form" style={paymentTheme}>
                  <PaymentStyles />
                  <PaymentCheckoutBlock
                    key={`${kitId}:${useBump}`}
                    layout="two-step"
                    fields={{ phone: "required", address: "hidden" }}
                    upsellPath={WFK.PATHS.UPSELL}
                    onSuccess={() => {
                      window.setTimeout(() => window.location.assign(WFK.PATHS.THANK_YOU), 1500);
                    }}
                  />
                </div>
              ) : null}
              <p className="wfk-fineprint">All sales final. You get every skill and the Start Here guide the moment you pay.</p>
            </div>
          </div>
        </div>
      </section>
    </Shell>
  );
}

/* ---------- UPSELL ---------- */

export function UpsellPage() {
  const phase = usePhase();
  // Which offer fills the one upsell slot: the $97 live build (30 day terms) until it starts, then the $297 replays.
  const [offer, setOffer] = useState(() => currentUpsell());
  useEffect(() => setOffer(currentUpsell()), []);
  const early = offer === "live";
  const ref = upsellRef(offer);
  const catalog = useCatalog();
  const [asked, setAsked] = useState(false);
  const present = IS_PREVIEW || !catalog?.ok || catalog.prices.has(ref.priceId);

  return (
    <Shell>
      <StepHero
        long
        flag="Your Instant Authority Kit is yours. One quick offer before you open it."
        title={<><span className="a">You have the website and the funnels.</span><span className="b">Now put an AI agent to work on the follow up.</span></>}
      >
        <p className="hero__sub">
          {early
            ? "Since you are already building the pages that bring people in, here is the next step. Every lead that fills in your form needs someone to follow up. In three live sessions you hire an AI agent that works inside your business, reads your business, and drafts the replies while you stay in charge."
            : "Since you are already building the pages that bring people in, here is the next step. Every lead that fills in your form needs someone to follow up. If you want to get started now and still work with TAM, this is how. You hire an AI agent that works inside your business, reads your business, and drafts the replies while you stay in charge. Start the moment you check out."}
        </p>
      </StepHero>
      <section className="band band--d3 wfk-tx wfk-upband" style={tx("tex-roof")}>
        <div className="wrap wfk-up">
          <div className="wfk-up__main">
            <h2 className="display">
              <span className="a">{early ? "Hire Your Digital Assistant in 3 Days, Live" : "Hire Your Digital Assistant in 3 Days"}</span>
            </h2>
            {early ? (
              <p className="lede">Live on Zoom Tuesday, Dec 8, Wednesday, Dec 9 and Thursday, Dec 10, 12:00 to 1:30 PM ET each day. Replays included. You and one teammate attend.</p>
            ) : (
              <p className="lede">You get instant access to the recorded replays of the Hire Your Digital Assistant in 3 Days workshop. Watch them on demand, at your own pace, on your schedule.</p>
            )}
            <div className="wfk-up__vis">
              {early ? (
                <img src="/static/img/stack/hero_bundle_stack_1920x1088.webp" alt="Everything in your order: the live workshop ticket, the Company Brain Kit, the starter skills and the guarantee" width={1920} height={1088} loading="lazy" />
              ) : (
                <img src="/static/img/chris-zoom-room-owners-1400.webp" alt="Chris teaching a room of business owners on a live call" width={1400} height={788} loading="lazy" />
              )}
            </div>
            <h3 className="wfk-up__sub">What you get</h3>
            <ul className="ticks">
              {early ? null : <li>Instant access to the Hire Your Digital Assistant in 3 Days workshop replays, on demand</li>}
              <li>The Company Brain Kit, so your agent knows your business</li>
              <li>Your agent hosted by TAM for 30 days</li>
              <li>An AI employee in Product Champ that drafts replies for you to approve</li>
              <li>A client quiz built on Day 3 to match your offer</li>
              <li>{early ? "One workflow of your choice, built live" : "One workflow of your choice, built from the replays"}</li>
              <li>Starter Skills and the Texting Ready Kit</li>
              <li>30 days of Product Champ</li>
            </ul>
            {early ? <p className="wfk-up__day90">At day 30 you choose: Growth Systems at $297 a month, or Keep My Agent at $50 a month. Nothing renews without your yes.</p> : null}
          </div>
          <aside className="wfk-up__buy">
            <p className="wfk-price">${ref.amount}<small>one time</small></p>
            <p className="wfk-up__deadline">
              {!early
                ? "Get started today and keep working with TAM."
                : phase === "early"
                  ? "The $97 price ends Sunday, Dec 6 at 11:59 PM ET. Your next step runs live the following week."
                  : "Your next step starts live Tuesday, Dec 8 at 12:00 PM ET."}
            </p>
            <div className="tam-checkout tam-checkout--offer tam-checkout--hero wfk-offerblock" style={paymentTheme}>
              <PaymentStyles />
              {IS_PREVIEW ? (
                <>
                  <button type="button" className="btn wfk-btnblock" onClick={() => setAsked(true)}>
                    Yes, Add Hire Your Digital Assistant in 3 Days for ${ref.amount}
                  </button>
                  <a className="wfk-no" href={WFK.PATHS.THANK_YOU}>No thanks, take me to my Instant Authority Kit</a>
                  {asked ? <p className="wfk-note wfk-note--dark"><strong>Preview build.</strong> Payment is not connected on this preview page, so nothing was added or charged.</p> : null}
                </>
              ) : present ? (
                <PaymentUpsellBlock productId={ref.productId} priceId={ref.priceId} nextPath={WFK.PATHS.THANK_YOU} />
              ) : (
                <p className="wfk-note wfk-note--dark" data-setup-needed="upsell">
                  <strong>Setup needed.</strong> Add the upsell product to Payments. <a href={WFK.PATHS.THANK_YOU}>Continue</a>
                </p>
              )}
            </div>
            <p className="wfk-fineprint wfk-fineprint--dark">This charges the same card with one click. All sales final.</p>
          </aside>
        </div>
      </section>
    </Shell>
  );
}

/* ---------- THANK YOU ---------- */

export function ThankYouPage() {
  const [hasBump, setHasBump] = useState(false);
  useEffect(() => {
    if (IS_PREVIEW) return;
    try {
      const order = readCheckoutOrder();
      if (order?.lines?.some((l) => l.priceId === WFK.BUMP_PRICE_ID || l.productId === WFK.BUMP_PRODUCT_ID)) setHasBump(true);
    } catch {
      /* no order in storage */
    }
  }, []);
  const ready = isDownloadReady();
  return (
    <Shell>
      <SplitHero
        flag="Order confirmed"
        title={<><span className="a">Your Instant Authority Kit</span><span className="b">is ready.</span></>}
        art="wfk-bundle"
        alt="The Instant Authority Kit: a workshop funnel, a roofing website, a product funnel and a quiz funnel on layered screens and a phone"
      >
        <p className="hero__sub">Download the pack, then follow the three steps below. Your receipt is in your email.</p>
        <div className="cta-row">
          {ready ? (
            <a className="btn" href={WFK.WFK_DOWNLOAD_URL} data-wfk-download>Download My Instant Authority Kit</a>
          ) : (
            <p className="wfk-note wfk-note--dark" data-wfk-download-pending>
              <strong>Your download link is being finalized.</strong> It appears on this page and goes to your email the moment the pack is uploaded.
            </p>
          )}
          {hasBump ? (
            <>
              <p className="wfk-under">Local Pages is included in your download.</p>
              <a className="btn-2" href={WFK.LOCAL_PAGES_DOWNLOAD_URL} data-wfk-bonus-download>Download Local Pages bonus</a>
            </>
          ) : null}
        </div>
      </SplitHero>
      <section className="band band--light wfk-ty">
        <div className="wrap wfk-how wfk-how--ty">
          <div className="wfk-how__head">
            <h2 className="display"><span className="a">Your first hour</span><span className="b">Three steps</span></h2>
            <p className="wfk-how__note">Set up within a day, often within an hour.</p>
            <p className="fine">You need two accounts you own: Cloudflare and GitHub. A free GitHub account works. Start Here walks you through each one.</p>
            <div className="wfk-ty__vis wfk-lit">
              <img src={`${IMG}/wfk-guide.webp`} alt="The Start Here guide open on a tablet" width={1536} height={1024} loading="lazy" />
            </div>
          </div>
          <ol className="wfk-steps">
            <li><h3>Unzip the pack</h3><p>Download the zip and unzip it into a new folder on your computer. Open Start Here first.</p></li>
            <li><h3>Paste the one prompt</h3><p>Copy the install prompt from Start Here into your AI agent. It installs the whole pack and starts your first build.</p></li>
            <li><h3>Answer and approve</h3><p>Your agent interviews you one question at a time. Answer in plain words, approve each step, and look at the preview on your phone.</p></li>
          </ol>
        </div>
      </section>
    </Shell>
  );
}
