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
  isDownloadReady,
  kitPrice,
  kitPriceId,
  upsellRef,
  type WfkPhase,
} from "./config";

const SELECTION_KEY = "vibe.checkout.selection.v1";
const IMG = "/static/wfk";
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

function Shell({ children, sticky }: { children: ReactNode; sticky?: ReactNode }) {
  useStagecraft();
  return (
    <div className="wfk" id="main">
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

type Outcome = { t: string; d: string; img: number; cap: string; alt: string };

const STAGE = [
  { src: "wfk-guide", alt: "The Start Here guide page open on a tablet" },
  { src: "wfk-site", alt: "A roofing website built by TAM on a laptop and a phone" },
  { src: "wfk-workshop", alt: "TAM's workshop registration funnel on a laptop and a phone" },
  { src: "wfk-quiz", alt: "TAM's quiz funnel on a phone and a laptop" },
  { src: "wfk-product", alt: "TAM's product sales funnel on a laptop and a phone" },
  { src: "wfk-web-funnel", alt: "A website and a funnel working together on a laptop and a phone" },
] as const;

const OUTCOMES: Outcome[] = [
  { t: "Start Here: one prompt installs everything", d: "Paste one prompt into your AI agent. It installs the whole pack, tells you which accounts you still need, and starts your first build.", img: 0, cap: "The Start Here guide. One prompt, then your agent takes it from there.", alt: STAGE[0].alt },
  { t: "EmDash + Cloudflare Setup", d: "Your agent guides you to connect GitHub, Cloudflare and your domain, one account at a time. You own all three. Preview first, public only when you say.", img: 1, cap: "A site you own: code in your GitHub, hosted on Cloudflare, on your domain.", alt: STAGE[1].alt },
  { t: "Website Builder", d: "TAM's own website builder skill, the one we build client sites with. Your agent interviews you, then builds pages written for your business and designed to look like a professional made them.", img: 1, cap: "Built with the same skill: mjlroofingct.com, a TAM client site.", alt: STAGE[1].alt },
  { t: "Workshop Funnel", d: "A registration page, a thank you page that says what happens next, reminders and a replay page with your offer. Modeled on TAM's own event funnels.", img: 2, cap: "Modeled on TAM's own event funnel: events.trulyauthenticmarketing.com", alt: STAGE[2].alt },
  { t: "Quiz Funnel", d: "Questions, scoring, a results page for each outcome and the next step for each one, so every person is pointed to the right offer.", img: 3, cap: "Modeled on TAM's own quiz: quiz.trulyauthenticmarketing.com", alt: STAGE[3].alt },
  { t: "Product Funnel", d: "A sales page, checkout, order bump, one click upsell and thank you page, laid out the way TAM sells its own low ticket products. Every price sits above the button.", img: 4, cap: "Laid out like TAM's own product funnel: bfcm.trulyauthenticmarketing.com", alt: STAGE[4].alt },
  { t: "CRM Connect", d: "Wires your forms and funnels to HighLevel or Product Champ: contacts created, tags added, follow up started. It works with any CRM that accepts a form post or a webhook.", img: 5, cap: "Every form and every funnel feeds the CRM you already use.", alt: STAGE[5].alt },
];

const PACK = ["Start Here", "EmDash + Cloudflare Setup", "Website Builder", "Workshop Funnel", "Quiz Funnel", "Product Funnel", "CRM Connect"];

const FAQ = (phase: WfkPhase): [string, string][] => [
  ["What platforms do I need?", "Two are required: Cloudflare, which hosts your site, and GitHub, which stores your code. Both are accounts you own, and a free GitHub account works. HighLevel or Product Champ is optional. I recommend it if you want to sell products instantly. You also need your AI agent. Start Here walks you through each account."],
  ["How much does it cost?", phase === "early"
    ? "The kit is $27 this week, then $50 after Sunday, Dec 6 at 11:59 PM ET. It is one time either way. Building and designing is free, with no hosting bill while you work. When you are ready to launch, hosting on Cloudflare is about $5 a month, and you point your domain at it. You bring your own domain and your own AI agent subscription. Product Champ is optional."
    : "The kit is $50, one time. Building and designing is free, with no hosting bill while you work. When you are ready to launch, hosting on Cloudflare is about $5 a month, and you point your domain at it. You bring your own domain and your own AI agent subscription. Product Champ is optional."],
  ...(phase === "early" ? [["Is $27 the regular price?", "$27 is my early Cyber Monday price. It is $27 this week, then $50. The price changes Sunday, Dec 6 at 11:59 PM ET, so grab it now."] as [string, string]] : []),
  ["Can I sync with GitHub and Google AI Studio?", "Yes. Google AI Studio can build the first version of your pages and funnels. You connect it to your GitHub with its Git sync, so the code lives in your own repository. Your AI agent then edits the same code in GitHub, and Cloudflare publishes what is in GitHub. One home for your code, three tools working on it. The pack walks you through each connection."],
  ["Does it work with my CRM?", "Yes. The skills work with any CRM that accepts a form post or a webhook. CRM Connect is written for HighLevel and Product Champ first, so that is where setup is smoothest right now."],
  ["What if I want my money back?", "All sales are final. You get every skill and the Start Here guide the moment you pay, so there are no refunds. I say it plainly so you know before you buy."],
  ["How fast can I be live?", "Set up within a day, often within an hour. Within 24 to 48 hours you are ready to keep editing and to add your integrations."],
  ["Do I need to be technical?", "No. Your AI agent does the building. You answer questions in plain words and approve each step. The pack walks you through it."],
  ["Do I have to replace my current website?", "No. Build and design first, with your current site still live. When you love the new one, launch it and point your domain. You choose the day."],
  ["Which AI agent do I need?", "The pack is written for Hermes running on your own Claude subscription. Start Here shows you how to install it."],
  ["Can I try Product Champ?", "Yes. Your Product Champ trial is free for 30 days, then $297 a month. Cancel any time before day 30 and you pay nothing."],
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
        <p>
          <a className="btn-2" href={WFK.PRODUCT_CHAMP_TRIAL_URL} target="_blank" rel="noopener">Start My Product Champ Trial</a>
        </p>
        <p className="fine">Your Product Champ trial is free for 30 days, then $297 a month. Cancel any time before day 30 and you pay nothing.</p>
      </div>
    </div>
  );
}

function useStage() {
  useEffect(() => {
    const items = Array.from(document.querySelectorAll<HTMLElement>(".wfk-item"));
    const imgs = Array.from(document.querySelectorAll<HTMLElement>(".wfk-stage__frame img"));
    const cap = document.querySelector<HTMLElement>(".wfk-stage .frame__cap");
    if (!items.length || !("IntersectionObserver" in window)) return;
    const set = (i: number) => {
      const o = OUTCOMES[i];
      if (!o) return;
      items.forEach((el, k) => el.classList.toggle("is-on", k === i));
      imgs.forEach((el, k) => el.classList.toggle("is-on", k === o.img));
      if (cap) cap.textContent = o.cap;
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) if (en.isIntersecting) set(items.indexOf(en.target as HTMLElement));
      },
      { rootMargin: "-46% 0px -46% 0px", threshold: 0 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

export function SalesPage() {
  const phase = usePhase();
  const early = phase === "early";
  useStage();
  return (
    <Shell
      sticky={
        <div className="wfk-sticky" role="complementary">
          <span>{early ? "$27 this week, then $50" : "$50 one time"}</span>
          <a href={WFK.PATHS.CHECKOUT}>Get My Website and Funnel</a>
        </div>
      }
    >
      <header className="wfk-hero band--d1 wfk-tx" style={tx("tex-roof")}>
        <div className="wrap">
          <Brand />
          <div className="wfk-hero__grid">
            <div className="wfk-hero__copy">
              <span className="wfk-flag">Instant Authority Website and Funnel Kit</span>
              <h1 className="display">
                <span className="a">Get a website and funnel</span>
                <span className="b">for <em>${kitPrice(phase)}.</em></span>
              </h1>
              <p className="hero__sub">Your AI agent builds a professional website and three funnels on accounts you own. Set up within a day.</p>
              <div className="cta-row">
                <Cta phase={phase} />
                <p className="wfk-under">
                  {early
                    ? "Early Cyber Monday deal: $27 this week, then $50. Instant delivery. All sales final."
                    : "$50 one time. Instant delivery. All sales final."}
                </p>
              </div>
            </div>
            <div className="wfk-hero__art">
              <img className="wfk-fade" src={`${IMG}/wfk-hero.webp`} alt="A roofing company website on a laptop and its mobile version on a phone, both built by TAM" width={1536} height={1024} fetchPriority="high" />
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
            <p><strong>Grab it now.</strong> The $27 price ends Sunday, Dec 6 at 11:59 PM ET, the same night the $97 Black Friday price on your next step ends. After that the kit is $50.</p>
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
                <h3 className="display">Getting found and recommended</h3>
                <p>And if your name does come up, they land on a website that looks like it was built years ago, or a page that says nothing, or a form that goes nowhere. They leave. You never even know they were there.</p>
              </div>
              <div className="reason rv">
                <span className="tag">The second gap</span>
                <h3 className="display">No clean way to sell</h3>
                <p>You have services and products people would buy. A workshop that needs a registration page. A quiz that needs results and follow up. A product that needs a sales page, a checkout and a thank you page. Five tools, three logins, and nothing connected to anything else.</p>
              </div>
            </div>
            <p className="closer rv" style={{ textAlign: "left", margin: "30px 0 0" }}>So you do what everyone does... you put it off. And the people who were ready to buy go to the business that made it easy.</p>
          </div>
        </div>
      </section>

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
                <img src={`${IMG}/proof-mjl-m.webp`} alt="" width={585} height={1266} loading="lazy" />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section className="band band--d1 wfk-tx" style={tx("tex-studio")} id="inside">
        <div className="wrap">
          <div className="wfk-in__head rv">
            <h2 className="display">
              <span className="a">What is inside</span>
              <span className="b">Seven skills. One pack.</span>
            </h2>
            <p className="lede">Everything your AI agent needs to build it. Your agent reads these skills and does the work step by step, and you approve each stage.</p>
          </div>
          <div className="wfk-out">
            <div className="wfk-stage" aria-hidden="true">
              <div className="wfk-stage__frame">
                {STAGE.map((s, i) => (
                  <img key={s.src} className={i === 0 ? "is-on" : ""} src={`${IMG}/${s.src}.webp`} alt="" width={1536} height={1024} loading={i === 0 ? "eager" : "lazy"} />
                ))}
              </div>
              <p className="frame__cap">{OUTCOMES[0]?.cap}</p>
            </div>
            <div>
              {OUTCOMES.map((o, i) => (
                <article key={o.t} className={`wfk-item${i === 0 ? " is-on" : ""}`}>
                  <span className="wfk-item__n">{i + 1}</span>
                  <h3>{o.t}</h3>
                  <p>{o.d}</p>
                  <div className="frame">
                    <img src={`${IMG}/${STAGE[o.img]?.src}.webp`} alt={o.alt} width={1536} height={1024} loading="lazy" />
                    <p className="frame__cap">{o.cap}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
          <div className="cta-row"><Cta phase={phase} /></div>
        </div>
      </section>

      <section className="band band--light">
        <div className="wrap wfk-how">
          <div className="wfk-how__head rv">
            <h2 className="display">
              <span className="a">How it works</span>
              <span className="b">Install. Build. Launch.</span>
            </h2>
            <p className="wfk-how__note">Set up within a day, often within an hour.</p>
          </div>
          <ol className="wfk-steps">
            <li className="rv"><h3>Install and answer</h3><p>Paste one prompt. Your AI agent installs the pack, then interviews you one question at a time about your business. You answer in plain words. The pack walks you through setup.</p></li>
            <li className="rv"><h3>Build and design for free</h3><p>Your agent builds your site and your funnels and shows you a preview. Change anything. Add your ideas. Look at it on your phone. There is no hosting bill while you design, so you can get every idea out of your head and see it real before you spend a dollar on launch.</p></li>
            <li className="rv"><h3>Launch when you are ready</h3><p>When you love it, launch on Cloudflare for about $5 a month and point your domain at it. Your site is live. Keep editing with your agent, and add your integrations within 24 to 48 hours.</p></li>
          </ol>
        </div>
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
              <img src={`${IMG}/proof-mjl-d.webp`} alt="The MJL Roofing website, built by TAM on EmDash and hosted on Cloudflare" width={1440} height={900} loading="lazy" />
              <figcaption>mjlroofingct.com, built by TAM</figcaption>
            </figure>
            <figure className="snap snap--phone wfk-rise" aria-hidden="true">
              <img src={`${IMG}/proof-mjl-m.webp`} alt="" width={585} height={1266} loading="lazy" />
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
              <span className="a">Everything in your order</span>
              <span className="b">The Instant Authority Kit</span>
            </h2>
            <ol className="wfk-incl">
              {PACK.map((p) => <li key={p}>{p}</li>)}
            </ol>
            <p className="fine" style={{ marginTop: 14, color: "var(--white)" }}>Instant delivery the moment you pay. Add Local Pages for $17 at checkout.</p>
          </div>
          <div className="wfk-buy rv">
            <p className="wfk-price">${kitPrice(phase)}<small>{early ? "this week, then $50" : "one time"}</small></p>
            {early ? <p className="dates">Early Cyber Monday deal. The $27 price ends Sunday, Dec 6 at 11:59 PM ET.</p> : null}
            <div className="cta-row"><Cta phase={phase} /></div>
            <p className="fine">All sales final. You get every skill and the Start Here guide the moment you pay, so there are no refunds. Buy it because you are ready to build.</p>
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
              {early ? "Grab it now. The $27 price ends Sunday, Dec 6 at 11:59 PM ET, then it is $50." : "One time, $50."}
            </p>
            <div className="cta-row">
              <Cta phase={phase} />
              <p className="wfk-under">{early ? "$27 this week, then $50. Instant delivery. All sales final." : "Instant delivery. All sales final."}</p>
            </div>
          </div>
          <div className="wfk-final__art wfk-rise">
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
      <span className="wfk-bump__head">Add this to your order</span>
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
        <figure className="snap">
          <img src={`${IMG}/wfk-bump.webp`} alt="A local town page on a laptop and a phone" width={1536} height={1024} loading="lazy" />
        </figure>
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
        <h1 className="display" style={long ? { fontSize: "clamp(1.8rem, 1.1rem + 2.6vw, 2.9rem)", maxWidth: "24em", marginInline: "auto" } : undefined}>{title}</h1>
        {children}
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
    <Shell>
      <StepHero
        flag="Instant Authority Website and Funnel Kit"
        title={<><span className="a">Checkout</span><span className="b">${kitPrice(phase)} one time</span></>}
      >
        <p className="hero__sub">Instant delivery. All sales final.</p>
      </StepHero>
      <section className="band band--light">
        <div className="wrap wfk-co">
          <aside className="wfk-co__sum">
            <figure className="snap snap--r">
              <img src={`${IMG}/wfk-bundle.webp`} alt="The Instant Authority Kit bundle" width={1536} height={1024} />
              <figcaption>The Instant Authority Website and Funnel Kit</figcaption>
            </figure>
            <ol className="week">
              {PACK.map((p, i) => (
                <li key={p}><b>{i + 1}</b><span>{p}</span></li>
              ))}
            </ol>
            <p className="wfk-price wfk-price--sm wfk-price--ink">${kitPrice(phase)}<small>{phase === "early" ? "this week, then $50" : "one time"}</small></p>
            {phase === "early" ? <p className="fine">The $27 price ends Sunday, Dec 6 at 11:59 PM ET.</p> : null}
          </aside>
          <div className="wfk-co__form">
            {!IS_PREVIEW && catalog === null ? <p className="fine">Loading your order...</p> : null}
            {bumpInCatalog || IS_PREVIEW ? <BumpBox checked={bump} onChange={setBump} /> : null}
            {IS_PREVIEW ? (
              <div>
                <p className="wfk-total">Total today: ${total}</p>
                <p className="wfk-note"><strong>Preview build.</strong> The order form is not connected on this preview page, so no payment can be taken here.</p>
              </div>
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
            <p className="fine wfk-center" style={{ marginTop: 16 }}>All sales final. You get every skill and the Start Here guide the moment you pay.</p>
          </div>
        </div>
      </section>
    </Shell>
  );
}

/* ---------- UPSELL ---------- */

export function UpsellPage() {
  const phase = usePhase();
  const early = phase === "early";
  const ref = upsellRef(phase);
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
      <section className="band band--light">
        <div className="wrap">
          <div className="card wfk-up">
            <div className="wfk-up__main">
            <h2 className="display">
              <span className="a">{early ? "Hire Your AI Agent in 3 Days, Live" : "Hire Your AI Agent in 3 Days"}</span>
            </h2>
            {early ? (
              <p className="lede" style={{ marginTop: 14 }}>Live on Zoom Tuesday, Dec 8, Wednesday, Dec 9 and Thursday, Dec 10, 12:00 to 1:30 PM ET each day. Replays included. You and one teammate attend.</p>
            ) : (
              <p className="lede" style={{ marginTop: 14 }}>You get instant access to the recorded replays of the Hire Your AI Agent in 3 Days workshop. Watch them on demand, at your own pace, on your schedule.</p>
            )}
            <h3 className="h-ui" style={{ marginTop: 26 }}>What you get</h3>
            <ul className="ticks">
              {early ? null : <li>Instant access to the Hire Your AI Agent in 3 Days workshop replays, on demand</li>}
              <li>The Company Brain Kit, so your agent knows your business</li>
              <li>{early ? "Your agent hosted by TAM for 90 days" : "Your agent hosted by TAM for 30 days"}</li>
              <li>An AI employee in Product Champ that drafts replies for you to approve</li>
              <li>A client quiz built on Day 3 to match your offer</li>
              <li>{early ? "One workflow of your choice, built live" : "One workflow of your choice, built from the replays"}</li>
              <li>Starter Skills and the Texting Ready Kit</li>
              <li>{early ? "90 days of Product Champ" : "30 days of Product Champ"}</li>
            </ul>
            {early ? <p>At day 90 you choose: Growth Systems at $297 a month, or Keep My Agent at $50 a month. Nothing renews without your yes.</p> : null}
            </div>
            <aside className="wfk-up__buy">
            <p className="wfk-price">${ref.amount}<small>one time</small></p>
            <p className="fine">
              {early ? "The $97 price ends Sunday, Dec 6 at 11:59 PM ET. Your next step runs live the following week." : "Get started today and keep working with TAM."}
            </p>
            <div className="tam-checkout tam-checkout--offer tam-checkout--hero wfk-offerblock" style={paymentTheme}>
              <PaymentStyles />
              {IS_PREVIEW ? (
                <>
                  <button type="button" className="btn wfk-btnblock" onClick={() => setAsked(true)}>
                    Yes, Add Hire Your AI Agent in 3 Days for ${ref.amount}
                  </button>
                  <a className="wfk-no" href={WFK.PATHS.THANK_YOU}>No thanks, take me to my Instant Authority Kit</a>
                  {asked ? <p className="wfk-note"><strong>Preview build.</strong> Payment is not connected on this preview page, so nothing was added or charged.</p> : null}
                </>
              ) : present ? (
                <PaymentUpsellBlock productId={ref.productId} priceId={ref.priceId} nextPath={WFK.PATHS.THANK_YOU} />
              ) : (
                <p className="wfk-note" data-setup-needed="upsell">
                  <strong>Setup needed.</strong> Add the upsell product to Payments. <a href={WFK.PATHS.THANK_YOU}>Continue</a>
                </p>
              )}
            </div>
            <p className="fine" style={{ marginTop: 14 }}>This charges the same card with one click. All sales final.</p>
            </aside>
          </div>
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
      <StepHero
        flag="Order confirmed"
        title={<><span className="a">Your Instant Authority Kit</span><span className="b">is ready.</span></>}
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
              <p className="wfk-under" style={{ textAlign: "center" }}>Local Pages is included in your download.</p>
              <a className="btn-2" href={WFK.LOCAL_PAGES_DOWNLOAD_URL} data-wfk-bonus-download>Download Local Pages bonus</a>
            </>
          ) : null}
        </div>
      </StepHero>
      <section className="band band--light">
        <div className="wrap wfk-how">
          <div className="wfk-how__head">
            <h2 className="display"><span className="a">Your first hour</span><span className="b">Three steps</span></h2>
            <p className="wfk-how__note">Set up within a day, often within an hour.</p>
            <p className="fine">You need two accounts you own: Cloudflare and GitHub. A free GitHub account works. Start Here walks you through each one.</p>
          </div>
          <ol className="wfk-steps">
            <li><h3>Unzip the pack</h3><p>Download the zip and unzip it into a new folder on your computer. Open Start Here first.</p></li>
            <li><h3>Paste the one prompt</h3><p>Copy the install prompt from Start Here into your AI agent. It installs the whole pack and starts your first build.</p></li>
            <li><h3>Answer and approve</h3><p>Your agent interviews you one question at a time. Answer in plain words, approve each step, and look at the preview on your phone.</p></li>
          </ol>
        </div>
      </section>
      <section className="band band--d3 wfk-tx" style={tx("tex-roof")}>
        <div className="wrap"><ProductChamp /></div>
      </section>
    </Shell>
  );
}
