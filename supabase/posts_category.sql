-- Adds a category to posts, so each post appears inside an Explore category
-- (e.g. Mammals, Dogs, Animal Abuse) in the client app.
-- Run once in Supabase → SQL Editor → New query → Run (after posts.sql).

alter table public.posts add column if not exists category text
  check (category is null or category ~ '^/[a-z0-9_/-]*/$');

create index if not exists posts_category_published_idx
  on public.posts (category, created_at desc) where published;
