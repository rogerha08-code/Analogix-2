# Pruebas contra la base de datos real

Comprueban que la tienda y `supabase_schema.sql` trabajan bien juntos (consultas, reglas de seguridad y funciones).
Necesitan Postgres + PostgREST con el schema aplicado y roles `anon` / `authenticated` (como en Supabase).

    INT_DB_URL=postgres://... INT_API_URL=http://127.0.0.1:3000 PGRST_JWT_SECRET=... npm run test:db

⚠️ Borran los datos de las tablas: úsalas solo en una base de PRUEBA, nunca en la de producción.
