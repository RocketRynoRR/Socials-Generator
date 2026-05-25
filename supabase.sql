-- Social Media Post Generator setup for an existing Supabase project.
-- Everything is app-prefixed with smpg_* and uses an app-only storage bucket.
-- This script does not delete or modify existing project tables, buckets or files.

create extension if not exists "pgcrypto";

create table if not exists public.smpg_business_settings (
  id uuid primary key default gen_random_uuid(),
  business_name text,
  website text,
  phone text,
  email text,
  logo_url text,
  brand_colour_1 text default '#17b8e7',
  brand_colour_2 text default '#ffffff',
  dark_colour text default '#201c1c',
  light_colour text default '#ffffff',
  default_font text default 'Inter',
  default_cta text default 'Get noticed today!',
  default_export_size text default 'instagram-square',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.smpg_saved_posts (
  id uuid primary key default gen_random_uuid(),
  title text,
  subject_line text,
  tagline text,
  cta_text text,
  image_url text,
  selected_layout text,
  platform_size text,
  exported_file_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.smpg_saved_video_posts (
  id uuid primary key default gen_random_uuid(),
  title text,
  subject_line text,
  tagline text,
  cta_text text,
  video_url text,
  selected_layout text,
  platform_size text,
  trim_start numeric default 0,
  trim_end numeric default 0,
  muted boolean default true,
  exported_file_url text,
  created_at timestamptz not null default now()
);

create or replace function public.smpg_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists smpg_business_settings_set_updated_at on public.smpg_business_settings;
create trigger smpg_business_settings_set_updated_at
before update on public.smpg_business_settings
for each row
execute function public.smpg_set_updated_at();

alter table public.smpg_business_settings enable row level security;
alter table public.smpg_saved_posts enable row level security;
alter table public.smpg_saved_video_posts enable row level security;

drop policy if exists "smpg public read business settings" on public.smpg_business_settings;
create policy "smpg public read business settings"
on public.smpg_business_settings for select
using (true);

drop policy if exists "smpg public upsert business settings" on public.smpg_business_settings;
create policy "smpg public upsert business settings"
on public.smpg_business_settings for all
using (true)
with check (true);

drop policy if exists "smpg public insert saved posts" on public.smpg_saved_posts;
create policy "smpg public insert saved posts"
on public.smpg_saved_posts for insert
with check (true);

drop policy if exists "smpg public read saved posts" on public.smpg_saved_posts;
create policy "smpg public read saved posts"
on public.smpg_saved_posts for select
using (true);

drop policy if exists "smpg public insert saved video posts" on public.smpg_saved_video_posts;
create policy "smpg public insert saved video posts"
on public.smpg_saved_video_posts for insert
with check (true);

drop policy if exists "smpg public read saved video posts" on public.smpg_saved_video_posts;
create policy "smpg public read saved video posts"
on public.smpg_saved_video_posts for select
using (true);

insert into storage.buckets (id, name, public)
values ('social-media-post-generator', 'social-media-post-generator', true)
on conflict (id) do nothing;

drop policy if exists "smpg public asset uploads" on storage.objects;
create policy "smpg public asset uploads"
on storage.objects for insert
with check (
  bucket_id = 'social-media-post-generator'
  and name like 'social-media-post-generator/%'
);

drop policy if exists "smpg public asset reads" on storage.objects;
create policy "smpg public asset reads"
on storage.objects for select
using (
  bucket_id = 'social-media-post-generator'
  and name like 'social-media-post-generator/%'
);

drop policy if exists "smpg public asset updates" on storage.objects;
create policy "smpg public asset updates"
on storage.objects for update
using (
  bucket_id = 'social-media-post-generator'
  and name like 'social-media-post-generator/%'
)
with check (
  bucket_id = 'social-media-post-generator'
  and name like 'social-media-post-generator/%'
);
