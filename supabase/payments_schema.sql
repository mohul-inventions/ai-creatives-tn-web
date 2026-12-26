-- Run this in your Supabase SQL Editor to store verified Razorpay payments privately.
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  razorpay_order_id text not null,
  razorpay_payment_id text not null unique,
  package_id text not null,
  package_name text not null,
  amount_paise integer not null,
  currency text not null default 'INR',
  customer_name text not null,
  customer_email text not null,
  customer_phone text,
  payment_status text not null default 'verified',
  paid_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.payments enable row level security;
revoke all on table public.payments from anon, authenticated;
