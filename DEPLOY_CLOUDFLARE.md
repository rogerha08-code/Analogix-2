# Publicar AnalogixTech en Cloudflare (plan gratuito)

La tienda tiene dos partes: **los archivos de la página** (fotos, estilos; Cloudflare los sirve gratis y sin límite) y un **pequeño servidor** que arma cada página
antes de enviarla (Cloudflare Workers). Los datos (cuentas, pedidos, stock…) viven en **Supabase**, no en Cloudflare.
El proyecto ya está configurado: se llama `analogixtech` y su dirección será `https://analogixtech.TU-USUARIO.workers.dev`.

## Antes de empezar
1. Cuenta gratuita en https://dash.cloudflare.com
2. Supabase listo: `supabase_schema.sql` (y `supabase_update_1.sql`) ya ejecutados y el administrador creado (ver `ADMIN.md`).

## Opción A — Desde GitHub (recomendada: se actualiza sola cada vez que subes cambios)
1. Sube esta carpeta a un repositorio de GitHub (sin `node_modules`; el `.gitignore` ya lo evita).
2. Cloudflare → **Workers & Pages → Create → Import a repository** y elige tu repositorio.
3. Configuración de la compilación:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Variables de compilación:** `NODE_VERSION` = `22`
4. Guarda y despliega. Al terminar, Cloudflare te da la dirección de tu tienda.

## Opción B — Desde tu computadora (sin GitHub)
1. Instala Node.js 22 (https://nodejs.org).
2. En la carpeta del proyecto: `npm install`
3. `npx wrangler login` (se abre el navegador para autorizar tu cuenta de Cloudflare).
4. `npm run deploy`
   Para volver a publicar un cambio, repite solo el paso 4.

## Después de publicar (importante)
1. **Supabase → Authentication → URL Configuration:** en **Site URL** pon la dirección de tu tienda (la de Cloudflare o tu dominio) y agrégala también en **Redirect URLs**. Si no, los enlaces de los correos de confirmación llevarán a la dirección equivocada.
2. **Dominio propio (opcional):** Cloudflare → tu Worker → **Settings → Domains & Routes → Add → Custom domain**. Luego actualiza el «Site URL» de Supabase.
3. Prueba: crear una cuenta, iniciar sesión, hacer una compra de prueba y entrar a `/admin` con el administrador.

## Límites del plan gratuito (para tener claro)
- **Archivos estáticos** (fotos, estilos, scripts): ilimitados.
- **Páginas armadas por el servidor:** 100 000 visitas por día y 10 ms de procesador por visita. En mis pruebas con el mismo motor de Cloudflare, cada página tardó entre 4 y 19 ms en total (incluye la red local), así que las páginas más pesadas (/iphones, /samsung, inicio) están cerca del límite.
  Si alguna vez ves el **error 1102** («exceeded CPU»), hay dos salidas: el plan Workers de pago (unos USD 5 al mes) o pedir que se pre-generen esas páginas como archivos estáticos.
- Pasado el límite diario, Cloudflare muestra un error hasta el día siguiente: para una tienda que crezca, el plan de pago es lo normal.

## Probar en tu computadora antes de publicar
`npm run preview:cf` arma el sitio y lo abre en el mismo motor que usa Cloudflare (http://127.0.0.1:8787).
