-- ============================================================
--  Bielify — Hojas de trabajo
--  Pega y ejecuta todo esto en: Supabase → SQL Editor
--  (en el proyecto del taller, NO en el de la demo)
--
--  Es seguro ejecutarlo varias veces y NO borra ni cambia ningún
--  dato existente: solo crea una tabla nueva y añade una columna
--  vacía a las copias de seguridad.
-- ============================================================

-- 1) Las hojas de trabajo: el coche, quién lo hace, las fechas y las
--    piezas marcadas en el dibujo con lo que hay que hacer en cada una.
create table if not exists hojas_trabajo (
  id               text primary key,
  matricula        text not null,
  marca            text,
  trabajador       text,
  fecha_recepcion  date,
  fecha_entrega    date,
  piezas           jsonb not null default '[]'::jsonb,
  notas            text,
  estado           text not null default 'abierta',
  fecha_terminada  date,
  insp_id          text,
  anotado_por      text,
  creada           timestamptz default now(),
  updated_at       timestamptz default now()
);

alter table hojas_trabajo enable row level security;
drop policy if exists "acceso autenticado" on hojas_trabajo;
create policy "acceso autenticado" on hojas_trabajo
  for all to authenticated using (true) with check (true);

-- 2) Las copias de seguridad diarias también guardan las hojas.
alter table backups add column if not exists hojas jsonb;
