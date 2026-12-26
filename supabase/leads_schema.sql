-- Run this in your Supabase SQL Editor to enable private Admin Lead Storage
-- and Automatic WhatsApp Verification tracking.
-- RLS is enabled with NO public policies so customer data is never publicly readable.

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  business_name text not null,
  email text not null,
  email_verified boolean not null default false,
  mobile_number text,
  whatsapp_verified boolean not null default false,
  verification_code text unique,
  verification_status text not null default 'pending_whatsapp',
  verification_expires_at timestamptz,
  verified_at timestamptz,
  admin_notified_at timestamptz,
  service_required text not null,
  project_description text not null,
  website_or_instagram text,
  whatsapp_optional text,
  lead_status text not null default 'pending_verification',
  spam_score integer not null default 0,
  spam_risk text not null default 'low',
  spam_flags text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Safe migrations if table already exists
alter table public.leads add column if not exists mobile_number text;
alter table public.leads add column if not exists whatsapp_verified boolean not null default false;
alter table public.leads add column if not exists verification_code text;
alter table public.leads add column if not exists verification_status text not null default 'pending_whatsapp';
alter table public.leads add column if not exists verification_expires_at timestamptz;
alter table public.leads add column if not exists admin_notified_at timestamptz;

alter table public.leads enable row level security;

-- Revoke all access from anon and authenticated roles; only server-side service_role can insert/read/update.
revoke all on table public.leads from anon, authenticated;
