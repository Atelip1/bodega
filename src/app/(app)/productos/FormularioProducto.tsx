"use client";

import { useState } from "react";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { formatoSoles } from "@/lib/formato";
import type { Categoria, ProductoAdmin, Unidad } from "@/lib/tipos";

interface Props {
  producto: ProductoAdmin | null; // null = nuevo
  categorias: Categoria[];
  onGuardado: (mensaje: string) => void;
  onCancelar: () => void;
}

type Errores = Partial<Record<"nombre" | "precio_venta" | "stock_minimo" | "codigo_barras" | "general", string>>;

/** Traduce errores de PostgreSQL a mensajes entendibles. */
function mensajeError(e: { code?: string; message: string }): Errores {
  if (e.code === "23505" && e.message.includes("codigo_barras")) return { codigo_barras: "Ese código de barras ya está registrado en otro producto." };
  if (e.code === "23503") return { general: "No se puede eliminar: el producto tiene movimientos de stock, compras o ventas. Desactívelo en su lugar." };
  if (e.code === "42501") return { general: "No tiene permiso para esta acción (solo administrador)." };
  if (e.message.includes("precio_venta")) return { precio_venta: "El precio de venta debe ser mayor a 0." };
  if (e.message.includes("productos_minimo_entero")) return { stock_minimo: "Para productos por unidad el stock mínimo debe ser entero." };
  return { general: `No se pudo guardar: ${e.message}` };
}

function MsgError({ texto }: { texto?: string }) {
  return texto ? <p className="mt-1 text-xs font-medium text-red-600">{texto}</p> : null;
}

export default function FormularioProducto({ producto, categorias, onGuardado, onCancelar }: Props) {
  const nuevo = producto === null;
  const [f, setF] = useState({
    codigo_barras: producto?.codigo_barras ?? "",
    nombre: producto?.nombre ?? "",
    categoria_id: producto?.categoria_id ? String(producto.categoria_id) : "",
    marca: producto?.marca ?? "",
    unidad: (producto?.unidad ?? "unidad") as Unidad,
    precio_venta: producto ? String(producto.precio_venta) : "",
    stock_minimo: producto ? String(Number(producto.stock_minimo)) : "0",
    venta_por_monto: producto?.venta_por_monto ?? false,
    activo: producto?.activo ?? true,
  });
  const [errores, setErrores] = useState<Errores>({});
  const [guardando, setGuardando] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const granel = f.unidad !== "unidad";
  const categoriasVisibles = categorias.filter((c) => c.activo || String(c.id) === f.categoria_id);

  function validar(): Errores {
    const e: Errores = {};
    if (!f.nombre.trim()) e.nombre = "Escriba el nombre del producto.";
    const precioTxt = f.precio_venta.trim();
    if (!precioTxt) e.precio_venta = "El precio de venta es obligatorio.";
    else if (!/^\d+([.,]\d{1,2})?$/.test(precioTxt)) e.precio_venta = "Escriba un monto válido, con máximo 2 decimales (ej. 4.20).";
    else if (Number(precioTxt.replace(",", ".")) <= 0) e.precio_venta = "El precio de venta debe ser mayor a 0.";
    const min = Number(f.stock_minimo.replace(",", ".") || 0);
    if (!Number.isFinite(min) || min < 0) e.stock_minimo = "El stock mínimo no puede ser negativo.";
    else if (!granel && !Number.isInteger(min)) e.stock_minimo = "Para productos por unidad use un número entero.";
    if (f.codigo_barras && !/^[0-9A-Za-z-]{4,32}$/.test(f.codigo_barras.trim()))
      e.codigo_barras = "Solo números o letras (4 a 32 caracteres).";
    return e;
  }

  async function guardar(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validar();
    setErrores(e);
    if (Object.keys(e).length) return;
    if (!navigator.onLine) return setErrores({ general: "Sin conexión a internet. Intente cuando vuelva." });

    setGuardando(true);
    const datos = {
      codigo_barras: f.codigo_barras.trim() || null,
      nombre: f.nombre.trim(),
      categoria_id: f.categoria_id ? Number(f.categoria_id) : null,
      marca: f.marca.trim() || null,
      unidad: f.unidad,
      precio_venta: Number(f.precio_venta.replace(",", ".")),
      stock_minimo: Number(f.stock_minimo.replace(",", ".") || 0),
      venta_por_monto: f.venta_por_monto,
      activo: f.activo,
    };
    const supabase = crearClienteNavegador();
    const r = nuevo
      ? await supabase.from("productos").insert(datos).select("codigo").single()
      : await supabase.from("productos").update(datos).eq("id", producto!.id).select("codigo").single();
    setGuardando(false);
    if (r.error) return setErrores(mensajeError(r.error));
    onGuardado(nuevo ? `Producto creado con el código ${r.data.codigo}.` : `Producto ${r.data.codigo} actualizado.`);
  }

  async function eliminar() {
    if (!producto) return;
    setGuardando(true);
    const { error } = await crearClienteNavegador().from("productos").delete().eq("id", producto.id);
    setGuardando(false);
    setConfirmarEliminar(false);
    if (error) return setErrores(mensajeError(error));
    onGuardado(`Producto ${producto.codigo} eliminado.`);
  }

  return (
    <form onSubmit={guardar} noValidate className="space-y-4">
      {errores.general && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {errores.general}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="codigo">
            Código interno
          </label>
          <input id="codigo" className="campo font-mono" value={producto?.codigo ?? ""} placeholder="P-00000 (automático)" disabled />
          <p className="ayuda">{nuevo ? "Se asigna automáticamente al guardar." : "No se puede cambiar."}</p>
        </div>
        <div>
          <label className="etiqueta" htmlFor="barras">
            Código de barras (opcional)
          </label>
          <input
            id="barras"
            className="campo font-mono"
            inputMode="numeric"
            placeholder="Escanear o escribir"
            value={f.codigo_barras}
            onChange={(e) => set("codigo_barras", e.target.value)}
          />
          <MsgError texto={errores.codigo_barras} />
        </div>
      </div>

      <div>
        <label className="etiqueta" htmlFor="nombre">
          Nombre *
        </label>
        <input
          id="nombre"
          className="campo"
          placeholder="Ej. Mantequilla Gloria 200 g"
          value={f.nombre}
          onChange={(e) => set("nombre", e.target.value)}
          autoFocus={nuevo}
        />
        <MsgError texto={errores.nombre} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="etiqueta" htmlFor="categoria">
            Categoría
          </label>
          <select id="categoria" className="campo" value={f.categoria_id} onChange={(e) => set("categoria_id", e.target.value)}>
            <option value="">Sin categoría</option>
            {categoriasVisibles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="etiqueta" htmlFor="marca">
            Marca
          </label>
          <input id="marca" className="campo" value={f.marca} onChange={(e) => set("marca", e.target.value)} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="unidad">
            Unidad de medida
          </label>
          <select
            id="unidad"
            className="campo"
            value={f.unidad}
            onChange={(e) => {
              const u = e.target.value as Unidad;
              setF((x) => ({ ...x, unidad: u, venta_por_monto: u === "unidad" ? x.venta_por_monto : true }));
            }}
          >
            <option value="unidad">Unidad</option>
            <option value="kg">Kilogramo (granel)</option>
            <option value="litro">Litro (granel)</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="etiqueta" htmlFor="precio">
            Precio de venta (S/) *
          </label>
          <input
            id="precio"
            className="campo"
            inputMode="decimal"
            placeholder="0.00"
            value={f.precio_venta}
            onChange={(e) => set("precio_venta", e.target.value)}
          />
          <p className="ayuda">Por {f.unidad === "unidad" ? "unidad" : f.unidad}.</p>
          <MsgError texto={errores.precio_venta} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="costo">
            Costo promedio
          </label>
          <input
            id="costo"
            className="campo"
            disabled
            value={producto && Number(producto.costo_promedio) > 0 ? formatoSoles(producto.costo_promedio) : ""}
            placeholder="Se calcula con la primera compra"
          />
          <p className="ayuda">Lo calcula el sistema con cada compra.</p>
        </div>
        <div>
          <label className="etiqueta" htmlFor="minimo">
            Stock mínimo
          </label>
          <input
            id="minimo"
            className="campo"
            inputMode={granel ? "decimal" : "numeric"}
            value={f.stock_minimo}
            onChange={(e) => set("stock_minimo", e.target.value)}
          />
          <p className="ayuda">Avisa cuando el stock llegue a este número.</p>
          <MsgError texto={errores.stock_minimo} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="monto">
            Venta por monto
          </label>
          <select
            id="monto"
            className="campo"
            value={f.venta_por_monto ? "si" : "no"}
            onChange={(e) => set("venta_por_monto", e.target.value === "si")}
          >
            <option value="no">No</option>
            <option value="si">Sí (ej. S/ 2.00 de azúcar, pan)</option>
          </select>
        </div>
        <div>
          <label className="etiqueta" htmlFor="estado">
            Estado
          </label>
          <select id="estado" className="campo" value={f.activo ? "1" : "0"} onChange={(e) => set("activo", e.target.value === "1")}>
            <option value="1">Activo</option>
            <option value="0">Inactivo (no aparece al vender)</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {!nuevo &&
            (confirmarEliminar ? (
              <div className="flex items-center gap-2 text-sm">
                <span>¿Eliminar definitivamente?</span>
                <button type="button" className="btn-peligro min-h-9 px-3" onClick={eliminar} disabled={guardando}>
                  Sí, eliminar
                </button>
                <button type="button" className="btn-chico" onClick={() => setConfirmarEliminar(false)}>
                  No
                </button>
              </div>
            ) : (
              <button type="button" className="text-sm font-medium text-red-600 hover:underline" onClick={() => setConfirmarEliminar(true)}>
                Eliminar producto
              </button>
            ))}
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-secundario flex-1 sm:flex-none" onClick={onCancelar}>
            Cancelar
          </button>
          <button type="submit" className="btn-primario flex-1 sm:flex-none" disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar"}
          </button>
        </div>
      </div>
    </form>
  );
}
