"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Plus, Search } from "lucide-react";
import Encabezado from "@/components/Encabezado";
import Modal from "@/components/Modal";
import { ETIQUETA_UNIDAD, formatoCantidad, formatoSoles, normalizar } from "@/lib/formato";
import type { Categoria, ProductoAdmin } from "@/lib/tipos";
import FormularioProducto from "./FormularioProducto";

interface Props {
  esAdmin: boolean;
  productos: ProductoAdmin[];
  categorias: Categoria[];
  soloReponer: boolean;
  error?: string;
}

function Stock({ p }: { p: ProductoAdmin }) {
  const s = Number(p.stock);
  if (s <= 0) return <span className="insignia bg-red-50 text-red-700">Agotado</span>;
  const texto = formatoCantidad(s, p.unidad);
  if (p.bajo_minimo) return <span className="insignia bg-amber-50 text-amber-700">{texto}</span>;
  return <span>{texto}</span>;
}

function Estado({ activo }: { activo: boolean }) {
  return activo ? (
    <span className="insignia bg-emerald-50 text-emerald-700">Activo</span>
  ) : (
    <span className="insignia bg-slate-100 text-slate-500">Inactivo</span>
  );
}

function Precio({ p }: { p: ProductoAdmin }) {
  return (
    <>
      {formatoSoles(p.precio_venta)} <span className="text-xs text-slate-400">/{ETIQUETA_UNIDAD[p.unidad]}</span>
    </>
  );
}

export default function VistaProductos({ esAdmin, productos, categorias, soloReponer, error }: Props) {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [categoria, setCategoria] = useState<string>("");
  const [estado, setEstado] = useState<"activos" | "todos" | "inactivos">("activos");
  const [reponer, setReponer] = useState(soloReponer);
  const [editando, setEditando] = useState<ProductoAdmin | "nuevo" | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

  // Búsqueda por nombre, código interno, código de barras o marca (RF-PRD-03)
  const filtrados = useMemo(() => {
    const q = normalizar(busqueda);
    return productos.filter((p) => {
      if (estado === "activos" && !p.activo) return false;
      if (estado === "inactivos" && p.activo) return false;
      if (categoria && String(p.categoria_id) !== categoria) return false;
      if (reponer && !p.bajo_minimo) return false;
      if (!q) return true;
      return (
        normalizar(p.nombre).includes(q) ||
        normalizar(p.codigo).includes(q) ||
        (p.codigo_barras ?? "").includes(q) ||
        normalizar(p.marca ?? "").includes(q)
      );
    });
  }, [productos, busqueda, categoria, estado, reponer]);

  function alGuardar(texto: string) {
    setEditando(null);
    setMensaje(texto);
    router.refresh();
    setTimeout(() => setMensaje(null), 6000);
  }

  const total = productos.filter((p) => p.activo).length;

  return (
    <>
      <Encabezado
        titulo="Productos"
        subtitulo={`${total} productos activos. El código se asigna solo al crear cada uno.`}
        accion={
          <button
            className="btn-primario w-full sm:w-auto"
            onClick={() => setEditando("nuevo")}
            disabled={!esAdmin}
            title={esAdmin ? undefined : "Solo el administrador crea productos"}
          >
            <Plus className="h-4 w-4" aria-hidden /> Nuevo producto
          </button>
        }
      />

      {mensaje && (
        <p className="mb-4 flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          <CheckCircle2 className="h-4 w-4" aria-hidden /> {mensaje}
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          No se pudieron cargar los productos: {error}
        </p>
      )}

      {/* Filtros */}
      <div className="tarjeta mb-4 grid gap-3 p-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center">
        <label className="relative block">
          <span className="sr-only">Buscar</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input
            className="campo pl-9"
            placeholder="Buscar por nombre, código o código de barras"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            type="search"
            autoComplete="off"
          />
        </label>
        <select className="campo sm:w-44" value={categoria} onChange={(e) => setCategoria(e.target.value)} aria-label="Categoría">
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nombre}
            </option>
          ))}
        </select>
        <select
          className="campo sm:w-36"
          value={estado}
          onChange={(e) => setEstado(e.target.value as typeof estado)}
          aria-label="Estado"
        >
          <option value="activos">Activos</option>
          <option value="inactivos">Inactivos</option>
          <option value="todos">Todos</option>
        </select>
        <label className="flex min-h-11 items-center gap-2 px-1 text-sm">
          <input type="checkbox" checked={reponer} onChange={(e) => setReponer(e.target.checked)} className="h-4 w-4" />
          Por reponer
        </label>
      </div>

      {filtrados.length === 0 ? (
        <div className="tarjeta px-4 py-10 text-center text-sm text-slate-500">
          {productos.length === 0
            ? esAdmin
              ? "Aún no hay productos. Cree el primero con «Nuevo producto»."
              : "Aún no hay productos registrados."
            : "Ningún producto coincide con la búsqueda."}
        </div>
      ) : (
        <>
          {/* Tabla (PC) */}
          <div className="tarjeta hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-100 text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-2.5 py-2.5 font-medium">Código</th>
                  <th className="px-2.5 py-2.5 font-medium">Producto</th>
                  <th className="hidden px-2.5 py-2.5 font-medium xl:table-cell">Categoría</th>
                  <th className="px-2.5 py-2.5 text-right font-medium">Precio venta</th>
                  {esAdmin && <th className="px-2.5 py-2.5 text-right font-medium">Costo prom.</th>}
                  {esAdmin && <th className="px-2.5 py-2.5 text-right font-medium">Margen</th>}
                  <th className="px-2.5 py-2.5 text-right font-medium">Stock</th>
                  <th className="px-2.5 py-2.5 font-medium">Estado</th>
                  <th className="px-2.5 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((p) => (
                  <tr key={p.id} className={p.activo ? "" : "opacity-60"}>
                    <td className="whitespace-nowrap px-2.5 py-2.5 font-mono text-xs">{p.codigo}</td>
                    <td className="min-w-32 px-2.5 py-2.5">
                      <p className="font-medium">{p.nombre}</p>
                      {p.codigo_barras && <p className="font-mono text-[11px] text-slate-400">{p.codigo_barras}</p>}
                      {p.venta_por_monto && (
                        <span className="insignia mt-0.5 bg-marca-50 text-[10px] text-marca-700">Se vende por monto</span>
                      )}
                    </td>
                    <td className="hidden px-2.5 py-2.5 text-slate-600 xl:table-cell">{p.categoria ?? "—"}</td>
                    <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                      <Precio p={p} />
                    </td>
                    {esAdmin && (
                      <td className="whitespace-nowrap px-2.5 py-2.5 text-right text-slate-600">
                        {Number(p.costo_promedio) > 0 ? formatoSoles(p.costo_promedio) : <span className="text-slate-400">—</span>}
                      </td>
                    )}
                    {esAdmin && (
                      <td className="px-2.5 py-2.5 text-right text-slate-600">{p.margen != null ? `${p.margen}%` : "—"}</td>
                    )}
                    <td className="whitespace-nowrap px-2.5 py-2.5 text-right">
                      <Stock p={p} />
                    </td>
                    <td className="px-2.5 py-2.5">
                      <Estado activo={p.activo} />
                    </td>
                    <td className="px-2.5 py-2.5 text-right">
                      <button className="btn-chico" onClick={() => setEditando(p)} disabled={!esAdmin}>
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tarjetas (celular) */}
          <ul className="space-y-3 md:hidden">
            {filtrados.map((p) => (
              <li key={p.id} className={`tarjeta p-4 text-sm ${p.activo ? "" : "opacity-60"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-slate-500">{p.codigo}</p>
                    <p className="font-semibold">{p.nombre}</p>
                    {p.codigo_barras && <p className="font-mono text-[11px] text-slate-400">{p.codigo_barras}</p>}
                    {p.venta_por_monto && (
                      <span className="insignia mt-1 bg-marca-50 text-[10px] text-marca-700">Se vende por monto</span>
                    )}
                  </div>
                  <Estado activo={p.activo} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
                  <dt className="text-slate-500">Categoría</dt>
                  <dd className="text-right">{p.categoria ?? "—"}</dd>
                  <dt className="text-slate-500">Precio de venta</dt>
                  <dd className="text-right">
                    <Precio p={p} />
                  </dd>
                  {esAdmin && (
                    <>
                      <dt className="text-slate-500">Costo promedio</dt>
                      <dd className="text-right">{Number(p.costo_promedio) > 0 ? formatoSoles(p.costo_promedio) : "—"}</dd>
                      <dt className="text-slate-500">Margen</dt>
                      <dd className="text-right">{p.margen != null ? `${p.margen}%` : "—"}</dd>
                    </>
                  )}
                  <dt className="text-slate-500">Stock</dt>
                  <dd className="text-right">
                    <Stock p={p} />
                  </dd>
                </dl>
                <button className="btn-chico mt-3 w-full" onClick={() => setEditando(p)} disabled={!esAdmin}>
                  Editar
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {esAdmin && (
        <Modal
          abierto={editando !== null}
          titulo={editando === "nuevo" ? "Nuevo producto" : `Editar ${editando?.codigo ?? ""}`}
          onCerrar={() => setEditando(null)}
        >
          {editando !== null && (
            <FormularioProducto
              producto={editando === "nuevo" ? null : editando}
              categorias={categorias}
              onGuardado={alGuardar}
              onCancelar={() => setEditando(null)}
            />
          )}
        </Modal>
      )}
    </>
  );
}
