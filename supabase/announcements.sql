-- Announcements: written by the admin, shown at the top of the client app's Home screen.
-- Run this once in Supabase → SQL Editor → New query → Run.
-- (Requires schema.sql to have been run first, for public.is_admin().)

create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 1 and 120),
  message     text not null default '' check (char_length(message) <= 1000),
  link_url    text check (link_url is null or link_url ~ '^https?://'),
  link_label  text check (char_length(link_label) <= 40),
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table public.announcements enable row level security;

-- Everyone (client app) can read ACTIVE announcements only
drop policy if exists "public reads active announcements" on public.announcements;
create policy "public reads active announcements" on public.announcements
  for select to anon, authenticated using (active or public.is_admin());

-- Only admins can create, edit and delete
drop policy if exists "admins insert announcements" on public.announcements;
create policy "admins insert announcements" on public.announcements
  for insert to authenticated with check (public.is_admin());

drop policy if exists "admins update announcements" on public.announcements;
create policy "admins update announcements" on public.announcements
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete announcements" on public.announcements;
create policy "admins delete announcements" on public.announcements
  for delete to authenticated using (public.is_admin());

grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;
grant execute on function public.is_admin() to anon;
