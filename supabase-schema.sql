-- Run this SQL in your Supabase SQL Editor ONLY if you want to store responses in Supabase.
-- Otherwise, Netlify Blobs works automatically on Netlify with zero database setup!

create table if not exists public.wishes (
  id uuid primary key,
  answer text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security so responses are NEVER publicly readable
alter table public.wishes enable row level security;

-- No public policies are added intentionally.
-- Only the serverless function using SUPABASE_SERVICE_ROLE_KEY can insert/read/delete.
