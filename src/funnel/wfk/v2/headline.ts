/* Sales page hero headline (Chris, 2027-01-01). To swap versions, change HEADLINE_VERSION to "A", "B" or "C".
   `result` is the big part: two desktop lines, each made of two phone lines, so breaks are always clean (no lone words).
   `without` is the smaller part: each phrase stays whole when the line wraps. */
type Headline = {
  result: readonly [readonly [string, string], readonly [string, string]];
  without: readonly string[];
};

const WITHOUT = ["Without Writing Code,", "Hiring an Agency,", "or Starting From Scratch"] as const;

export const HEADLINES: Record<"A" | "B" | "C", Headline> = {
  A: { result: [["Get a Website", "Built to"], ["Turn Visitors", "Into Customers,"]], without: WITHOUT },
  B: { result: [["Turn What You", "Do Best Into"], ["a Website That", "Sells for You,"]], without: WITHOUT },
  C: { result: [["Become the", "Business People"], ["Find, Trust,", "and Buy From,"]], without: WITHOUT },
};

export const HEADLINE_VERSION: keyof typeof HEADLINES = "A";
export const HEADLINE = HEADLINES[HEADLINE_VERSION];

export const SUBHEADLINE =
  "Tell your AI agent about your business, and it builds your website and sales funnel with you, step by step.";
