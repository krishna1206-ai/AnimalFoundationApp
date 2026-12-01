-- Posts: articles written in the admin app, shown in the client app.
-- Run once in Supabase → SQL Editor → New query → Run. (Needs schema.sql first, for public.is_admin().)

create table if not exists public.posts (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (char_length(title) between 1 and 200),
  cover_url     text check (cover_url is null or cover_url ~ '^https://'),
  content_html  text not null default '' check (char_length(content_html) <= 200000),
  category      text check (category is null or category ~ '^/[a-z0-9_/-]*/$'),
  published     boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.posts enable row level security;

-- Everyone can read PUBLISHED posts; admins also see drafts
drop policy if exists "read published posts" on public.posts;
create policy "read published posts" on public.posts
  for select to anon, authenticated using (published or public.is_admin());

drop policy if exists "admins insert posts" on public.posts;
create policy "admins insert posts" on public.posts
  for insert to authenticated with check (public.is_admin());

drop policy if exists "admins update posts" on public.posts;
create policy "admins update posts" on public.posts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admins delete posts" on public.posts;
create policy "admins delete posts" on public.posts
  for delete to authenticated using (public.is_admin());

grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- Image storage for covers and pictures inside posts (public to view, admins upload)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "admins upload post images" on storage.objects;
create policy "admins upload post images" on storage.objects
  for insert to authenticated with check (bucket_id = 'post-images' and public.is_admin());

drop policy if exists "admins update post images" on storage.objects;
create policy "admins update post images" on storage.objects
  for update to authenticated using (bucket_id = 'post-images' and public.is_admin());

drop policy if exists "admins delete post images" on storage.objects;
create policy "admins delete post images" on storage.objects
  for delete to authenticated using (bucket_id = 'post-images' and public.is_admin());
