-- =====================================================================
-- DATOS DE DEMOSTRACIÓN (opcional) · NO ejecutar en la bodega real.
-- Carga los productos del prototipo con stock inicial y costo, para
-- mostrar el entregable E1. Requiere haber creado ya el usuario admin.
-- Nota: si ejecuta esto, el primer producto que cree a mano será P-00015.
-- =====================================================================
do $$
declare
  v_admin uuid := (select id from public.perfiles where rol = 'admin' order by creado_en limit 1);
  r record;
  v_id bigint;
begin
  if v_admin is null then
    raise exception 'Primero cree el usuario administrador (Authentication > Add user).';
  end if;

  for r in
    select * from (values
      ('Arroz Costeño 750 g',      '7750243001234', 'Abarrotes', 'unidad', 4.20, 3.38, 26,   5,  false),
      ('Azúcar rubia',             null,            'Abarrotes', 'kg',     4.00, 3.19, 20,   5,  true),
      ('Aceite Primor 1 L',        '7751271001017', 'Abarrotes', 'unidad', 10.50, 8.60, 11,  4,  false),
      ('Leche Gloria tarro 400 g', '7751271012990', 'Lácteos',   'unidad', 4.30, 3.61, 31,   12, false),
      ('Pan francés',              null,            'Panadería', 'unidad', 0.25, 0.17, 72,   20, true),
      ('Huevos',                   null,            'Lácteos',   'kg',     8.50, 7.15, 5.9,  3,  true),
      ('Inca Kola 500 ml',         '7750182006284', 'Bebidas',   'unidad', 2.50, 1.85, 1,    12, false),
      ('Coca-Cola 1.5 L',          '7750182000589', 'Bebidas',   'unidad', 6.50, 5.10, 10,   6,  false),
      ('Agua San Luis 625 ml',     '7750182002576', 'Bebidas',   'unidad', 1.50, 0.95, 0,    12, false),
      ('Detergente Bolívar 450 g', '7751851004521', 'Limpieza',  'unidad', 6.80, 5.40, 7,    3,  false),
      ('Papel higiénico Suave x4', '7751491001243', 'Limpieza',  'unidad', 5.50, 4.20, 9,    4,  false),
      ('Galleta Soda Field',       '7750168001021', 'Golosinas', 'unidad', 0.80, 0.55, 40,   10, false),
      ('Fideos Don Vittorio 500 g','7751271021589', 'Abarrotes', 'unidad', 3.20, 2.48, 4,    10, false),
      ('Atún Florida 170 g',       '7750152000357', 'Abarrotes', 'unidad', 6.20, 4.90, 15,   5,  false)
    ) as t(nombre, barras, categoria, unidad, precio, costo, stock, minimo, por_monto)
  loop
    -- Re-ejecutable: si ya existe un producto con ese nombre o código de barras, se salta
    continue when exists (
      select 1 from public.productos
      where lower(nombre) = lower(r.nombre) or (r.barras is not null and codigo_barras = r.barras)
    );

    insert into public.productos (nombre, codigo_barras, categoria_id, unidad, precio_venta, stock_minimo, venta_por_monto)
    values (r.nombre, r.barras, (select id from public.categorias where nombre = r.categoria), r.unidad, r.precio, r.minimo, r.por_monto)
    returning id into v_id;

    update public.productos_costo set costo_promedio = r.costo where producto_id = v_id;
    if r.stock > 0 then
      insert into public.movimientos_stock (producto_id, tipo, cantidad, costo_unitario, motivo, documento_tipo, usuario_id)
      values (v_id, 'INICIAL', r.stock, r.costo, 'Datos de demostración', 'carga_inicial', v_admin);
    end if;
  end loop;
end $$;
