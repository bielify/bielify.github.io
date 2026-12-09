-- ============================================================
--  Bielify — Actualización 3 (Citas de calendario, seguros y referencias)
--  Pega y ejecuta en: Supabase → SQL Editor
--
--  Es seguro ejecutarlo varias veces y NO borra ningún dato existente.
-- ============================================================

-- 1) Referencia OEM en pedidos y ficha de seguro en inspecciones
alter table pedido_items     add column if not exists referencia text;
alter table inspeccion_items add column if not exists seguro     jsonb;

-- 2) Calendario de citas del taller
create table if not exists citas (
  id          text primary key,
  fecha       date not null,
  hora        text not null,
  matricula   text not null,
  marca       text,
  cliente     text,
  telefono    text,
  motivo      text,
  notas       text,
  tipo        text not null default 'inspeccion',
  updated_at  timestamptz default now()
);

alter table citas enable row level security;
drop policy if exists "acceso autenticado" on citas;
create policy "acceso autenticado" on citas
  for all to authenticated using (true) with check (true);
