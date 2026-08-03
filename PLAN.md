# Sheku & Kish — Wedding Anniversary Invite: Full Feature Plan

**Project path:** `kisheku-invite/`  
**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind v4 · MongoDB Atlas · Prisma · Google Cloud Storage · Monime · guest photo wall via cookie identity (D7 SMS optional/unused)  
**Design language:** Glassmorphism · Spring/Sunset palette (established in Phase 0)

---

## Table of Contents

1. [What Is Already Built (Phase 0)](#1-what-is-already-built-phase-0)
2. [What This Plan Adds](#2-what-this-plan-adds)
3. [Tech Stack — Complete](#3-tech-stack--complete)
4. [Environment Variables — Complete](#4-environment-variables--complete)
5. [Database Schema — Complete Prisma Definition](#5-database-schema--complete-prisma-definition)
6. [Complete Folder Structure](#6-complete-folder-structure)
7. [New Dependencies](#7-new-dependencies)
8. [Feature Specifications](#8-feature-specifications)
   - [8A. Gift Registry](#8a-gift-registry)
   - [8B. Guest Photo Wall](#8b-guest-photo-wall)
   - [8C. Ashobi Page](#8c-ashobi-page)
   - [8D. Admin Panel](#8d-admin-panel)
9. [API Reference — Every Route](#9-api-reference--every-route)
10. [Component Map — Every New Component](#10-component-map--every-new-component)
11. [Implementation Phases](#11-implementation-phases)
12. [Design System Notes](#12-design-system-notes)

---

## 1. What Is Already Built (Phase 0)

The main invite page (`/`) is fully built and deployed-ready. It contains:

| Component | File | Status |
|---|---|---|
| Fixed sunset background + floating petals | `layout.tsx`, `FloatingPetals.tsx` | ✅ Done |
| Sticky glass navigation + mobile menu | `Navigation.tsx` | ✅ Done |
| Hero: names, countdown, CTAs | `HeroSection.tsx` | ✅ Done |
| Our Journey: alternating timeline | `OurJourneySection.tsx` | ✅ Done |
| Celebration Details: 3 glass cards | `CelebrationDetailsSection.tsx` | ✅ Done |
| Gallery: masonry + lightbox (real couple photos) | `GallerySection.tsx` | ✅ Done |
| RSVP: full form, Zod validation, Resend email | `RSVPSection.tsx` + `/api/rsvp` | ✅ Done |
| Wishlist: static link cards (placeholder) | `WishlistSection.tsx` | ⚠️ Will be replaced |
| Footer | `Footer.tsx` | ✅ Done |

**No database exists yet.** No auth exists yet.

---

## 2. What This Plan Adds

| Feature | Replaces / Adds |
|---|---|
| **Gift Registry** — items, pricing, SLL/USD, payment divisions, Monime payments | Replaces static WishlistSection — **mobile money only at launch**; card enabled after KYC |
| **Guest Photo Wall** — QR/link → anonymous httpOnly cookie → upload photos & short videos → public wall with hearts + filters | New standalone page `/guest-photos` |
| **Invitee List** — optional phone allowlist (kept for future SMS; **not required** for photo wall) | DB model exists; admin UI deferred |
| **Ashobi Page** — code-gated private page; two sections (Henna Night + Dance); photos and short videos | New standalone page `/ashobi` |
| **Admin Panel** — hidden route, password-protected; manages all features | New standalone pages `/admin/*` |

---

## 3. Tech Stack — Complete

| Layer | Technology | Purpose |
|---|---|---|
| Framework | Next.js 16, App Router, TypeScript | Server + client |
| Styling | Tailwind CSS v4 + CSS custom properties | Glassmorphism design |
| Animation | Framer Motion 12 | Existing animations + new modals |
| Forms | React Hook Form + Zod | RSVP (existing) + new forms |
| Database ORM | Prisma (MongoDB adapter) | Type-safe DB access |
| Database | MongoDB Atlas (free tier M0) | All persistent data |
| File storage | Google Cloud Storage (GCS) | Guest photos, short videos, registry item images — public-read bucket, organized by folder prefixes |
| Notifications | **Internal (MongoDB `AdminNotification`)** | Primary channel: RSVPs, pledges, and uploads create in-app notifications viewed at `/admin/messages`; counts feed admin analytics |
| Email | Resend (**optional**) | Only if `RESEND_API_KEY` is configured — guest-facing confirmations (pledge receipts). Never required for the app to function |
| SMS | **D7 Networks** (optional / unused for photo wall) | Kept for a possible future OTP path; photo wall uses cookie identity instead |
| Payments | Monime Checkout Sessions | `MONIME_ACCESS_TOKEN` + `MONIME_SPACE_ID`; hosted checkout; SLE minor units; mobile money first, card after KYC |
| Session / Auth | `jose` (JWT, Edge-compatible) | Guest sessions + admin sessions |
| QR codes | `react-qr-code` | Table QR cards generated in admin |
| Rate limiting | MongoDB-backed counters (no external service) | Protect upload / admin / ashobi endpoints — adequate at wedding-guest scale |

---

## 4. Environment Variables — Complete

All secrets live in `.env.local`. **Never commit this file.**

```env
# ── Existing ──────────────────────────────────────────────────
RESEND_API_KEY=re_...
RSVP_EMAIL_TO=couple@email.com
RSVP_EMAIL_FROM=rsvp@yourdomain.com
SEND_GUEST_CONFIRMATION=false

# ── Database ─────────────────────────────────────────────────
DATABASE_URL=mongodb+srv://<user>:<pass>@cluster.mongodb.net/kisheku?retryWrites=true&w=majority

# ── Google Cloud Storage (ONE bucket + prefixes) ───────────────
# Prefixes: guests/ · registry/ · ashobi/henna/ · ashobi/dance/
# Create bucket with uniform access + public object read; paste full SA JSON:
GCS_BUCKET_NAME=kisheku-media
GCS_SERVICE_ACCOUNT_JSON={"type":"service_account",...}

# ── D7 Networks (SMS OTP) ─────────────────────────────────────
# https://d7networks.com — replaces Africa's Talking for Sierra Leone
D7_API_TOKEN=your_d7_api_token
D7_ORIGINATOR=ShekuKish              # Trial uses D7 demo sender until registered

# ── Monime (Checkout Sessions) ────────────────────────────────
# https://docs.monime.io/guide/checkout-session/nextjs-app-router
MONIME_ACCESS_TOKEN=mon_test_or_mon_your_token
MONIME_SPACE_ID=spc-your_space_id
MONIME_API_URL=https://api.monime.io/v1
MONIME_WEBHOOK_SECRET=                 # After webhook create (ngrok / Vercel domain)

# ── Session secrets (generate with: openssl rand -base64 32) ──
GUEST_SESSION_SECRET=long_random_secret_here_32_chars_min
ASHOBI_SESSION_SECRET=another_long_random_secret_here
ADMIN_SESSION_SECRET=yet_another_long_random_secret_here

# ── Admin credentials (hash password with bcrypt offline) ─────
ADMIN_EMAIL=your_admin_email@domain.com
ADMIN_PASSWORD_HASH=$2b$12$...    # bcryptjs hash of your chosen password

# ── App URL (Monime redirects + QR codes) ─────────────────────
# Buy/attach domain on Vercel → Project → Domains, then set production URL:
NEXT_PUBLIC_APP_URL=https://yourdomain.com  # e.g. https://shekuandkish.com

# ── Feature flags ─────────────────────────────────────────────
# "strict" = block OTP if phone not on invitee list
# "soft"   = allow all, but flag non-invitees in admin
# "off"    = no invitee check at all
INVITEE_CHECK_MODE=soft

# ── Rate limiting ─────────────────────────────────────────────
# No external service needed — rate limiting uses MongoDB counters
# (see lib/rateLimit.ts and the RateLimitEntry model). No env vars required.
```

---

## 5. Database Schema — Complete Prisma Definition

**File:** `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}

// ── REGISTRY ────────────────────────────────────────────────

model RegistryItem {
  id           String    @id @default(auto()) @map("_id") @db.ObjectId
  name         String
  description  String
  imageUrl     String?
  category     String?                          // e.g. "Home", "Experience", "Fund"
  totalPriceSLL Float                           // Price in Sierra Leonean Leone
  totalPriceUSD Float                           // Price in USD
  divisions    Int                              // Number of slots (e.g. 4)
  pricePerSlotSLL Float                         // totalPriceSLL / divisions (computed and stored)
  pricePerSlotUSD Float                         // totalPriceUSD / divisions (computed and stored)
  isActive     Boolean   @default(true)
  sortOrder    Int       @default(0)
  pledges      Pledge[]
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  @@map("registry_items")
}

model Pledge {
  id            String       @id @default(auto()) @map("_id") @db.ObjectId
  item          RegistryItem @relation(fields: [itemId], references: [id])
  itemId        String       @db.ObjectId
  guestName     String
  guestEmail    String
  guestPhone    String?
  slots         Int          @default(1)        // Number of divisions this guest is covering
  amountSLL     Float                           // slots × pricePerSlotSLL
  amountUSD     Float                           // slots × pricePerSlotUSD
  currency      String       @default("SLL")    // "SLL" | "USD" — which currency they pay in
  status        PledgeStatus @default(PENDING)
  paymentRef    String?                         // Monime transaction reference
  paymentMethod String?                         // "monime" | "manual"
  manualNote    String?                         // If manual: bank ref or mobile money ref entered by guest
  notes         String?                         // Optional message from guest
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt

  @@map("pledges")
}

enum PledgeStatus {
  PENDING    // Pledge recorded, payment not yet confirmed
  PAID       // Confirmed by Monime webhook or manually by admin
  CANCELLED  // Guest cancelled or timed out
}

// ── GUEST PHOTO WALL (cookie identity — no SMS/OTP) ──────────
// QR → /guest-photos → anonymous httpOnly cookie (uploaderId = GuestSession.id).
// Upload cap + hearts keyed to that cookie, not IP (venue WiFi shares IPs).
// Invitee table kept for optional future use; not required for the wall.

model Invitee {
  id          String    @id @default(auto()) @map("_id") @db.ObjectId
  phone       String    @unique                // Normalized E.164: +23276...
  name        String?                          // Optional display name
  tableNumber String?
  isVerified  Boolean   @default(false)
  createdAt   DateTime  @default(now())

  @@map("invitees")
}

// One row per browser cookie. Created on first visit to /guest-photos.
model GuestSession {
  id          String   @id @default(cuid()) @map("_id") // Also the cookie / JWT subject
  tableNumber String? // From ?table= on first visit (optional)
  displayName String? // Optional name guest typed when uploading
  photoCount  Int      @default(0) // Cap: 5 uploads per cookie
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  @@map("guest_sessions")
}

model GuestPhoto {
  id             String   @id @default(auto()) @map("_id") @db.ObjectId
  storagePath    String                          // GCS path — used for deletion
  imageUrl       String                          // Public GCS URL
  mediaType      String   @default("image")      // "image" | "video"
  thumbnailUrl   String?                         // Videos: client poster JPEG
  thumbnailPath  String?                         // GCS path for poster (for deletion)
  caption        String?
  uploaderId     String                          // GuestSession.id from cookie — never an IP
  displayName    String?                         // Optional label shown as "from …"
  tableNumber    String?
  heartCount     Int      @default(0)
  heartedBy      String[]                        // GuestSession ids (one heart per cookie per photo)
  isVisible      Boolean  @default(true)
  uploadedAt     DateTime @default(now())

  @@index([uploaderId])
  @@index([isVisible, uploadedAt])
  @@index([isVisible, heartCount])
  @@map("guest_photos")
}

// ── ASHOBI ────────────────────────────────────────────────────

model AshobiCode {
  id          String    @id @default(auto()) @map("_id") @db.ObjectId
  code        String    @unique                 // e.g. "ASHOBI-KS-072"
  guestName   String?                          // For admin tracking: who has this code
  guestPhone  String?                          // Optional
  isActive    Boolean   @default(true)
  usedAt      DateTime?                        // First time used
  lastUsedAt  DateTime?                        // Most recent use (codes are reusable per session)
  createdAt   DateTime  @default(now())

  @@map("ashobi_codes")
}

// Note: AshobiContent (photos/videos for Henna Night and Dance) is stored in GCS
// and managed through the admin panel. There is no separate DB model for content;
// GCS object prefixes are used: "ashobi/henna/" and "ashobi/dance/".
// The admin panel lists and manages these objects via the GCS API (lib/storage.ts).

// ── RATE LIMITING (MongoDB-backed, no external service) ──────

model RateLimitEntry {
  id          String   @id @default(auto()) @map("_id") @db.ObjectId
  key         String   @unique                 // e.g. "otp-request:+23276123456"
  count       Int      @default(1)
  windowStart DateTime @default(now())         // Window resets when now - windowStart > window size

  @@map("rate_limit_entries")
}

// ── RSVP (DB persistence — confirmed required) ───────────────
// POST /api/rsvp writes the Rsvp record AND creates an AdminNotification
// (type "rsvp"). Resend email is OPTIONAL — sent only if RESEND_API_KEY is
// configured; the internal notification is the primary channel.
// The RSVPSection.tsx form is updated to include an optional phone field.

model Rsvp {
  id         String   @id @default(auto()) @map("_id") @db.ObjectId
  firstName  String
  lastName   String
  email      String
  phone      String?  // Optional — shown to admin, not publicly exposed
  attending  String   // "yes" | "no"
  guestCount Int?
  mealPref   String?  // "chicken" | "fish" | "vegetarian" | "vegan" | "no_preference"
  dietary    String?
  message    String?
  createdAt  DateTime @default(now())

  @@map("rsvps")
}

// ── INTERNAL NOTIFICATIONS (admin inbox — primary channel) ───
// Every notable guest action creates a notification, viewable at /admin/messages.
// Types: "rsvp" (new RSVP), "pledge" (new/paid pledge), "photo" (guest upload),
// "system" (anything else). relatedId points at the source document.
// Unread count is shown as a badge in the admin sidebar; the dashboard
// analytics aggregate over Rsvp/Pledge/GuestPhoto collections directly.

model AdminNotification {
  id        String   @id @default(auto()) @map("_id") @db.ObjectId
  type      String   // "rsvp" | "pledge" | "photo" | "system"
  title     String   // e.g. "New RSVP — Aminata Kamara (attending, 2 guests)"
  body      String?  // Longer detail, e.g. the guest's message
  relatedId String?  // ObjectId (as string) of the source Rsvp/Pledge/GuestPhoto
  isRead    Boolean  @default(false)
  createdAt DateTime @default(now())

  @@index([isRead, createdAt])
  @@map("admin_notifications")
}
```

---

## 6. Complete Folder Structure

Everything marked `[NEW]` does not yet exist.

```
kisheku-invite/
│
├── prisma/
│   └── schema.prisma                    [NEW] — Full schema above
│
├── public/
│   └── images/
│       └── wedding_photos/              [EXISTS] — Couple photos
│
├── .env.local                           [EXISTS — expand with new vars]
├── .env.example                         [EXISTS — expand]
├── next.config.ts                       [EXISTS — unchanged]
├── PLAN.md                              [NEW — this file]
├── STRUCTURE.md                         [EXISTS — update after each phase]
│
└── src/
    │
    ├── app/
    │   ├── layout.tsx                   [EXISTS — unchanged]
    │   ├── page.tsx                     [EXISTS — add RegistrySection, GuestPhotoTeaser]
    │   ├── globals.css                  [EXISTS — add admin/photo/ashobi CSS additions]
    │   │
    │   ├── guest-photos/
    │   │   ├── page.tsx                 [DONE] — Photo wall shell
    │   │   └── GuestPhotosClient.tsx    [DONE] — Session + upload + wall (cookie, no OTP)
    │   │
    │   ├── ashobi/
    │   │   └── page.tsx                 [DONE] — Gate or gallery (cookie)
    │   │
    │   ├── admin/
    │   │   ├── layout.tsx               [NEW] — Admin layout with auth check + sidebar
    │   │   ├── login/
    │   │   │   └── page.tsx             [NEW] — Admin login form
    │   │   ├── page.tsx                 [NEW] — Admin dashboard (analytics)
    │   │   ├── messages/
    │   │   │   └── page.tsx             [NEW] — Notification inbox (AdminNotification)
    │   │   ├── registry/
    │   │   │   └── page.tsx             [NEW] — Manage items + view pledges
    │   │   ├── rsvp/
    │   │   │   └── page.tsx             [NEW] — View RSVP list (read-only + CSV export)
    │   │   ├── photos/
    │   │   │   └── page.tsx             [DONE] — Moderate guest photos
    │   │   ├── qr/
    │   │   │   └── page.tsx             [DONE] — Printable table QR codes (not under ashobi)
    │   │   ├── ashobi/
    │   │   │   └── page.tsx             [DONE] — Ashobi codes
    │   │   └── logout/
    │   │       └── route.ts             [DONE]
    │   │
    │   └── api/
    │       ├── rsvp/
    │       │   └── route.ts             [EXISTS — unchanged]
    │       │
    │       ├── registry/
    │       │   ├── route.ts             [NEW] GET: all items with pledge counts
    │       │   ├── pledge/
    │       │   │   └── route.ts         [NEW] POST: create/update a pledge
    │       │   └── payment/
    │       │       ├── initiate/
    │       │       │   └── route.ts     [NEW] POST: initiate Monime payment
    │       │       ├── verify/
    │       │       │   └── route.ts     [NEW] GET: verify payment after redirect
    │       │       └── webhook/
    │       │           └── route.ts     [NEW] POST: Monime webhook → mark pledge PAID
    │       │
    │       ├── guest/
    │       │   ├── session/
    │       │   │   └── route.ts         [DONE] POST: ensure anonymous cookie session
    │       │   ├── upload/
    │       │   │   └── route.ts         [DONE] POST: upload photo/video (session-gated)
    │       │   └── photos/
    │       │       ├── route.ts         [DONE] GET: paginated photo wall
    │       │       └── [id]/
    │       │           └── heart/
    │       │               └── route.ts [DONE] POST: toggle heart (session-gated)
    │       │
    │       ├── ashobi/
    │       │   └── verify/
    │       │       └── route.ts         [NEW] POST: verify ashobi code → set cookie
    │       │
    │       └── admin/
    │           ├── login/
    │           │   └── route.ts         [NEW] POST: validate credentials → set admin cookie
    │           ├── registry/
    │           │   ├── route.ts         [NEW] GET all / POST create item
    │           │   └── [id]/
    │           │       └── route.ts     [NEW] PATCH update / DELETE item
    │           ├── pledges/
    │           │   └── [id]/
    │           │       └── route.ts     [NEW] PATCH: update pledge status (confirm manual)
    │           ├── invitees/
    │           │   ├── route.ts         [NEW] GET all / POST add / POST bulk-import
    │           │   └── [id]/
    │           │       └── route.ts     [NEW] DELETE invitee
    │           ├── notifications/
    │           │   ├── route.ts         [NEW] GET: list (filter/paginate) / POST: mark all read
    │           │   └── [id]/
    │           │       └── route.ts     [NEW] PATCH: mark single notification read
    │           ├── photos/
    │           │   └── [id]/
    │           │       └── route.ts     [NEW] PATCH: toggle visibility / DELETE photo
    │           └── ashobi/
    │               ├── codes/
    │               │   ├── route.ts     [NEW] GET all / POST generate codes
    │               │   └── [id]/
    │               │       └── route.ts [NEW] PATCH: toggle active / DELETE
    │               └── content/
    │                   └── route.ts     [NEW] GET/POST/DELETE GCS Ashobi objects
    │
    ├── components/
    │   ├── Navigation.tsx               [EXISTS — add /guest-photos link during event]
    │   ├── Footer.tsx                   [EXISTS — unchanged]
    │   │
    │   ├── sections/
    │   │   ├── HeroSection.tsx          [EXISTS — unchanged]
    │   │   ├── OurJourneySection.tsx    [EXISTS — unchanged]
    │   │   ├── CelebrationDetailsSection.tsx [EXISTS — unchanged]
    │   │   ├── GallerySection.tsx       [EXISTS — unchanged]
    │   │   ├── RSVPSection.tsx          [EXISTS — unchanged]
    │   │   ├── WishlistSection.tsx      [EXISTS — REPLACED by RegistrySection]
    │   │   ├── RegistrySection.tsx      [NEW] — Replaces WishlistSection
    │   │   └── GuestPhotoTeaser.tsx     [NEW] — CTA for photo wall on main page
    │   │
    │   ├── registry/
    │   │   ├── RegistryItemCard.tsx     [NEW] — Item card with progress ring + contribute button
    │   │   ├── PledgeModal.tsx          [NEW] — Slot selector → guest info → payment choice
    │   │   ├── PaymentStatusScreen.tsx  [NEW] — Success / pending / error after payment
    │   │   ├── ProgressRing.tsx         [NEW] — SVG ring showing slots claimed / total
    │   │   └── ManualPaymentForm.tsx    [NEW] — Alternative to Monime: enter transfer reference
    │   │
    │   ├── photos/
    │   │   └── (inlined in GuestPhotosClient.tsx — no separate OTP components)
    │   │
    │   ├── ashobi/
    │   │   ├── AshobiGate.tsx           [DONE]
    │   │   └── AshobiGallery.tsx        [DONE] — placeholders until Phase 6
    │   │
    │   ├── admin/
    │   │   ├── AdminSidebar.tsx         [NEW] — Navigation sidebar
    │   │   ├── StatCard.tsx             [NEW] — Dashboard count card
    │   │   ├── RegistryItemForm.tsx     [NEW] — Add/edit registry item form
    │   │   ├── PledgeTable.tsx          [NEW] — Pledges list with confirm/cancel actions
    │   │   ├── InviteeTable.tsx         [NEW] — Invitee list with add/delete
    │   │   ├── PhotoModerationGrid.tsx  [NEW] — Admin photo view with hide/delete
    │   │   ├── AshobiCodeTable.tsx      [NEW] — Code list with generate/deactivate
    │   │   ├── QRCodeCard.tsx           [NEW] — Printable QR code per table
    │   │   └── AshobiUploadForm.tsx     [NEW] — Upload photos/videos to Ashobi sections
    │   │
    │   └── ui/
    │       ├── GlassCard.tsx            [EXISTS]
    │       ├── GlassButton.tsx          [EXISTS]
    │       ├── CountdownTimer.tsx       [EXISTS]
    │       └── FloatingPetals.tsx       [EXISTS]
    │
    ├── lib/
    │   ├── constants.ts                 [EXISTS — add registry seed data reference]
    │   ├── utils.ts                     [EXISTS — add phone normalization helper]
    │   ├── db.ts                        [NEW] — Prisma client singleton
    │   ├── session.ts                   [DONE] — JWT: guest 7d (no phone), ashobi 72h, admin 24h
    │   ├── guest.ts                     [DONE] — GUEST_UPLOAD_CAP + cookie max-age
    │   ├── guards.ts                    [DONE] — getGuestSession / requireAdmin
    │   ├── sms.ts                       [EXISTS — unused by photo wall; optional future OTP]
    │   ├── otp.ts                       [EXISTS — unused by photo wall; optional future OTP]
    │   ├── payment.ts                   [DONE]
    │   ├── storage.ts                   [DONE]
    │   └── rateLimit.ts                 [DONE]
    │
    └── proxy.ts                         [DONE] — Admin route protection (Next 16; not middleware.ts)
```

---

## 7. New Dependencies

Install in this order (do not install all at once — verify compatibility after each group):

```bash
# Database
# ⚠️ IMPORTANT: MongoDB is NOT supported in Prisma v7 (planned for a future release).
# Pin to Prisma v6, which fully supports MongoDB and auto-loads .env for the CLI.
# DATABASE_URL must live in .env (not only .env.local) — the Prisma v6 CLI reads .env;
# Next.js reads both, so there is no duplication problem.
npm install prisma@^6 @prisma/client@^6

# Session auth
npm install jose bcryptjs
npm install --save-dev @types/bcryptjs

# SMS — D7 Networks via native fetch in lib/sms.ts:
#   POST https://api.d7networks.com/messages/v1/send
#   Headers: Authorization: Bearer ${D7_API_TOKEN}, Content-Type: application/json
#   Body: { messages: [{ channel: "sms", originator, recipients: [E.164], content, msg_type: "text" }] }

# Payments
# Monime does not have an official Node SDK — use native fetch in lib/payment.ts
# No package needed

# File uploads (Google Cloud Storage)
npm install @google-cloud/storage

# Rate limiting — no package needed (MongoDB-backed, uses Prisma)

# QR codes (admin only)
npm install react-qr-code
npm install --save-dev @types/qrcode
```

---

## 8. Feature Specifications

---

### 8A. Gift Registry

#### Overview
Replaces the static WishlistSection with a fully interactive registry. Guests can see gift items with pricing in SLL and USD, see how many payment slots have been claimed, and contribute one or more slots via Monime (mobile money / card) or manual transfer.

#### Data Model
See `RegistryItem` and `Pledge` in schema above. Key points:
- `divisions`: how many equal parts the item is split into (e.g. 4 slots × SLL 500,000 = SLL 2,000,000 total)
- Both `totalPriceSLL` / `totalPriceUSD` stored; `pricePerSlot` derived and stored too
- A slot is "claimed" when a `Pledge` exists with `status: PAID` for that item
- `slotsAvailable = item.divisions - sum(PAID pledges' slots for that item)`

#### Registry Section (main page)
- Replaces `WishlistSection` in `page.tsx`
- Fetches items from `/api/registry` (Next.js `fetch` with `revalidate: 60`)
- Displays each item as a `RegistryItemCard`
- No login required to view

#### RegistryItemCard
- Glass card with image (GCS public URL), name, category badge
- `ProgressRing`: SVG circle showing `paidSlots / totalDivisions`
- Price shown in both SLL and USD (e.g. "SLL 500,000 per slot · ~$25 USD")
- "Slots remaining: 3 of 4"
- "Contribute" button — disabled if fully claimed
- Click → opens `PledgeModal`

#### PledgeModal (glass modal, portal-rendered)
**Step 1 — Choose slots:**
- Slot count picker (1 to available slots)
- Shows total amount in guest's chosen currency (SLL or USD toggle)

**Step 2 — Your details:**
- Name, email, phone (required), optional note

**Step 3 — Payment method:**
- Option A: "Pay with Monime" (mobile money or card via Monime hosted page)
- Option B: "Manual Transfer" (enter mobile money / bank reference later)

**Step 4 — Processing / Confirmation:**
- On "Pay with Monime": POST `/api/registry/pledge` → POST `/api/registry/payment/initiate` → redirect to Monime payment URL
- After Monime payment page: redirect back to site with `?txRef=xxx`
- Frontend calls GET `/api/registry/payment/verify?txRef=xxx`
- Shows `PaymentStatusScreen` (success / pending / error)
- On "Manual Transfer": POST `/api/registry/pledge` with `paymentMethod: "manual"` → PENDING status → show bank/mobile money details to transfer to → submit reference number

#### Monime Integration (`lib/payment.ts`)

> **Account status (confirmed):** A Monime account exists. KYC has not yet been completed.
>
> **What this means for implementation:**
> - Use **Checkout Sessions** (`POST /v1/checkout-sessions`) — Monime's hosted checkout (official Next.js guide).
> - Env: `MONIME_ACCESS_TOKEN`, `MONIME_SPACE_ID`, `MONIME_API_URL`, optional `MONIME_WEBHOOK_SECRET`.
> - Headers on every request: `Authorization: Bearer …`, `Monime-Space-Id`, plus `Idempotency-Key` on create.
> - **Currency (API):** Checkout line items currently use **`SLE`** in **minor units** (1 SLE = 100). Registry UI may still label leone amounts as SLL for guests; we send SLE minor units to Monime. USD pledges stay display/manual until Monime documents USD.
> - **Card processing** requires KYC. At launch: mobile money on the hosted page; cards appear after KYC without our code changes.
> - **Manual transfer** remains a full fallback.
>
> **Webhook:** Create in Monime Dashboard → Developers → Webhooks after you have a public URL (Vercel domain or ngrok). Events: `checkout_session.completed` / `expired` / `cancelled`. Store the HS256 secret as `MONIME_WEBHOOK_SECRET`. Verify `Monime-Signature` on the raw body.
>
> **Domain:** Buying/attaching a domain on Vercel is the planned deploy path (`STRUCTURE.md`). Set `NEXT_PUBLIC_APP_URL` to that URL for Monime redirects + QR codes.

```typescript
// Create Checkout Session (official Monime Next.js guide)
POST ${MONIME_API_URL}/checkout-sessions
Headers: {
  Authorization: `Bearer ${MONIME_ACCESS_TOKEN}`,
  "Monime-Space-Id": MONIME_SPACE_ID,
  "Idempotency-Key": "<uuid>",
  "Content-Type": "application/json",
}
Body: {
  name: "Registry: …",
  reference: pledge.id,
  successUrl: `${APP_URL}/?txRef=${pledge.id}#registry`,
  cancelUrl: `${APP_URL}/?pledgeCancelled=${pledge.id}#registry`,
  metadata: { pledgeId: pledge.id },
  lineItems: [{
    type: "custom",
    name: item.name,
    price: { currency: "SLE", value: Math.round(amountLeone * 100) },
    quantity: 1,
  }],
}
Response: { result: { id, redirectUrl, status, … } }

// Verify session
GET ${MONIME_API_URL}/checkout-sessions/{sessionId}
Headers: { Authorization, "Monime-Space-Id" }

// Webhook
POST /api/registry/payment/webhook
Headers: { "Monime-Signature": "…" }  // HS256 with MONIME_WEBHOOK_SECRET
// On checkout_session.completed → pledge status PAID
```

#### `/api/registry/route.ts` — GET
```
Response: {
  items: Array<{
    id, name, description, imageUrl, category,
    totalPriceSLL, totalPriceUSD,
    pricePerSlotSLL, pricePerSlotUSD,
    divisions,
    paidSlots: number,       // sum of PAID pledges' slots
    pendingSlots: number,    // sum of PENDING pledges' slots
    availableSlots: number,  // divisions - paidSlots
    isActive
  }>
}
```

#### `/api/registry/pledge/route.ts` — POST
```
Request: {
  itemId, guestName, guestEmail, guestPhone,
  slots, currency ("SLL" | "USD"),
  paymentMethod ("monime" | "manual"),
  manualNote?: string, notes?: string
}
Validation:
  - item exists and is active
  - slots <= availableSlots (check atomically)
  - email is valid, phone is present
Response: { pledgeId, pledge }
```

#### `/api/registry/payment/initiate/route.ts` — POST
```
Request: { pledgeId }
- Fetch pledge from DB, ensure it's PENDING
- Call Monime API to create payment session
- Store Monime reference in pledge.paymentRef
Response: { payment_url }
```

#### `/api/registry/payment/verify/route.ts` — GET
```
Query: { txRef: pledgeId }
- Fetch pledge from DB
- If already PAID: return { status: "paid" }
- Else: call Monime verify API
- If confirmed: update pledge status to PAID
Response: { status: "paid" | "pending" | "failed", pledge }
```

#### `/api/registry/payment/webhook/route.ts` — POST
```
- Verify Monime webhook signature (HMAC-SHA256 of raw body)
- Parse event
- If event === "payment.successful":
  - Find pledge by metadata.pledgeId
  - Update status to PAID
  - Create AdminNotification (type "pledge") for the admin inbox
  - Optionally email the guest a receipt via Resend (only if RESEND_API_KEY is configured)
- Always return 200 immediately
```

---

### 8B. Guest Photo Wall

> **Decision (Aug 2026):** No D7/SMS/OTP for the photo wall. Guests get an anonymous
> **httpOnly cookie** (`guest_session`) on first visit. Cap = **5 uploads per cookie**.
> Hearts are keyed to `GuestSession.id` (not IP — venue WiFi shares IPs).
> D7/`sms.ts`/`otp.ts` remain in the repo for an optional future path; invitee admin UI stays deferred.

#### Overview
Standalone page (`/guest-photos`) — mobile-first. Guests scan a table QR or open the nav link, then upload immediately (no phone step). Anyone with the link can view the wall.

#### Access Rules
- **Viewing:** Public (no auth)
- **Uploading / hearting:** Requires `guest_session` cookie (issued by `POST /api/guest/session`)
- **Identity:** Cookie UUID = `GuestSession.id` = `uploaderId` / heart key
- **Cap:** `GUEST_UPLOAD_CAP` (5) uploads per cookie; clearing cookies resets the cap (acceptable for a one-night event)
- **Invitee list / OTP:** Not used for this feature

#### QR Code
- Printable QR codes at `/admin/qr` (`react-qr-code`)
- URL: `{APP_URL}/guest-photos?table=4` (table optional; stored on first session create)
- Also linked from main nav + `GuestPhotoTeaser` on the invite page

#### `/guest-photos` — Page Layout
```
On mount → POST /api/guest/session { table? }  → ensure cookie
→ Show upload panel (if remaining > 0) + photo wall
```
UI lives in `GuestPhotosClient.tsx` (upload, sort, hearts, lightbox, load-more).

#### Photo Upload
- JPEG, PNG, WebP, HEIC; MP4/MOV/WebM videos (max 50MB server-side)
- Optional caption + display name (“from …”)
- Videos: optional client poster JPEG as `thumbnail` form field
- `POST /api/guest/upload` multipart → GCS `guests/[table|general]/` + `GuestPhoto` row + admin notification
- Cap enforced via `GuestSession.photoCount`

#### Photo Wall Display
- Sort: Most Recent | Most Loved
- Cursor pagination (20 at a time)
- Heart toggle (one per cookie per photo)
- Label: display name, “Table N”, or “A guest” — never phone/IP

#### `POST /api/guest/session`
```
Request: { table?: string }  // from ?table=
- Valid cookie → return { uploaderId, photoCount, remaining, tableNumber, uploadCap }
- Else create GuestSession, sign JWT (7d), set httpOnly guest_session cookie
```

#### `POST /api/guest/upload`
```
Auth: guest_session → GuestSession.id
- photoCount < 5; multipart file (+ optional thumbnail, caption, displayName)
- GCS upload; create GuestPhoto { uploaderId, … }; increment photoCount
Response: { photo, remaining, photoCount }
```

#### `GET /api/guest/photos`
```
Query: sort=recent|loved, cursor?, limit≤50
- isVisible=true; cursor pagination
- heartedByMe when cookie present (do not expose full heartedBy array to clients beyond that)
Response: { photos, nextCursor, uploaderId }
```

#### `POST /api/guest/photos/[id]/heart`
```
Auth: guest_session
- Toggle session id in heartedBy; adjust heartCount
Response: { heartCount, hearted }
```

#### Admin
- `/admin/photos` — list / hide / delete (GCS cleanup)
- `/admin/qr` — print table QRs

---

### 8C. Ashobi Page

#### Overview
A private page for Ashobi (traditional costume) participants. Covers two events: **Henna Night** and the **Dance**. Guests access it via a unique personal code distributed by the couple (via WhatsApp, printed invite insert, etc.). Content = photos and short videos from both activities, managed via the admin panel.

#### Page: `/ashobi` — Code Entry (Public)
- Elegant glass card centered on the page
- Matches the main site's sunset/glassmorphism design
- Input: code entry field (e.g. "ASHOBI-KS-072")
- Submit → POST `/api/ashobi/verify`
- On success: redirect to `/ashobi/content` with session cookie set
- On failure: show error message

#### Page: `/ashobi/content` — Content (Cookie-gated)
Server component reads `ashobi_session` cookie. If absent or invalid → redirect to `/ashobi`.

**Layout:**
- Background: same sunset gradient as main site
- Navigation: minimal glass bar with just the site name
- Two tab sections or scroll sections:

**Section 1: Henna Night**
- Title + small description (editable via admin)
- Masonry media grid of all photos/videos uploaded to GCS prefix `ashobi/henna/`
- Click → lightbox

**Section 2: The Dance**
- Same structure
- Media from GCS prefix `ashobi/dance/`

Note: Content is fetched from GCS at runtime (list objects by prefix via lib/storage.ts). No DB model needed for individual pieces of content — just the GCS prefix structure. For videos, admin upload includes a poster thumbnail (same client-side frame-capture approach as the guest photo wall).

#### `/api/ashobi/verify/route.ts` — POST
```
Request: { code: string }
Rate limit: 10 attempts per IP per hour (MongoDB counter)
Steps:
  1. Sanitize code (trim, uppercase)
  2. Find AshobiCode by code where isActive=true
  3. If not found: return 401 "Invalid code"
  4. Update usedAt (first use) and lastUsedAt
  5. Generate JWT (jose): { sub: codeId, code, iat, exp: 72h }
     (72h so guests can return the day after)
  6. Set httpOnly cookie "ashobi_session"
Response: { success: true }
```

#### Ashobi Code Generation (Admin)
- Admin can generate N codes at once (e.g. "Generate 30 codes")
- Code format: `ASHOBI-KS-{random 3-digit number}` or fully random alphanumeric
- Can assign a guest name to each code for tracking
- Can deactivate any code individually
- All codes exported as CSV (code + guest name) for distribution

---

### 8D. Admin Panel

#### Overview
A completely hidden section of the site. No links to it exist anywhere publicly. Access via `/admin`. Protected by email + password (stored in env vars, hashed).

#### Authentication
- POST `/api/admin/login`: compare email against `ADMIN_EMAIL`, compare password against `ADMIN_PASSWORD_HASH` using `bcryptjs.compare`
- On success: issue 24h JWT, set httpOnly `admin_session` cookie
- `src/middleware.ts` intercepts all `/admin/*` paths:
  - If no valid `admin_session` cookie → redirect to `/admin/login`
  - Except `/admin/login` and `/api/admin/login` themselves

#### Admin Layout
- Minimal dark glass design (darker than main site, more "tool-like")
- Left sidebar navigation (collapses to top bar on mobile)
- Top bar: site name + logout button

#### Admin Pages

**`/admin` — Dashboard (Analytics)**
- RSVP analytics: total RSVPs, attending vs declining, total expected guests (sum of guestCount), meal preference breakdown
- Registry analytics: total pledged amount (SLL + USD), PAID vs PENDING counts, per-item progress
- Photo wall: total uploads, total hearts
- Ashobi: active codes, codes used
- Unread messages badge + quick action buttons to each section

**`/admin/messages` — Notification Inbox**
- List of `AdminNotification` records, newest first, unread highlighted
- Each row: type icon (rsvp/pledge/photo/system), title, body preview, time ago
- Click → mark as read; "Mark all read" button
- Filter pills: All | RSVPs | Pledges | Photos
- Unread count shown as a badge on the sidebar "Messages" item (polled every 60s)

**`/admin/rsvp` — RSVP List**
- Read-only table: name, email, phone, attending, guests, meal, dietary, message, submitted at
- "Export CSV" button (client-side CSV generation from fetched data)
- Filter: All / Attending / Declining

**`/admin/registry` — Registry Management**
- List of items with pledge progress
- "Add Item" button → `RegistryItemForm` modal:
  - Name, description, category
  - Image upload (to GCS prefix: `registry/`)
  - Total price in SLL, total price in USD
  - Number of divisions
  - Auto-calculate `pricePerSlot` and display
  - Sort order number
- Each item row: edit / deactivate / delete (soft delete)
- Pledges sub-table per item:
  - Columns: guest name, email, phone, slots, amount, status, payment method, date
  - Action: "Confirm Payment" button (for manual pledges) → sets status to PAID + creates AdminNotification; optionally emails the guest via Resend if configured
  - "Cancel Pledge" button

**`/admin/invitees` — Invitee List**
- Add single invitee: phone + name + table number
- Bulk import: paste list of phone numbers (one per line) → validate E.164 format → add all
- Table: phone (masked), name, table, isVerified, added date
- Delete individual invitee
- Current `INVITEE_CHECK_MODE` displayed as a badge

**`/admin/photos` — Photo Moderation**
- Grid of all guest photos (similar to photo wall but with moderation controls)
- Each card: photo/video, uploader (table number), hearts, upload time
- Actions: "Hide" (sets isVisible=false, disappears from guest wall) / "Delete" (removes from GCS + DB)

**`/admin/ashobi` — Ashobi Management**

Sub-section 1: Codes
- Table of all Ashobi codes: code, guest name, active, used, last used
- "Generate Codes" button: number input → generates N codes → shows them
- "Export CSV" button
- Toggle active/inactive per code

Sub-section 2: Content Upload
- Two panels: "Henna Night" and "The Dance"
- Upload photos/videos to respective GCS prefixes
- Shows existing uploaded content in a grid
- Can delete individual pieces of content

**`/admin/ashobi/qr` — Table QR Codes**
- Number input: "How many tables?" (default 10)
- Generates one `QRCodeCard` per table number
- Each card shows the QR code pointing to `/guest-photos?table=N`
- "Print All" button (triggers `window.print()` with print-optimized layout)

---

## 9. API Reference — Every Route

### Quick Reference Table

| Method | Route | Auth | Description |
|---|---|---|---|
| GET | `/api/registry` | None | List all active items with pledge progress |
| POST | `/api/registry/pledge` | None | Create a new pledge |
| POST | `/api/registry/payment/initiate` | None | Start Monime payment for a pledge |
| GET | `/api/registry/payment/verify` | None | Verify payment status after redirect |
| POST | `/api/registry/payment/webhook` | Monime sig | Handle Monime payment confirmation |
| POST | `/api/guest/session` | None | Ensure anonymous guest_session cookie |
| POST | `/api/guest/upload` | guest_session | Upload photo/video |
| GET | `/api/guest/photos` | None | Get paginated photo wall |
| POST | `/api/guest/photos/[id]/heart` | guest_session | Toggle heart on a photo |
| GET | `/api/admin/photos` | admin_session | List all guest photos |
| PATCH | `/api/admin/photos/[id]` | admin_session | Toggle photo visibility |
| DELETE | `/api/admin/photos/[id]` | admin_session | Delete photo (+ GCS) |
| POST | `/api/ashobi/verify` | None | Verify ashobi code → set ashobi_session cookie |
| POST | `/api/admin/login` | None | Admin login → set admin_session cookie |
| GET | `/api/admin/logout` | admin_session | Clear admin cookie |
| GET | `/api/admin/registry` | admin_session | Get all items (including inactive) |
| POST | `/api/admin/registry` | admin_session | Create new registry item |
| PATCH | `/api/admin/registry/[id]` | admin_session | Update item |
| DELETE | `/api/admin/registry/[id]` | admin_session | Delete item |
| PATCH | `/api/admin/pledges/[id]` | admin_session | Update pledge status |
| GET | `/api/admin/invitees` | admin_session | List all invitees |
| POST | `/api/admin/invitees` | admin_session | Add invitee(s) |
| DELETE | `/api/admin/invitees/[id]` | admin_session | Remove invitee |
| GET | `/api/admin/notifications` | admin_session | List notifications (filter, paginate, unread count) |
| POST | `/api/admin/notifications` | admin_session | Mark all notifications read |
| PATCH | `/api/admin/notifications/[id]` | admin_session | Mark one notification read |
| GET | `/api/admin/ashobi/codes` | admin_session | List all Ashobi codes |
| POST | `/api/admin/ashobi/codes` | admin_session | Generate N codes |
| PATCH | `/api/admin/ashobi/codes/[id]` | admin_session | Toggle code active |
| DELETE | `/api/admin/ashobi/codes/[id]` | admin_session | Delete code |
| GET | `/api/admin/ashobi/content` | admin_session | List GCS content for Ashobi |
| POST | `/api/rsvp` | None | Submit RSVP (existing) |

---

## 10. Component Map — Every New Component

### `src/lib/db.ts`
Prisma client singleton. Prevents multiple connections in dev hot-reload.
```typescript
// Pattern:
const globalForPrisma = global as unknown as { prisma: PrismaClient };
export const db = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
```

### `src/lib/session.ts`
```typescript
signGuestSession(payload): Promise<string>          // Returns JWT string
verifyGuestSession(token): Promise<GuestPayload>    // Throws if invalid
signAshobiSession(payload): Promise<string>
verifyAshobiSession(token): Promise<AshobiPayload>
signAdminSession(payload): Promise<string>
verifyAdminSession(token): Promise<AdminPayload>
```

### `src/lib/sms.ts`
```typescript
sendOTP(phone: string, otp: string): Promise<void>
// Uses D7 Networks: POST https://api.d7networks.com/messages/v1/send
// Auth: Bearer D7_API_TOKEN · originator: D7_ORIGINATOR
```

### `src/lib/otp.ts`
```typescript
generateOTP(): string                 // 6-digit random number
hashOTP(otp: string): Promise<string> // bcryptjs hash (rounds: 10)
verifyOTP(input: string, hash: string): Promise<boolean>
```

### `src/lib/payment.ts`
```typescript
initiateMonimePayment(params): Promise<{ payment_url: string, reference: string }>
verifyMonimePayment(reference: string): Promise<{ status: string }>
verifyMonimeWebhook(rawBody: string, signature: string): boolean
```

### `src/lib/storage.ts`
```typescript
uploadToGCS(file: Buffer, path: string, contentType: string): Promise<{ storagePath: string; publicUrl: string }>
deleteFromGCS(storagePath: string): Promise<void>
listGCSPrefix(prefix: string): Promise<Array<{ storagePath: string; publicUrl: string; contentType: string }>>
// Public URL format: https://storage.googleapis.com/${GCS_BUCKET_NAME}/${storagePath}
```

### `src/lib/otp.ts` → normalize phone
```typescript
normalizePhone(input: string, defaultCountryCode?: string): string
// e.g. "076123456" → "+23276123456"
// e.g. "+23276123456" → "+23276123456" (unchanged)
// e.g. "0044..." → "+44..." (if UK)
```

### `src/lib/rateLimit.ts`

MongoDB-backed fixed-window rate limiter using the `RateLimitEntry` model — no external service.
Pattern: `checkRateLimit(key, maxCount, windowMs)` reads/increments the counter for `key`;
if `now - windowStart > windowMs`, the window resets. Returns `{ allowed: boolean, remaining: number }`.
Expired entries are lazily overwritten on next use (no cleanup job needed at this scale).

```typescript
checkRateLimit(key: string, max: number, windowMs: number): Promise<{ allowed: boolean; remaining: number }>

// Pre-configured limiters (thin wrappers around checkRateLimit):
otpRequestLimiter    // key: `otp-req:${phone}`     — 3 per phone per 10 min
otpVerifyLimiter     // key: `otp-verify:${phone}`  — 5 per phone per 10 min
uploadLimiter        // key: `upload:${sessionId}`  — 5 per session per 8 hours
ashobiVerifyLimiter  // key: `ashobi:${ip}`         — 10 per IP per 1 hour
adminLoginLimiter    // key: `admin-login:${ip}`    — 5 per IP per 15 min
```

### `src/middleware.ts`
```typescript
// Matches: /admin/:path*
// Reads admin_session cookie → verifyAdminSession
// If invalid: NextResponse.redirect(/admin/login)
// Also matches: /ashobi/content
// Reads ashobi_session cookie → verifyAshobiSession
// If invalid: NextResponse.redirect(/ashobi)
```

---

## 11. Implementation Phases

Implement in this exact order. Complete each phase, verify it builds and type-checks, before starting the next.

### Phase 1 — Database Foundation ✅ COMPLETED (Jul 30, 2026)

> Status notes:
> - Prisma **v6** installed (pinned — MongoDB unsupported in v7)
> - Full schema written in `prisma/schema.prisma` (all models incl. `Rsvp` + `RateLimitEntry`)
> - `prisma generate` + `prisma validate` + `tsc` + `next build` all pass
> - `src/lib/db.ts` singleton created
> - `.env` created with `DATABASE_URL` placeholder; `.env.local` + `.env.example` expanded with all variables (GCS, Monime, Africa's Talking, sessions, admin)
> - ⏳ **`npx prisma db push` NOT yet run** — waiting on real MongoDB Atlas connection string. Run it as the first step of Phase 2.
1. Install `prisma` and `@prisma/client`
2. Run `npx prisma init` → sets up `prisma/schema.prisma` and `DATABASE_URL` in `.env`
3. Write the complete schema (from Section 5 above)
4. Add `DATABASE_URL` to `.env.local` (MongoDB Atlas connection string)
5. Run `npx prisma generate`
6. Run `npx prisma db push`
7. Create `src/lib/db.ts` (Prisma singleton)
8. Verify TypeScript builds: `npx tsc --noEmit`

### Phase 2 — Shared Libraries ✅ COMPLETED (Jul 30, 2026)

> Status notes:
> - `npx prisma db push` ran against live MongoDB Atlas — all 9 collections + indexes created (incl. new `admin_notifications`)
> - SMS + Monime implemented via native `fetch` (no SDKs); Monime endpoint shapes flagged for confirmation against official docs before Phase 4 testing
> - `normalizePhone` lives in `src/lib/utils.ts` (not otp.ts)
> - **Bonus (pulled forward from Phase 3):** `POST /api/rsvp` rewritten — saves `Rsvp` to DB + creates `AdminNotification`; Resend email now optional. `RSVPSection.tsx` gained an optional phone field. Smoke-tested end-to-end against Atlas (record + notification verified, then cleaned up).

1. ~~Install~~ `jose bcryptjs @types/bcryptjs @google-cloud/storage` installed (SMS + Monime use native fetch — no SDK)
2. ~~Write~~ `src/lib/otp.ts` (generate, hash, verify, hashPhone) ✅
3. ~~Write~~ `src/lib/session.ts` (sign/verify for guest, ashobi, admin) ✅
4. ~~Write~~ `src/lib/sms.ts` (D7 Networks OTP sender via REST — replaced Africa's Talking Aug 2026) ✅
5. ~~Write~~ `src/lib/storage.ts` (GCS upload/delete/list; prefers `GCS_SERVICE_ACCOUNT_JSON`) ✅
6. ~~Write~~ `src/lib/payment.ts` (Monime Checkout Sessions — ACCESS_TOKEN + SPACE_ID; updated Aug 2026 to match docs) ✅
7. ~~Write~~ `src/lib/rateLimit.ts` (all limiters, Mongo-backed) ✅
8. ~~Add~~ all env vars present in `.env.local` and `.env.example` ✅
9. ~~Verify~~ TypeScript + production build pass ✅

### Phase 3 — Admin Panel ✅ MOSTLY COMPLETED (Jul 31, 2026)

> Status notes:
> - **Done & smoke-tested live:** proxy guard (`src/proxy.ts` — Next 16 renamed `middleware.ts` to `proxy.ts`), admin login/logout (bcrypt + rate-limited), dashboard analytics, `/admin/messages` inbox, RSVP viewer, registry CRUD (image-URL based for now), ashobi codes CRUD, plus public `/api/registry`, `/api/ashobi/verify`, `/ashobi` page (gate + placeholder gallery), and `RegistrySection` replacing `WishlistSection` on the homepage.
> - **Placeholder content seeded:** 6 registry items (picsum images) + demo code `ASHOBI-DEMO`.
> - **Deferred / cancelled:** invitee admin (cancelled — cookie photo wall needs no OTP allowlist), CSV export on RSVP viewer, Ashobi admin upload form (Phase 6). QR page ✅ Phase 5. GCS registry upload ✅ Phase 4.
> - **Gotcha discovered:** `ADMIN_PASSWORD_HASH` in `.env.local` must have every `$` escaped as `\$` — Next.js env expansion silently corrupts bcrypt hashes otherwise (documented in `.env.example`).

Build admin first so you can manage data while building user-facing features.
1. ~~Write~~ `src/proxy.ts` (admin session guard; ashobi is guarded at page level) ✅
2. ~~Write~~ `POST /api/admin/login` + `POST /api/admin/logout` ✅
3. ~~Create~~ `src/app/admin/login/page.tsx` + `(panel)/layout.tsx` (route group keeps login sidebar-free) ✅
4. ~~Create~~ admin dashboard with live analytics (RSVP/registry/photos/ashobi/unread) ✅
5. ~~Write~~ `AdminSidebar.tsx` (with unread-messages badge, 60s poll) ✅
6. ~~Build~~ registry admin API: GET/POST + PATCH/DELETE ✅
7. Registry form uses image URLs for now — GCS upload lands in Phase 4
8. ~~Build~~ `/admin/registry/page.tsx` (portal modal form, per project rules) ✅
9. Build RSVP viewer: read from DB... 

   **Note (updated — implemented in Phase 2):** `POST /api/rsvp` now writes the `Rsvp` record to MongoDB **and** creates an `AdminNotification` (type "rsvp") — the internal admin inbox is the primary notification channel. Resend email is optional: sent only when `RESEND_API_KEY` is configured, silently skipped otherwise. The Phase 3 admin work builds the viewer UI on top of this data.
   
   Add the following `Rsvp` model to `prisma/schema.prisma` (in Phase 1, alongside the other models):
   ```prisma
   model Rsvp {
     id         String   @id @default(auto()) @map("_id") @db.ObjectId
     firstName  String
     lastName   String
     email      String
     phone      String?  // Guest's phone number — added for admin contact + cross-reference with Invitee list
     attending  String   // "yes" | "no"
     guestCount Int?
     mealPref   String?  // "chicken" | "fish" | "vegetarian" | "vegan" | "no_preference"
     dietary    String?
     message    String?
     createdAt  DateTime @default(now())
     @@map("rsvps")
   }
   ```
   
   **RSVP form change required:** The existing `RSVPSection.tsx` form does not currently include a phone number field. When Phase 3 is implemented:
   - Add an optional `phone` field to the `RSVPSection.tsx` form (between email and attending fields)
   - Label: "Phone Number (optional, for updates)"
   - Add `phone: z.string().optional()` to the Zod schema in both `RSVPSection.tsx` and `src/app/api/rsvp/route.ts`
   - The API route saves it to the `Rsvp` document

   **Admin RSVP viewer columns:** First Name, Last Name, Email, Phone, Attending, Guests, Meal, Dietary, Message, Submitted At — with CSV export and filter by attending status.
10. Build invitee admin — **cancelled** (cookie photo wall; no OTP allowlist)
11. Build `/admin/invitees` — **cancelled**
12. ~~Build~~ Ashobi codes admin: generate/list/toggle/delete routes ✅
13. ~~Build~~ `/admin/ashobi/page.tsx` (codes list + generate + copy/toggle/delete) ✅ — upload form comes in Phase 6
14. ~~Build~~ `/admin/qr` printable table QRs (`react-qr-code`) ✅ (Phase 5 — cookie photo wall; invitee admin cancelled)
15. ~~Verify~~ everything builds ✅ (tsc + production build + live curl smoke tests)

### Phase 4 — Gift Registry (payment flow) ✅ COMPLETED (Aug 3, 2026)

> Status notes:
> - Pledge API + Monime Checkout initiate/verify/webhook wired to official docs (`MONIME_ACCESS_TOKEN` + `SPACE_ID`).
> - `PledgeModal` (portal): shares → details → Monime (SLE/leone) or manual transfer.
> - Contribute button enabled on `RegistrySection`; return `?txRef=` verifies payment.
> - Admin: pending pledges confirm/cancel on `/admin/registry`; GCS upload via `POST /api/admin/upload`.
> - Webhook secret still optional until domain/ngrok — signature skipped with a warning when unset.
> - Update `SITE_CONFIG.manualPayment` with real Orange Money / Afrimoney numbers before go-live.

1. ~~Write~~ remaining registry API routes (pledge, initiate, verify, webhook) ✅
2. Progress bar already in place (ProgressRing skipped)
3. ~~Build~~ item cards ✅
4. ~~Build~~ `PledgeModal.tsx` + enable Contribute ✅
5. ~~Build~~ manual transfer path (inside PledgeModal) ✅
6. ~~Build~~ return-status banner on RegistrySection ✅
7. ~~Build~~ `RegistrySection.tsx` ✅
8. ~~Update~~ `src/app/page.tsx` ✅
9. ~~Seed~~ placeholder items ✅
9b. ~~Add~~ GCS image upload to admin registry form ✅
10. Live Monime checkout — test in browser with a small amount when ready
11. Webhook — after Vercel domain or ngrok + `MONIME_WEBHOOK_SECRET`

### Phase 5 — Guest Photo Wall ✅ (cookie identity — no SMS/OTP)

> Identity = anonymous httpOnly `guest_session` cookie (`GuestSession.id`). Cap 5 uploads/device.
> D7 OTP path cancelled for this event; libs kept for optional future use.
> Invitee admin UI cancelled (invitees unused without OTP). QR at `/admin/qr`.

1. ~~Schema~~ `GuestSession` / `GuestPhoto` cookie model + `db push` ✅
2. ~~`POST /api/guest/session`~~ ensure cookie ✅
3. ~~`POST /api/guest/upload`~~ GCS + DB ✅
4. ~~`GET /api/guest/photos`~~ cursor pagination + sort ✅
5. ~~`POST /api/guest/photos/[id]/heart`~~ toggle by session id ✅
6. ~~`/guest-photos`~~ + `GuestPhotosClient.tsx` ✅
7. ~~`GuestPhotoTeaser`~~ + nav Photos link ✅
8. ~~`/admin/photos`~~ moderate hide/delete ✅
9. ~~`/admin/qr`~~ printable table QRs (`react-qr-code`) ✅
10. ~~Build~~ `tsc` + `npm run build` ✅
11. Manual smoke at event: QR → upload → wall → heart → admin moderate (needs GCS configured)
12. ~~Admin~~ global upload cap (`SiteSettings`) + session quota reset on `/admin/photos` ✅
13. Per-file size capped at **20MB** ✅

### Phase 6 — Ashobi Page (real media) ✅ COMPLETED (Aug 3, 2026)

> Gate + codes were already done. This phase wired GCS media end-to-end.

1. ~~Write~~ `POST /api/ashobi/verify` ✅
2. ~~Build~~ code entry (`AshobiGate.tsx`) ✅
3. ~~Create~~ `src/app/ashobi/page.tsx` ✅
4. ~~Write~~ `GET /api/ashobi/content` (session-guarded; GCS `ashobi/henna/` + `ashobi/dance/`) ✅
5. ~~Build~~ admin Ashobi upload (`AshobiUploadForm` + `/api/admin/ashobi-content`) ✅
6. ~~Switch~~ `AshobiGallery` to GCS with placeholder fallback ✅
7. ~~Test~~ code flow with `ASHOBI-DEMO` ✅ — retest after deploy
8. Upload real Henna Night / Dance content via `/admin/ashobi` (ops — after events / when ready)

### Phase 7 — Polish & Verification ✅ COMPLETED (Aug 3, 2026)

1. ~~Update~~ `STRUCTURE.md` ✅
2. ~~Photos nav/teaser~~ gated by `NEXT_PUBLIC_SHOW_GUEST_PHOTOS` (`true` / `false` / `auto`) ✅
3. ~~Mobile~~ spacing/typography pass on ashobi + guest-photos ✅
4. ~~Performance~~ client image compression before guest upload; Next/Image `sizes` on ashobi ✅
5. ~~Error states~~ network errors on ashobi admin + gate + gallery ✅
6. ~~Accessibility~~ heart `aria-pressed`, lightbox dialog + Escape, file input labels, ashobi tabs ✅
7. ~~Security~~ (verified existing): proxy admin pages, session guards on APIs, Monime webhook sig when secret set, upload type/size server-side, no phones on photo wall ✅
8. ~~Final~~ `npm run build` ✅

---

## 12. Design System Notes

All new components must follow the existing glassmorphism design language established in Phase 0.

### Glass Style Reference
```typescript
const glassCard: React.CSSProperties = {
  background: "rgba(255,255,255,0.07)",
  backdropFilter: "blur(20px) saturate(140%)",
  WebkitBackdropFilter: "blur(20px) saturate(140%)",
  border: "1px solid rgba(255,255,255,0.13)",
  boxShadow: "0 12px 36px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.18)",
};
```

### Colors
- Primary text: `#fde68a` (cream/lemon)
- Muted text: `rgba(253,230,138,0.6)`
- Gold accent: `#f59e0b` / `rgba(245,158,11,...)`
- Error text: `#fca5a5` (soft red)
- Background base: `#1a0533` (deep purple)

### Typography
- Script (couple names, section titles): `var(--font-great-vibes), cursive`
- Serif (headings, card titles): `var(--font-cormorant), serif`
- Sans (body, labels, captions): `var(--font-lato), sans-serif`

### Admin Panel Design Exception
The admin panel uses a **darker, more utilitarian variant** of the design system:
- Background: `#0f0120` (darker than main site)
- Glass panels: `rgba(255,255,255,0.05)` (more subtle)
- Uses the same fonts but smaller sizes, no decorative flourishes
- Tables and forms take priority over decorative elements
- Still uses the same border and backdrop-filter pattern

### Standalone Pages (`/guest-photos`, `/ashobi`)
These pages use the same fixed sunset background from the main site (achieved by having the same `app-bg` div present — they share the root `layout.tsx`).

### Modals
All modals must:
- Use `createPortal(content, document.body)` — always render to document.body
- Use `AnimatePresence` + `motion.div` for enter/exit
- Trap focus when open
- Close on `Escape` key
- Have a backdrop with `onClick` to dismiss
- Be accessible (role="dialog", aria-modal, aria-labelledby)

### Forms
- All inputs use `.form-input` class (defined in `globals.css`)
- Labels use `.form-label` class
- Errors use `.form-error` class
- Submit buttons use `GlassButton` with `type="submit"`

---

*End of plan. Update this document after completing each phase.*
