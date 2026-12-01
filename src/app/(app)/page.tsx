import Link from "next/link";
import { Plus } from "lucide-react";
import { crearClienteServidor } from "@/lib/supabase/server";
import { requerirUsuario } from "@/lib/sesion";
import { formatoCantidad, formatoHora, formatoSoles, hoyLima, inicioDelDiaLima, saludo } from "@/lib/formato";
import type { Producto } from "@/lib/tipos";

export const metadata = { title: "Inicio" };

const ETIQUETA_PAGO: Record<string, string> = {
  efectivo: "Efectivo",
  yape: "Yape",
  plin: "Plin",
  tarjeta: "Tarjeta",
  fiado: "Fiado",
};

export default async function InicioPage({ searchParams }: PageProps<"/">) {
  const perfil = await requerirUsuario();
  const esAdmin = perfil.rol === "admin";
  const { aviso } = await searchParams;
  const supabase = await crearClienteServidor();

  const [ventasHoy, ultimas, porReponer, saldos, valor] = await Promise.all([
    supabase.from("ventas").select("total").eq("estado", "registrada").gte("creado_en", inicioDelDiaLima()),
    supabase
      .from("ventas")
      .select("id, numero, total, estado, creado_en, venta_pagos(forma_pago)")
      .order("creado_en", { ascending: false })
      .limit(5),
    supabase
      .from("v_productos")
      .select("id, nombre, unidad, stock, stock_minimo")
      .eq("activo", true)
      .eq("bajo_minimo", true)
      .order("stock", { ascending: true })
      .limit(8),
    supabase.from("v_saldo_clientes").select("saldo, proxima_fecha_limite").gt("saldo", 0),
    esAdmin ? supabase.from("v_productos_admin").select("valor_inventario").eq("activo", true) : Promise.resolve({ data: null }),
  ]);

  const totalHoy = (ventasHoy.data ?? []).reduce((s, v) => s + Number(v.total), 0);
  const nVentas = ventasHoy.data?.length ?? 0;
  const porCobrar = (saldos.data ?? []).reduce((s, c) => s + Number(c.saldo), 0);
  const hoy = hoyLima();
  const vencidos = (saldos.data ?? []).filter((c) => c.proxima_fecha_limite && c.proxima_fecha_limite < hoy).length;
  const reponer = (porReponer.data ?? []) as Pick<Producto, "id" | "nombre" | "unidad" | "stock" | "stock_minimo">[];
  const valorInventario = (valor.data ?? []).reduce((s: number, p: { valor_inventario: number }) => s + Number(p.valor_inventario ?? 0), 0);

  const tarjetas = [
    { titulo: "Ventas de hoy", valor: formatoSoles(totalHoy), detalle: `${nVentas} ${nVentas === 1 ? "venta" : "ventas"}`, destacada: true },
    {
      titulo: "Por cobrar (fiado)",
      valor: formatoSoles(porCobrar),
      detalle: vencidos ? `${vencidos} ${vencidos === 1 ? "cliente con deuda vencida" : "clientes con deuda vencida"}` : "Sin deudas vencidas",
    },
    { titulo: "Productos por reponer", valor: String(reponer.length), detalle: "en o bajo su stock mínimo" },
    ...(esAdmin ? [{ titulo: "Valor del inventario", valor: formatoSoles(valorInventario), detalle: "a costo promedio" }] : []),
  ];

  return (
    <>
      {aviso === "solo-admin" && (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800" role="status">
          Esa opción es solo para el administrador.
        </p>
      )}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {saludo()}, {perfil.nombre.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-500">Así va la bodega hoy.</p>
        </div>
        <Link href="/vender" className="btn-primario w-full text-base sm:w-auto">
          <Plus className="h-5 w-5" aria-hidden /> Nueva venta
        </Link>
      </div>

      <section className={`grid grid-cols-2 gap-3 ${esAdmin ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {tarjetas.map((t) => (
          <div
            key={t.titulo}
            className={`rounded-xl p-4 shadow-sm ${t.destacada ? "bg-marca-600 text-white" : "border border-slate-200 bg-white"}`}
          >
            <p className={`text-xs ${t.destacada ? "text-marca-100" : "text-slate-500"}`}>{t.titulo}</p>
            <p className="mt-1 text-2xl font-bold tracking-tight">{t.valor}</p>
            <p className={`mt-1 text-xs ${t.destacada ? "text-marca-100" : "text-slate-500"}`}>{t.detalle}</p>
          </div>
        ))}
      </section>

      <section className="mt-5 grid gap-4 lg:grid-cols-2">
        <div className="tarjeta overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold">Por reponer</h2>
            <Link href="/productos?filtro=reponer" className="text-xs text-marca-700 underline">
              Ver productos
            </Link>
          </div>
          {reponer.length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-500">Todo en orden: ningún producto está bajo su stock mínimo.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Producto</th>
                  <th className="px-4 py-2 text-right font-medium">Stock</th>
                  <th className="px-4 py-2 text-right font-medium">Mínimo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reponer.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5">{p.nombre}</td>
                    <td className="px-4 py-2.5 text-right">
                      {Number(p.stock) <= 0 ? (
                        <span className="insignia bg-red-50 text-red-700">Agotado</span>
                      ) : (
                        <span className="font-semibold text-amber-700">{formatoCantidad(p.stock, p.unidad)}</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-500">{formatoCantidad(p.stock_minimo, p.unidad)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="tarjeta overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="font-semibold">Últimas ventas</h2>
          </div>
          {(ultimas.data ?? []).length === 0 ? (
            <p className="px-4 py-6 text-sm text-slate-500">Aún no hay ventas. La pantalla de venta llega en la Semana 3.</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">N.º</th>
                  <th className="px-4 py-2 font-medium">Hora</th>
                  <th className="px-4 py-2 font-medium">Pago</th>
                  <th className="px-4 py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(ultimas.data ?? []).map((v) => (
                  <tr key={v.id} className={v.estado === "anulada" ? "text-slate-400 line-through" : ""}>
                    <td className="px-4 py-2.5 font-mono text-xs">{v.numero}</td>
                    <td className="px-4 py-2.5">{formatoHora(v.creado_en)}</td>
                    <td className="px-4 py-2.5">
                      {(v.venta_pagos ?? []).map((p: { forma_pago: string }) => ETIQUETA_PAGO[p.forma_pago]).join(" + ")}
                    </td>
                    <td className="px-4 py-2.5 text-right">{formatoSoles(v.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
