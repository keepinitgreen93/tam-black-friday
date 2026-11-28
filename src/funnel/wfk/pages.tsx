/* Website Funnel Kit pages (sales, checkout, upsell, thank-you). Copy source:
   TAM Deliverables/tam/low-ticket-entry-offer/website-funnel-kit-sales-page-copy.docx.
   Styles: public/static/css/wfk.css (all classes start with "wfk-"). */
import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";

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

function Shell({ children, sticky }: { children: ReactNode; sticky?: ReactNode }) {
  return (
    <div className="wfk" style={{ ["--font-body" as string]: "Inter, Arial, sans-serif", ["--font-ui" as string]: "Inter, Arial, sans-serif" }}>
      {children}
      <footer className="wfk-foot">
        <div className="wfk-wrap">
          <img src="/static/img/tam-logo-white.png" alt="Truly Authentic Marketing" width={215} height={110} loading="lazy" />
          <p>Truly Authentic Marketing, Bethel, Connecticut.</p>
          <nav aria-label="Legal">
            <a href="https://trulyauthenticmarketing.com/terms-of-service" target="_blank" rel="noopener">Terms</a>
            <a href="https://trulyauthenticmarketing.com/privacy-policy" target="_blank" rel="noopener">Privacy</a>
          </nav>
          {IS_PREVIEW ? <p className="wfk-previewnote">Preview build. No payment is connected.</p> : null}
        </div>
      </footer>
      {sticky}
    </div>
  );
}

function Brand() {
  return (
    <a className="wfk-brand" href={WFK.PATHS.SALES} aria-label="Website Funnel Kit">
      <img src="/static/img/tam-logo-white.png" alt="Truly Authentic Marketing" width={172} height={88} />
    </a>
  );
}

const Check = () => (
  <svg className="wfk-ck" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#16a34a" /><path d="M5.5 10.4l3 3 6-6.4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

/* ---------- copy ---------- */

const SKILLS_A = [
  ["Start Here Guide", "Your first hour, mapped. One prompt installs the whole pack and starts your first build, so you always know what comes next."],
  ["Site Brief", "Say the right thing on the page. Your agent interviews you one question at a time, then writes a one page brief: who you serve, what you offer, the one action you want, and which proof you can use. No more pages that read the same for every business in town."],
  ["Right Foundation", "A site you own. Your site is built on EmDash, hosted on Cloudflare, with the code in your own GitHub. Clear folder rules, no secrets in your files, and a preview before anything goes public."],
  ["Clean Design", "Looks like a professional built it. Design rules written to the standards of web designers with 10 years of experience: type, spacing, mobile first, real photos, and a firm no to the generic template look. Your agent follows them on every page."],
  ["Never Lose a Lead", "Every form saves the lead first. The lead is saved before anything else happens, and your agent tests it with a fake lead before you go live."],
  ["Go Live and Roll Back", "Launch when you are ready. Preview link first. Then point your domain. If you want to undo a change, you can. Your current site stays up until you say switch."],
] as const;
const SKILLS_B = [
  ["Workshop Funnel", "Sign people up for your event. Modeled on TAM's own event and workshop funnels. A registration page, a thank you page that tells people exactly what happens next, reminders, and a replay page with your offer."],
  ["Quiz Funnel", "Sort your best buyers. Questions, scoring, a results page for each outcome, and the next step for each one, so every person is pointed to the right offer."],
  ["Product Funnel", "Take the order. A sales page, checkout, order bump, one click upsell and thank you page, laid out the way TAM sells its own low ticket products. Every price sits above the button. No surprises."],
  ["Connect Your CRM", "Every lead where you can follow up. Wires your forms and funnels to HighLevel or Product Champ: contacts created, tags added, follow up started. The skill is written for HighLevel and Product Champ first, and works with any CRM that accepts a form post or a webhook."],
] as const;

const FAQ = (phase: WfkPhase): [string, string][] => [
  ["What platforms do I need?", "Two are required: Cloudflare, which hosts your site, and GitHub, which stores your code. Both are accounts you own, and a free GitHub account works. HighLevel or Product Champ is optional. I recommend it if you want to sell products instantly. You also need your AI agent. Your Start Here Guide walks you through each account."],
  ["How much does it cost?", phase === "early"
    ? "The kit is $27 this week, then $50 after Sunday, Dec 6 at 11:59 PM ET. It is one time either way. Building and designing is free, with no hosting bill while you work. When you are ready to launch, hosting on Cloudflare is about $5 a month, and you point your domain at it. You bring your own domain and your own AI agent subscription. Product Champ is optional."
    : "The kit is $50, one time. Building and designing is free, with no hosting bill while you work. When you are ready to launch, hosting on Cloudflare is about $5 a month, and you point your domain at it. You bring your own domain and your own AI agent subscription. Product Champ is optional."],
  ...(phase === "early" ? [["Is $27 the regular price?", "$27 is my early Cyber Monday price. It is $27 this week, then $50. The price changes Sunday, Dec 6 at 11:59 PM ET, so grab it now."] as [string, string]] : []),
  ["Can I sync with GitHub and Google AI Studio?", "Yes. Google AI Studio can build the first version of your pages and funnels. You connect it to your GitHub with its Git sync, so the code lives in your own repository. Your AI agent then edits the same code in GitHub, and Cloudflare publishes what is in GitHub. One home for your code, three tools working on it. The pack walks you through each connection."],
  ["Does it work with my CRM?", "Yes. The skills work with any CRM that accepts a form post or a webhook. The Connect Your CRM skill is written for HighLevel and Product Champ first, so that is where setup is smoothest right now."],
  ["What if I want my money back?", "All sales are final. You get every skill and the Start Here Guide the moment you pay, so there are no refunds. I say it plainly so you know before you buy."],
  ["How fast can I be live?", "Set up within a day, often within an hour. Within 24 to 48 hours you are ready to keep editing and to add your integrations."],
  ["Do I need to be technical?", "No. Your AI agent does the building. You answer questions in plain words and approve each step. The pack walks you through it."],
  ["Do I have to replace my current website?", "No. Build and design first, with your current site still live. When you love the new one, launch it and point your domain. You choose the day."],
  ["Which AI agent do I need?", "The pack is written for Hermes running on your own Claude subscription. Your Start Here Guide shows you how to install it."],
  ["Can I try Product Champ?", "Yes. Your Product Champ trial is free for 30 days, then $297 a month. Cancel any time before day 30 and you pay nothing."],
];

/* ---------- SALES ---------- */

function Cta({ phase, className = "" }: { phase: WfkPhase; className?: string }) {
  return (
    <a className={`wfk-btn ${className}`} href={WFK.PATHS.CHECKOUT} data-wfk-cta>
      Get My Website and Funnel for ${kitPrice(phase)}
    </a>
  );
}

export function SalesPage() {
  const phase = usePhase();
  const early = phase === "early";
  return (
    <Shell
      sticky={
        <div className="wfk-sticky" role="complementary">
          <span>{early ? "$27 this week, then $50" : "$50 one time"}</span>
          <a href={WFK.PATHS.CHECKOUT}>Get My Website and Funnel</a>
        </div>
      }
    >
      <header className="wfk-hero">
        <div className="wfk-wrap wfk-hero__grid">
          <div className="wfk-hero__copy">
            <Brand />
            <p className="wfk-kicker">The Website Funnel Kit</p>
            <h1 className="wfk-h1">
              Get a website and funnel for <em>${kitPrice(phase)}.</em>
            </h1>
            <p className="wfk-sub">
              Get found. Get recommended. Then sell your services and products with funnels that work. Your AI agent builds you a professional website and the three funnels that do the selling... live on accounts you own, set up within a day and often within an hour. Designed to the standards of web designers with 10 years of experience, so people see a business they want to call.
            </p>
            <Cta phase={phase} />
            <p className="wfk-under">
              {early
                ? "Early Cyber Monday deal: $27 this week, then $50. Instant delivery. All sales final."
                : "$50 one time. Instant delivery. All sales final."}
            </p>
          </div>
          <div className="wfk-hero__art">
            <img src={`${IMG}/hero.webp`} alt="A professional website on a laptop and a funnel checkout on a phone" width={1500} height={1008} fetchPriority="high" />
          </div>
        </div>
      </header>

      {early ? (
        <div className="wfk-strip">
          <div className="wfk-wrap">
            <p><strong>Grab it now.</strong> The $27 price ends Sunday, Dec 6 at 11:59 PM ET, the same night the $97 Black Friday price on your next step ends. After that the Website Funnel Kit is $50.</p>
          </div>
        </div>
      ) : null}

      <section className="wfk-sec">
        <div className="wfk-wrap wfk-read">
          <h2 className="wfk-h2">You are great at what you do... and still the best kept secret in town</h2>
          <p>Someone near you needs exactly what you do. They pick up their phone and ask Google, or they ask ChatGPT, who to call.</p>
          <p>If your name does not come up, they call someone else. That business is simply easier to find, easier to trust and easier to say yes to.</p>
          <p>And if your name does come up, they land on a website that looks like it was built years ago, or a page that says nothing, or a form that goes nowhere. They leave. You never even know they were there.</p>
          <p>That is the first gap: getting found and recommended.</p>
          <p>The second gap is where almost everyone gets stuck. You have services and products people would buy, and no clean way to sell them. A workshop that needs a registration page. A quiz that needs results and follow up. A product that needs a sales page, a checkout and a thank you page. Five tools, three logins, and nothing connected to anything else.</p>
          <p>So you do what everyone does... you put it off. And the people who were ready to buy go to the business that made it easy.</p>
        </div>
      </section>

      <section className="wfk-sec wfk-sec--soft">
        <div className="wfk-wrap wfk-read">
          <h2 className="wfk-h2">Picture this instead</h2>
          <p>You have a professional website, live on your own domain, that says clearly what you do, who you do it for and what to do next. It is built to get found and built to get recommended.</p>
          <p>Behind it sit the three funnels that do the selling. A workshop funnel that signs people up for your event. A quiz funnel that sorts your best buyers and points each one to the right next step. A product funnel that takes the order. Every form saves the lead first. Every lead lands in your CRM.</p>
          <p>You did not hire a developer, a designer or an agency. Your AI agent built it, following skills I wrote and tested on my own business and on client sites. You approved each step. That is all.</p>
          <div className="wfk-center"><Cta phase={phase} /></div>
        </div>
      </section>

      <section className="wfk-sec">
        <div className="wfk-wrap">
          <h2 className="wfk-h2 wfk-center">What is inside</h2>
          <p className="wfk-lead wfk-center">Everything your AI agent needs to build it, in one pack. These are skills. Your agent reads them and does the work step by step, and you approve each stage.</p>
          <img className="wfk-bundle" src={`${IMG}/bundle.webp`} alt="Website Funnel Kit box with the Start Here Guide and nine skill cards" width={1500} height={1000} loading="lazy" />
          <h3 className="wfk-h3">A. Your professional website</h3>
          <div className="wfk-cards">
            {SKILLS_A.map(([t, d]) => (
              <div className="wfk-card" key={t}><h4>{t}</h4><p>{d}</p></div>
            ))}
          </div>
          <h3 className="wfk-h3">B. Your three funnels, modeled on the ones TAM runs</h3>
          <div className="wfk-cards">
            {SKILLS_B.map(([t, d]) => (
              <div className="wfk-card" key={t}><h4>{t}</h4><p>{d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="wfk-sec wfk-sec--soft">
        <div className="wfk-wrap">
          <h2 className="wfk-h2 wfk-center">How it works</h2>
          <ol className="wfk-steps">
            <li><span className="wfk-num">1</span><h4>Install and answer</h4><p>Paste one prompt. Your AI agent installs the pack, then interviews you one question at a time about your business. You answer in plain words. The pack walks you through setup.</p></li>
            <li><span className="wfk-num">2</span><h4>Build and design for free</h4><p>Your agent builds your site and your funnels and shows you a preview. Change anything. Add your ideas. Look at it on your phone. There is no hosting bill while you design, so you can get every idea out of your head and see it real before you spend a dollar on launch.</p></li>
            <li><span className="wfk-num">3</span><h4>Launch when you are ready</h4><p>When you love it, launch on Cloudflare for about $5 a month and point your domain at it. Your site is live. Keep editing with your agent, and add your integrations within 24 to 48 hours.</p></li>
          </ol>
          <p className="wfk-center wfk-strong">Set up within a day, often within an hour.</p>
        </div>
      </section>

      <section className="wfk-sec">
        <div className="wfk-wrap wfk-read">
          <h2 className="wfk-h2">Why I build on EmDash</h2>
          <p>We have built plenty of client sites on WordPress, and it works. But a WordPress site is hosting, a theme and a stack of plugins, and every one of them needs updates. Today I build on EmDash. It is a clean, modern site with fewer moving parts, and your AI agent can edit it directly. Less to maintain, more time for your business.</p>
          <h2 className="wfk-h2" style={{ marginTop: 36 }}>This is the setup behind a real result</h2>
          <blockquote className="wfk-quote">A Connecticut roofing company told us the website we built for them brought in two jobs, and that ChatGPT found and recommended their business. We built that site on EmDash and host it on Cloudflare. The Website Funnel Kit puts that same setup in your agent&apos;s hands.</blockquote>
        </div>
      </section>

      <section className="wfk-sec wfk-sec--soft">
        <div className="wfk-wrap wfk-read">
          <h2 className="wfk-h2">Want to sell products the moment someone says yes? Add Product Champ</h2>
          <p>Product Champ is TAM&apos;s white label HighLevel. It runs your checkout, your follow up and your CRM in one place, so a sale can happen the moment someone is ready. The Website Funnel Kit works without it. If you want to sell products instantly, I recommend it.</p>
          <p><a className="wfk-btn wfk-btn--ghost" href={WFK.PRODUCT_CHAMP_TRIAL_URL} target="_blank" rel="noopener">Start My Product Champ Trial</a></p>
          <p className="wfk-small">Your Product Champ trial is free for 30 days, then $297 a month. Cancel any time before day 30 and you pay nothing.</p>
        </div>
      </section>

      <section className="wfk-sec" id="offer">
        <div className="wfk-wrap">
          <div className="wfk-offer">
            <img src={`${IMG}/box.webp`} alt="Website Funnel Kit box" width={941} height={957} loading="lazy" />
            <div>
              <h2 className="wfk-h2">The Website Funnel Kit</h2>
              <ul className="wfk-checks">
                <li><Check />Start Here Guide with the one prompt install</li>
                <li><Check />Site Brief, Right Foundation, Clean Design, Never Lose a Lead, Go Live and Roll Back</li>
                <li><Check />Workshop Funnel, Quiz Funnel and Product Funnel skills</li>
                <li><Check />Connect Your CRM skill for HighLevel and Product Champ</li>
                <li><Check />Instant delivery the moment you pay</li>
              </ul>
              <p className="wfk-price">{early ? <>$27 this week, then $50</> : <>$50 one time</>}</p>
              {early ? (
                <p className="wfk-small wfk-small--dark">Early Cyber Monday deal. The $27 price ends Sunday, Dec 6 at 11:59 PM ET. Grab it now. The $97 Black Friday price on your next step ends the same night, and you see it right after checkout.</p>
              ) : null}
              <Cta phase={phase} />
              <p className="wfk-under wfk-under--dark">All sales final</p>
              <p className="wfk-small wfk-small--dark">You get every skill and the Start Here Guide the moment you pay, so all sales are final. There are no refunds. Buy it because you are ready to build.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="wfk-sec wfk-sec--soft">
        <div className="wfk-wrap wfk-read">
          <h2 className="wfk-h2 wfk-center">Questions</h2>
          <div className="wfk-faq">
            {FAQ(phase).map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="wfk-final">
        <div className="wfk-wrap wfk-read wfk-center">
          <h2 className="wfk-h2 wfk-h2--light">Someone in your town is looking for what you do right now.</h2>
          <p>
            Get found. Get recommended. Get paid. Your AI agent builds it, you approve it, and you launch when you love it.{" "}
            {early ? "Grab it now. The $27 price ends Sunday, Dec 6 at 11:59 PM ET, then it is $50." : "One time, $50."}
          </p>
          <Cta phase={phase} />
          <p className="wfk-under">{early ? "$27 this week, then $50. Instant delivery. All sales final." : "Instant delivery. All sales final."}</p>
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
        <img src={`${IMG}/bump.webp`} alt="Local Pages add-on" width={1500} height={1071} loading="lazy" />
      </span>
    </label>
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
      <header className="wfk-hero wfk-hero--step">
        <div className="wfk-wrap">
          <Brand />
          <h1 className="wfk-h1 wfk-h1--step">Checkout</h1>
          <p className="wfk-sub wfk-sub--step">Website Funnel Kit. ${kitPrice(phase)} one time. Instant delivery. All sales final.</p>
        </div>
      </header>
      <section className="wfk-sec wfk-sec--soft">
        <div className="wfk-wrap wfk-co">
          <aside className="wfk-co__sum">
            <img src={`${IMG}/box.webp`} alt="Website Funnel Kit box" width={941} height={957} />
            <h2 className="wfk-h3">The Website Funnel Kit</h2>
            <ul className="wfk-checks">
              <li><Check />Start Here Guide with the one prompt install</li>
              <li><Check />Site Brief, Right Foundation, Clean Design, Never Lose a Lead, Go Live and Roll Back</li>
              <li><Check />Workshop Funnel, Quiz Funnel and Product Funnel skills</li>
              <li><Check />Connect Your CRM skill for HighLevel and Product Champ</li>
              <li><Check />Instant delivery the moment you pay</li>
            </ul>
            <p className="wfk-price wfk-price--sm">{phase === "early" ? "$27 this week, then $50" : "$50 one time"}</p>
            {phase === "early" ? <p className="wfk-small wfk-small--dark">The $27 price ends Sunday, Dec 6 at 11:59 PM ET.</p> : null}
          </aside>
          <div className="wfk-co__form">
            <div className="wfk-box">
              {!IS_PREVIEW && catalog === null ? <p className="wfk-small wfk-small--dark">Loading your order...</p> : null}
              {bumpInCatalog || IS_PREVIEW ? <BumpBox checked={bump} onChange={setBump} /> : null}
              {IS_PREVIEW ? (
                <div className="wfk-prev">
                  <p className="wfk-price wfk-price--sm">Total today: ${total}</p>
                  <p className="wfk-notice"><strong>Preview build.</strong> The order form is not connected on this preview page, so no payment can be taken here.</p>
                </div>
              ) : missing ? (
                <p className="wfk-notice" data-setup-needed="kit">
                  <strong>Setup needed.</strong> Add the Website Funnel Kit products to this project in More, then Payments (IDs are in <code>src/funnel/wfk/config.ts</code>).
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
              <p className="wfk-small wfk-small--dark wfk-center">All sales final. You get every skill and the Start Here Guide the moment you pay.</p>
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
  const early = phase === "early";
  const ref = upsellRef(phase);
  const catalog = useCatalog();
  const [asked, setAsked] = useState(false);
  const present = IS_PREVIEW || !catalog?.ok || catalog.prices.has(ref.priceId);

  return (
    <Shell>
      <header className="wfk-hero wfk-hero--step">
        <div className="wfk-wrap wfk-read wfk-center">
          <Brand />
          <p className="wfk-kicker">Your Website Funnel Kit is yours. One quick offer before you open it.</p>
          <h1 className="wfk-h1 wfk-h1--up">You have the website and the funnels. Now put an AI agent to work on the follow up.</h1>
          <p className="wfk-sub wfk-sub--step">
            {early
              ? "Since you are already building the pages that bring people in, here is the next step. Every lead that fills in your form needs someone to follow up. In three live sessions you hire an AI agent that works inside your business, reads your business, and drafts the replies while you stay in charge."
              : "Since you are already building the pages that bring people in, here is the next step. Every lead that fills in your form needs someone to follow up. If you want to get started now and still work with TAM, this is how. You hire an AI agent that works inside your business, reads your business, and drafts the replies while you stay in charge. Start the moment you check out."}
          </p>
        </div>
      </header>
      <section className="wfk-sec">
        <div className="wfk-wrap wfk-read">
          <h2 className="wfk-h2">{early ? "Hire Your AI Agent in 3 Days, Live" : "Hire Your AI Agent in 3 Days"}</h2>
          {early ? (
            <p>Live on Zoom Tuesday, Dec 8, Wednesday, Dec 9 and Thursday, Dec 10, 12:00 to 1:30 PM ET each day. Replays included. You and one teammate attend.</p>
          ) : (
            <p>You get instant access to the recorded replays of the Hire Your AI Agent in 3 Days workshop. Watch them on demand, at your own pace, on your schedule.</p>
          )}
          <h3 className="wfk-h3">What you get</h3>
          <ul className="wfk-checks">
            {early ? null : <li><Check />Instant access to the Hire Your AI Agent in 3 Days workshop replays, on demand</li>}
            <li><Check />The Company Brain Kit, so your agent knows your business</li>
            <li><Check />{early ? "Your agent hosted by TAM for 90 days" : "Your agent hosted by TAM for 30 days"}</li>
            <li><Check />An AI employee in Product Champ that drafts replies for you to approve</li>
            <li><Check />A client quiz built on Day 3 to match your offer</li>
            <li><Check />{early ? "One workflow of your choice, built live" : "One workflow of your choice, built from the replays"}</li>
            <li><Check />Starter Skills and the Texting Ready Kit</li>
            <li><Check />{early ? "90 days of Product Champ" : "30 days of Product Champ"}</li>
          </ul>
          {early ? <p>At day 90 you choose: Growth Systems at $297 a month, or Keep My Agent at $50 a month. Nothing renews without your yes.</p> : null}
          <p className="wfk-price wfk-center">${ref.amount} one time</p>
          <p className="wfk-center wfk-small wfk-small--dark">
            {early ? "The $97 price ends Sunday, Dec 6 at 11:59 PM ET. Your next step runs live the following week." : "Get started today and keep working with TAM."}
          </p>
          <div className="tam-checkout tam-checkout--offer wfk-offerblock" style={paymentTheme}>
            <PaymentStyles />
            {IS_PREVIEW ? (
              <>
                <button type="button" className="wfk-btn wfk-btn--block" onClick={() => setAsked(true)}>
                  Yes, Add Hire Your AI Agent in 3 Days for ${ref.amount}
                </button>
                <a className="wfk-no" href={WFK.PATHS.THANK_YOU}>No thanks, take me to my Website Funnel Kit</a>
                {asked ? <p className="wfk-notice"><strong>Preview build.</strong> Payment is not connected on this preview page, so nothing was added or charged.</p> : null}
              </>
            ) : present ? (
              <PaymentUpsellBlock productId={ref.productId} priceId={ref.priceId} nextPath={WFK.PATHS.THANK_YOU} />
            ) : (
              <p className="wfk-notice" data-setup-needed="upsell">
                <strong>Setup needed.</strong> Add the upsell product to Payments. <a href={WFK.PATHS.THANK_YOU}>Continue</a>
              </p>
            )}
          </div>
          <p className="wfk-center wfk-small wfk-small--dark">This charges the same card with one click. All sales final.</p>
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
      <header className="wfk-hero wfk-hero--step">
        <div className="wfk-wrap wfk-read wfk-center">
          <Brand />
          <p className="wfk-kicker">Order confirmed</p>
          <h1 className="wfk-h1 wfk-h1--up">Your Website Funnel Kit is ready.</h1>
          <p className="wfk-sub wfk-sub--step">Download the pack, then follow the three steps below. Your receipt is in your email.</p>
          {ready ? (
            <a className="wfk-btn" href={WFK.WFK_DOWNLOAD_URL} data-wfk-download>Download My Website Funnel Kit</a>
          ) : (
            <p className="wfk-notice wfk-notice--dark" data-wfk-download-pending>
              <strong>Your download link is being finalized.</strong> It appears on this page and goes to your email the moment the pack is uploaded.
            </p>
          )}
          {hasBump ? (
            <>
              <p className="wfk-under">Local Pages is included in your download.</p>
              <a className="wfk-btn wfk-btn--ghost" href={WFK.LOCAL_PAGES_DOWNLOAD_URL} data-wfk-bonus-download>Download Local Pages bonus</a>
            </>
          ) : null}
        </div>
      </header>
      <section className="wfk-sec">
        <div className="wfk-wrap">
          <h2 className="wfk-h2 wfk-center">Your first hour</h2>
          <ol className="wfk-steps">
            <li><span className="wfk-num">1</span><h4>Unzip the pack</h4><p>Download the zip and unzip it into a new folder on your computer. Open the Start Here Guide first.</p></li>
            <li><span className="wfk-num">2</span><h4>Paste the one prompt</h4><p>Copy the install prompt from the Start Here Guide into your AI agent. It installs the whole pack and starts your first build.</p></li>
            <li><span className="wfk-num">3</span><h4>Answer and approve</h4><p>Your agent interviews you one question at a time. Answer in plain words, approve each step, and look at the preview on your phone.</p></li>
          </ol>
          <p className="wfk-center wfk-strong">Set up within a day, often within an hour.</p>
          <p className="wfk-center wfk-small wfk-small--dark">You need two accounts you own: Cloudflare and GitHub. A free GitHub account works. The Start Here Guide walks you through each one.</p>
        </div>
      </section>
      <section className="wfk-sec wfk-sec--soft">
        <div className="wfk-wrap wfk-read">
          <h2 className="wfk-h2">Want to sell products the moment someone says yes? Add Product Champ</h2>
          <p>Product Champ runs your checkout, your follow up and your CRM in one place. The Website Funnel Kit works without it. If you want to sell products instantly, I recommend it.</p>
          <p><a className="wfk-btn wfk-btn--ghost" href={WFK.PRODUCT_CHAMP_TRIAL_URL} target="_blank" rel="noopener">Start My Product Champ Trial</a></p>
          <p className="wfk-small">Your Product Champ trial is free for 30 days, then $297 a month. Cancel any time before day 30 and you pay nothing.</p>
        </div>
      </section>
    </Shell>
  );
}
