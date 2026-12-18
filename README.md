# SCAM DOJO

A retro 8-bit cyber-fraud awareness browser game built with React, TypeScript, Tailwind CSS, Framer Motion, Howler.js, and Supabase. Players start with ₹50,000 and 3 trust lives, facing realistic Indian cyber-scams in Hinglish-flavoured phone chats with instant Sensei feedback.

## Features

- **5 Branching Scenarios (6–7 turns each, 3 choices/turn)**:
  1. Fake Bank KYC Call (`SBI KYC Freeze Alert`)
  2. Digital Arrest Extortion (`Digital Arrest: Fake CBI`)
  3. Fake WFH Job & Telegram Task Scam (`WFH Job & Task Trap`)
  4. Advance-Fee Lottery (`₹25 Lakh KBC Jackpot`)
  5. UPI Collect Request & QR / AnyDesk / `*401*` Trick (`UPI Collect & QR Trap`)
- **8-Bit Pixel UI & Audio**: Custom stair-step `<PixelBox>` borders, CRT scanline toggle, 32×32 inline pixel SVG sprites, typewriter chat blips via Howler.js, screen shake, floating deltas, and pixel confetti.
- **Keyboard & Mobile Accessibility**: Full `1` / `2` / `3` + `Enter` keyboard controls, 48px+ touch targets down to `360px` width, `aria-live` chat log, and Reduced Motion toggle.
- **Supabase Cloud Mode + Local Arcade Fallback**: Connects to Supabase Auth (anonymous sign-in + email upgrade), PostgreSQL RPCs, RLS, and Realtime Leaderboard when configured; automatically runs an identical local arcade engine when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not yet set.

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Supabase
1. Create a project at [supabase.com](https://supabase.com).
2. Enable **Anonymous Sign-Ins** under **Authentication → Providers → Anonymous Sign-Ins** (and Email provider if using "Save your progress").
3. Run the SQL files in order inside the **Supabase SQL Editor** (or via Supabase CLI `supabase db push`):
   - `supabase/migrations/001_schema_and_rls.sql`
   - `supabase/migrations/002_rpcs_and_views.sql`
   - `supabase/seed.sql`
   - `supabase/verify.sql` (optional check to confirm RLS, seeded counts, and anti-cheat privileges)
4. Copy `.env.example` to `.env.local` and set your project credentials:
```bash
VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"
```

### 3. Run Locally
```bash
npm run dev
```

### 4. Deploy to Vercel or Netlify
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting environment variables.
- Build command: `npm run build`
- Output directory: `dist`

## Anti-Cheat Architecture (Viva Summary)

1. **Hidden Answer Columns**: `public.choices` has `REVOKE ALL` for clients and zero client `SELECT` RLS policies; clients can only read `id, turn_id, text` from the `public_choices` view, so `is_trap`, `money_delta`, and `feedback` are never exposed before answering.
2. **Server-Authoritative RPCs**: `start_session` and `submit_choice` run as `SECURITY DEFINER` functions that verify `auth.uid()`, lock the active `game_sessions` row (`FOR UPDATE`), validate that the submitted `choice_id` belongs to `current_turn_id`, and compute all wallet, life, pressure, and XP deltas server-side.
3. **Rate Limiting & Replay Protection**: `submit_choice` logs every move in `session_choices` and rejects calls faster than `400ms` per session, while `game_sessions` and `session_choices` revoke direct client `INSERT`/`UPDATE`/`DELETE`.
4. **Tamper-Proof XP & Unlocking**: Clients are restricted to updating only `profiles.nickname` via column-level `GRANT UPDATE (nickname)`, while `start_session` enforces sequential cartridge unlocks directly on the server.
5. **Privacy-Preserving Reporting**: `scam_reports` allows authenticated inserts and owner-only selects via RLS, while the community feed reads through `get_community_scam_reports()` which strips `user_id` and masks phone numbers and UPI IDs.
