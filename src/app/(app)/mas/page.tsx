import Link from "next/link";
import { ChevronRight } from "lucide-react";
import Encabezado from "@/components/Encabezado";
import { itemsVisibles, RUTAS_MAS } from "@/lib/navegacion";
import { requerirUsuario } from "@/lib/sesion";

export const metadata = { title: "Más" };

/** Menú «Más» del celular (prototipo 19). */
export default async function MasPage() {
  const perfil = await requerirUsuario();
  const esAdmin = perfil.rol === "admin";
  const items = itemsVisibles(esAdmin).filter((i) => RUTAS_MAS.includes(i.href));

  return (
    <>
      <Encabezado titulo="Más" />
      <ul className="tarjeta divide-y divide-slate-100 overflow-hidden">
        {items.map((it) => {
          const Icono = it.icono;
          return (
            <li key={it.href}>
              <Link href={it.href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-slate-50">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-marca-50 text-marca-700">
                  <Icono className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{it.titulo}</span>
                  {it.descripcion && <span className="block text-xs text-slate-500">{it.descripcion}</span>}
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="tarjeta mt-4 p-4 text-sm">
        <p className="font-semibold">{perfil.nombre}</p>
        <p className="text-slate-500">
          {esAdmin ? "Administrador" : "Vendedor · no ve costos ni ganancias, no anula ventas ni cambia precios"}
        </p>
      </div>
    </>
  );
}
