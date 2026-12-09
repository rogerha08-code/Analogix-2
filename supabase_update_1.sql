-- =====================================================================
--  AnalogixTech · Actualización 1 (ejecutar UNA vez si ya corriste supabase_schema.sql antes)
--  Supabase → SQL Editor → New query → pegar → Run.
--  Qué hace: oculta el código del pedido en la lista pública de reseñas.
--  (Las instalaciones nuevas ya lo traen dentro de supabase_schema.sql.)
-- =====================================================================
-- Reseñas: el código del pedido NO es público (cualquiera puede leer las reseñas, pero solo estas columnas).
revoke select on public.reviews from anon, authenticated;
grant select (id, product, rating, text, author, user_id, created_at) on public.reviews to anon, authenticated;
