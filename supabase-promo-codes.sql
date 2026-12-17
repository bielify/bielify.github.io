-- ============================================================
--  Bielify — Workshop Trials & Private Server-Side Promo Codes
--  Run in: Supabase Dashboard → SQL Editor → New snippet
--
--  SECURITY:
--   • `public.promo_codes` has RLS enabled with ZERO policies for
--     `anon` or `authenticated` — no user can list, read, or probe
--     your secret promo codes through the API.
--   • Codes are ONLY validated server-side inside `redeem_promo_code`.
--   • Do NOT commit your real private codes to the public GitHub repo;
--     insert them directly in Supabase SQL Editor or Table Editor.
-- ============================================================

-- 1) SUBSCRIPTION / TRIAL COLUMNS ON `public.workshops` -------------------

alter table public.workshops
  add column if not exists plan                text not null default 'pro',
  add column if not exists billing_cycle       text not null default 'monthly',
  add column if not exists subscription_status text not null default 'trialing',
  add column if not exists trial_ends_at       timestamptz default (now() + interval '30 days'),
  add column if not exists promo_code_used     text;

-- 2) PRIVATE PROMO CODES TABLE (NO CLIENT READ/WRITE ACCESS) --------------

create table if not exists public.promo_codes (
  code        text primary key,
  label       text,
  grants_plan text not null default 'pro' check (grants_plan in ('starter', 'pro')),
  grants_days integer,                -- NULL = unlimited/permanent access; e.g. 30, 90, 365
  max_uses    integer,                -- NULL = unlimited uses; e.g. 1 for single-use
  uses_count  integer not null default 0,
  active      boolean not null default true,
  expires_at  timestamptz,            -- NULL = never expires
  created_at  timestamptz not null default now()
);

alter table public.promo_codes enable row level security;

-- Revoke all direct table access from client roles (only SECURITY DEFINER RPC can read)
revoke all on table public.promo_codes from anon, authenticated;

-- 3) RPC: REDEEM A PRIVATE PROMO CODE FOR THE CURRENT WORKSHOP ------------

create or replace function public.redeem_promo_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid           uuid := auth.uid();
  v_wid           uuid;
  v_clean_code    text := upper(trim(coalesce(p_code, '')));
  v_promo         public.promo_codes%rowtype;
  v_new_trial_end timestamptz;
  v_new_status    text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  if length(v_clean_code) < 4 then
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;

  -- Ensure caller has a workshop
  select emw.workshop_id into v_wid
  from public.ensure_my_workshop() emw
  limit 1;

  if v_wid is null then
    return jsonb_build_object('ok', false, 'error', 'no_workshop');
  end if;

  -- Lock matching active promo row to prevent race conditions on single-use codes
  select *
    into v_promo
  from public.promo_codes
  where upper(trim(code)) = v_clean_code
    and active = true
    and (expires_at is null or expires_at > now())
    and (max_uses is null or uses_count < max_uses)
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;

  if v_promo.grants_days is null then
    v_new_trial_end := null;
    v_new_status := 'founder';
  else
    v_new_trial_end := now() + make_interval(days => v_promo.grants_days);
    v_new_status := 'trialing';
  end if;

  update public.promo_codes
  set uses_count = uses_count + 1
  where code = v_promo.code;

  update public.workshops
  set plan                = v_promo.grants_plan,
      subscription_status = v_new_status,
      trial_ends_at       = v_new_trial_end,
      promo_code_used     = v_promo.code
  where id = v_wid;

  return jsonb_build_object(
    'ok', true,
    'plan', v_promo.grants_plan,
    'subscription_status', v_new_status,
    'grants_days', v_promo.grants_days,
    'unlimited', v_promo.grants_days is null,
    'trial_ends_at', v_new_trial_end,
    'label', coalesce(v_promo.label, '')
  );
end;
$$;

-- 4) RPC: ACTIVATE STANDARD 30-DAY FREE TRIAL -----------------------------

create or replace function public.start_workshop_trial(
  p_plan  text default 'pro',
  p_cycle text default 'monthly'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid           uuid := auth.uid();
  v_wid           uuid;
  v_plan          text := case when p_plan = 'starter' then 'starter' else 'pro' end;
  v_cycle         text := case when p_cycle = 'annual' then 'annual' else 'monthly' end;
  v_new_trial_end timestamptz := now() + interval '30 days';
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  select emw.workshop_id into v_wid
  from public.ensure_my_workshop() emw
  limit 1;

  if v_wid is null then
    return jsonb_build_object('ok', false, 'error', 'no_workshop');
  end if;

  update public.workshops
  set plan                = 'pro', -- Month 1 always runs with full Pro features
      billing_cycle       = v_cycle,
      subscription_status = case
        when subscription_status in ('founder', 'active') then subscription_status
        when trial_ends_at is not null and trial_ends_at < now() then 'expired'
        else 'trialing'
      end,
      trial_ends_at       = case
        when subscription_status in ('founder', 'active') then trial_ends_at
        else coalesce(trial_ends_at, v_new_trial_end)
      end
  where id = v_wid
  returning trial_ends_at into v_new_trial_end;

  return jsonb_build_object(
    'ok', true,
    'plan', 'pro',
    'selected_after_trial', v_plan,
    'billing_cycle', v_cycle,
    'trial_ends_at', v_new_trial_end
  );
end;
$$;

grant execute on function public.redeem_promo_code(text) to authenticated;
grant execute on function public.start_workshop_trial(text, text) to authenticated;

-- NOTE: Insert your private promo codes directly in Supabase SQL Editor
-- (do NOT commit your real codes to GitHub).
