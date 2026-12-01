export type Rol = "admin" | "vendedor";
export type Unidad = "unidad" | "kg" | "litro";

export interface Perfil {
  id: string;
  nombre: string;
  email: string | null;
  rol: Rol;
  activo: boolean;
  creado_en: string;
}

export interface Negocio {
  id: number;
  nombre: string;
  direccion: string | null;
  telefono: string | null;
  ruc: string | null;
  mensaje_ticket: string | null;
  plazo_fiado_dias: number;
  margen_minimo: number;
}

export interface Categoria {
  id: number;
  nombre: string;
  activo: boolean;
}

/** Fila de v_productos (visible para todos, sin costos). */
export interface Producto {
  id: number;
  codigo: string;
  codigo_barras: string | null;
  nombre: string;
  categoria_id: number | null;
  categoria: string | null;
  marca: string | null;
  unidad: Unidad;
  precio_venta: number;
  stock_minimo: number;
  venta_por_monto: boolean;
  activo: boolean;
  stock: number;
  bajo_minimo: boolean;
}

/** Fila de v_productos_admin (solo administrador). */
export interface ProductoAdmin extends Producto {
  costo_promedio: number;
  margen: number | null;
  valor_inventario: number;
}
