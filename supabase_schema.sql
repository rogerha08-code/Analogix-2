-- =====================================================================
--  AnalogixTech · Base de datos para Supabase
--  Cómo usarlo: Supabase → SQL Editor → New query → pegar TODO → Run.
--  Se puede ejecutar varias veces sin errores (es idempotente).
--
--  Reemplaza lo que hoy vive en localStorage:
--    analogix-users / analogix-session  → Supabase Auth + tabla profiles / admins
--    analogix-admin-data                → product_overrides, custom_products, product_sold
--    analogix-sales                     → orders + order_items
--    analogix-orders / customer-reviews → orders (código AX-########) + reviews
--    analogix-store-info                → store_info
--  El carrito (analogix-phone-cart) y el tema claro/oscuro se quedan en el navegador.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 0. UTILIDADES
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;


-- ---------------------------------------------------------------------
-- 1. CUENTAS: perfiles y administradores
--    (la contraseña la maneja Supabase Auth; nunca se guarda aquí)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  correo          text not null,
  nombre          text not null default '',
  telefono        text not null default '',
  direccion       text not null default '',
  provincia       text not null default '',
  municipio       text not null default '',
  -- Solo datos seguros de la tarjeta (jamás el número completo ni el CVV)
  card_holder     text,
  card_last4      text check (card_last4 is null or card_last4 ~ '^[0-9]{4}$'),
  card_expiry     text,
  card_brand      text,
  consent_at      timestamptz not null default now(),
  consent_version text not null default '2026-11',
  created_at      timestamptz not null default now()
);

create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Al registrarse alguien en Supabase Auth se crea su perfil automáticamente.
-- Datos que el registro debe enviar en signUp({ options: { data: { nombre, telefono, consent_version } } })
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, correo, nombre, telefono, consent_version)
  values (
    new.id,
    lower(coalesce(new.email, '')),
    coalesce(new.raw_user_meta_data ->> 'nombre', ''),
    coalesce(new.raw_user_meta_data ->> 'telefono', ''),
    coalesce(new.raw_user_meta_data ->> 'consent_version', '2026-11')
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- El correo del dueño se vuelve administrador SOLO cuando su correo está confirmado.
-- >>> Cambia el correo aquí si hace falta <<<
create or replace function public.promote_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and lower(coalesce(new.email, '')) = 'rogersavinon@gmail.com' then
    insert into public.admins (user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_admin on auth.users;
create trigger on_auth_user_admin
  after insert or update of email_confirmed_at on auth.users
  for each row execute function public.promote_admin();

-- El usuario no puede cambiarse el correo/consentimiento desde el perfil.
create or replace function public.protect_profile()
returns trigger language plpgsql as $$
begin
  new.id              := old.id;
  new.correo          := old.correo;
  new.consent_at      := old.consent_at;
  new.consent_version := old.consent_version;
  new.created_at      := old.created_at;
  return new;
end $$;

drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles
  for each row execute function public.protect_profile();


-- ---------------------------------------------------------------------
-- 2. DATOS DEL NEGOCIO (una sola fila)
-- ---------------------------------------------------------------------
create table if not exists public.store_info (
  id         integer primary key default 1 check (id = 1),
  name       text not null default 'AnalogixTech',
  about      text not null default '',
  address    text not null default '',
  hours      text not null default '',
  phone      text not null default '',
  whatsapp   text not null default '',
  email      text not null default '',
  instagram  text not null default '',
  facebook   text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.store_info (id, name, about, address, hours, phone, whatsapp, email, instagram, facebook)
values (
  1, 'AnalogixTech',
  $t$Somos AnalogixTech, una tienda dominicana de tecnología especializada en celulares, tablets, relojes inteligentes, audífonos y consolas.

Nuestro objetivo es que compres con confianza: precios claros en pesos dominicanos, opciones de almacenamiento para cada presupuesto y atención cercana antes y después de tu compra.$t$,
  'Tienda AnalogixTech · San Pedro de Macorís',
  E'Lunes a sábado: 9:00 a. m. – 6:00 p. m.\nDomingo: cerrado',
  '809-000-0000', '', 'AnalogixTech@gmail.com', 'AnalogixTech-RD', 'AnalogixTech-RD'
)
on conflict (id) do nothing;

drop trigger if exists store_info_updated on public.store_info;
create trigger store_info_updated before update on public.store_info
  for each row execute function public.set_updated_at();


-- ---------------------------------------------------------------------
-- 3. CATÁLOGO EDITABLE POR EL ADMINISTRADOR
--    Los catálogos base siguen en el código; aquí van los cambios del admin.
-- ---------------------------------------------------------------------

-- Cambios sobre un producto existente (precio, oferta, stock, oculto, precio por almacenamiento)
create table if not exists public.product_overrides (
  product_id    text primary key,
  price_dop     numeric(12,2) check (price_dop is null or price_dop >= 0),
  old_price_dop numeric(12,2) check (old_price_dop is null or old_price_dop >= 0),
  hidden        boolean not null default false,
  stock         integer check (stock is null or stock >= 0),
  tiers         jsonb not null default '{}'::jsonb,   -- { "256": 42000 }
  snap          jsonb,                                -- foto del producto para mostrar ofertas en el inicio
  updated_at    timestamptz not null default now()
);

drop trigger if exists product_overrides_updated on public.product_overrides;
create trigger product_overrides_updated before update on public.product_overrides
  for each row execute function public.set_updated_at();

-- Productos nuevos creados por el administrador
create table if not exists public.custom_products (
  id            text primary key,
  category      text not null check (category in ('iphones','samsung','android','xiaomi','tablets','relojes','consolas','audifonos')),
  name          text not null check (btrim(name) <> ''),
  image         text,                                  -- URL o imagen en data:URL
  storage       integer[] not null default '{}',
  colors        text[] not null default '{}',
  description   text not null default '',
  price_dop     numeric(12,2) not null check (price_dop >= 0),
  old_price_dop numeric(12,2) check (old_price_dop is null or old_price_dop >= 0),
  stock         integer check (stock is null or stock >= 0),
  tiers         jsonb not null default '{}'::jsonb,
  hidden        boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

drop trigger if exists custom_products_updated on public.custom_products;
create trigger custom_products_updated before update on public.custom_products
  for each row execute function public.set_updated_at();

-- Unidades vendidas de los productos que usan el stock inicial automático
create table if not exists public.product_sold (
  product_id text primary key,
  units      integer not null default 0 check (units >= 0)
);

-- Stock inicial automático: mismo cálculo (hash FNV-1a) que defaultStock() de la tienda → 5 a 20 unidades.
create or replace function public.default_stock(p_id text)
returns integer language plpgsql immutable as $$
declare
  h bigint := 2166136261;
  i integer;
begin
  for i in 1 .. char_length(p_id) loop
    h := h # ascii(substr(p_id, i, 1));
    h := (h * 16777619) % 4294967296;
  end loop;
  return 5 + (h % 16)::integer;
end $$;

-- Unidades disponibles de un producto (mismas reglas que stockOf() de la tienda).
create or replace function public.stock_of(p_id text)
returns integer language sql stable security definer set search_path = public as $$
  select greatest(0, coalesce(
    (select c.stock from public.custom_products c where c.id = p_id and c.stock is not null),
    (select o.stock from public.product_overrides o where o.product_id = p_id and o.stock is not null),
    public.default_stock(p_id) - coalesce((select s.units from public.product_sold s where s.product_id = p_id), 0)
  ));
$$;


-- ---------------------------------------------------------------------
-- 4. PEDIDOS
-- ---------------------------------------------------------------------
create table if not exists public.orders (
  code       text primary key check (code ~ '^AX-[A-Z0-9]+$'),   -- AX-12345678 (los de ejemplo: AX-DEMO000)
  user_id    uuid references auth.users(id) on delete set null,
  customer   text not null,
  correo     text,
  telefono   text not null default '',
  direccion  text not null default '',
  provincia  text not null default '',
  municipio  text not null default '',
  delivery   text not null check (delivery in ('domicilio','tienda')),
  payment    text not null check (payment in ('tarjeta','contra-entrega')),
  status     text not null default 'pendiente' check (status in ('pendiente','preparando','enviado','entregado','cancelado')),
  total_dop  numeric(12,2) not null check (total_dop >= 0),
  demo       boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists orders_user_idx    on public.orders (user_id);
create index if not exists orders_created_idx on public.orders (created_at desc);

create table if not exists public.order_items (
  id         bigint generated always as identity primary key,
  order_code text not null references public.orders(code) on delete cascade,
  product_id text not null,
  name       text not null,
  qty        integer not null check (qty > 0),
  unit_dop   numeric(12,2) not null check (unit_dop >= 0),
  color      text,
  storage    text
);
create index if not exists order_items_order_idx on public.order_items (order_code);

-- Reseñas verificadas (una por producto y por compra)
create table if not exists public.reviews (
  id         uuid primary key default gen_random_uuid(),
  order_code text not null references public.orders(code) on delete cascade,
  product    text not null,
  rating     smallint not null check (rating between 1 and 5),
  text       text not null check (char_length(text) between 10 and 300),
  author     text not null,
  user_id    uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (order_code, product)
);
create index if not exists reviews_created_idx on public.reviews (created_at desc);


-- ---------------------------------------------------------------------
-- 5. FUNCIONES (las llama la tienda con supabase.rpc(...))
-- ---------------------------------------------------------------------

-- "María Pérez Gómez" → "María G."  (no se publica el apellido completo)
create or replace function public.public_author(full_name text, fallback text default 'Cliente')
returns text language plpgsql immutable as $$
declare
  v_name  text := btrim(coalesce(full_name, ''));
  v_parts text[];
begin
  if v_name = '' then return fallback; end if;
  v_parts := regexp_split_to_array(v_name, '\s+');
  if array_length(v_parts, 1) > 1 then
    return v_parts[1] || ' ' || upper(left(v_parts[array_length(v_parts, 1)], 1)) || '.';
  end if;
  return v_parts[1];
end $$;

-- Confirmar compra: valida stock, descuenta stock y guarda pedido + productos en UNA transacción.
-- supabase.rpc('place_order', { p_items: [{ id, name, qty, unit_dop, color, storage }], p_customer, p_telefono,
--   p_direccion, p_provincia, p_municipio, p_delivery: 'domicilio'|'tienda', p_payment: 'tarjeta'|'contra-entrega', p_total_dop })
-- Devuelve el código AX-########. Si falta stock lanza un error con el mensaje para mostrar al cliente.
create or replace function public.place_order(
  p_items     jsonb,
  p_customer  text,
  p_telefono  text,
  p_direccion text,
  p_provincia text,
  p_municipio text,
  p_delivery  text,
  p_payment   text,
  p_total_dop numeric
) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_uid       uuid := auth.uid();
  v_correo    text;
  v_el        jsonb;
  v_subtotal  numeric := 0;
  v_code      text;
  v_try       integer := 0;
  v_problems  text[] := '{}';
  r           record;
  v_avail     integer;
begin
  if v_uid is null then raise exception 'Inicia sesión para finalizar tu compra'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'El carrito está vacío';
  end if;
  if jsonb_array_length(p_items) > 100 then raise exception 'Demasiados productos en el carrito'; end if;
  if coalesce(btrim(p_customer), '') = '' then raise exception 'Escribe tu nombre'; end if;
  if p_delivery is null or p_delivery not in ('domicilio','tienda') then raise exception 'Método de entrega no válido'; end if;
  if p_payment  is null or p_payment  not in ('tarjeta','contra-entrega') then raise exception 'Método de pago no válido'; end if;
  if p_delivery = 'domicilio' and (coalesce(btrim(p_direccion), '') = '' or coalesce(btrim(p_provincia), '') = '') then
    raise exception 'Falta la dirección de entrega';
  end if;

  for v_el in select value from jsonb_array_elements(p_items) loop
    if coalesce(v_el ->> 'id', '') = '' or coalesce(v_el ->> 'name', '') = ''
       or coalesce(v_el ->> 'qty', '') !~ '^[0-9]+$'
       or coalesce(v_el ->> 'unit_dop', '') !~ '^[0-9]+(\.[0-9]+)?$' then
      raise exception 'Hay un producto no válido en el carrito';
    end if;
    if (v_el ->> 'qty')::integer < 1 or (v_el ->> 'qty')::integer > 99 then
      raise exception 'Cantidad no válida para %', v_el ->> 'name';
    end if;
    v_subtotal := v_subtotal + (v_el ->> 'qty')::integer * (v_el ->> 'unit_dop')::numeric;
  end loop;
  if p_total_dop is null or p_total_dop < v_subtotal then raise exception 'El total del pedido no es válido'; end if;

  select correo into v_correo from public.profiles where id = v_uid;

  -- Un solo pedido a la vez toca el stock (evita vender de más si dos clientes compran a la vez).
  perform pg_advisory_xact_lock(727001);

  for r in
    select regexp_replace(e ->> 'id', '^admin-', '') as base_id,
           sum((e ->> 'qty')::integer)::integer       as need,
           min(e ->> 'name')                          as name
    from jsonb_array_elements(p_items) e
    group by 1
  loop
    v_avail := public.stock_of(r.base_id);
    if r.need > v_avail then
      v_problems := v_problems || case when v_avail = 0 then r.name || ' se agotó'
                                       else 'De ' || r.name || ' solo quedan ' || v_avail end;
    end if;
  end loop;
  if array_length(v_problems, 1) > 0 then
    raise exception '%', array_to_string(v_problems, ' · ');
  end if;

  loop
    v_code := 'AX-' || lpad((floor(random() * 100000000))::bigint::text, 8, '0');
    begin
      insert into public.orders (code, user_id, customer, correo, telefono, direccion, provincia, municipio, delivery, payment, total_dop)
      values (v_code, v_uid, btrim(p_customer), v_correo, coalesce(p_telefono, ''),
              case when p_delivery = 'domicilio' then coalesce(btrim(p_direccion), '') else '' end,
              case when p_delivery = 'domicilio' then coalesce(p_provincia, '') else '' end,
              case when p_delivery = 'domicilio' then coalesce(p_municipio, '') else '' end,
              p_delivery, p_payment, p_total_dop);
      exit;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 20 then raise exception 'No se pudo generar el código del pedido, intenta de nuevo'; end if;
    end;
  end loop;

  insert into public.order_items (order_code, product_id, name, qty, unit_dop, color, storage)
  select v_code, e ->> 'id', e ->> 'name', (e ->> 'qty')::integer, (e ->> 'unit_dop')::numeric,
         nullif(e ->> 'color', ''), nullif(e ->> 'storage', '')
  from jsonb_array_elements(p_items) e;

  -- Descuento de stock (igual que decrementStock): primero el stock del producto nuevo, luego el del override, si no, "vendidos".
  for r in
    select regexp_replace(e ->> 'id', '^admin-', '') as base_id, sum((e ->> 'qty')::integer)::integer as need
    from jsonb_array_elements(p_items) e
    group by 1
  loop
    if exists (select 1 from public.custom_products c where c.id = r.base_id and c.stock is not null) then
      update public.custom_products set stock = greatest(0, stock - r.need) where id = r.base_id;
    elsif exists (select 1 from public.product_overrides o where o.product_id = r.base_id and o.stock is not null) then
      update public.product_overrides set stock = greatest(0, stock - r.need) where product_id = r.base_id;
    else
      insert into public.product_sold (product_id, units) values (r.base_id, r.need)
      on conflict (product_id) do update set units = public.product_sold.units + excluded.units;
    end if;
  end loop;

  return v_code;
end $$;

-- Comprueba un código de compra y devuelve los productos que el cliente aún no ha reseñado.
-- supabase.rpc('check_purchase_code', { p_code }) → { ok, error } | { ok, code, products }
create or replace function public.check_purchase_code(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_uid      uuid := auth.uid();
  v_clean    text := upper(regexp_replace(coalesce(p_code, ''), '\s+', '', 'g'));
  v_match    text[];
  v_code     text;
  v_order    public.orders%rowtype;
  v_products jsonb;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'Inicia sesión para dejar tu reseña.'); end if;
  v_match := regexp_match(v_clean, '^AX-?([0-9]{8})$');
  if v_match is null then
    return jsonb_build_object('ok', false, 'error', 'El código tiene el formato AX-12345678');
  end if;
  v_code := 'AX-' || v_match[1];

  select * into v_order from public.orders where code = v_code;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'No encontramos ese código. Revisa que esté bien escrito.');
  end if;
  if v_order.user_id is distinct from v_uid then
    return jsonb_build_object('ok', false, 'error', 'Ese código pertenece a otra cuenta.');
  end if;

  select coalesce(jsonb_agg(x.name order by x.first_id), '[]'::jsonb) into v_products
  from (select i.name, min(i.id) as first_id from public.order_items i where i.order_code = v_code group by i.name) x
  where not exists (select 1 from public.reviews r where r.order_code = v_code and r.product = x.name);

  if jsonb_array_length(v_products) = 0 then
    return jsonb_build_object('ok', false, 'error', 'Ya dejaste tu reseña de todos los productos de esta compra.');
  end if;
  return jsonb_build_object('ok', true, 'code', v_code, 'products', v_products);
end $$;

-- Publica una reseña verificada.
-- supabase.rpc('submit_review', { p_code, p_product, p_rating, p_text }) → { ok, error } | { ok, review }
create or replace function public.submit_review(p_code text, p_product text, p_rating integer, p_text text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  v_check  jsonb := public.check_purchase_code(p_code);
  v_text   text  := regexp_replace(btrim(coalesce(p_text, '')), '\s+', ' ', 'g');
  v_author text;
  v_review public.reviews%rowtype;
begin
  if v_uid is null then return jsonb_build_object('ok', false, 'error', 'Inicia sesión para dejar tu reseña.'); end if;
  if not (v_check ->> 'ok')::boolean then return v_check; end if;
  if not (v_check -> 'products') ? p_product then
    return jsonb_build_object('ok', false, 'error', 'Elige un producto de tu compra.');
  end if;
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    return jsonb_build_object('ok', false, 'error', 'Elige de 1 a 5 estrellas.');
  end if;
  if char_length(v_text) < 10  then return jsonb_build_object('ok', false, 'error', 'Escribe al menos 10 caracteres.'); end if;
  if char_length(v_text) > 300 then return jsonb_build_object('ok', false, 'error', 'Máximo 300 caracteres.'); end if;

  select public.public_author(nombre) into v_author from public.profiles where id = v_uid;

  begin
    insert into public.reviews (order_code, product, rating, text, author, user_id)
    values (v_check ->> 'code', p_product, p_rating, v_text, coalesce(v_author, 'Cliente'), v_uid)
    returning * into v_review;
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'Ya dejaste tu reseña de ese producto.');
  end;

  return jsonb_build_object('ok', true, 'review', to_jsonb(v_review));
end $$;

-- El cliente elimina su cuenta (se borran su perfil y datos de pago; los pedidos se conservan sin vínculo a la cuenta).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  delete from auth.users where id = auth.uid();
end $$;


-- ---------------------------------------------------------------------
-- 6. SEGURIDAD (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.admins            enable row level security;
alter table public.store_info        enable row level security;
alter table public.product_overrides enable row level security;
alter table public.custom_products   enable row level security;
alter table public.product_sold      enable row level security;
alter table public.orders            enable row level security;
alter table public.order_items       enable row level security;
alter table public.reviews           enable row level security;

-- profiles: cada cliente ve y edita solo lo suyo
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and lower(correo) = lower(coalesce((select auth.jwt()) ->> 'email', '')));
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- admins: cada usuario solo puede ver si él mismo es admin; nadie escribe desde la tienda
drop policy if exists "admins_select_own" on public.admins;
create policy "admins_select_own" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- Datos públicos de solo lectura, edición solo del admin
drop policy if exists "store_info_read" on public.store_info;
create policy "store_info_read" on public.store_info for select to anon, authenticated using (true);
drop policy if exists "store_info_admin" on public.store_info;
create policy "store_info_admin" on public.store_info for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "overrides_read" on public.product_overrides;
create policy "overrides_read" on public.product_overrides for select to anon, authenticated using (true);
drop policy if exists "overrides_admin" on public.product_overrides;
create policy "overrides_admin" on public.product_overrides for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "custom_read" on public.custom_products;
create policy "custom_read" on public.custom_products for select to anon, authenticated using (true);
drop policy if exists "custom_admin" on public.custom_products;
create policy "custom_admin" on public.custom_products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "sold_read" on public.product_sold;
create policy "sold_read" on public.product_sold for select to anon, authenticated using (true);
drop policy if exists "sold_admin" on public.product_sold;
create policy "sold_admin" on public.product_sold for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Pedidos: el cliente ve los suyos; el admin ve y gestiona todos. Los pedidos nuevos entran SOLO por place_order().
drop policy if exists "orders_select" on public.orders;
create policy "orders_select" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists "orders_admin_write" on public.orders;
create policy "orders_admin_write" on public.orders for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order_items_select" on public.order_items;
create policy "order_items_select" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.code = order_code and (o.user_id = (select auth.uid()) or public.is_admin())));
drop policy if exists "order_items_admin_write" on public.order_items;
create policy "order_items_admin_write" on public.order_items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Reseñas: todos las leen; se publican solo con submit_review(); el autor o el admin pueden borrarlas
drop policy if exists "reviews_read" on public.reviews;
create policy "reviews_read" on public.reviews for select to anon, authenticated using (true);
drop policy if exists "reviews_delete" on public.reviews;
create policy "reviews_delete" on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- Permisos de tabla (RLS decide qué filas). Los datos privados no se exponen a visitantes sin sesión.
grant usage on schema public to anon, authenticated;

revoke all on public.profiles, public.admins, public.orders, public.order_items from anon;
revoke insert, update, delete on public.admins from authenticated;
revoke insert, update, delete on public.reviews from authenticated;
grant delete on public.reviews to authenticated;

grant select on public.store_info, public.product_overrides, public.custom_products,
                public.product_sold, public.reviews to anon, authenticated;

-- Reseñas: el código del pedido NO es público (cualquiera puede leer las reseñas, pero solo estas columnas).
revoke select on public.reviews from anon, authenticated;
grant select (id, product, rating, text, author, user_id, created_at) on public.reviews to anon, authenticated;
grant insert, update, delete on public.store_info, public.product_overrides, public.custom_products,
                public.product_sold to authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.orders, public.order_items to authenticated;
grant select on public.admins to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Funciones: solo clientes con sesión pueden comprar, reseñar o borrar su cuenta
revoke all on function public.place_order(jsonb, text, text, text, text, text, text, text, numeric) from public, anon;
revoke all on function public.check_purchase_code(text)                        from public, anon;
revoke all on function public.submit_review(text, text, integer, text)         from public, anon;
revoke all on function public.delete_my_account()                              from public, anon;
grant execute on function public.place_order(jsonb, text, text, text, text, text, text, text, numeric) to authenticated;
grant execute on function public.check_purchase_code(text)                        to authenticated;
grant execute on function public.submit_review(text, text, integer, text)         to authenticated;
grant execute on function public.delete_my_account()                              to authenticated;
grant execute on function public.stock_of(text)                                   to anon, authenticated;
grant execute on function public.is_admin()                                       to anon, authenticated;


-- ---------------------------------------------------------------------
-- 7. SI YA EXISTÍAN USUARIOS: crear sus perfiles y activar al admin
-- ---------------------------------------------------------------------
insert into public.profiles (id, correo, nombre, telefono)
select u.id, lower(coalesce(u.email, '')),
       coalesce(u.raw_user_meta_data ->> 'nombre', ''), coalesce(u.raw_user_meta_data ->> 'telefono', '')
from auth.users u
on conflict (id) do nothing;

insert into public.admins (user_id)
select u.id from auth.users u
where lower(coalesce(u.email, '')) = 'rogersavinon@gmail.com' and u.email_confirmed_at is not null
on conflict do nothing;
