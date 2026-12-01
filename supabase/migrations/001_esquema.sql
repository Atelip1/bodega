-- =====================================================================
-- Sistema de Gestión de Bodega · Esquema de base de datos (Supabase)
-- Semana 1 · Tarea 2 (tablas y relaciones) + Tarea 3 (roles y RLS)
-- Ejecutar completo en: Supabase > SQL Editor > New query > Run
-- Es idempotente en lo posible: se puede volver a ejecutar en una BD vacía.
-- =====================================================================

set timezone to 'America/Lima';

-- ---------------------------------------------------------------------
-- 1. Configuración del negocio (RF-USU-04) · fila única
-- ---------------------------------------------------------------------
create table if not exists public.negocio (
  id               int primary key default 1 check (id = 1),
  nombre           text not null default 'Mi Bodega',
  direccion        text,
  telefono         text,
  ruc              text,
  mensaje_ticket   text default '¡Gracias por su compra!',
  plazo_fiado_dias int  not null default 15 check (plazo_fiado_dias between 1 and 365),
  margen_minimo    numeric(5,2) not null default 10 check (margen_minimo >= 0),
  actualizado_en   timestamptz not null default now()
);
insert into public.negocio (id) values (1) on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 2. Usuarios y roles (RF-USU-01, RF-USU-02)
-- ---------------------------------------------------------------------
create table if not exists public.perfiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nombre     text not null default '',
  email      text,
  rol        text not null default 'vendedor' check (rol in ('admin', 'vendedor')),
  activo     boolean not null default true,
  creado_en  timestamptz not null default now()
);

-- ¿El usuario actual es administrador activo?
create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.perfiles
    where id = auth.uid() and rol = 'admin' and activo
  );
$$;

-- ¿El usuario actual tiene un perfil activo (admin o vendedor)?
create or replace function public.es_usuario_activo()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.perfiles where id = auth.uid() and activo
  );
$$;

-- Al crear un usuario en Supabase Auth se crea su perfil.
-- El PRIMER usuario del sistema queda como administrador activo.
-- Los demás nacen como vendedor INACTIVO: el rol nunca se toma de los datos
-- de registro, y solo un admin los activa (pantalla Usuarios) para que nadie
-- se dé acceso a sí mismo.
create or replace function public.crear_perfil_nuevo_usuario()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_primero boolean;
begin
  v_primero := not exists (select 1 from public.perfiles where rol = 'admin');

  insert into public.perfiles (id, nombre, email, rol, activo)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'nombre', ''), split_part(new.email, '@', 1)),
    new.email,
    case when v_primero then 'admin' else 'vendedor' end,
    v_primero
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists trg_auth_nuevo_usuario on auth.users;
create trigger trg_auth_nuevo_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil_nuevo_usuario();

-- Un vendedor no puede cambiarse a sí mismo el rol: solo un admin edita perfiles.
-- Además, el admin no puede quitarse a sí mismo el rol (evita quedarse sin admin).
create or replace function public.proteger_perfil()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if new.id = auth.uid() and (new.rol <> old.rol or new.activo <> old.activo) then
    raise exception 'No puede cambiar su propio rol ni desactivarse.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_proteger_perfil on public.perfiles;
create trigger trg_proteger_perfil
  before update on public.perfiles
  for each row execute function public.proteger_perfil();

-- ---------------------------------------------------------------------
-- 3. Auditoría (RF-USU-03)
-- ---------------------------------------------------------------------
create table if not exists public.auditoria (
  id          bigint generated always as identity primary key,
  tabla       text not null,
  accion      text not null,
  registro_id text,
  detalle     jsonb,
  usuario_id  uuid default auth.uid() references public.perfiles (id),
  fecha       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 4. Productos y categorías (RF-PRD-01 a 05, 07)
-- ---------------------------------------------------------------------
create table if not exists public.categorias (
  id         bigint generated always as identity primary key,
  nombre     text not null,
  activo     boolean not null default true,
  creado_en  timestamptz not null default now()
);
create unique index if not exists categorias_nombre_uk on public.categorias (lower(nombre));

-- Código interno autogenerado: P-00001, P-00002, ...
create sequence if not exists public.productos_codigo_seq start 1;

create table if not exists public.productos (
  id              bigint generated always as identity primary key,
  codigo          text not null unique
                  default ('P-' || lpad(nextval('public.productos_codigo_seq')::text, 5, '0')),
  codigo_barras   text unique,
  nombre          text not null check (length(trim(nombre)) > 0),
  categoria_id    bigint references public.categorias (id) on delete restrict,
  marca           text,
  unidad          text not null default 'unidad' check (unidad in ('unidad', 'kg', 'litro')),
  precio_venta    numeric(10,2) not null check (precio_venta > 0),
  stock_minimo    numeric(12,3) not null default 0 check (stock_minimo >= 0),
  venta_por_monto boolean not null default false,
  activo          boolean not null default true,
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  -- En productos por unidad el stock mínimo es entero
  constraint productos_minimo_entero check (unidad <> 'unidad' or stock_minimo = trunc(stock_minimo))
);
create index if not exists productos_nombre_idx on public.productos (lower(nombre));
create index if not exists productos_categoria_idx on public.productos (categoria_id);
alter sequence public.productos_codigo_seq owned by public.productos.codigo;

-- Costo promedio: tabla aparte para que el vendedor NUNCA pueda leerlo (RF-USU-02).
-- Solo lectura para el admin; lo actualiza el sistema con cada compra (semana 2).
create table if not exists public.productos_costo (
  producto_id    bigint primary key references public.productos (id) on delete cascade,
  costo_promedio numeric(12,4) not null default 0 check (costo_promedio >= 0),
  actualizado_en timestamptz not null default now()
);

-- Historial de precios (RF-PRD-07)
create table if not exists public.historial_precios (
  id              bigint generated always as identity primary key,
  producto_id     bigint not null references public.productos (id) on delete cascade,
  precio_anterior numeric(10,2) not null,
  precio_nuevo    numeric(10,2) not null,
  usuario_id      uuid default auth.uid() references public.perfiles (id),
  fecha           timestamptz not null default now()
);

create or replace function public.productos_antes_de_guardar()
returns trigger
language plpgsql
as $$
begin
  new.nombre := trim(new.nombre);
  new.codigo_barras := nullif(trim(coalesce(new.codigo_barras, '')), '');
  if tg_op = 'UPDATE' then
    new.codigo := old.codigo;           -- el código interno no se cambia nunca
    new.creado_en := old.creado_en;
    new.actualizado_en := now();
  end if;
  return new;
end;
$$;

drop trigger if exists trg_productos_antes on public.productos;
create trigger trg_productos_antes
  before insert or update on public.productos
  for each row execute function public.productos_antes_de_guardar();

create or replace function public.productos_despues_de_guardar()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.productos_costo (producto_id) values (new.id) on conflict do nothing;
    insert into public.auditoria (tabla, accion, registro_id, detalle)
    values ('productos', 'CREAR', new.id::text, jsonb_build_object('codigo', new.codigo, 'nombre', new.nombre, 'precio_venta', new.precio_venta));
  elsif tg_op = 'UPDATE' then
    if new.precio_venta <> old.precio_venta then
      insert into public.historial_precios (producto_id, precio_anterior, precio_nuevo)
      values (new.id, old.precio_venta, new.precio_venta);
      insert into public.auditoria (tabla, accion, registro_id, detalle)
      values ('productos', 'CAMBIO_PRECIO', new.id::text,
              jsonb_build_object('codigo', new.codigo, 'anterior', old.precio_venta, 'nuevo', new.precio_venta));
    end if;
    if new.activo <> old.activo then
      insert into public.auditoria (tabla, accion, registro_id, detalle)
      values ('productos', case when new.activo then 'ACTIVAR' else 'DESACTIVAR' end, new.id::text,
              jsonb_build_object('codigo', new.codigo));
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_productos_despues on public.productos;
create trigger trg_productos_despues
  after insert or update on public.productos
  for each row execute function public.productos_despues_de_guardar();

-- ---------------------------------------------------------------------
-- 5. Proveedores y clientes (RF-PRO-01, RF-CLI-01)
-- ---------------------------------------------------------------------
create table if not exists public.proveedores (
  id           bigint generated always as identity primary key,
  razon_social text not null,
  ruc          text unique check (ruc is null or ruc ~ '^[0-9]{11}$'),
  contacto     text,
  telefono     text,
  dias_visita  text,
  activo       boolean not null default true,
  creado_en    timestamptz not null default now()
);

create table if not exists public.clientes (
  id             bigint generated always as identity primary key,
  nombre         text not null,
  apodo          text,
  telefono       text,
  direccion      text,
  dni            text check (dni is null or dni ~ '^[0-9]{8}$'),
  limite_credito numeric(10,2) not null default 0 check (limite_credito >= 0),
  bloqueado      boolean not null default false,
  activo         boolean not null default true,
  creado_en      timestamptz not null default now()
);
create index if not exists clientes_nombre_idx on public.clientes (lower(nombre));

-- ---------------------------------------------------------------------
-- 6. Caja (RF-CAJ-01 a 07)
-- ---------------------------------------------------------------------
create table if not exists public.cajas (
  id                bigint generated always as identity primary key,
  estado            text not null default 'abierta' check (estado in ('abierta', 'cerrada')),
  monto_inicial     numeric(10,2) not null default 0 check (monto_inicial >= 0),
  abierta_en        timestamptz not null default now(),
  usuario_apertura  uuid not null default auth.uid() references public.perfiles (id),
  cerrada_en        timestamptz,
  usuario_cierre    uuid references public.perfiles (id),
  efectivo_esperado numeric(10,2),
  efectivo_contado  numeric(10,2),
  diferencia        numeric(10,2),
  cierre_tardio     boolean not null default false
);
-- Solo puede haber UNA caja abierta a la vez
create unique index if not exists cajas_una_abierta_uk on public.cajas ((true)) where estado = 'abierta';

create table if not exists public.caja_movimientos (
  id          bigint generated always as identity primary key,
  caja_id     bigint not null references public.cajas (id) on delete restrict,
  tipo        text not null check (tipo in ('VENTA', 'ABONO', 'GASTO', 'RETIRO', 'PAGO_PROVEEDOR', 'ANULACION_VENTA', 'COMPRA_CONTADO')),
  forma_pago  text not null default 'efectivo' check (forma_pago in ('efectivo', 'yape', 'plin', 'tarjeta')),
  monto       numeric(10,2) not null,             -- + entra dinero, − sale dinero
  concepto    text,
  documento_tipo text,
  documento_id   bigint,
  usuario_id  uuid not null default auth.uid() references public.perfiles (id),
  fecha       timestamptz not null default now()
);
create index if not exists caja_mov_caja_idx on public.caja_movimientos (caja_id);

-- ---------------------------------------------------------------------
-- 7. Compras a proveedores (RF-COM-01 a 06)
-- ---------------------------------------------------------------------
create table if not exists public.compras (
  id               bigint generated always as identity primary key,
  proveedor_id     bigint references public.proveedores (id) on delete restrict,
  fecha            date not null default (now() at time zone 'America/Lima')::date,
  tipo_documento   text not null default 'boleta' check (tipo_documento in ('boleta', 'factura', 'guia', 'otro')),
  numero_documento text,
  condicion        text not null default 'contado' check (condicion in ('contado', 'credito')),
  total            numeric(12,2) not null default 0 check (total >= 0),
  estado           text not null default 'registrada' check (estado in ('registrada', 'anulada')),
  usuario_id       uuid not null default auth.uid() references public.perfiles (id),
  creado_en        timestamptz not null default now()
);

create table if not exists public.compra_detalle (
  id            bigint generated always as identity primary key,
  compra_id     bigint not null references public.compras (id) on delete cascade,
  producto_id   bigint not null references public.productos (id) on delete restrict,
  cantidad      numeric(12,3) not null check (cantidad > 0),
  precio_compra numeric(12,4) not null check (precio_compra > 0),
  subtotal      numeric(12,2) generated always as (round(cantidad * precio_compra, 2)) stored
);
create index if not exists compra_det_compra_idx on public.compra_detalle (compra_id);

create table if not exists public.pagos_proveedor (
  id           bigint generated always as identity primary key,
  proveedor_id bigint not null references public.proveedores (id) on delete restrict,
  compra_id    bigint references public.compras (id) on delete restrict,
  monto        numeric(12,2) not null check (monto > 0),
  caja_id      bigint references public.cajas (id),
  usuario_id   uuid not null default auth.uid() references public.perfiles (id),
  fecha        timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 8. Ventas (RF-VEN-01 a 12)
-- ---------------------------------------------------------------------
create sequence if not exists public.ventas_numero_seq start 1;

create table if not exists public.ventas (
  id                bigint generated always as identity primary key,
  numero            text not null unique
                    default ('V-' || lpad(nextval('public.ventas_numero_seq')::text, 4, '0')),
  caja_id           bigint not null references public.cajas (id) on delete restrict,
  cliente_id        bigint references public.clientes (id) on delete restrict,
  total             numeric(10,2) not null check (total >= 0),
  descuento         numeric(10,2) not null default 0 check (descuento >= 0),
  estado            text not null default 'registrada' check (estado in ('registrada', 'anulada')),
  motivo_anulacion  text,
  anulada_por       uuid references public.perfiles (id),
  anulada_en        timestamptz,
  usuario_id        uuid not null default auth.uid() references public.perfiles (id),
  creado_en         timestamptz not null default now()
);
create index if not exists ventas_fecha_idx on public.ventas (creado_en);
alter sequence public.ventas_numero_seq owned by public.ventas.numero;

create table if not exists public.venta_detalle (
  id              bigint generated always as identity primary key,
  venta_id        bigint not null references public.ventas (id) on delete cascade,
  producto_id     bigint references public.productos (id) on delete restrict,  -- null = «Varios»
  descripcion     text,
  cantidad        numeric(12,3) not null check (cantidad > 0),
  precio_unitario numeric(10,4) not null check (precio_unitario >= 0),
  costo_unitario  numeric(12,4) not null default 0,
  subtotal        numeric(10,2) not null check (subtotal >= 0)
);
create index if not exists venta_det_venta_idx on public.venta_detalle (venta_id);

create table if not exists public.venta_pagos (
  id         bigint generated always as identity primary key,
  venta_id   bigint not null references public.ventas (id) on delete cascade,
  forma_pago text not null check (forma_pago in ('efectivo', 'yape', 'plin', 'tarjeta', 'fiado')),
  monto      numeric(10,2) not null check (monto > 0),
  recibido   numeric(10,2),
  vuelto     numeric(10,2)
);

-- ---------------------------------------------------------------------
-- 9. Movimientos de stock / kardex (RF-INV-01, 02, 04, 05)
--    El stock NUNCA se guarda: se calcula sumando estos movimientos.
-- ---------------------------------------------------------------------
create table if not exists public.movimientos_stock (
  id             bigint generated always as identity primary key,
  producto_id    bigint not null references public.productos (id) on delete restrict,
  tipo           text not null check (tipo in ('INICIAL', 'ENTRADA', 'VENTA', 'AJUSTE', 'MERMA',
                                               'DEVOLUCION', 'ANULACION_VENTA', 'ANULACION_COMPRA')),
  cantidad       numeric(12,3) not null check (cantidad <> 0),   -- + entra, − sale
  costo_unitario numeric(12,4) not null default 0,
  motivo         text,
  documento_tipo text,           -- 'compra', 'venta', 'ajuste', 'carga_inicial'
  documento_id   bigint,
  usuario_id     uuid not null default auth.uid() references public.perfiles (id),
  fecha          timestamptz not null default now(),
  constraint mov_ajuste_con_motivo check (tipo not in ('AJUSTE', 'MERMA') or length(trim(coalesce(motivo, ''))) > 0)
);
create index if not exists mov_producto_fecha_idx on public.movimientos_stock (producto_id, fecha);

-- ---------------------------------------------------------------------
-- 10. Fiado / cuenta corriente del cliente (RF-FIA-01 a 08, RF-IMP-03)
--     Saldo = saldo inicial + fiados − abonos
-- ---------------------------------------------------------------------
create table if not exists public.cuenta_cliente (
  id           bigint generated always as identity primary key,
  cliente_id   bigint not null references public.clientes (id) on delete restrict,
  tipo         text not null check (tipo in ('SALDO_INICIAL', 'FIADO', 'ABONO', 'ANULACION')),
  monto        numeric(10,2) not null check (monto <> 0),    -- + aumenta deuda, − la reduce
  venta_id     bigint references public.ventas (id) on delete restrict,
  fecha_limite date,
  forma_pago   text check (forma_pago is null or forma_pago in ('efectivo', 'yape', 'plin', 'tarjeta')),
  caja_id      bigint references public.cajas (id),
  usuario_id   uuid not null default auth.uid() references public.perfiles (id),
  fecha        timestamptz not null default now()
);
create index if not exists cuenta_cliente_idx on public.cuenta_cliente (cliente_id, fecha);

-- =====================================================================
-- VISTAS
-- =====================================================================

-- Stock actual por producto (RF-INV-01)
create or replace view public.v_stock as
select producto_id, sum(cantidad)::numeric(12,3) as stock
from public.movimientos_stock
group by producto_id;

-- Productos para TODOS los usuarios: sin costos (RF-USU-02).
-- Se ejecuta con permisos del dueño para poder mostrar el stock al vendedor
-- sin darle acceso a la tabla de movimientos (que contiene costos).
create or replace view public.v_productos as
select
  p.id, p.codigo, p.codigo_barras, p.nombre, p.categoria_id,
  c.nombre as categoria, p.marca, p.unidad, p.precio_venta, p.stock_minimo,
  p.venta_por_monto, p.activo, p.creado_en,
  coalesce(s.stock, 0)::numeric(12,3) as stock,
  (coalesce(s.stock, 0) <= p.stock_minimo) as bajo_minimo
from public.productos p
left join public.categorias c on c.id = p.categoria_id
left join public.v_stock s on s.producto_id = p.id
where public.es_usuario_activo();

-- Productos con costo y margen: SOLO administrador.
create or replace view public.v_productos_admin as
select
  v.*,
  pc.costo_promedio,
  case when v.precio_venta > 0 and pc.costo_promedio > 0
       then round((v.precio_venta - pc.costo_promedio) / v.precio_venta * 100, 1)
  end as margen,
  round(greatest(v.stock, 0) * pc.costo_promedio, 2) as valor_inventario
from public.v_productos v
join public.productos_costo pc on pc.producto_id = v.id
where public.es_admin();

-- Saldo de cada cliente (RF-FIA-02)
create or replace view public.v_saldo_clientes as
select
  cl.id, cl.nombre, cl.apodo, cl.telefono, cl.limite_credito, cl.bloqueado, cl.activo,
  coalesce(sum(cc.monto), 0)::numeric(10,2) as saldo,
  min(cc.fecha_limite) filter (where cc.tipo in ('FIADO', 'SALDO_INICIAL')) as proxima_fecha_limite
from public.clientes cl
left join public.cuenta_cliente cc on cc.cliente_id = cl.id
where public.es_usuario_activo()
group by cl.id;

revoke all on public.v_stock, public.v_productos, public.v_productos_admin, public.v_saldo_clientes from anon;
grant select on public.v_productos, public.v_productos_admin, public.v_saldo_clientes to authenticated;
revoke all on public.v_stock from authenticated;

-- =====================================================================
-- SEGURIDAD: Row Level Security (RNF-05)
--   · anon (sin sesión): no ve nada.
--   · vendedor: lee productos/categorías/clientes, NO ve costos ni ganancias.
--   · admin: todo.
--   Las ventas, compras y caja se grabarán con funciones (semanas 2 y 3)
--   para que cada operación sea una sola transacción (RNF-06).
-- =====================================================================
alter table public.negocio            enable row level security;
alter table public.perfiles           enable row level security;
alter table public.auditoria          enable row level security;
alter table public.categorias         enable row level security;
alter table public.productos          enable row level security;
alter table public.productos_costo    enable row level security;
alter table public.historial_precios  enable row level security;
alter table public.proveedores        enable row level security;
alter table public.clientes           enable row level security;
alter table public.cajas              enable row level security;
alter table public.caja_movimientos   enable row level security;
alter table public.compras            enable row level security;
alter table public.compra_detalle     enable row level security;
alter table public.pagos_proveedor    enable row level security;
alter table public.ventas             enable row level security;
alter table public.venta_detalle      enable row level security;
alter table public.venta_pagos        enable row level security;
alter table public.movimientos_stock  enable row level security;
alter table public.cuenta_cliente     enable row level security;

-- Borra políticas previas para poder re-ejecutar el script
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- negocio
create policy negocio_leer   on public.negocio for select to authenticated using (public.es_usuario_activo());
create policy negocio_editar on public.negocio for update to authenticated using (public.es_admin()) with check (public.es_admin());

-- perfiles: cada uno ve el suyo; el admin ve y edita todos
create policy perfiles_leer   on public.perfiles for select to authenticated using (id = auth.uid() or public.es_admin());
create policy perfiles_editar on public.perfiles for update to authenticated using (public.es_admin()) with check (public.es_admin());

-- auditoría: solo admin lee; se escribe por triggers
create policy auditoria_leer on public.auditoria for select to authenticated using (public.es_admin());

-- categorías
create policy categorias_leer     on public.categorias for select to authenticated using (public.es_usuario_activo());
create policy categorias_crear    on public.categorias for insert to authenticated with check (public.es_admin());
create policy categorias_editar   on public.categorias for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy categorias_eliminar on public.categorias for delete to authenticated using (public.es_admin());

-- productos: todos leen; solo admin crea/edita/elimina (el vendedor no cambia precios)
create policy productos_leer     on public.productos for select to authenticated using (public.es_usuario_activo());
create policy productos_crear    on public.productos for insert to authenticated with check (public.es_admin());
create policy productos_editar   on public.productos for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy productos_eliminar on public.productos for delete to authenticated using (public.es_admin());

-- costos e historial de precios: solo admin (y solo lectura; los escribe el sistema)
create policy costos_leer    on public.productos_costo   for select to authenticated using (public.es_admin());
create policy historial_leer on public.historial_precios for select to authenticated using (public.es_admin());

-- proveedores, compras y pagos a proveedor: solo admin
create policy proveedores_admin on public.proveedores     for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy compras_admin     on public.compras         for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy compra_det_admin  on public.compra_detalle  for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy pagos_prov_admin  on public.pagos_proveedor for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- clientes: todos leen y registran (para fiar); solo admin edita y elimina
create policy clientes_leer     on public.clientes for select to authenticated using (public.es_usuario_activo());
create policy clientes_crear    on public.clientes for insert to authenticated with check (public.es_usuario_activo());
create policy clientes_editar   on public.clientes for update to authenticated using (public.es_admin()) with check (public.es_admin());
create policy clientes_eliminar on public.clientes for delete to authenticated using (public.es_admin());

-- caja: todos la ven (la usan al vender); se modifica con funciones
create policy cajas_leer     on public.cajas            for select to authenticated using (public.es_usuario_activo());
create policy caja_mov_leer  on public.caja_movimientos for select to authenticated using (public.es_usuario_activo());

-- ventas: todos ven cabecera y pagos; el detalle (tiene costo) solo admin
create policy ventas_leer      on public.ventas        for select to authenticated using (public.es_usuario_activo());
create policy venta_pagos_leer on public.venta_pagos   for select to authenticated using (public.es_usuario_activo());
create policy venta_det_leer   on public.venta_detalle for select to authenticated using (public.es_admin());

-- movimientos de stock (tienen costo): solo admin. El stock se ve por v_productos.
create policy movimientos_leer on public.movimientos_stock for select to authenticated using (public.es_admin());

-- cuenta del cliente: todos leen; se escribe con funciones
create policy cuenta_leer on public.cuenta_cliente for select to authenticated using (public.es_usuario_activo());

-- =====================================================================
-- DATOS INICIALES
-- =====================================================================
insert into public.categorias (nombre)
select x from unnest(array['Abarrotes', 'Bebidas', 'Lácteos', 'Limpieza', 'Golosinas', 'Panadería', 'Cuidado personal']) as x
where not exists (select 1 from public.categorias c where lower(c.nombre) = lower(x));
