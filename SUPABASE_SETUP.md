# Turn on account sync (about 5 minutes, free)

Account sync lets you log in with an email and password on any phone or computer and see the same progress. It uses Supabase, a free service.

## 1. Create a project
1. Go to https://supabase.com and sign up (GitHub sign-in works).
2. Click **New project**. Name it `vertical-pro`, choose any database password (save it somewhere), pick the region closest to you, and create it. Wait about a minute while it sets up.

## 2. Create the table
1. In the left menu, open **SQL Editor**, then **New query**.
2. Paste all of this and click **Run**:

```sql
create table public.vp_state (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null,
  updated bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.vp_state enable row level security;
create policy "read own progress" on public.vp_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own progress" on public.vp_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "update own progress" on public.vp_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
```

The policies mean each person can only read and change their own progress.

## 3. Set up sign-in
1. Open **Authentication → URL Configuration**.
2. Set **Site URL** to `https://tylerwaring47-eng.github.io/vertical-pro/`, and add the same address under **Redirect URLs**.
3. Optional, for the easiest sign-up: open **Authentication → Sign In / Providers → Email** and turn off **Confirm email**. People can then use the app right after creating an account. If you leave it on, they tap a link in an email first.

## 4. Send the two values
Open **Project Settings → API Keys** (or **Data API**) and copy:
- the **Project URL**, which looks like `https://abcdefgh.supabase.co`
- the **publishable key** (`sb_publishable_…`) or the **anon public** key

Both are safe to share and publish, because the table policies protect the data. Paste them into `js/config.js`, or send them to Claude to do it.
