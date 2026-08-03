# Project Structure — Sheku & Kish Anniversary Invite

> See `PLAN.md`. **Phases 0–7 complete.** Deploy next: attach domain on Vercel, set `NEXT_PUBLIC_APP_URL`, optional `MONIME_WEBHOOK_SECRET`.
> Guest photo wall: anonymous httpOnly cookie; admin-editable upload cap; **20MB**/file.
> Ashobi: code-gated; real media from GCS (`ashobi/henna/`, `ashobi/dance/`) with thematic placeholders until uploaded.

## Stack
- **Framework:** Next.js 16 (App Router) · `src/proxy.ts` (admin auth)
- **Styling:** Tailwind CSS v4 + glassmorphism (`globals.css`)
- **Fonts:** Great Vibes · Cormorant Garamond · Lato
- **Database:** MongoDB Atlas + Prisma v6
- **Storage:** GCS (`GCS_SERVICE_ACCOUNT_JSON` + `GCS_BUCKET_NAME`)
- **Payments:** Monime Checkout Sessions
- **Guest photos:** cookie JWT 7d · cap via `SiteSettings`
- **Ashobi:** code → 72h cookie · GCS list via `/api/ashobi/content`
- **Deploy:** Vercel

---

## Directory Structure (key paths)

```
kisheku-invite/
├── prisma/schema.prisma          # + SiteSettings singleton
├── PLAN.md / STRUCTURE.md
├── .env.example                  # includes NEXT_PUBLIC_SHOW_GUEST_PHOTOS
└── src/
    ├── proxy.ts
    ├── app/
    │   ├── page.tsx              # Invite + GuestPhotoTeaser (feature-flagged)
    │   ├── guest-photos/         # Cookie session + wall + compress-on-upload
    │   ├── ashobi/               # Gate or gallery
    │   ├── admin/(panel)/
    │   │   ├── photos/           # Moderate + upload cap + session reset
    │   │   ├── qr/               # Table QR print
    │   │   ├── ashobi/           # Codes + AshobiUploadForm (GCS)
    │   │   └── …
    │   └── api/
    │       ├── guest/            # session, upload, photos, heart
    │       ├── ashobi/
    │       │   ├── verify/
    │       │   └── content/      # GET — session-gated GCS list
    │       └── admin/
    │           ├── settings/     # guestUploadCap
    │           ├── sessions/     # list + resetQuota
    │           ├── ashobi-content/ # list/delete GCS ashobi media
    │           ├── upload/       # registry + ashobi folders (+ caption/poster)
    │           └── …
    ├── components/
    │   ├── admin/AshobiUploadForm.tsx
    │   ├── ashobi/AshobiGate.tsx, AshobiGallery.tsx
    │   └── sections/GuestPhotoTeaser.tsx
    └── lib/
        ├── guest.ts, features.ts, compressImage.ts
        ├── storage.ts            # upload + list + meta (caption/poster)
        └── session.ts, guards.ts, payment.ts, …
```

---

## Feature flags

| Env | Meaning |
|---|---|
| `NEXT_PUBLIC_SHOW_GUEST_PHOTOS=true` | Always show Photos nav + teaser (default) |
| `=false` | Hide from public invite |
| `=auto` | Show from 7 days before `SITE_CONFIG.event.date` |

---

## When you buy the domain (go-live)

> Ask the agent: “walk me through domain / deploy” — use this checklist.

1. **Vercel** → Project → **Domains** → attach the purchased domain (and `www` if wanted).
2. Set **`NEXT_PUBLIC_APP_URL=https://your-domain`** (no trailing slash) in Vercel env + local `.env.local`.
3. Paste all secrets from `.env.example` into Vercel (GCS JSON, Monime, `*_SESSION_SECRET`, `ADMIN_PASSWORD_HASH`, `DATABASE_URL`, etc.). Never commit `.env` / `.env.local`.
4. **Monime webhook** (optional until payments go live): URL `{APP_URL}/api/registry/payment/webhook` + `MONIME_WEBHOOK_SECRET`.
5. Redeploy after env changes.
6. Smoke on phone: `/`, `/guest-photos` upload, `/admin` (login), `/ashobi` with a code.
7. Admin → **Table QR** print; **Ashobi** upload real media + share codes.
8. Near event week (optional): `NEXT_PUBLIC_SHOW_GUEST_PHOTOS=auto` (nav shows from 7 days before event).

## Running locally

```bash
cd kisheku-invite && npm install && npm run dev
```
