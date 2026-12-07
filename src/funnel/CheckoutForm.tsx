/* TAM Black Friday 2026 — /checkout order form.
   Mounts the sealed 2-step PaymentCheckoutBlock straight into the page card: one product, $97.
   The block's own order summary sits on top of its contact + payment steps, restyled in
   theme.tsx so the whole thing reads as one continuous form with a single primary button.
   Flow: block step 1 (contact) → step 2 (payment) → /growth-accelerator (one-click upsell). */
import { useEffect, useLayoutEffect, useState } from "react";

import { PaymentCheckoutBlock, isCheckoutReturn } from "../integrations/payments";
import { resolveFunnelProducts, type FunnelProducts } from "./products";
import { IS_PREVIEW } from "./preview";
import { PaymentStyles, paymentTheme } from "./theme";
import { fireBuyerTracking } from "./tracking";

const SELECTION_KEY = "vibe.checkout.selection.v1";

export function Checkout() {
  const [products, setProducts] = useState<FunnelProducts | null>(null);
  const [isReturn] = useState(() => isCheckoutReturn());

  useEffect(() => {
    if (IS_PREVIEW) return;
    let live = true;
    void resolveFunnelProducts().then((p) => {
      if (live) setProducts(p);
    });
    return () => {
      live = false;
    };
  }, []);

  const mainPriceId = products?.main?.priceId ?? "";

  // Persist the selection before the block's effect reads it.
  // useLayoutEffect runs before the child's useEffect, so the selection is ready.
  useLayoutEffect(() => {
    if (isReturn || !mainPriceId) return; // Don't overwrite on payment return
    const items = [{ priceId: mainPriceId, quantity: 1 }];
    try {
      localStorage.setItem(SELECTION_KEY, JSON.stringify({ items }));
    } catch {
      /* storage refused: the block reports an empty cart */
    }
  }, [isReturn, mainPriceId]);

  // Static preview build: show the order, never load the payment form.
  if (IS_PREVIEW) return <CheckoutPreview />;

  if (isReturn) {
    return <CheckoutBlock />;
  }

  if (!products) return null;

  if (!products.main) {
    return (
      <p className="preview-flag" data-setup-needed="main">
        <strong>Setup needed.</strong> Add the products in More → Payments, then set MAIN_PRODUCT_ID
        and MAIN_PRICE_ID in <code>src/funnel/config.ts</code>.
      </p>
    );
  }

  return <CheckoutBlock />;
}

function OrderIntro() {
  return (
    <p className="checkout-intro">
      <b>Hire Your Digital Chief Growth Officer in 3 Days, Live.</b> Tuesday, December 8 to Thursday, December 10,
      12:00 to 1:30 PM Eastern. You plus one teammate. Replays, Starter Skills,
      Company Brain Kit (setup plus guide), Texting Ready Kit, 30 days of Product Champ,
      30 days of TAM hosting for your Digital CGO.
    </p>
  );
}

/** Static preview build: the order summary with the payment form left out. */
function CheckoutPreview() {
  return (
    <div className="checkout-preview" data-checkout-preview>
      <h2 className="display head center">
        <span className="a">Your order</span>
      </h2>
      <OrderIntro />
      <div className="price-box">
        <p className="now">$97 one time</p>
        <p className="was">Doors close Tuesday, December 8 at 12:00 PM ET.</p>
      </div>
      <p className="notice" role="note">
        <strong>Preview build.</strong> The order form is not connected on this preview page, so
        no payment can be taken here.
      </p>
      <div className="cta-row">
        <a className="no-link" href="/digital-cgo">
          Back to the details
        </a>
      </div>
    </div>
  );
}

function CheckoutBlock() {
  return (
    <div className="tam-checkout tam-checkout--form" style={paymentTheme}>
      <PaymentStyles />
      <OrderIntro />
      <PaymentCheckoutBlock
        layout="two-step"
        fields={{ phone: "required", address: "hidden" }}
        upsellPath="/growth-accelerator"
        onSuccess={(order) => {
          // Only reached when the one-click upsell cannot take over; the block
          // otherwise sends the buyer to /growth-accelerator itself.
          if (order.buyer) fireBuyerTracking(order.buyer);
          window.setTimeout(() => window.location.assign("/foundation"), 1500);
        }}
      />
    </div>
  );
}
