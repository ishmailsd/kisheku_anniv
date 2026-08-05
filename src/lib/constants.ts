// ============================================================
// SITE CONFIGURATION — Fill in your details here
// All placeholder values are marked with comments
// ============================================================

export const SITE_CONFIG = {
  couple: {
    name1: "Sheku",           // Partner 1 (shown first)
    name2: "Kish",            // Partner 2
    combinedName: "Sheku & Kish",
    hashtag: "#Shekish", // Preferred / primary
    hashtags: ["#Shekish", "#ShekuKish"] as const, // Both — prefer Shekish first
  },
  event: {
    anniversary: 1,          // Replace: Number of years being celebrated
    date: "2026-11-15",       // Replace: Event date (YYYY-MM-DD) — used for countdown
    displayDate: "November 15, 2026",  // Replace: Human-readable event date
    time: {
      ceremony: "4:00 PM",    // Replace: Ceremony start time
      reception: "6:00 PM",   // Replace: Reception start time
    },
    venue: {
      name: "The Grand Garden Estate",       // Replace: Venue name
      address: "123 Blossom Lane, City, State",  // Replace: Full venue address
      mapsUrl: "https://maps.google.com",    // Replace: Google Maps link to venue
    },
    dresscode: "Garden Party Chic – Florals encouraged!",  // Replace: Dress code
  },
  rsvp: {
    deadline: "2026-07-15",         // Replace: RSVP deadline (YYYY-MM-DD)
    displayDeadline: "July 15, 2026",
    maxPlusOne: 1,
  },
  // Shown when a guest chooses "Manual transfer" instead of Monime
  manualPayment: {
    orangeMoney: "076 XXX XXXX",       // Replace: Orange Money number
    afrimoney: "077 XXX XXXX",         // Replace: Afrimoney number
    accountName: "Sheku & Kish",       // Replace: Account / wallet name
    instructions:
      "Send the exact amount, then enter your transfer reference below so we can confirm your gift.",
  },
  registry: [
    {
      name: "Amazon Wish List",
      description: "Browse our curated wish list for gifts big and small.",
      url: "https://amazon.com",    // Replace: Your Amazon registry link
      icon: "gift",
    },
    {
      name: "Honeymoon Fund",
      description: "Help us create memories on our anniversary getaway.",
      url: "#",                      // Replace: PayPal.me, Venmo, or fund link
      icon: "plane",
    },
    {
      name: "Experiences",
      description: "Gift us an experience — dinner, spa, or a shared adventure.",
      url: "#",                      // Replace: Experience gift platform link
      icon: "star",
    },
  ],
  social: {
    instagram: "#",           // Replace: Instagram profile or hashtag URL
  },
};

export const JOURNEY_MILESTONES = [
  {
    year: "YYYY",             // Replace: Year you first met
    title: "When We First Met",
    description:
      "A chance encounter that changed everything. Two souls finding their way to each other — and never looking back.",
  },
  {
    year: "YYYY",             // Replace: Year of first date
    title: "Our First Date",
    description:
      "Butterflies, laughter, and the quiet feeling that this was only the beginning of something extraordinary.",
  },
  {
    year: "YYYY",             // Replace: Year of proposal
    title: "The Proposal",
    description:
      "Down on one knee, hearts racing — a question whispered from one heart to another, and an answer that sealed forever.",
  },
  {
    year: "YYYY",             // Replace: Wedding year
    title: "Our Wedding Day",
    description:
      "Surrounded by the people we love most, we said 'I do' and stepped together into the greatest adventure of our lives.",
  },
  {
    year: "YYYY–Now",         // Replace: Journey years
    title: "A Life Built Together",
    description:
      "From quiet Sunday mornings to wild journeys across new horizons — every day beside you has been a treasure.",
  },
  {
    year: "2026",
    title: "Celebrating Us",
    description:
      "As we mark another beautiful milestone, we celebrate not just the years — but every laugh, every tear, every moment in between.",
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
