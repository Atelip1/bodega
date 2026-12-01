# Sistema de Gestión de Bodega

Aplicación web (PC y celular) para ventas, inventario valorizado, fiado y caja de una bodega.
**Tecnología:** Next.js 16 · Supabase (Postgres + Auth + RLS) · Vercel · Tailwind CSS.

## Avance según el cronograma

| Semana | Entregable | Estado |
|---|---|---|
| 1 · Base del sistema y productos | E1 · 30/11/2026 | ✅ Implementado (ver abajo) |
| 2 · Inventario y compras | E2 · 07/12/2026 | Pendiente (pantallas «Próximamente») |
| 3 · Ventas y caja | E3 · 15/12/2026 | Pendiente |
| 4 · Fiado, reportes y entrega | E4 · 22/12/2026 | Pendiente |

### Semana 1 — qué incluye

| Tarea | Detalle | Requerimientos |
|---|---|---|
| 1. Proyecto | Next.js 16 + Supabase, listo para Vercel | — |
| 2. Base de datos | `supabase/migrations/001_esquema.sql`: **todas** las tablas del sistema (productos, categorías, costos, proveedores, clientes, compras, ventas, pagos, caja, movimientos de stock/kardex, cuenta del cliente, auditoría, historial de precios) con sus relaciones, restricciones y vistas | RF-INV-01/02, RNF-06 |
| 3. Sesión, roles y RLS | Login con correo y contraseña; roles **Administrador** y **Vendedor**; Row Level Security en todas las tablas; el costo está en una tabla aparte que el vendedor no puede leer; cierre de sesión a los 30 min de inactividad; pantalla Usuarios | RF-USU-01, 02, 04 · RNF-05 |
| 4. Diseño adaptable | Menú lateral en PC, pestañas inferiores + menú «Más» en celular, botones grandes, aviso sin internet | RNF-02, RNF-04, RNF-08 |
| 5. Productos y categorías | Código interno automático **P-00001**, precio de venta obligatorio, costo promedio solo lectura, margen, stock (calculado de movimientos), alerta de stock mínimo, búsqueda por nombre/código/código de barras, editar, desactivar, eliminar solo si no tiene movimientos; categorías | RF-PRD-01 a 05, 07 |

**Criterios de E1** (Gantt): se ingresa con ambos roles desde PC y celular · el vendedor no ve costos ·
un producto nuevo recibe P-00001 sin escribirlo · el precio de venta es obligatorio.

## Puesta en marcha

### 1. Supabase
1. Cree un proyecto en <https://supabase.com> (región São Paulo, la más cercana a Lima).
2. **SQL Editor → New query**: pegue todo `supabase/migrations/001_esquema.sql` y pulse **Run**.
3. **Authentication → Sign In / Providers → Email**: desactive *Allow new users to sign up*
   (solo el administrador crea cuentas).
4. **Authentication → Users → Add user**: cree el usuario del dueño con *Auto Confirm User*.
   **El primer usuario creado queda como Administrador.** Los siguientes nacen como vendedor
   *pendiente de activar* hasta que el administrador los active en la pantalla **Usuarios**.
5. (Opcional, solo para demostración) ejecute `supabase/datos_demo.sql`.

### 2. Local
```bash
cp .env.example .env.local   # complete URL y claves (Project Settings → API)
npm install
npm run dev                  # http://localhost:3000
```

### 3. Vercel
1. Suba el repositorio a GitHub e impórtelo en <https://vercel.com/new>.
2. En *Environment Variables* agregue `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   y `SUPABASE_SERVICE_ROLE_KEY`.
3. Deploy. En Supabase → Authentication → URL Configuration ponga la URL de Vercel como *Site URL*.

## Seguridad (resumen)
- Sin sesión no se ve nada (RLS en todas las tablas; las vistas exigen usuario activo).
- El vendedor **no puede** leer `productos_costo`, `movimientos_stock`, `venta_detalle` ni compras;
  ve los productos por `v_productos`, que no trae costos.
- Solo el administrador crea o edita productos, precios y categorías (también lo valida la base de datos).
- El código interno y el rol propio no se pueden cambiar; los cambios de precio quedan en
  `historial_precios` y `auditoria`.
- Ventas, compras y caja se grabarán mediante funciones en una sola transacción (semanas 2–3).

## Estructura
```
src/proxy.ts                    refresca la sesión y protege las rutas
src/lib/supabase/               clientes de Supabase (navegador y servidor)
src/lib/sesion.ts               requerirUsuario / requerirAdmin
src/components/Estructura.tsx   menú lateral, pestañas, inactividad, sin conexión
src/app/login                   inicio de sesión
src/app/(app)/                  pantallas: inicio, productos, categorías, usuarios, configuración, más…
supabase/migrations/            esquema de la base de datos
```
