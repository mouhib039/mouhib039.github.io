-- ZAD community backend 1.6 (Supabase free tier) — Auth + strict RLS.
-- Mourad: run this whole file once in Supabase > SQL Editor > Run.
-- Safe to re-run (idempotent migration from the 1.4 device_id schema).
-- NEVER put the service_role key or the database password in the app.
-- Only Project URL + anon public key go in community-config.js; the anon key
-- is public by design and every rule below is enforced by RLS, not by secrecy.
create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists public.zad_profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'مستخدم زاد' check(char_length(display_name) between 1 and 60),
  avatar_kind text not null default '' check(avatar_kind in ('','man','woman')),
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now());

create table if not exists public.zad_posts(
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  author text not null check(char_length(author) between 1 and 60),
  title text check(title is null or char_length(title) <= 120),
  body text not null check(char_length(body) between 1 and 2000),
  status text not null default 'visible' check(status in ('visible','hidden')),
  device_id text, -- legacy 1.4 column, never trusted for ownership
  created_at timestamptz not null default now());
-- 1.6: avatar is chosen by the user, never assumed (allow empty)
alter table public.zad_profiles alter column avatar_kind set default '';
do $$ begin
  alter table public.zad_profiles drop constraint if exists zad_profiles_avatar_kind_check;
  alter table public.zad_profiles add constraint zad_profiles_avatar_kind_check
    check(avatar_kind in ('','man','woman'));
exception when others then null; end $$;
alter table public.zad_posts add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.zad_posts add column if not exists title text;
alter table public.zad_posts add column if not exists status text not null default 'visible';
alter table public.zad_posts add column if not exists device_id text;
alter table public.zad_posts add column if not exists image_url text check(image_url is null or char_length(image_url)<=600);

create table if not exists public.zad_comments(
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.zad_posts(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  author text not null check(char_length(author) between 1 and 60),
  body text not null check(char_length(body) between 1 and 1000),
  status text not null default 'visible' check(status in ('visible','hidden')),
  device_id text,
  created_at timestamptz not null default now());
alter table public.zad_comments add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.zad_comments add column if not exists status text not null default 'visible';
alter table public.zad_comments add column if not exists device_id text;

create table if not exists public.zad_reactions(
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.zad_posts(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  device_id text,
  kind text not null check(kind in ('heart','dua')),
  created_at timestamptz not null default now());
alter table public.zad_reactions add column if not exists id uuid default gen_random_uuid();
alter table public.zad_reactions add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.zad_reactions add column if not exists created_at timestamptz not null default now();
update public.zad_reactions set id=gen_random_uuid() where id is null;
-- replace the legacy (post_id,device_id,kind) PK, keep legacy counts readable
do $$ declare c text; begin
  select conname into c from pg_constraint
   where conrelid='public.zad_reactions'::regclass and contype='p';
  if c is not null and not exists(
    select 1 from pg_constraint where conrelid='public.zad_reactions'::regclass
     and contype='p' and conname='zad_reactions_pkey_id') then
    execute 'alter table public.zad_reactions drop constraint '||quote_ident(c);
  end if;
  if not exists(select 1 from pg_constraint
     where conrelid='public.zad_reactions'::regclass and contype='p') then
    alter table public.zad_reactions add constraint zad_reactions_pkey_id primary key(id);
  end if;
end $$;
create unique index if not exists zad_reactions_one_per_user
  on public.zad_reactions(post_id,user_id,kind) where user_id is not null;

create table if not exists public.zad_reports(
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid references public.zad_posts(id) on delete cascade,
  comment_id uuid references public.zad_comments(id) on delete cascade,
  reason text not null check(char_length(reason) between 1 and 500),
  status text not null default 'open' check(status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now(),
  check((post_id is null) <> (comment_id is null)));

create index if not exists zad_posts_created_idx on public.zad_posts(created_at desc);
create index if not exists zad_comments_post_idx on public.zad_comments(post_id,created_at);
create index if not exists zad_reports_status_idx on public.zad_reports(status,created_at desc);

-- ---------- helpers / triggers ----------
create or replace function public.zad_is_admin() returns boolean
language sql stable security definer set search_path=public as $$
  select coalesce((select is_admin from public.zad_profiles where id=auth.uid()),false)
$$;

create or replace function public.zad_handle_new_user() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  insert into public.zad_profiles(id,display_name)
  values(new.id, coalesce(nullif(left(new.raw_user_meta_data->>'display_name',60),''),
                          split_part(new.email,'@',1), 'مستخدم زاد'))
  on conflict(id) do nothing;
  return new;
end $$;
drop trigger if exists zad_on_auth_user_created on auth.users;
create trigger zad_on_auth_user_created after insert on auth.users
  for each row execute function public.zad_handle_new_user();
-- backfill profiles for accounts created before this migration
insert into public.zad_profiles(id,display_name)
select id, coalesce(nullif(left(raw_user_meta_data->>'display_name',60),''),
                    split_part(email,'@',1),'مستخدم زاد') from auth.users
on conflict(id) do nothing;

-- non-admins may not change ownership or moderation status
create or replace function public.zad_guard_moderation() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if not public.zad_is_admin() then
    new.user_id := old.user_id;
    new.status  := old.status;
    new.created_at := old.created_at;
  end if;
  return new;
end $$;
drop trigger if exists zad_posts_guard on public.zad_posts;
create trigger zad_posts_guard before update on public.zad_posts
  for each row execute function public.zad_guard_moderation();
drop trigger if exists zad_comments_guard on public.zad_comments;
create trigger zad_comments_guard before update on public.zad_comments
  for each row execute function public.zad_guard_moderation();

-- simple anti-spam caps (per account)
create or replace function public.zad_rate_limit() returns trigger
language plpgsql security definer set search_path=public as $$
declare n int;
begin
  if tg_table_name='zad_posts' then
    select count(*) into n from public.zad_posts
     where user_id=new.user_id and created_at>now()-interval '1 hour';
    if n>=20 then raise exception 'rate limit: too many posts, try later'; end if;
  elsif tg_table_name='zad_comments' then
    select count(*) into n from public.zad_comments
     where user_id=new.user_id and created_at>now()-interval '1 hour';
    if n>=60 then raise exception 'rate limit: too many comments, try later'; end if;
  elsif tg_table_name='zad_reports' then
    select count(*) into n from public.zad_reports
     where reporter_id=new.reporter_id and created_at>now()-interval '1 day';
    if n>=20 then raise exception 'rate limit: too many reports, try later'; end if;
  end if;
  return new;
end $$;
drop trigger if exists zad_posts_rate on public.zad_posts;
create trigger zad_posts_rate before insert on public.zad_posts
  for each row execute function public.zad_rate_limit();
drop trigger if exists zad_comments_rate on public.zad_comments;
create trigger zad_comments_rate before insert on public.zad_comments
  for each row execute function public.zad_rate_limit();
drop trigger if exists zad_reports_rate on public.zad_reports;
create trigger zad_reports_rate before insert on public.zad_reports
  for each row execute function public.zad_rate_limit();

-- self-service account deletion (cascades profile/posts/comments/reactions/reports)
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id=auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ---------- RLS ----------
alter table public.zad_profiles  enable row level security;
alter table public.zad_posts     enable row level security;
alter table public.zad_comments  enable row level security;
alter table public.zad_reactions enable row level security;
alter table public.zad_reports   enable row level security;

-- drop every old/permissive policy name, then recreate strict ones
drop policy if exists zad_read on public.zad_posts;
drop policy if exists zad_insert on public.zad_posts;
drop policy if exists zad_update on public.zad_posts;
drop policy if exists zad_delete on public.zad_posts;
drop policy if exists zadc_read on public.zad_comments;
drop policy if exists zadc_insert on public.zad_comments;
drop policy if exists zadr_read on public.zad_reactions;
drop policy if exists zadr_insert on public.zad_reactions;
drop policy if exists zad_profiles_read on public.zad_profiles;
drop policy if exists zad_profiles_update on public.zad_profiles;
drop policy if exists zad_posts_read on public.zad_posts;
drop policy if exists zad_posts_insert on public.zad_posts;
drop policy if exists zad_posts_update on public.zad_posts;
drop policy if exists zad_posts_delete on public.zad_posts;
drop policy if exists zad_comments_read on public.zad_comments;
drop policy if exists zad_comments_insert on public.zad_comments;
drop policy if exists zad_comments_update on public.zad_comments;
drop policy if exists zad_comments_delete on public.zad_comments;
drop policy if exists zad_reactions_read on public.zad_reactions;
drop policy if exists zad_reactions_insert on public.zad_reactions;
drop policy if exists zad_reactions_delete on public.zad_reactions;
drop policy if exists zad_reports_read on public.zad_reports;
drop policy if exists zad_reports_insert on public.zad_reports;
drop policy if exists zad_reports_update on public.zad_reports;

-- profiles: public display info; owner edits name/avatar only (column grant
-- below makes is_admin impossible to self-grant)
create policy zad_profiles_read on public.zad_profiles
  for select using(true);
create policy zad_profiles_update on public.zad_profiles
  for update to authenticated using(id=auth.uid()) with check(id=auth.uid());

-- posts: anyone reads visible; owner/admin see hidden; only signed-in owner writes
create policy zad_posts_read on public.zad_posts
  for select using(status='visible' or user_id=auth.uid() or public.zad_is_admin());
create policy zad_posts_insert on public.zad_posts
  for insert to authenticated with check(user_id=auth.uid() and status='visible');
create policy zad_posts_update on public.zad_posts
  for update to authenticated
  using(user_id=auth.uid() or public.zad_is_admin())
  with check(user_id=auth.uid() or public.zad_is_admin());
create policy zad_posts_delete on public.zad_posts
  for delete to authenticated using(user_id=auth.uid() or public.zad_is_admin());

create policy zad_comments_read on public.zad_comments
  for select using(status='visible' or user_id=auth.uid() or public.zad_is_admin());
create policy zad_comments_insert on public.zad_comments
  for insert to authenticated with check(user_id=auth.uid() and status='visible'
    and exists(select 1 from public.zad_posts p where p.id=post_id and p.status='visible'));
create policy zad_comments_update on public.zad_comments
  for update to authenticated
  using(user_id=auth.uid() or public.zad_is_admin())
  with check(user_id=auth.uid() or public.zad_is_admin());
create policy zad_comments_delete on public.zad_comments
  for delete to authenticated using(user_id=auth.uid() or public.zad_is_admin());

create policy zad_reactions_read on public.zad_reactions
  for select using(true);
create policy zad_reactions_insert on public.zad_reactions
  for insert to authenticated with check(user_id=auth.uid());
create policy zad_reactions_delete on public.zad_reactions
  for delete to authenticated using(user_id=auth.uid());

-- reports: reporter sees own, admin sees/processes all
create policy zad_reports_read on public.zad_reports
  for select to authenticated using(reporter_id=auth.uid() or public.zad_is_admin());
create policy zad_reports_insert on public.zad_reports
  for insert to authenticated with check(reporter_id=auth.uid() and status='open');
create policy zad_reports_update on public.zad_reports
  for update to authenticated using(public.zad_is_admin())
  with check(public.zad_is_admin());

-- ---------- grants (RLS still applies on top) ----------
revoke all on public.zad_profiles, public.zad_posts, public.zad_comments,
              public.zad_reactions, public.zad_reports from anon, authenticated;
grant select on public.zad_profiles, public.zad_posts, public.zad_comments,
                public.zad_reactions to anon, authenticated;
grant update(display_name, avatar_kind, updated_at) on public.zad_profiles to authenticated;
grant insert, update, delete on public.zad_posts, public.zad_comments to authenticated;
grant insert, delete on public.zad_reactions to authenticated;
grant select, insert on public.zad_reports to authenticated;
grant update(status) on public.zad_reports to authenticated;

-- ---------- make Mourad the admin (run ONCE, after creating his account) ----------
-- Replace the email with the account Mourad registers in the app, then run:
-- update public.zad_profiles set is_admin=true
--  where id=(select id from auth.users where email='REPLACE-WITH-MOURAD-EMAIL');
-- Admins see open reports in the app, can hide/show any post or comment,
-- and can delete any content. Legacy 1.4 rows (user_id null) are read-only
-- for everyone except an admin.

-- ---------- post images (1.6): public-read bucket, owner-only write ----------
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('zad-post-images','zad-post-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict(id) do update set public=true,file_size_limit=5242880,
  allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists zad_post_images_read on storage.objects;
drop policy if exists zad_post_images_insert on storage.objects;
drop policy if exists zad_post_images_delete on storage.objects;
create policy zad_post_images_read on storage.objects
  for select using(bucket_id='zad-post-images');
create policy zad_post_images_insert on storage.objects
  for insert to authenticated
  with check(bucket_id='zad-post-images'
    and (storage.foldername(name))[1]=auth.uid()::text);
create policy zad_post_images_delete on storage.objects
  for delete to authenticated
  using(bucket_id='zad-post-images'
    and ((storage.foldername(name))[1]=auth.uid()::text or public.zad_is_admin()));
