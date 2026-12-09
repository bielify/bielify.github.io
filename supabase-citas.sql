-- ============================================================
--  Bielify — Citas del calendario (+ referencia OEM y ficha de seguro)
--  Pega y ejecuta todo esto en: Supabase → SQL Editor
--  (en el proyecto del TALLER, ukvxmhsvqgzalvqikvxv; NO en el de la demo)
--
--  Es seguro ejecutarlo varias veces y NO borra ni cambia ningún dato:
--  solo crea la tabla de citas y añade columnas vacías.
-- ============================================================

-- 1) Las citas: qué coche viene, cuándo, de quién y para qué.
create table if not exists citas (
  id           text primary key,
  fecha        date not null,
  hora         text not null,                       -- «09:30», horario de 24 h
  matricula    text not null,
  marca        text,
  cliente      text,
  telefono     text,
  tipo         text not null default 'inspeccion',  -- inspeccion · carroceria · mantenimiento · entrega
  motivo       text,
  notas        text,
  anotado_por  text,
  creada       timestamptz default now(),
  updated_at   timestamptz default now()
);

alter table citas enable row level security;
drop policy if exists "acceso autenticado" on citas;
create policy "acceso autenticado" on citas
  for all to authenticated using (true) with check (true);

-- 2) Columnas que la app ya usa: referencia OEM en pedidos y ficha de seguro
--    en inspecciones (sin ellas la app guarda, pero sin ese dato).
alter table pedido_items     add column if not exists referencia text;
alter table inspeccion_items add column if not exists seguro     jsonb;

-- 3) Para que las copias de seguridad puedan guardar también las citas.
alter table backups add column if not exists citas jsonb;
