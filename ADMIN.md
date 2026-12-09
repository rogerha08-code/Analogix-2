# Panel de administrador — AnalogixTech

## Cómo entrar
1. **Primera vez (crear al administrador):** en Supabase ve a **Authentication → Users → Add user → Create new user**. Escribe el correo `rogersavinon@gmail.com`, la contraseña que tú quieras y marca **Auto Confirm User**. Listo: esa cuenta ya es administradora, sin correos de confirmación. (Si prefieres, también sirve registrarte desde la tienda con ese correo y confirmarlo.) Lo que vuelve administrador a ese correo lo decide la base de datos, no la página.
2. Después entra siempre por **Cuenta → Iniciar sesión**.
3. Aparece el botón **Admin** en la cabecera (y «Panel de administrador» en tu cuenta). También puedes ir directo a `/admin`.
4. Cualquier otra persona que abra `/admin` ve «Acceso restringido»; el botón Admin solo se muestra a administradores.

> La contraseña la maneja Supabase Auth: **no está escrita en el código ni se guarda en la tienda**. Usa una larga y única. Para cambiarla o recuperarla: Supabase → Authentication → Users.
> Si cambias el correo del administrador, edítalo en `src/lib/account.ts` (`ADMIN_EMAIL`) y en la función `promote_admin` de `supabase_schema.sql`.

Todos los precios están en **pesos dominicanos (RD$)**.

## Qué incluye
| Pestaña | Para qué sirve |
|---|---|
| **Resumen** | Ingresos, pedidos, unidades y ticket promedio (con % vs. período anterior); **total vendido de todo el tiempo**, producto estrella, mejor día y pedidos por atender; gráficos de ingresos por día, **top productos**, categorías, día de la semana, estado de pedidos, método de pago y provincias; tabla de **cuánto se vendió de cada producto** (con % y stock), mejores clientes y alertas de stock bajo. |
| **Productos** | Buscar/filtrar, **agregar celulares y otros productos** (con foto), **cambiar precios**, precio **por almacenamiento**, stock (cada producto arranca con un stock automático y se descuenta con cada compra) y ocultar. |
| **Ofertas** | **Oferta producto por producto**: buscas el modelo, eliges el % (o el precio) y se publica en el inicio y en la página de su categoría. Lista de ofertas activas para editarlas o quitarlas. |
| **Pedidos** | Lista de compras, **cambio de estado** y **exportar CSV**. |
| **Mi negocio** | Datos de la página **Quiénes somos y contacto**: descripción, dirección (también es la de «Recogida en tienda»), horario, teléfono, WhatsApp, correo y redes. |
| **Ajustes** | Copia de seguridad (JSON), ventas de ejemplo y restaurar catálogo. |

## Precio según almacenamiento
El precio de un producto es el de su tamaño más pequeño. Cada tamaño mayor sube **+12 %** automáticamente (redondeado a 10 pesos), y la oferta se escala igual. En **Productos → Editar** puedes poner el precio exacto de cualquier tamaño. El carrito guarda el precio del tamaño elegido.

## Compras y stock
- Para **finalizar una compra** el cliente debe haber iniciado sesión (o crear una cuenta); el carrito se conserva mientras tanto.
- Cada producto tiene **stock**: se muestra en la tienda («N unidades disponibles», «¡Solo quedan N!» o «Agotado»), no se puede comprar más de lo que hay y se descuenta al confirmar el pedido.
- En **Productos → Editar** puedes fijar el stock exacto de cualquier producto.

## Base de datos (Supabase)
Todo lo de la tienda vive en Supabase y se comparte entre todos los visitantes y dispositivos:
cuentas, precios y ofertas del panel, productos nuevos, stock, pedidos, reseñas y datos del negocio.
- **Instalación (una vez):** Supabase → SQL Editor → pega `supabase_schema.sql` → Run. Si ya lo habías corrido antes, corre también `supabase_update_1.sql`.
- **Conexión:** `src/lib/supabase.ts` (URL del proyecto y clave *publishable*, que es pública). Nunca pongas ahí la clave `service_role` ni la contraseña de la base de datos.
- **Seguridad:** las reglas RLS de la base de datos deciden quién puede qué: un cliente solo ve sus pedidos, y solo el administrador cambia precios, stock, estados y datos del negocio.
- **Correos de confirmación:** en Authentication → Sign In / Providers → Email deja activado «Confirm email». Para muchos clientes configura un SMTP propio (Authentication → SMTP); el correo por defecto de Supabase tiene un límite muy bajo por hora.
- **Redirección de correos:** en Authentication → URL Configuration pon en «Site URL» la dirección real de tu tienda.
- **Copias de seguridad:** Supabase → Database → Backups; además el panel permite descargar el catálogo en JSON.
- **Pruebas:** `npm test` (rápidas, sin internet) y `npm run test:db` (contra una base real de prueba, ver `src/integration/README.md`).
