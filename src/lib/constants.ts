// ============================================================
// SITE CONFIGURATION — Sheku & Kish anniversary invite
// ============================================================

export const SITE_CONFIG = {
  couple: {
    name1: "Sheku",
    name2: "Kish",
    combinedName: "Sheku & Kish",
    hashtag: "#Shekish", // Preferred / primary
    hashtags: ["#Shekish", "#ShekuKish"] as const,
  },
  event: {
    anniversary: 1,
    date: "2026-11-28", // Countdown + guest-photos "auto" window
    displayDate: "Saturday, 28th November 2026",
    time: {
      /** Main / vow start — hero + ceremony card */
      ceremony: "2:30 PM",
      reception: "6:00 PM",
    },
    venue: {
      /** Full name — details card, emails */
      name: "OceanView Country Club and Resort",
      /** Short label — hero, nav-tight lines */
      shortName: "Ocean View",
      address: "10 Sweds Free Avenue, Sussex Village",
      mapsUrl:
        "https://www.google.com/maps/search/?api=1&query=8.35036,-13.232603",
      /** iframe src for the details map */
      mapsEmbedUrl:
        "https://maps.google.com/maps?q=8.35036,-13.232603&z=16&output=embed",
    },
    dresscode: "Classy and Elegant",
  },
  rsvp: {
    /** Display-only — API does not block RSVPs after this date */
    deadline: "2026-11-14",
    displayDeadline: "November 14, 2026",
    maxPlusOne: 1,
  },
  // Shown when a guest chooses "Manual transfer" instead of Monime
  manualPayment: {
    orangeMoney: "076 XXX XXXX", // Replace with real wallet when ready
    afrimoney: "077 XXX XXXX",
    accountName: "Sheku & Kish",
    instructions:
      "Send the exact amount, then enter your transfer reference below so we can confirm your gift.",
  },
  /**
   * Reference list only — live registry cards come from MongoDB (/admin/registry).
   * Guests pay via Monime (mobile money) or manual transfer; pledges track donations per item.
   * "Orange Money" on the printed invite = payment channel, not a gift item.
   */
  registry: [
    {
      name: "Weekend Getaway — Mozza Resort",
      description: "Help us enjoy a weekend getaway at Mozza Resort.",
      url: "#registry",
      icon: "plane",
    },
    {
      name: "Concert",
      description: "Treat us to a night of live music.",
      url: "#registry",
      icon: "star",
    },
    {
      name: "Dinner for Two",
      description: "A special dinner date on us — thank you.",
      url: "#registry",
      icon: "gift",
    },
  ],
  social: {
    instagram: "#",
  },
};

/** Day-of schedule shown in The Celebration → Timeline card */
export const EVENT_SCHEDULE = [
  { label: "Vow ceremony", time: "2:30 – 4:00" },
  { label: "Photo session", time: "4:00 – 5:00" },
  { label: "Cocktail hour", time: "5:00 – 6:00" },
  { label: "Reception", time: "6:00 – 8:30" },
  { label: "After-party", time: "9:00 p.m. and beyond" },
] as const;

export type JourneyMilestone = {
  year: string;
  title: string;
  description?: string;
  /** Dual perspectives (e.g. first date) — rendered instead of description when set */
  versions?: { label: string; text: string }[];
};

/** Order per clients: Life Built Together → First Date → Proposal → Wedding → Celebrating Us */
export const JOURNEY_MILESTONES: JourneyMilestone[] = [
  {
    year: "Our story",
    title: "A Life Built Together",
    description:
      "We started our journey with a beautiful friendship that slowly blossomed into romance and ultimately, marriage. From an innocent crush as teenagers to soulmates over a decade later.",
  },
  {
    year: "2018",
    title: "Our First Date",
    versions: [
      {
        label: "Sheku's version",
        text: "November in Ghana after months of long-distance dating to celebrate our birthdays. It was absolutely worth the wait.",
      },
      {
        label: "Kish's version",
        text: "October 2018 when we met at the beach and just talked for hours. We'll agree to disagree but thankfully it all worked out in the end — and yes, it was absolutely worth the wait.",
      },
    ],
  },
  {
    year: "May 2025",
    title: "The Proposal",
    description:
      "A phone call in May 2025 between our dads. A little unconventional, a little traditional, and a 100% us.",
  },
  {
    year: "2025",
    title: "Our Wedding",
    description:
      "Thank you so much for celebrating our wedding in our absence. We would've loved to be there but unfortunately, it was simply not possible. We are honored and elated to finally celebrate our first year as a married couple with you.",
  },
  {
    year: "2026",
    title: "Celebrating Us",
    description:
      "We are incredibly grateful to God for every part of our journey thus far: the highs, lows, and everything in between. We are thrilled for what the future holds and pray that God continues to bless our union.",
  },
];

export const GALLERY_IMAGES = [
  {
    src: "/images/wedding_photos/F18A8439-DAA4-4AEC-8122-A3A3DF51F3B8.JPG",
    alt: "Sheku & Kish — a cherished moment",
    width: 809,
    height: 1080,
  },
  {
    src: "/images/wedding_photos/1C68A5C0-9C69-4561-9855-C8CC504B54D8.JPG",
    alt: "Together always",
    width: 809,
    height: 1080,
  },
  {
    src: "/images/wedding_photos/4C4ACDF0-79CE-4B69-A64A-F496D81A7CE8.JPG",
    alt: "Celebrating our love",
    width: 810,
    height: 1080,
  },
  {
    src: "/images/wedding_photos/8A2BC3D2-51DC-4E85-ACC7-E3363175EC05.JPG",
    alt: "A beautiful memory together",
    width: 809,
    height: 1080,
  },
  {
    src: "/images/wedding_photos/A1EDFABE-7874-4CCE-A406-33F5FD239CA4.JPG",
    alt: "Our wedding day",
    width: 810,
    height: 1080,
  },
];
