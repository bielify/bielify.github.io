-- ============================================================
--  Carservice — añadir el campo "Cliente" a las inspecciones
--  Pega y ejecuta esto en: Supabase → SQL Editor
--
--  Es seguro ejecutarlo varias veces y no toca ningún dato
--  existente: solo añade una columna nueva, vacía.
-- ============================================================

alter table inspeccion_items
  add column if not exists cliente text;
