# Project Structure — Sheku & Kish Anniversary Invite

> See `PLAN.md`. **Phases 0–7 complete** + registry Monime-only/soft goals + invite ticketing.
> Deploy: attach domain on Vercel, set `NEXT_PUBLIC_APP_URL`, optional `MONIME_WEBHOOK_SECRET`.
> Guest photo wall: anonymous httpOnly cookie; admin-editable upload cap; **20MB**/file.
> Ashobi: code-gated; GCS `ashobi/henna/`, `ashobi/dance/`.
> **Ticketing:** compose-at-send `/admin/invites` → `/invite/<token>` RSVP + QR → `/admin/check-in`. Post-RSVP countdown → `/`; leave-before-RSVP confirm. No public `#rsvp` / `/admin/rsvp`.
> **Registry:** Monime only (soft goals); pledge needs email **or** phone; PAID only on `checkout_session.completed` webhook (+ return-URL verify). Thank-you emails off unless `SEND_REGISTRY_THANK_YOU=true`. Sync: Admin → “Reset to official 3 gifts”.

## Stack
- **Framework:** Next.js 16 (App Router) · `src/proxy.ts` (admin auth)
- **Styling:** Tailwind CSS v4 + glassmorphism (`globals.css`)
- **Fonts:** Great Vibes · Cormorant Garamond · Lato
- **Database:** MongoDB Atlas + Prisma v6
- **Storage:** GCS (`GCS_SERVICE_ACCOUNT_JSON` + `GCS_BUCKET_NAME`)
- **Payments:** Monime Checkout only (Orange/Afrimoney on Monime; card later after KYC)
- **Ticketing:** `InviteParty` private links + WhatsApp compose + door check-in + seating
- **Guest photos:** cookie JWT 7d · cap via `SiteSettings`
- **Ashobi:** code → 72h cookie · GCS list via `/api/ashobi/content`
- **Deploy:** Vercel

---

## Directory Structure (key paths)

```
kisheku-invite/
├── prisma/schema.prisma          # + InviteParty + SiteSettings
├── scripts/upsert-registry-targets.mjs
├── PLAN.md / STRUCTURE.md
├── .env.example
└── src/
    ├── proxy.ts
    ├── app/
    │   ├── page.tsx              # Public invite (no open RSVP; deadline on #details)
    │   ├── invite/[token]/       # Private RSVP + ticket QR
    │   ├── guest-photos/
    │   ├── ashobi/
    │   ├── admin/(panel)/
    │   │   ├── invites/          # Compose + WhatsApp + seating chart (+ replies)
    │   │   ├── check-in/         # Door scanner / paste URL
    │   │   ├── registry/         # Soft-goal items + pending Monime pledges
    │   │   ├── qr/               # Table photo-wall QRs (not entry tickets)
    │   │   └── …                 # no /admin/rsvp
    │   └── api/
    │       ├── invite/[token]/   # GET/PATCH guest ticket RSVP
    │       ├── rsvp/             # POST 410 (retired open form)
    │       ├── registry/         # public list + pledge (Monime) + payment/*
    │       ├── guest/
    │       ├── ashobi/
    │       └── admin/
    │           ├── invites/      # CRUD + lookup + check-in
    │           └── …
    ├── components/
    │   ├── registry/PledgeModal.tsx  # Monime only
    │   └── …
    └── lib/
        ├── invite.ts             # token, wa.me, public shape
        ├── payment.ts, guest.ts, session.ts, …
```

---

## Feature flags

| Env | Meaning |
|---|---|
| `NEXT_PUBLIC_SHOW_GUEST_PHOTOS=true` | Always show Photos nav + teaser (default) |
| `=false` | Hide from public invite |
| `=auto` | Show from 7 days before `SITE_CONFIG.event.date` |
| `SEND_REGISTRY_THANK_YOU=true` | Send Resend thank-you + couple alert on first PAID (default off) |

---

## When you buy the domain (go-live)

> Ask the agent: “walk me through domain / deploy” — use this checklist.

1. **Vercel** → Project → **Domains** → attach the purchased domain (and `www` if wanted).
2. Set **`NEXT_PUBLIC_APP_URL=https://www.shekish.com`** (no trailing slash) in Vercel env + local `.env.local` (prefer www if apex 308s).
3. Paste all secrets from `.env.example` into Vercel (GCS JSON, Monime, `*_SESSION_SECRET`, `ADMIN_PASSWORD_HASH`, optional `USHER_*`, `DATABASE_URL`, etc.). Never commit `.env` / `.env.local`.
4. **Monime webhook:** URL `https://www.shekish.com/api/registry/payment/webhook` + `MONIME_WEBHOOK_SECRET` (HS256; must not redirect).
5. Redeploy after env changes.
6. Smoke on phone: `/`, `/guest-photos` upload, `/admin` (login), `/ashobi` with a code.
7. Admin → **Table QR** print; **Ashobi** upload real media + share codes.
8. Near event week (optional): `NEXT_PUBLIC_SHOW_GUEST_PHOTOS=auto` (nav shows from 7 days before event).

## Running locally

```bash
cd kisheku-invite && npm install && npm run dev
```
