export interface DecodedPreviewPayload {
  v: number;
  k: string;
  n: string;
  c: string;
  co: string;
  tr: string;
  ws: string;
  f: string;
  s: number;
  sig?: string;
  w?: number;
  jt?: string;
  du?: string[];
}

type ServiceExample = {
  title: string;
  detail: string;
};

type TradeConcept = {
  theme: string;
  sector: string;
  headline: string;
  accent: string;
  description: string;
  image?: { name: string; alt: string; caption: string };
  services: readonly ServiceExample[];
};

const marine: TradeConcept = {
  theme: "marine",
  sector: "Marine construction",
  headline: "Make the most of",
  accent: "life on the water.",
  description: "Start with your shoreline, what you want to build, and how you plan to use it. Give the crew enough detail to talk through options for the site.",
  image: {
    name: "marine",
    alt: "Illustrative timber dock and boat lift on a quiet coastal waterway",
    caption: "Waterfront access and dock concept",
  },
  services: [
    { title: "Docks and piers", detail: "Share the water depth, access, and what you want to do from the dock." },
    { title: "Boat lifts", detail: "Tell the crew what you keep on the water and how you want to access it." },
    { title: "Bulkheads and repairs", detail: "Describe the shoreline, the existing structure, and the work you’re considering." },
  ],
};

const roofing: TradeConcept = {
  theme: "roof",
  sector: "Roofing",
  headline: "A better roof for",
  accent: "coastal weather.",
  description: "Tell the crew where the property is, what you’re noticing, and when you need help. Give them a head start before they call you back.",
  image: {
    name: "roof",
    alt: "Illustrative coastal house with a charcoal metal roof",
    caption: "Standing-seam metal roof concept",
  },
  services: [
    { title: "Roof replacement", detail: "Start with the current roof, the material you’re considering, and your timeline." },
    { title: "Leak and storm repair", detail: "Describe the leak or damage and when you first noticed it." },
    { title: "Roof inspections", detail: "Share any concerns you want the crew to look at during an inspection." },
  ],
};

const deck: TradeConcept = {
  theme: "deck",
  sector: "Decks and porches",
  headline: "More room to",
  accent: "live outside.",
  description: "Share how you want to use the space, from a spot to grill to a covered place to sit through a summer shower.",
  image: {
    name: "deck",
    alt: "Illustrative covered timber deck on a coastal Carolina home",
    caption: "Covered deck and porch concept",
  },
  services: [
    { title: "Deck builds and replacements", detail: "Include approximate size, the existing structure, and your preferred materials." },
    { title: "Screened porches", detail: "Tell the crew whether you want to enclose an existing porch or build a new one." },
    { title: "Steps and railings", detail: "Show where you need safer access or want to replace worn materials." },
  ],
};

const building: TradeConcept = {
  theme: "build",
  sector: "Home construction and renovation",
  headline: "Give your next",
  accent: "project a place to start.",
  description: "Tell the crew what you’re planning, where the work is, and when you’d like to get started.",
  image: {
    name: "build",
    alt: "Illustrative coastal Carolina home with a renovated cedar porch",
    caption: "Exterior renovation concept",
  },
  services: [
    { title: "Additions and remodels", detail: "Describe the change you want to make and how you use the space today." },
    { title: "Exterior projects", detail: "Tell the crew which part of the exterior needs an update and what you have in mind." },
    { title: "Garages and outbuildings", detail: "Share the size, site access, and what you need the building to do." },
  ],
};

export function getTradeConcept(tradeCategory: string, businessName = ""): TradeConcept {
  const trade = tradeCategory.toLowerCase();
  const name = businessName.toLowerCase();
  const clearlyNamedTrade = {
    marine: /\b(?:marine (?:construction|contractors?|services?)|docks?|bulkheads?|seawalls?)\b/.test(name),
    roof: /\broofing\b/.test(name),
    deck: /\b(?:decks?|decking|porches)\b/.test(name),
    service: /\b(?:hvac|heating and air|heating & air|plumbing|electrical|electric)\b/.test(name),
  };
  const genericCategory = !trade || /^(?:general(?:[_ -]building)?|remodel[_ -]addition|renovation|construction|building|contractor|unknown|other)$/.test(trade);

  if (/marine|dock|bulkhead|seawall|waterfront/.test(trade) || (genericCategory && clearlyNamedTrade.marine)) return marine;
  if (trade.includes("roof") || (genericCategory && clearlyNamedTrade.roof)) return roofing;
  if (/deck|porch/.test(trade) || (genericCategory && clearlyNamedTrade.deck)) return deck;

  if (/hvac|plumb|electr/.test(trade) || (genericCategory && clearlyNamedTrade.service)) {
    const sector = /hvac|heating/.test(trade) || (genericCategory && /hvac|heating/.test(name)) ? "Heating and cooling"
      : trade.includes("plumb") || (genericCategory && name.includes("plumb")) ? "Plumbing" : "Electrical";
    return {
      theme: "service",
      sector,
      headline: "Tell us what’s happening.",
      accent: "Start the service request.",
      description: "Describe the issue, where the work is needed, and how soon you need someone. The crew gets the details in one place.",
      services: [
        { title: "Service calls", detail: "Describe the symptoms and when the problem started." },
        { title: "New installations", detail: "Share the equipment or work you have in mind and your plans for the property." },
        { title: "Maintenance", detail: "Tell the crew what you want checked or serviced." },
      ],
    };
  }

  return building;
}
