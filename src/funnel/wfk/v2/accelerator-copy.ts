/* 2027 Growth Accelerator step copy (/growth-accelerator, src/funnel/wfk/v2/accelerator.tsx).
   Reused from the existing Accelerator page (src/funnel/pages/growth-accelerator.html) where it is still accurate,
   rewritten for the kit funnel (the old page talked about a $97 order and a live event that are retired).
   SCOPE: only what the existing page already promises. Nothing here is a new deliverable, a guarantee or proof.
   No hyphens or dashes in buyer facing lines. */

export const GA_COPY = {
  flag: {
    lead: "Your kit is paid for and waiting.",
    tail: "One last option before you open it.",
  },
  eyebrow: "The 2027 Growth Accelerator",
  h1: "You bought the kit. Now let my team build it with you, so it actually gets done.",
  lede: "No more figuring out the tech alone at night. We work through your build with you every week, and when you pay in full, you get one on one time with me to map the whole thing out.",

  buy: {
    full: {
      chip: "$997",
      title: "Pay in full",
      sub: "One time. Regular price $1,497. Includes the Build\u00a0It\u00a0With\u00a0Me call.",
      cta: "Yes, Build It With Me for $997",
    },
    plan: {
      chip: "$347/mo",
      title: "3 monthly payments",
      sub: "$347 today, then $347 a month for 2 more months. $1,041 in total.",
      cta: "Yes, Start Today for $347",
    },
    choose: "Choose how you pay",
    decline: "No thanks, I'll build it on my own",
    fine: "All sales final.",
    card_note: "Your card details, one time. Your name and email are already filled in from your order.",
  },

  bridge: {
    heading: "Your kit is in. Who helps you finish it?",
    lines: [
      "Your agent can build your website and your funnels. Then the questions come quickly.",
      "Who keeps your posts going out every week in your voice? Who takes the admin and the tedious computer work off your plate? Who do you ask when you get stuck on a Tuesday?",
      "That's what the Accelerator is for. You don't carry the build alone.",
    ],
  },

  stack_heading: "What the Accelerator gives you",
  stack_sub: "Here is everything that comes with it.",
  stack: [
    {
      label: "Weekly group onboarding and tech call",
      body: "Every Accelerator member joins the weekly group call. Bring what you're building and where you're stuck, and we work through it together.",
    },
    {
      label: "Build It With Me call, one on one",
      body: "Pay in full and you get a 60 minute call, one on one with me. We map how your agent fits into your team and your business, and you leave with a real game plan and tangible next steps. Claim it within 14 days.",
    },
    {
      label: "Your first month of the $97 a month plan",
      body: "The Business Growth Academy plus the social media automations part of Product Champ. Your first month is included.",
    },
    {
      label: "The full guided path",
      body: "The Hire Your Digital Chief Growth Officer in 3 Days course, Starter Skills, the Company Brain Kit with its setup and guide, and the Texting Ready Kit, kept in one place.",
    },
    {
      label: "A private community",
      body: "Get answers between calls and keep your agent growing.",
    },
  ],

  math: {
    heading: "Does it pay for itself?",
    intro: "These are made up numbers so you can run yours.",
    points: [
      "If one new client is worth $1,000 to you, one client covers it.",
      "If your time is worth $50 an hour, $997 is about 20 hours. Posts that go out on their own and admin that gets done for you can be 20 hours.",
      "If you're paying an agency or a part time hire, compare that monthly cost to this one time price.",
    ],
    close: "We won't add up a giant total value. The price is $997, the math is yours.",
  },

  price: {
    heading: "The price and the payment plan",
    lines: [
      "$997 one time. Regular price $1,497.",
      "Prefer to spread it out? Pick 3 payments of $347. That's $1,041 in total, $44 more than paying in full. The Build It With Me call is the pay in full bonus.",
      "All sales are final. You get the full training, the starter skills and the guides the moment you join. If you get stuck, bring it to the weekly call and we will work through it with you.",
    ],
  },

  faq_heading: "Questions before you decide",
  faq: [
    { q: "What if I miss a weekly call?", a: "Bring your questions to the next one." },
    {
      q: "Do I need to be advanced?",
      a: "No. The weekly call is where you ask for help. If you can join a Zoom, you can do it.",
    },
    {
      q: "What happens after the first month of the plan?",
      a: "Nothing renews unless you say yes. We email you before the month ends with the choice and the price.",
    },
    {
      q: "Is this price available later?",
      a: "This price is for this page. The regular price is $1,497.",
    },
  ],

  last: {
    heading: "Want my team in your corner for 2027?",
    sub: "Say yes and bring your build to the next weekly call.",
  },

  // After "No thanks": a short bridge to the AI Growth Foundation application (/foundation).
  foundation: {
    eyebrow: "One last thing",
    heading: "Want us to build the whole thing?",
    lines: [
      "The AI Growth Foundation is our done for you implementation. We take your framework and your SOPs and build them into a working system around your business.",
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
      "The 2027 Growth Accelerator: weekly build calls with the TAM team and one on one time with Chris. $997 on this page, or 3 payments of $347.",
  },
  { name: "robots", content: "noindex" },
];
