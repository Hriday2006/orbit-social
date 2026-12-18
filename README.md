# Orbit

Orbit is a Next.js social app prototype. It runs in a local demo mode without Supabase; demo data is temporary and is not saved across refreshes.

## Run locally

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

## Connect Supabase

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from the project API settings. Do not use a service-role key in the browser or commit credentials.
3. Apply `supabase/migrations/20261211000000_social_schema.sql` in the Supabase SQL Editor.
4. In Supabase Auth URL configuration, set the site URL to your app origin and add `http://localhost:3000/auth/callback` to the allowed redirect URLs.
5. Restart the Next.js dev server.

Supabase mode uses Auth, Postgres row-level security, private reel storage, and Realtime. Email confirmation and password reset require email delivery to be enabled in Supabase Auth. The SQL migration has not been applied to any project by this repository.

## Checks

```powershell
npm run lint
npm run typecheck
npm run build
```
