/* Kit thank-you page in the v2 look (navy and coral, Inter Tight, the same v2co / club pieces as the checkout and offers).
   Shows what this order bought. ConvertFUSE-Square orders: the Worker lists the paid offers for the signed session
   (POST /v1/order). HighLevel native orders: the kit, plus the bump when the stored checkout order has it.
   Pixel: unchanged, the same backstop the old page ran (kit Purchase once per order id, parked Academy and Accelerator events). */
import { useEffect, useState } from "react";

import { readCheckoutOrder } from "../../../integrations/payments";
import { IS_PREVIEW } from "../../preview";
import { WFK } from "../config";
import { KitVideo } from "./KitVideo";
import { flushClubPurchase, flushGaPurchase, flushKitPurchase, startPixel, trackPurchaseOnce } from "./pixel";
import { CF_ENABLED, cfOrder, readCfSession, type PaidItem } from "./square";

type Line = { key: string; name: string; note: string };

const money = (cents: number) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

function linesFor(items: PaidItem[]): Line[] {
  const has = (id: string) => items.find((i) => i.id === id);
  const out: Line[] = [];
  const main = has("main");
  if (main) out.push({ key: "kit", name: "Instant Authority Website and Funnel Kit", note: has("bump") ? `${money(main.cents)} today, with Local Pages` : `${money(main.cents)} today` });
  if (has("bump")) out.push({ key: "bump", name: "Local Pages bonus", note: "Included in your order" });
  const academy = has("academy") ?? has("academy-downsell");
  if (academy) out.push({ key: "academy", name: "Business Growth Academy membership", note: `${money(academy.cents)} today, then $97 each month until you cancel` });
  const full = has("accelerator");
  const split = has("accelerator-split");
  if (full) out.push({ key: "accelerator", name: "2027 Growth Accelerator", note: `${money(full.cents)} today, paid in full` });
  else if (split) out.push({ key: "accelerator", name: "2027 Growth Accelerator", note: `${money(split.cents)} today, then 2 more monthly payments of $347` });
  return out;
}

const KIT_ONLY: Line[] = [{ key: "kit", name: "Instant Authority Website and Funnel Kit", note: "Paid today" }];

function Top() {
  return (
    <header className="v2co-top">
      <div className="v2co-wrap v2co-top__in">
        <span className="v2co-logo">
          <img src="/static/img/tam-logo-white.png" alt="Truly Authentic Marketing" width={430} height={220} />
        </span>
        <ol className="v2co-trail" aria-label="Your order steps">
          <li>checkout</li>
          <li>your order</li>
          <li className="is-on" aria-current="step">
            your portal login
          </li>
        </ol>
      </div>
    </header>
  );
}

export function ThankYouPageV2() {
  const [lines, setLines] = useState<Line[]>(KIT_ONLY);
  const [hasBump, setHasBump] = useState(false);

  // Pixel backstop, same as before: nothing new is sent here, each event keeps its own id and fires once.
  useEffect(() => {
    if (IS_PREVIEW) return;
    startPixel();
    if (!CF_ENABLED) trackPurchaseOnce(readCheckoutOrder());
    else flushKitPurchase(); // ConvertFUSE kit Purchase parked by the checkout, same event id
    flushClubPurchase();
    flushGaPurchase();
  }, []);

  useEffect(() => {
    if (CF_ENABLED) {
      if (!readCfSession()) return undefined;
      let live = true;
      cfOrder()
        .then((r) => {
          if (!live) return;
          const l = linesFor(r.items);
          if (l.length) setLines(l);
          setHasBump(r.items.some((i) => i.id === "bump"));
        })
        .catch(() => {
          /* summary unavailable: the page still shows the kit and the login steps */
        });
      return () => {
        live = false;
      };
    }
    if (IS_PREVIEW) return undefined;
    try {
      const order = readCheckoutOrder();
      if (order?.lines?.some((l) => l.priceId === WFK.BUMP_PRICE_ID || l.productId === WFK.BUMP_PRODUCT_ID)) {
        setHasBump(true);
        setLines([...KIT_ONLY, { key: "bump", name: "Local Pages bonus", note: "Included in your order" }]);
      }
    } catch {
      /* no order in storage */
    }
    return undefined;
  }, []);

  const academy = lines.some((l) => l.key === "academy");
  const accelerator = lines.some((l) => l.key === "accelerator");

  return (
    <div className="v2 v2co club ty" id="main">
      <Top />
      <main>
        <section className="club-hero ty-hero">
          <div className="v2co-wrap club-narrow">
            <section className="v2co-card ty-card" aria-labelledby="ty-h">
              <p className="v2co-eyebrow">Order confirmed</p>
              <h1 className="club-h1 ty-h1" id="ty-h">
                You are in. Check your email for your login.
              </h1>
              <KitVideo slug="iak-thank-you" label="Watch: what to do next with your kit" />
              <div className="v2-copy ty-lead">
                <p data-wfk-portal-note>
                  We sent your client portal login to the email you used at checkout. Your kit is
                  waiting for you there. Give it a few minutes, and look in spam or promotions if you do not see it.
                </p>
              </div>

              <h2 className="ty-h2">What you bought</h2>
              <ul className="ty-items" data-ty-items>
                {lines.map((l) => (
                  <li key={l.key} data-ty-item={l.key}>
                    <span className="ty-items__name">{l.name}</span>
                    <span className="ty-items__note">{l.note}</span>
                  </li>
                ))}
              </ul>
              <p className="ty-fine">Your receipt is in your email.</p>

              <div className="club-cta ty-cta">
                <a className="v2-btn v2-btn--block" href={WFK.PORTAL_LOGIN_URL} data-wfk-portal-login>
                  Log in to your kit
                </a>
                {hasBump ? (
                  <a className="ty-link" href={WFK.LOCAL_PAGES_DOWNLOAD_URL} data-wfk-bonus-download>
                    Download your Local Pages bonus
                  </a>
                ) : null}
              </div>
            </section>

            <section className="v2co-card ty-card ty-next" aria-labelledby="ty-next-h">
              <p className="v2co-eyebrow">Next steps</p>
              <h2 className="ty-h2 ty-h2--big" id="ty-next-h">
                Your first hour
              </h2>
              <ol className="ty-steps">
                <li>
                  <h3>Open your login email</h3>
                  <p>Use it to log in to your client portal. Open Instant Authority Website and Funnel Kit and start with Welcome: Start Here.</p>
                </li>
                <li>
                  <h3>Unzip the pack</h3>
                  <p>Download the zip and unzip it into a new folder on your computer. Open Start Here first.</p>
                </li>
                <li>
                  <h3>Paste the one prompt</h3>
                  <p>Copy the install prompt from Start Here into your AI agent. It installs the whole pack and starts your first build.</p>
                </li>
                <li>
                  <h3>Answer and approve</h3>
                  <p>Your agent interviews you one question at a time. Answer in plain words, approve each step, and look at the preview on your phone.</p>
                </li>
              </ol>
              <p className="ty-note" data-ty-coach>
                <strong>Growth Coach 2027 Plan.</strong> Included with your kit. Paste{" "}
                <a href={WFK.GROWTH_COACH_URL} target="_blank" rel="noopener">
                  the Growth Coach link
                </a>{" "}
                into your AI agent and say: read this and follow the steps with me.
              </p>
              <p className="ty-note" data-ty-workshop>
                <strong>Your seat at our next live workshop.</strong> Your invite comes by email.
              </p>
              {academy ? (
                <p className="ty-note" data-ty-academy>
                  <strong>Business Growth Academy.</strong> Your membership opens with the same login. It renews each month on the card you used today until you cancel.
                </p>
              ) : null}
              {accelerator ? (
                <p className="ty-note" data-ty-accelerator>
                  <strong>2027 Growth Accelerator.</strong> We'll reach out within 1 business day to book your kickoff call.
                </p>
              ) : null}
              <p className="ty-fine">You need two accounts you own: Cloudflare and GitHub. A free GitHub account works. Start Here walks you through each one.</p>
            </section>
          </div>
        </section>
      </main>
      <footer className="v2co-foot">
        <p>Truly Authentic Marketing, Bethel, Connecticut.</p>
        {IS_PREVIEW ? (
          <p className="v2-foot__preview">{CF_ENABLED ? "Preview build. Square SANDBOX payments only: test cards, no real charge." : "Preview build. No payment is connected."}</p>
        ) : null}
      </footer>
    </div>
  );
}
