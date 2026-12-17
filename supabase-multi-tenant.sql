-- ============================================================
--  Bielify — Multi-Tenant Per-Workshop Isolation + Cloud Settings
--  (Payroll rates, technician roster, and vehicle bay locations)
--
--  Run in: Supabase Dashboard → SQL Editor (production project)
--
--  SAFE & IDEMPOTENT:
--   • Safe to run multiple times (IF NOT EXISTS / OR REPLACE).
--   • Preserves 100% of existing workshop data — attaches every
--     existing row to your founder workshop account automatically.
--   • Automatically creates a brand-new isolated workshop for
--     every new user who signs up via Supabase Auth.
--   • Replaces all `using (true)` policies with strict per-workshop
--     Row Level Security (RLS).
--   • Locks down the legacy `pedidos` table so new accounts cannot
--     read the old 'taller-principal' JSON blob.
--   • Creates `workshop_settings` for cloud-synced payroll rates,
--     active/removed technicians, and vehicle bay/key locations.
-- ============================================================

-- 1) WORKSHOPS & MEMBERSHIPS ----------------------------------------------

create table if not exists public.workshops (
  id          uuid primary key default gen_random_uuid(),
  name        text not null default 'Mi taller',
  owner_id    uuid not null references auth.users(id) on delete restrict,
  created_at  timestamptz not null default now()
);

create table if not exists public.workshop_members (
  workshop_id uuid not null references public.workshops(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  role        text not null default 'owner' check (role in ('owner', 'member')),
  created_at  timestamptz not null default now(),
  primary key (workshop_id, user_id)
);

create index if not exists idx_workshop_members_user
  on public.workshop_members (user_id);

-- 2) HELPER FUNCTIONS (SECURITY DEFINER) ----------------------------------

create or replace function public.current_workshop_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select wm.workshop_id
  from public.workshop_members wm
  where wm.user_id = auth.uid()
  order by wm.created_at asc
  limit 1
$$;

create or replace function public.is_member_of_workshop(wid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select wid is not null and exists (
    select 1
    from public.workshop_members wm
    where wm.workshop_id = wid
      and wm.user_id = auth.uid()
  )
$$;

-- Idempotent RPC called by the app after login/sign-up to guarantee
-- the authenticated user has a workshop and return its id + name.
create or replace function public.ensure_my_workshop(p_name text default null)
returns table (workshop_id uuid, workshop_name text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_wid   uuid;
  v_wname text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select w.id, w.name
    into v_wid, v_wname
  from public.workshop_members wm
  join public.workshops w on w.id = wm.workshop_id
  where wm.user_id = v_uid
  order by wm.created_at asc
  limit 1;

  if v_wid is null then
    select coalesce(
      nullif(trim(p_name), ''),
      nullif(trim(u.raw_user_meta_data->>'workshopName'), ''),
      'Mi taller'
    )
      into v_wname
    from auth.users u
    where u.id = v_uid;

    v_wname := coalesce(nullif(trim(v_wname), ''), 'Mi taller');

    insert into public.workshops (name, owner_id)
    values (v_wname, v_uid)
    returning id into v_wid;

    insert into public.workshop_members (workshop_id, user_id, role)
    values (v_wid, v_uid, 'owner')
    on conflict (workshop_id, user_id) do nothing;

    insert into public.workshop_settings (workshop_id)
    values (v_wid)
    on conflict (workshop_id) do nothing;
  end if;

  return query select v_wid, v_wname;
end;
$$;

grant execute on function public.current_workshop_id() to authenticated;
grant execute on function public.is_member_of_workshop(uuid) to authenticated;
grant execute on function public.ensure_my_workshop(text) to authenticated;

-- 3) ENSURE ALL DATA TABLES + RECENT COLUMNS EXIST ------------------------

create table if not exists public.pedido_items (
  id             text primary key,
  matricula      text,
  marca          text,
  pieza          text,
  referencia     text,
  proveedor      text,
  precio         numeric,
  descuento      numeric,
  fecha_pedido   text,
  estado         text,
  fecha_recibido text,
  insp_id        text,
  pieza_id       text,
  anotado_por    text,
  updated_at     timestamptz default now()
);

create table if not exists public.inspeccion_items (
  id                  text primary key,
  matricula           text,
  marca               text,
  cliente             text,
  anotado_por         text,
  bastidor            text,
  fecha_matriculacion text,
  creada              text,
  seguro              jsonb,
  fotos               jsonb,
  piezas              jsonb default '[]'::jsonb,
  updated_at          timestamptz default now()
);

create table if not exists public.hojas_trabajo (
  id              text primary key,
  matricula       text not null,
  marca           text,
  trabajador      text,
  chapista        text,
  preparador      text,
  pintor          text,
  pulidor         text,
  fecha_recepcion date,
  fecha_entrega   date,
  piezas          jsonb not null default '[]'::jsonb,
  notas           text,
  estado          text not null default 'abierta',
  fecha_terminada date,
  insp_id         text,
  anotado_por     text,
  ubicacion       text,
  llave           text,
  creada          timestamptz default now(),
  updated_at      timestamptz default now()
);

create table if not exists public.citas (
  id          text primary key,
  fecha       date not null,
  hora        text not null,
  matricula   text not null,
  marca       text,
  cliente     text,
  telefono    text,
  tipo        text not null default 'inspeccion',
  motivo      text,
  notas       text,
  anotado_por text,
  creada      timestamptz default now(),
  updated_at  timestamptz default now()
);

create table if not exists public.proveedores (
  nombre     text not null,
  telefono   text,
  updated_at timestamptz default now()
);

create table if not exists public.backups (
  id           bigint generated always as identity primary key,
  created_at   timestamptz default now(),
  etiqueta     text,
  pedidos      jsonb,
  inspecciones jsonb,
  hojas        jsonb,
  citas        jsonb
);

-- Add any missing optional columns safely
alter table public.pedido_items     add column if not exists referencia text;
alter table public.pedido_items     add column if not exists insp_id text;
alter table public.pedido_items     add column if not exists pieza_id text;
alter table public.pedido_items     add column if not exists anotado_por text;

alter table public.inspeccion_items add column if not exists cliente text;
alter table public.inspeccion_items add column if not exists anotado_por text;
alter table public.inspeccion_items add column if not exists seguro jsonb;
alter table public.inspeccion_items add column if not exists fotos jsonb;

alter table public.hojas_trabajo    add column if not exists chapista text;
alter table public.hojas_trabajo    add column if not exists preparador text;
alter table public.hojas_trabajo    add column if not exists pintor text;
alter table public.hojas_trabajo    add column if not exists pulidor text;
alter table public.hojas_trabajo    add column if not exists ubicacion text;
alter table public.hojas_trabajo    add column if not exists llave text;

alter table public.backups          add column if not exists hojas jsonb;
alter table public.backups          add column if not exists citas jsonb;

-- 4) NEW CLOUD-SYNCED SETTINGS TABLE (PAYROLL RATES + TEAM + BAYS) --------

create table if not exists public.workshop_settings (
  workshop_id       uuid primary key default public.current_workshop_id()
                    references public.workshops(id) on delete cascade,
  payroll_config    jsonb not null default '{}'::jsonb,
  technicians_state jsonb not null default '{"added":[],"removed":[]}'::jsonb,
  ubicaciones       jsonb not null default '{}'::jsonb,
  updated_at        timestamptz not null default now()
);

-- 5) ADD workshop_id TO ALL EXISTING DATA TABLES --------------------------

alter table public.pedido_items     add column if not exists workshop_id uuid default public.current_workshop_id() references public.workshops(id) on delete cascade;
alter table public.inspeccion_items add column if not exists workshop_id uuid default public.current_workshop_id() references public.workshops(id) on delete cascade;
alter table public.hojas_trabajo    add column if not exists workshop_id uuid default public.current_workshop_id() references public.workshops(id) on delete cascade;
alter table public.citas            add column if not exists workshop_id uuid default public.current_workshop_id() references public.workshops(id) on delete cascade;
alter table public.proveedores      add column if not exists workshop_id uuid default public.current_workshop_id() references public.workshops(id) on delete cascade;
alter table public.backups          add column if not exists workshop_id uuid default public.current_workshop_id() references public.workshops(id) on delete cascade;

-- 6) BACKFILL EXISTING USERS & ATTACH ALL PRE-EXISTING ROWS SAFELY --------
--    All pre-existing rows (where workshop_id IS NULL) are attached to the
--    earliest registered auth.users account (your founder workshop).
--    If you want to pin a specific founder email instead, replace NULL below
--    with e.g. 'tu-email@ejemplo.com'.

do $$
declare
  v_founder_email_override text := null; -- optional: set 'your@email.com'
  v_founder_uid            uuid;
  v_founder_email          text;
  v_founder_wid            uuid;
  v_u                      record;
  v_new_wid                uuid;
begin
  -- Find founder user
  if v_founder_email_override is not null then
    select id, email into v_founder_uid, v_founder_email
    from auth.users
    where lower(email) = lower(v_founder_email_override)
    limit 1;
  end if;

  if v_founder_uid is null then
    select id, email into v_founder_uid, v_founder_email
    from auth.users
    order by created_at asc
    limit 1;
  end if;

  if v_founder_uid is not null then
    -- Ensure founder has a workshop
    select wm.workshop_id into v_founder_wid
    from public.workshop_members wm
    where wm.user_id = v_founder_uid
    order by wm.created_at asc
    limit 1;

    if v_founder_wid is null then
      insert into public.workshops (name, owner_id)
      values ('Taller Principal', v_founder_uid)
      returning id into v_founder_wid;

      insert into public.workshop_members (workshop_id, user_id, role)
      values (v_founder_wid, v_founder_uid, 'owner')
      on conflict (workshop_id, user_id) do nothing;
    end if;

    insert into public.workshop_settings (workshop_id)
    values (v_founder_wid)
    on conflict (workshop_id) do nothing;

    -- Attach all pre-existing workshop rows (zero data loss)
    update public.pedido_items     set workshop_id = v_founder_wid where workshop_id is null;
    update public.inspeccion_items set workshop_id = v_founder_wid where workshop_id is null;
    update public.hojas_trabajo    set workshop_id = v_founder_wid where workshop_id is null;
    update public.citas            set workshop_id = v_founder_wid where workshop_id is null;
    update public.proveedores      set workshop_id = v_founder_wid where workshop_id is null;
    update public.backups          set workshop_id = v_founder_wid where workshop_id is null;

    raise notice 'Bielify migration: existing workshop data assigned to % (workshop_id = %)',
      v_founder_email, v_founder_wid;

    -- Give any other pre-existing auth.users their own clean workshop
    -- (If another user is a coworker in the SAME shop, add them to v_founder_wid
    --  in public.workshop_members instead.)
    for v_u in
      select u.id, u.email, coalesce(nullif(trim(u.raw_user_meta_data->>'workshopName'), ''), 'Mi taller') as wname
      from auth.users u
      where not exists (
        select 1 from public.workshop_members wm where wm.user_id = u.id
      )
    loop
      insert into public.workshops (name, owner_id)
      values (v_u.wname, v_u.id)
      returning id into v_new_wid;

      insert into public.workshop_members (workshop_id, user_id, role)
      values (v_new_wid, v_u.id, 'owner')
      on conflict (workshop_id, user_id) do nothing;

      insert into public.workshop_settings (workshop_id)
      values (v_new_wid)
      on conflict (workshop_id) do nothing;

      raise notice 'Bielify migration: created isolated workshop % for %', v_new_wid, v_u.email;
    end loop;
  end if;
end $$;

-- 7) MIGRATE proveedores PRIMARY KEY FROM (nombre) TO (workshop_id, nombre)
--    So two different workshops can save the same supplier name independently.

do $$
declare
  v_pk_name text;
  v_pk_cols text;
begin
  select c.conname,
         string_agg(a.attname, ',' order by u.ord)
    into v_pk_name, v_pk_cols
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
  join lateral unnest(c.conkey) with ordinality as u(attnum, ord) on true
  join pg_attribute a on a.attrelid = t.oid and a.attnum = u.attnum
  where n.nspname = 'public'
    and t.relname = 'proveedores'
    and c.contype = 'p'
  group by c.conname;

  if v_pk_cols is distinct from 'workshop_id,nombre' then
    if v_pk_name is not null then
      execute format('alter table public.proveedores drop constraint %I', v_pk_name);
    end if;
    if not exists (select 1 from public.proveedores where workshop_id is null) then
      alter table public.proveedores alter column workshop_id set not null;
      alter table public.proveedores add primary key (workshop_id, nombre);
    end if;
  end if;
end $$;

-- Enforce NOT NULL where backfill completed cleanly + add indexes
do $$
begin
  if not exists (select 1 from public.pedido_items where workshop_id is null) then
    alter table public.pedido_items alter column workshop_id set not null;
  end if;
  if not exists (select 1 from public.inspeccion_items where workshop_id is null) then
    alter table public.inspeccion_items alter column workshop_id set not null;
  end if;
  if not exists (select 1 from public.hojas_trabajo where workshop_id is null) then
    alter table public.hojas_trabajo alter column workshop_id set not null;
  end if;
  if not exists (select 1 from public.citas where workshop_id is null) then
    alter table public.citas alter column workshop_id set not null;
  end if;
  if not exists (select 1 from public.backups where workshop_id is null) then
    alter table public.backups alter column workshop_id set not null;
  end if;
end $$;

create index if not exists idx_pedido_items_workshop     on public.pedido_items (workshop_id);
create index if not exists idx_inspeccion_items_workshop on public.inspeccion_items (workshop_id);
create index if not exists idx_hojas_trabajo_workshop    on public.hojas_trabajo (workshop_id);
create index if not exists idx_citas_workshop            on public.citas (workshop_id);
create index if not exists idx_proveedores_workshop      on public.proveedores (workshop_id);
create index if not exists idx_backups_workshop          on public.backups (workshop_id);

-- 8) AUTOMATIC PROVISIONING TRIGGER FOR NEW SIGN-UPS ----------------------

create or replace function public.handle_new_workshop_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_wid   uuid;
  v_wname text;
begin
  v_wname := coalesce(
    nullif(trim(new.raw_user_meta_data->>'workshopName'), ''),
    'Mi taller'
  );

  insert into public.workshops (name, owner_id)
  values (v_wname, new.id)
  returning id into v_wid;

  insert into public.workshop_members (workshop_id, user_id, role)
  values (v_wid, new.id, 'owner')
  on conflict (workshop_id, user_id) do nothing;

  insert into public.workshop_settings (workshop_id)
  values (v_wid)
  on conflict (workshop_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_workshop on auth.users;
create trigger on_auth_user_created_workshop
  after insert on auth.users
  for each row execute function public.handle_new_workshop_user();

-- 9) STRICT PER-WORKSHOP ROW LEVEL SECURITY (RLS) -------------------------

alter table public.workshops         enable row level security;
alter table public.workshop_members  enable row level security;
alter table public.workshop_settings enable row level security;
alter table public.pedido_items      enable row level security;
alter table public.inspeccion_items  enable row level security;
alter table public.hojas_trabajo     enable row level security;
alter table public.citas             enable row level security;
alter table public.proveedores       enable row level security;
alter table public.backups           enable row level security;

-- workshops
drop policy if exists "workshop_select_own" on public.workshops;
create policy "workshop_select_own" on public.workshops
  for select to authenticated
  using (public.is_member_of_workshop(id));

drop policy if exists "workshop_update_owner" on public.workshops;
create policy "workshop_update_owner" on public.workshops
  for update to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

-- workshop_members
drop policy if exists "workshop_members_select_own" on public.workshop_members;
create policy "workshop_members_select_own" on public.workshop_members
  for select to authenticated
  using (user_id = auth.uid() or public.is_member_of_workshop(workshop_id));

-- workshop_settings (cloud-synced payroll rates, technicians roster, bays)
drop policy if exists "workshop_settings_isolation" on public.workshop_settings;
create policy "workshop_settings_isolation" on public.workshop_settings
  for all to authenticated
  using (public.is_member_of_workshop(workshop_id))
  with check (workshop_id = public.current_workshop_id());

-- pedido_items
drop policy if exists "acceso autenticado" on public.pedido_items;
drop policy if exists "workshop_isolation" on public.pedido_items;
create policy "workshop_isolation" on public.pedido_items
  for all to authenticated
  using (public.is_member_of_workshop(workshop_id))
  with check (workshop_id = public.current_workshop_id());

-- inspeccion_items
drop policy if exists "acceso autenticado" on public.inspeccion_items;
drop policy if exists "workshop_isolation" on public.inspeccion_items;
create policy "workshop_isolation" on public.inspeccion_items
  for all to authenticated
  using (public.is_member_of_workshop(workshop_id))
  with check (workshop_id = public.current_workshop_id());

-- hojas_trabajo
drop policy if exists "acceso autenticado" on public.hojas_trabajo;
drop policy if exists "workshop_isolation" on public.hojas_trabajo;
create policy "workshop_isolation" on public.hojas_trabajo
  for all to authenticated
  using (public.is_member_of_workshop(workshop_id))
  with check (workshop_id = public.current_workshop_id());

-- citas
drop policy if exists "acceso autenticado" on public.citas;
drop policy if exists "workshop_isolation" on public.citas;
create policy "workshop_isolation" on public.citas
  for all to authenticated
  using (public.is_member_of_workshop(workshop_id))
  with check (workshop_id = public.current_workshop_id());

-- proveedores
drop policy if exists "acceso autenticado" on public.proveedores;
drop policy if exists "workshop_isolation" on public.proveedores;
create policy "workshop_isolation" on public.proveedores
  for all to authenticated
  using (public.is_member_of_workshop(workshop_id))
  with check (workshop_id = public.current_workshop_id());

-- backups
drop policy if exists "acceso autenticado" on public.backups;
drop policy if exists "workshop_isolation" on public.backups;
create policy "workshop_isolation" on public.backups
  for all to authenticated
  using (public.is_member_of_workshop(workshop_id))
  with check (workshop_id = public.current_workshop_id());

-- 10) LOCK DOWN LEGACY `pedidos` TABLE (if it still exists) ---------------
do $$
begin
  if to_regclass('public.pedidos') is not null then
    execute 'alter table public.pedidos enable row level security';
    execute 'drop policy if exists "lectura publica" on public.pedidos';
    execute 'drop policy if exists "escritura publica" on public.pedidos';
    execute 'drop policy if exists "actualizacion publica" on public.pedidos';
    execute 'drop policy if exists "lectura autenticada" on public.pedidos';
    execute 'drop policy if exists "escritura autenticada" on public.pedidos';
    execute 'drop policy if exists "actualizacion autenticada" on public.pedidos';
  end if;
end $$;

-- 11) VERIFICATION SUMMARY ------------------------------------------------
select
  w.id as workshop_id,
  w.name as workshop_name,
  u.email as owner_email,
  (select count(*) from public.inspeccion_items i where i.workshop_id = w.id) as inspecciones,
  (select count(*) from public.pedido_items p where p.workshop_id = w.id) as pedidos,
  (select count(*) from public.hojas_trabajo h where h.workshop_id = w.id) as hojas,
  (select count(*) from public.citas c where c.workshop_id = w.id) as citas,
  (select count(*) from public.proveedores pr where pr.workshop_id = w.id) as proveedores
from public.workshops w
join auth.users u on u.id = w.owner_id
order by w.created_at asc;
