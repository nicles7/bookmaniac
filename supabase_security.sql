-- ==============================================================================
-- 1. MISSING POLICY: DELETE (Allows users to delete their own account/profile)
-- ==============================================================================
-- This is useful if you implement a "Delete Account" feature in the app.
create policy "Users can delete own profile"
on public.profiles
for delete
to authenticated
using ( (select auth.uid()) = id );


-- ==============================================================================
-- 2. SUGGESTED: STORAGE POLICIES (If you plan to store User Avatars or Books)
-- ==============================================================================
-- Note: You must first create a bucket named 'avatars' or 'books' in the Supabase Dashboard.

-- Allow users to upload their own avatar (assuming file name is user_id or in a user folder)
-- create policy "Users can upload own avatar"
-- on storage.objects
-- for insert
-- to authenticated
-- with check ( bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid()::text) );

-- Allow users to view their own avatar
-- create policy "Users can view own avatar"
-- on storage.objects
-- for select
-- to authenticated
-- using ( bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid()::text) );


-- ==============================================================================
-- 3. FUTURE-PROOFING: BOOKS TABLE (For saving library progress to cloud)
-- ==============================================================================
-- Only run this if you want to migrate from LocalStorage to Supabase for Books.

/*
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  file_name text not null,
  content text[] not null, -- Array of strings (sentences)
  created_at timestamptz default now()
);

alter table public.books enable row level security;

create policy "Users can insert own books"
on public.books for insert to authenticated
with check ( (select auth.uid()) = user_id );

create policy "Users can view own books"
on public.books for select to authenticated
using ( (select auth.uid()) = user_id );

create policy "Users can update own books"
on public.books for update to authenticated
using ( (select auth.uid()) = user_id );

create policy "Users can delete own books"
on public.books for delete to authenticated
using ( (select auth.uid()) = user_id );
*/
