-- ============================================================
--  Carservice — actualización 2
--  Pega y ejecuta todo esto en: Supabase → SQL Editor
--
--  Es seguro ejecutarlo varias veces y NO borra ni cambia ningún
--  dato existente: solo añade columnas nuevas (vacías) y una tabla.
-- ============================================================

-- 1) Enlace entre un pedido y la pieza de la inspección de la que salió.
--    Sin esto hay que confirmar la pieza a mano cada vez.
alter table pedido_items add column if not exists insp_id  text;
alter table pedido_items add column if not exists pieza_id text;

-- 2) Quién anotó cada cosa (el nombre se elige en cada dispositivo).
alter table pedido_items     add column if not exists anotado_por text;
alter table inspeccion_items add column if not exists anotado_por text;

-- 3) Agenda de proveedores, para que "Reclamar" abra el WhatsApp correcto.
create table if not exists proveedores (
  nombre     text primary key,
  telefono   text,
  updated_at timestamptz default now()
);

alter table proveedores enable row level security;
drop policy if exists "acceso autenticado" on proveedores;
create policy "acceso autenticado" on proveedores
  for all to authenticated using (true) with check (true);
