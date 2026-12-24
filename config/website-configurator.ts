/**
 * Centralized, authoritative pricing and catalog configuration for the
 * Your Site Solution Website Configurator.
 *
 * Edit prices, descriptions, real-world scenarios, dependencies, category
 * recommendations, recurring fees, visibility, and sort order here without
 * modifying any UI components or server validation logic.
 *
 * Architecture note: Shared types (ConfiguratorCatalogBase, CalculatorFeature,
 * PaymentPlanConfig) are intentionally generic so a future automation quote
 * calculator can follow this same configuration + engine pattern.
 */

export type CalculatorDomain = "website" | "automation";

export type WebsiteCategoryId =
  | "service"
  | "rental"
  | "event"
  | "store"
  | "hospitality"
  | "membership"
  | "information"
  | "custom";

export type WebsiteSizeId = "single" | "business";

export type DashboardTier = "basic" | "advanced";

export type PaymentScheduleId = "full" | "monthly" | "quarterly";

export type FeatureGroupId =
  | "Content & management"
  | "Bookings & customer tools"
  | "Membership & email"
  | "Business operations"
  | "Events"
  | "Integrations";

export type CategoryIconId =
  | "wrench"
  | "truck"
  | "trophy"
  | "shopping-bag"
  | "bed-double"
  | "users"
  | "globe"
  | "sparkles";

export interface WebsiteSizeOption {
  id: WebsiteSizeId;
  title: string;
  shortLabel: string;
  description: string;
  price: number;
  visible: boolean;
  sortOrder: number;
}

export interface WebsiteCategoryOption {
  id: WebsiteCategoryId;
  name: string;
  icon: CategoryIconId;
  description: string;
  recommendedFeatureIds: readonly string[];
  visible: boolean;
  sortOrder: number;
}

export interface CalculatorFeature {
  id: string;
  name: string;
  /**
   * One-time build price in USD:
   * - `0` = included at no additional build cost
   * - positive number = one-time build add-on price
   * - `null` = requires a personalized custom quote (excluded from numeric total)
   */
  price: number | null;
  /** Optional recurring monthly fee in USD (e.g. $10/mo for analytics & campaign tracking). */
  monthlyPrice?: number;
  /** Optional preliminary allowance range for custom-quoted features (never added to numeric total). */
  priceRange?: readonly [number, number];
  /** Explicitly flags features that require personal review / separate quoting. */
  customQuote?: boolean;
  /** Prerequisite feature IDs automatically added and never double-charged. */
  deps?: readonly string[];
  /** Minimum editable dashboard tier required by this feature. */
  dashboard?: DashboardTier;
  /** One-sentence real-world scenario explaining how a customer uses this feature. */
  scenario: string;
  /** Optional plain-English scope or billing clarification. */
  note?: string;
  group: FeatureGroupId;
  /** Set to `false` to hide a feature from the configurator without deleting it. */
  visible: boolean;
  /** Controls display order within groups and catalogs. */
  sortOrder: number;
}

export interface PaymentPlanConfig {
  /** 1.2 means scheduled build payments cost 20% more than paying in full. */
  markupMultiplier: number;
  /** Monthly build payments run for 12 months (build / 10 per month). */
  monthlyInstallments: number;
  /** Quarterly build payments run for 4 quarters (build * 0.30 per quarter). */
  quarterlyInstallments: number;
  explanation: string;
}

export interface RecurringServiceOption {
  id: string;
  name: string;
  monthlyPrice: number;
  scenario: string;
  note: string;
  visible: boolean;
}

export interface WebsiteConfiguratorConfig {
  calculatorId: CalculatorDomain;
  version: string;
  storageKey: string;
  routes: {
    pricing: string;
    demo: string;
    contact: string;
  };
  hostingNotice: string;
  nonBindingNotice: string;
  baseSizes: readonly WebsiteSizeOption[];
  additionalPage: {
    price: number;
    min: number;
    max: number;
    label: string;
    description: string;
  };
  contactFormIncluded: {
    label: string;
    scenario: string;
    note: string;
  };
  standardInclusions: readonly string[];
  dashboardTiers: Record<
    DashboardTier,
    {
      label: string;
      monthlyPrice: number;
      description: string;
    }
  >;
  carePlan: RecurringServiceOption;
  /** Feature ID synced between Step 3 (Integrations) and Step 4 (Website management). */
  analyticsFeatureId: string;
  paymentPlan: PaymentPlanConfig;
  /** Feature IDs appended to every category's initial recommended list (deduplicated). */
  essentialRecommendedFeatureIds: readonly string[];
  featureGroupOrder: readonly FeatureGroupId[];
  categories: readonly WebsiteCategoryOption[];
  features: readonly CalculatorFeature[];
}

export const EXACT_HOSTING_NOTICE =
  "Standard website hosting is included. Websites requiring unusually high traffic, storage, bandwidth or additional paid services may incur additional hosting costs, which will be discussed beforehand.";

export const WEBSITE_CONFIGURATOR_CONFIG: WebsiteConfiguratorConfig = {
  calculatorId: "website",
  version: "2.0",
  storageKey: "YSS.websiteEstimate.v2",
  routes: {
    pricing: "/pricing",
    demo: "/free-demo",
    contact: "/contact",
  },
  hostingNotice: EXACT_HOSTING_NOTICE,
  nonBindingNotice:
    "This estimate is for planning purposes only and is not a binding quote. Cody will review your project details and confirm the final scope and price before any work begins.",
  baseSizes: [
    {
      id: "single",
      title: "Single-page website",
      shortLabel: "Single-page website",
      description:
        "A clear introduction, your services, key details and a way for customers to send contact or project requests.",
      price: 300,
      visible: true,
      sortOrder: 10,
    },
    {
      id: "business",
      title: "Business website (3–5 pages)",
      shortLabel: "3–5-page business website",
      description:
        "Three to five pages, such as Home, Services, About, Gallery and Contact.",
      price: 750,
      visible: true,
      sortOrder: 20,
    },
  ],
  additionalPage: {
    price: 100,
    min: 0,
    max: 30,
    label: "Extra pages",
    description:
      "Add pages beyond your selected package for separate service details, location pages, or other content.",
  },
  contactFormIncluded: {
    label: "Include my standard contact form — free",
    scenario:
      "Visitors can send contact requests, service requests, or estimate requests without calling.",
    note: "Ordinary contact-form fields, service request fields, and estimate request fields are included with every website at no extra charge.",
  },
  standardInclusions: [
    "Custom design, mobile-ready layout, basic search optimization, and standard hosting",
    "Domain setup, two revision rounds, and 30 days of post-launch support",
    "A few photographs you supply for the website",
    "Standard contact form with ordinary contact, service request, and estimate request fields",
  ],
  dashboardTiers: {
    basic: {
      label: "Basic editable dashboard",
      monthlyPrice: 25,
      description:
        "Log in to manage website content, listings, and photos through your own dashboard.",
    },
    advanced: {
      label: "Advanced editable dashboard",
      monthlyPrice: 35,
      description:
        "Manage more involved features such as member accounts, uploads, campaigns, or business records. Includes everything in the basic dashboard with no duplicate monthly fee.",
    },
  },
  carePlan: {
    id: "care_plan",
    name: "Optional website care plan",
    monthlyPrice: 25,
    scenario:
      "Send me routine updates, such as new photos, text, or business hours, a couple of times per week.",
    note: "Optional, cancel anytime. New features and larger changes are quoted separately.",
    visible: true,
  },
  analyticsFeatureId: "analytics",
  paymentPlan: {
    markupMultiplier: 1.2,
    monthlyInstallments: 12,
    quarterlyInstallments: 4,
    explanation:
      "Scheduled build payments cost 20% more than paying upfront and end after twelve months. Ongoing services continue separately, when applicable.",
  },
  essentialRecommendedFeatureIds: ["admin", "subscribers"],
  featureGroupOrder: [
    "Content & management",
    "Bookings & customer tools",
    "Membership & email",
    "Business operations",
    "Events",
    "Integrations",
  ],
  categories: [
    {
      id: "service",
      name: "Service business",
      icon: "wrench",
      description: "Plumbers, contractors, repair shops and lawn care",
      recommendedFeatureIds: [
        "contactPhotoUploads",
        "nativeBooking",
        "payments",
        "gallery",
        "reviews",
        "serviceArea",
        "jobTracking",
        "emailReplies",
        "existingIntegration",
      ],
      visible: true,
      sortOrder: 10,
    },
    {
      id: "rental",
      name: "Rentals & reservations",
      icon: "truck",
      description: "Trailers, tools, equipment, venues and party rentals",
      recommendedFeatureIds: [
        "rentalCatalog",
        "gallery",
        "availability",
        "reservation",
        "agreements",
        "documents",
        "payments",
        "inventory",
        "nativeBooking",
        "reminders",
      ],
      visible: true,
      sortOrder: 20,
    },
    {
      id: "event",
      name: "Events & competitions",
      icon: "trophy",
      description: "Races, festivals, tournaments and conferences",
      recommendedFeatureIds: [
        "eventCalendar",
        "registrations",
        "tickets",
        "participant",
        "results",
        "gallery",
        "payments",
        "emailMarketing",
        "social",
      ],
      visible: true,
      sortOrder: 30,
    },
    {
      id: "store",
      name: "Online store",
      icon: "shopping-bag",
      description: "A small catalog with straightforward online orders",
      recommendedFeatureIds: [
        "productCatalog",
        "cart",
        "inventory",
        "pickupShipping",
        "gallery",
        "payments",
        "emailMarketing",
        "reviews",
      ],
      visible: true,
      sortOrder: 40,
    },
    {
      id: "hospitality",
      name: "Hospitality",
      icon: "bed-double",
      description: "Hotels, motels and accommodation listings",
      recommendedFeatureIds: [
        "roomListings",
        "gallery",
        "availability",
        "nativeBooking",
        "reservation",
        "reviews",
        "payments",
        "social",
      ],
      visible: true,
      sortOrder: 50,
    },
    {
      id: "membership",
      name: "Membership & content",
      icon: "users",
      description: "Clubs, educational resources and exclusive content",
      recommendedFeatureIds: [
        "articles",
        "gallery",
        "videos",
        "members",
        "privateVideo",
        "marketing",
        "paidMembers",
        "tiers",
        "subscriptionReporting",
        "offers",
      ],
      visible: true,
      sortOrder: 60,
    },
    {
      id: "information",
      name: "Informational website",
      icon: "globe",
      description: "Organizations, portfolios and personal brands",
      recommendedFeatureIds: [
        "gallery",
        "articles",
        "videos",
        "faq",
        "documentsDownload",
        "social",
        "reviews",
        "donation",
        "offers",
      ],
      visible: true,
      sortOrder: 70,
    },
    {
      id: "custom",
      name: "Something else",
      icon: "sparkles",
      description: "A website that doesn't quite fit these categories",
      recommendedFeatureIds: [
        "gallery",
        "articles",
        "videos",
        "members",
        "contactPhotoUploads",
        "payments",
        "existingIntegration",
        "customFeature",
      ],
      visible: true,
      sortOrder: 80,
    },
  ],
  features: [
    // Content & management
    {
      id: "admin",
      name: "Editable website dashboard",
      price: 150,
      dashboard: "basic",
      scenario:
        "Log in to change your business hours, contact details, photos and website content without calling me.",
      group: "Content & management",
      visible: true,
      sortOrder: 10,
    },
    {
      id: "gallery",
      name: "Updateable photo gallery",
      price: 50,
      deps: ["admin"],
      dashboard: "basic",
      scenario:
        "After finishing a job, upload photos from your phone and have them appear on your website.",
      note: "A few photos built into the website are already included.",
      group: "Content & management",
      visible: true,
      sortOrder: 20,
    },
    {
      id: "articles",
      name: "Articles, news and blog posts",
      price: 0,
      deps: ["admin"],
      dashboard: "basic",
      scenario:
        "Publish a short article about a recent project or share advice with your customers.",
      note: "Included with the editable dashboard.",
      group: "Content & management",
      visible: true,
      sortOrder: 30,
    },
    {
      id: "offers",
      name: "Special offers",
      price: 0,
      deps: ["admin"],
      dashboard: "basic",
      scenario:
        "Post a seasonal discount and set when it expires without editing the website code.",
      group: "Content & management",
      visible: true,
      sortOrder: 40,
    },
    {
      id: "videos",
      name: "Public video embeds",
      price: 0,
      scenario:
        "Show a public video explaining how a product or service works directly on your website.",
      note: "Video links supplied for the build are included; select the editable dashboard to manage them yourself.",
      group: "Content & management",
      visible: true,
      sortOrder: 50,
    },
    {
      id: "privateVideo",
      name: "Direct video uploads & protected playback",
      price: 200,
      deps: ["members"],
      dashboard: "advanced",
      scenario:
        "Upload a video from your phone and choose whether everyone or only approved members can watch it.",
      note: "Additional video hosting may apply for unusually high usage.",
      group: "Content & management",
      visible: true,
      sortOrder: 60,
    },
    {
      id: "faq",
      name: "Frequently asked questions",
      price: 0,
      scenario:
        "Give customers an answer about your hours, policies or common services before they need to call.",
      group: "Content & management",
      visible: true,
      sortOrder: 70,
    },
    {
      id: "documentsDownload",
      name: "Downloadable resources",
      price: 0,
      scenario:
        "Let a customer download a rental guide, event schedule or product information sheet.",
      group: "Content & management",
      visible: true,
      sortOrder: 80,
    },
    {
      id: "social",
      name: "Social media links",
      price: 0,
      scenario:
        "Help visitors find your Facebook, Instagram or other social profiles straight from the website.",
      group: "Content & management",
      visible: true,
      sortOrder: 90,
    },
    {
      id: "reviews",
      name: "Customer reviews display",
      price: 0,
      scenario:
        "Show real customer feedback you provide so visitors can learn about other people's experiences.",
      note: "Live review feeds may require a separate integration or paid service.",
      group: "Content & management",
      visible: true,
      sortOrder: 100,
    },
    {
      id: "serviceArea",
      name: "Service area map",
      price: 0,
      scenario:
        "Show customers which towns you serve so they can tell whether you cover their location.",
      group: "Content & management",
      visible: true,
      sortOrder: 110,
    },

    // Bookings & customer tools
    {
      id: "contactPhotoUploads",
      name: "Photo uploads on contact forms",
      price: 50,
      scenario:
        "A customer can attach photos of a leak, project space, or repair issue right inside your contact or service request form.",
      note: "Standard contact, service request, and estimate request fields are already included at no charge; this adds photo attachments with no monthly fee.",
      group: "Bookings & customer tools",
      visible: true,
      sortOrder: 120,
    },
    {
      id: "nativeBooking",
      name: "Link or embed existing booking software",
      price: 0,
      scenario:
        "Let a customer schedule through the booking system you already pay for, when it provides a supported link or widget.",
      note: "Native links or widgets only; custom synchronization is separate.",
      group: "Bookings & customer tools",
      visible: true,
      sortOrder: 130,
    },
    {
      id: "availability",
      name: "Website availability calendar",
      price: 150,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "A renter can check which dates an item or room is available before contacting you.",
      group: "Bookings & customer tools",
      visible: true,
      sortOrder: 140,
    },
    {
      id: "reservation",
      name: "Custom reservation system",
      price: null,
      customQuote: true,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "A customer selects an available trailer, accommodation or venue and requests or completes a reservation.",
      note: "Booking rules and conflict handling require a personalized quote.",
      group: "Bookings & customer tools",
      visible: true,
      sortOrder: 150,
    },
    {
      id: "payments",
      name: "Online payment checkout",
      price: 200,
      scenario:
        "Let a customer pay a deposit or straightforward service charge using your own payment account.",
      note: "Payment processing fees apply; complex billing is quoted separately.",
      group: "Bookings & customer tools",
      visible: true,
      sortOrder: 160,
    },
    {
      id: "documents",
      name: "Customer document uploads",
      price: 150,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "A renter can securely upload a required document for your review before pickup.",
      group: "Bookings & customer tools",
      visible: true,
      sortOrder: 170,
    },
    {
      id: "agreements",
      name: "Digital agreements & signatures",
      price: null,
      customQuote: true,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "A renter can review and sign an agreement electronically before collecting equipment.",
      note: "Quoted after reviewing the agreement and signing requirements.",
      group: "Bookings & customer tools",
      visible: true,
      sortOrder: 180,
    },
    {
      id: "donation",
      name: "Donation link",
      price: 0,
      scenario:
        "Let visitors follow the existing link your organization uses to accept donations.",
      note: "Requires an existing supported donation page.",
      group: "Bookings & customer tools",
      visible: true,
      sortOrder: 190,
    },

    // Membership & email
    {
      id: "members",
      name: "Free member accounts",
      price: 150,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "A visitor signs up for free and logs in to access articles, videos or offers you reserve for members.",
      group: "Membership & email",
      visible: true,
      sortOrder: 200,
    },
    {
      id: "subscribers",
      name: "Email subscriber signup",
      price: 0,
      scenario:
        "A visitor can choose to join your email list to hear about future deals and updates.",
      note: "Sending promotional campaigns may require an email marketing service.",
      group: "Membership & email",
      visible: true,
      sortOrder: 210,
    },
    {
      id: "marketing",
      name: "Email marketing integration",
      price: 200,
      deps: ["subscribers", "admin"],
      dashboard: "advanced",
      scenario:
        "Connect your subscriber list to an email service so you can send seasonal deals and announcements.",
      note: "Provider charges may apply as your list grows.",
      group: "Membership & email",
      visible: true,
      sortOrder: 220,
    },
    {
      id: "emailMarketing",
      name: "Use existing email marketing software",
      price: 0,
      deps: ["subscribers"],
      scenario:
        "Connect a supported signup form or existing mailing-list link without replacing your current email provider.",
      note: "A custom integration or automated transfer may require a quote.",
      group: "Membership & email",
      visible: true,
      sortOrder: 230,
    },
    {
      id: "campaigns",
      name: "Send marketing emails from your dashboard",
      price: 300,
      deps: ["marketing"],
      dashboard: "advanced",
      scenario:
        "Write a promotional email, preview it, and send it to opted-in subscribers from your website dashboard.",
      note: "Delivery and list-size costs may apply.",
      group: "Membership & email",
      visible: true,
      sortOrder: 240,
    },
    {
      id: "paidMembers",
      name: "Paid memberships",
      price: 600,
      deps: ["members"],
      dashboard: "advanced",
      scenario:
        "Customers can subscribe monthly or annually to unlock paid content and benefits through their account.",
      note: "Uses your own payment account; processing fees apply.",
      group: "Membership & email",
      visible: true,
      sortOrder: 250,
    },
    {
      id: "tiers",
      name: "Multiple membership levels",
      price: 200,
      deps: ["paidMembers"],
      dashboard: "advanced",
      scenario:
        "Offer free members basic access while paying members receive exclusive videos or discounts.",
      group: "Membership & email",
      visible: true,
      sortOrder: 260,
    },
    {
      id: "subscriptionReporting",
      name: "Membership billing & reporting",
      price: 200,
      deps: ["paidMembers"],
      dashboard: "advanced",
      scenario:
        "See active subscriptions, cancellations and revenue while members manage their billing details.",
      group: "Membership & email",
      visible: true,
      sortOrder: 270,
    },

    // Business operations
    {
      id: "rentalCatalog",
      name: "Updateable rental inventory listings",
      price: 150,
      deps: ["admin"],
      dashboard: "basic",
      scenario:
        "Add a new trailer to your rental fleet with pictures, specifications and rates.",
      group: "Business operations",
      visible: true,
      sortOrder: 280,
    },
    {
      id: "roomListings",
      name: "Updateable accommodation listings",
      price: 150,
      deps: ["admin"],
      dashboard: "basic",
      scenario:
        "Update room types, amenities, images and advertised rates when your accommodations change.",
      group: "Business operations",
      visible: true,
      sortOrder: 290,
    },
    {
      id: "productCatalog",
      name: "Updateable product catalog",
      price: 150,
      deps: ["admin"],
      dashboard: "basic",
      scenario:
        "Add products, images, descriptions and prices as you get new items in stock.",
      group: "Business operations",
      visible: true,
      sortOrder: 300,
    },
    {
      id: "inventory",
      name: "Inventory tracking",
      price: null,
      customQuote: true,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "See which parts, products or rental items you have available and which need to be replenished.",
      note: "Quoted based on the inventory rules and integrations.",
      group: "Business operations",
      visible: true,
      sortOrder: 310,
    },
    {
      id: "cart",
      name: "Shopping cart & store checkout",
      price: null,
      customQuote: true,
      deps: ["productCatalog"],
      dashboard: "advanced",
      scenario:
        "A customer adds several products to their cart and pays for them in one order.",
      note: "Small custom stores only; checkout, tax and order requirements need review.",
      group: "Business operations",
      visible: true,
      sortOrder: 320,
    },
    {
      id: "pickupShipping",
      name: "Pickup or shipping options",
      price: null,
      customQuote: true,
      deps: ["cart"],
      dashboard: "advanced",
      scenario:
        "At checkout, a customer chooses local pickup or an available shipping option.",
      group: "Business operations",
      visible: true,
      sortOrder: 330,
    },
    {
      id: "jobTracking",
      name: "Job tracking dashboard",
      price: null,
      customQuote: true,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "See which service jobs are scheduled, in progress or complete from one screen.",
      group: "Business operations",
      visible: true,
      sortOrder: 340,
    },
    {
      id: "customerHistory",
      name: "Customer history",
      price: null,
      customQuote: true,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "Pull up a returning customer's record to see previous work, notes and associated documents.",
      group: "Business operations",
      visible: true,
      sortOrder: 350,
    },
    {
      id: "staff",
      name: "Employee access & permissions",
      price: null,
      customQuote: true,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "Allow employees to manage their assigned jobs while keeping business settings restricted to you.",
      group: "Business operations",
      visible: true,
      sortOrder: 360,
    },

    // Events
    {
      id: "eventCalendar",
      name: "Updateable event calendar",
      price: 100,
      deps: ["admin"],
      dashboard: "basic",
      scenario:
        "Add an upcoming race or community event and update its date or location when needed.",
      group: "Events",
      visible: true,
      sortOrder: 370,
    },
    {
      id: "registrations",
      name: "Event registration",
      price: 150,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "Participants can register for an upcoming event and you can view the registration list.",
      group: "Events",
      visible: true,
      sortOrder: 380,
    },
    {
      id: "tickets",
      name: "Online ticket checkout",
      price: null,
      customQuote: true,
      deps: ["registrations"],
      dashboard: "advanced",
      scenario:
        "Offer admission tickets online and track how many attendees are registered for each event.",
      group: "Events",
      visible: true,
      sortOrder: 390,
    },
    {
      id: "participant",
      name: "Participant management",
      price: null,
      customQuote: true,
      deps: ["registrations"],
      dashboard: "advanced",
      scenario:
        "Organize registered competitors into classes or groups and update entry information.",
      group: "Events",
      visible: true,
      sortOrder: 400,
    },
    {
      id: "results",
      name: "Results & standings",
      price: null,
      customQuote: true,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "Publish competition results and standings so participants can see where they placed.",
      group: "Events",
      visible: true,
      sortOrder: 410,
    },

    // Integrations
    {
      id: "emailReplies",
      name: "Automatic form confirmation emails",
      price: 100,
      scenario:
        "Send a customer a confirmation after they submit a contact or service request so they know you received it.",
      note: "Email service limits or charges may apply.",
      group: "Integrations",
      visible: true,
      sortOrder: 420,
    },
    {
      id: "reminders",
      name: "Automatic appointment reminders",
      price: null,
      customQuote: true,
      deps: ["admin"],
      dashboard: "advanced",
      scenario:
        "Send customers a reminder before a confirmed booking using a supported email or text service.",
      note: "Quoted after confirming scheduling system and notification method.",
      group: "Integrations",
      visible: true,
      sortOrder: 430,
    },
    {
      id: "analytics",
      name: "Analytics and campaign tracking",
      price: 0,
      monthlyPrice: 10,
      scenario:
        "Track how visitors find your website, which pages they view, and how your campaigns perform.",
      note: "Optional ongoing service ($10/month); custom reporting or paid third-party platforms are separate.",
      group: "Integrations",
      visible: true,
      sortOrder: 440,
    },
    {
      id: "existingIntegration",
      name: "Custom existing-software integration",
      price: null,
      priceRange: [300, 750],
      customQuote: true,
      scenario:
        "Connect a service or project request to your dispatch software or another system you already use, if it supports the connection.",
      note: "Subject to software access, subscription and confirmed integration capabilities.",
      group: "Integrations",
      visible: true,
      sortOrder: 450,
    },
    {
      id: "customFeature",
      name: "Something not listed",
      price: null,
      customQuote: true,
      scenario:
        "Describe the feature you have in mind and I'll work out what would be needed to build it.",
      group: "Integrations",
      visible: true,
      sortOrder: 460,
    },
  ],
};

export const VISIBLE_BASE_SIZES = [...WEBSITE_CONFIGURATOR_CONFIG.baseSizes]
  .filter((item) => item.visible)
  .sort((a, b) => a.sortOrder - b.sortOrder);

export const VISIBLE_CATEGORIES = [...WEBSITE_CONFIGURATOR_CONFIG.categories]
  .filter((item) => item.visible)
  .sort((a, b) => a.sortOrder - b.sortOrder);

export const VISIBLE_FEATURES = [...WEBSITE_CONFIGURATOR_CONFIG.features]
  .filter((item) => item.visible)
  .sort((a, b) => a.sortOrder - b.sortOrder);

export const BASE_SIZE_MAP: Readonly<Record<WebsiteSizeId, WebsiteSizeOption>> =
  Object.fromEntries(
    WEBSITE_CONFIGURATOR_CONFIG.baseSizes.map((size) => [size.id, size]),
  ) as Record<WebsiteSizeId, WebsiteSizeOption>;

export const CATEGORY_MAP: Readonly<
  Record<WebsiteCategoryId, WebsiteCategoryOption>
> = Object.fromEntries(
  WEBSITE_CONFIGURATOR_CONFIG.categories.map((category) => [
    category.id,
    category,
  ]),
) as Record<WebsiteCategoryId, WebsiteCategoryOption>;

export const FEATURE_MAP: Readonly<Record<string, CalculatorFeature>> =
  Object.fromEntries(
    WEBSITE_CONFIGURATOR_CONFIG.features.map((feature) => [
      feature.id,
      feature,
    ]),
  );
