/* 2027 Growth Accelerator step copy (/growth-accelerator, src/funnel/wfk/v2/accelerator.tsx).
   Reused from the existing Accelerator page (src/funnel/pages/growth-accelerator.html) where it is still accurate,
   rewritten for the kit funnel (the old page talked about a $97 order and a live event that are retired).
   SCOPE (Chris, 2026-12-12): done for you Digital CGO install and connection, Product Champ account setup, a kickoff
   call. No website or funnel design (that is the $5K AI Growth Foundation, after we meet). No guarantee or proof.
   No hyphens or dashes in buyer facing lines. */

export const GA_COPY = {
  flag: {
    lead: "Your kit is paid for and waiting.",
    tail: "One last option before you open it.",
  },
  eyebrow: "The 2027 Growth Accelerator",
  h1: "You bought the kit. Now let my team install your Digital CGO for you.",
  lede: "No more figuring out the tech alone at night. We install your Digital CGO and connect it, we set up your Product Champ account for you, and we get on a kickoff call to make sure everything is good to go.",

  buy: {
    full: {
      chip: "$997",
      title: "Pay in full",
      sub: "One time.",
      cta: "Yes, Install It For Me for $997",
    },
    plan: {
      chip: "$347/mo",
      title: "3 monthly payments",
      sub: "$347 today, then $347 a month for 2 more months. $1,041 in total.",
      cta: "Yes, Start Today for $347",
    },
    choose: "Choose how you pay",
    decline: "No thanks, I'll pass on the Accelerator",
    fine: "All sales final.",
    // Approved by Chris 2026-12-15: small text directly under the main button of the offer view and of the split pay downsell.
    academy_note:
      "Already in the Academy? We refund that payment and pause it for 90 days. After that, you keep going on whichever plan fits you.",
    card_note: "Your card details, one time. Your name and email are already filled in from your order.",
  },

  bridge: {
    heading: "Your kit is in. Who sets it all up?",
    lines: [
      "Installing your Digital CGO, connecting it and setting up Product Champ takes time and tech you may not want to deal with.",
      "That's what the Accelerator is for. My team does the install and the setup for you, then we get on a kickoff call to make sure everything is good to go.",
      "Websites, funnels and deeper builds are not part of the Accelerator. Those come with the AI Growth Foundation, after we meet with you.",
    ],
  },

  stack_heading: "What the Accelerator gives you",
  stack_sub: "Three things, done for you.",
  stack: [
    {
      label: "We install your Digital CGO for you",
      body: "My team installs your Digital CGO for you and connects it, so you don't have to figure out the tech on your own.",
    },
    {
      label: "We set up your Product Champ account for you",
      body: "My team sets up your Product Champ account for you.",
    },
    {
      label: "A kickoff call",
      body: "We get on a kickoff call with you to make sure everything is good to go.",
    },
  ],

  math: {
    heading: "Does it pay for itself?",
    intro: "These are made up numbers so you can run yours.",
    points: [
      "If one new client is worth $1,000 to you, one client covers it.",
      "If your time is worth $50 an hour, $997 is about 20 hours. Count the hours it would take you to install, connect and set it all up yourself.",
      "If you're paying an agency or a part time hire, compare that monthly cost to this one time price.",
    ],
    close: "We won't add up a giant total value. The price is $997, the math is yours.",
  },

  // Verbatim from https://www.youtube.com/watch?v=GIH9xVqlXYk at 05:27 (Briana, Truly Medicinals).
  testimonial:
    "\u201CI never would've been able to prompt the employee and set up the certain skills that Chris and Toni have set up for our employee...\u201D",

  price: {
    heading: "The price and the payment plan",
    lines: [
      "$997 one time.",
      "All sales are final.",
    ],
  },

  faq_heading: "Questions before you decide",
  faq: [
    {
      q: "What do you actually do for me?",
      a: "We install your Digital CGO for you and connect it, we set up your Product Champ account for you, and we get on a kickoff call to make sure everything is good to go.",
    },
    {
      q: "Do you build my website or my funnels?",
      a: "Not in the Accelerator. Websites, funnels and deeper builds are the AI Growth Foundation, our done for you implementation, and that happens after we meet with you.",
    },
    {
      q: "Do I need to be technical?",
      a: "No. The install and the setup are done for you.",
    },
    {
      q: "Is this price available later?",
      a: "This price is for this page.",
    },
  ],

  last: {
    heading: "Want my team to set it up for you?",
    sub: "Say yes and we install your Digital CGO, set up your Product Champ account and get on a kickoff call with you.",
  },

  // After "No thanks" on the offer: the split pay downsell view (same page). The plan copy is C.buy.plan.
  downsell: {
    heading: "Prefer to split it up?",
  },

  // After "No thanks": a short bridge to the AI Growth Foundation application (/foundation).
  foundation: {
    eyebrow: "One last thing",
    heading: "Want us to build the whole thing?",
    lines: [
      "Your website, your funnels and your full system come with the AI Growth Foundation, our done for you implementation. After we meet, we take your framework and your SOPs and build them into a working system around your business.",
      "It starts at $5,000 and it's by application. Apply, book a call, and we'll tell you plainly if it's a fit.",
    ],
    cta: "Apply for the AI Growth Foundation",
    decline: "No thanks, take me to my kit",
  },

  preview_note:
    "Preview build. Payment is not connected on this preview page, so nothing was added or charged.",
} as const;

export const GA_HEAD_META = [
  { title: "The 2027 Growth Accelerator | Truly Authentic Marketing" },
  {
    name: "description",
    content:
      "The 2027 Growth Accelerator: we install your Digital CGO for you, set up your Product Champ account and get on a kickoff call with you. $997 on this page, or 3 payments of $347.",
  },
  { name: "robots", content: "noindex" },
];
