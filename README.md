# Campus Lost & Found (CampusFind)

Lost & found site for campus: students browse items and submit ownership claims; the
office admin manages items and reviews claims from the Admin Dashboard.

- Frontend: Vite + React + Tailwind, deployed on Vercel
- Backend: Supabase (Postgres, Auth, Storage)
- Live: https://neu-campus-lost-and-found.vercel.app

## Admin

Only `20234702@std.neu.edu.tr` gets the Admin Dashboard. This is enforced in the database
(`public.is_admin()` in `supabase/schema.sql`, used by every write policy), not just the UI.
To change the admin, update that function and `VITE_ADMIN_EMAIL`.

## Setup

1. Create a Supabase project and run `supabase/schema.sql` in its SQL editor
   (creates tables, security policies, the `item-images` bucket and 39 seed items).
2. In Supabase → Authentication → URL Configuration, set **Site URL** to the Vercel URL.
3. Copy `.env.example` to `.env.local` and fill in the project URL and anon key.
4. `npm install && npm run dev`

On Vercel, set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_ADMIN_EMAIL`.
