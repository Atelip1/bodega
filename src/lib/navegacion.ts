import {
  ArrowDownToLine,
  BookOpen,
  Boxes,
  ChartColumn,
  FileSpreadsheet,
  HandCoins,
  House,
  Layers,
  Plus,
  Settings,
  Tags,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface ItemMenu {
  href: string;
  titulo: string;
  descripcion?: string;
  icono: LucideIcon;
  soloAdmin?: boolean;
}

export interface GrupoMenu {
  grupo?: string;
  items: ItemMenu[];
}

/** Menú lateral (PC) según el prototipo. */
export const MENU: GrupoMenu[] = [
  {
    items: [
      { href: "/", titulo: "Inicio", icono: House },
      { href: "/vender", titulo: "Nueva venta", icono: Plus },
    ],
  },
  {
    grupo: "Inventario",
    items: [
      { href: "/productos", titulo: "Productos", descripcion: "Maestro de productos", icono: Boxes },
      { href: "/categorias", titulo: "Categorías", descripcion: "Abarrotes, bebidas, lácteos…", icono: Tags },
      { href: "/inventario", titulo: "Inventario valorizado", descripcion: "Cuánto hay de qué y cuánto vale", icono: Layers, soloAdmin: true },
      { href: "/kardex", titulo: "Kardex valorizado", descripcion: "Movimientos por producto", icono: BookOpen, soloAdmin: true },
      { href: "/compras", titulo: "Compras", descripcion: "Mercadería que llega", icono: ArrowDownToLine, soloAdmin: true },
    ],
  },
  {
    grupo: "Dinero",
    items: [
      { href: "/fiado", titulo: "Fiado y clientes", descripcion: "Deudas, abonos y estado de cuenta", icono: HandCoins },
      { href: "/caja", titulo: "Caja", descripcion: "Apertura, gastos y cierre", icono: Wallet },
      { href: "/reportes", titulo: "Reportes", descripcion: "Ventas, ganancia y más vendidos", icono: ChartColumn, soloAdmin: true },
    ],
  },
  {
    grupo: "Configuración",
    items: [
      { href: "/carga-inicial", titulo: "Carga inicial", descripcion: "Importar desde Excel", icono: FileSpreadsheet, soloAdmin: true },
      { href: "/usuarios", titulo: "Usuarios", descripcion: "Administrador y vendedores", icono: Users, soloAdmin: true },
      { href: "/configuracion", titulo: "Datos del negocio", descripcion: "Nombre, dirección y ticket", icono: Settings, soloAdmin: true },
    ],
  },
];

/** Pestañas inferiores en celular. */
export const PESTANAS = ["/", "/vender", "/productos", "/fiado", "/mas"] as const;

/** Lo que aparece en «Más» (celular). */
export const RUTAS_MAS = [
  "/caja",
  "/compras",
  "/inventario",
  "/kardex",
  "/reportes",
  "/categorias",
  "/carga-inicial",
  "/usuarios",
  "/configuracion",
];

export function itemsVisibles(esAdmin: boolean): ItemMenu[] {
  return MENU.flatMap((g) => g.items).filter((i) => esAdmin || !i.soloAdmin);
}
