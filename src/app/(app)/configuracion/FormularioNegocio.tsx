"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { crearClienteNavegador } from "@/lib/supabase/client";
import type { Negocio } from "@/lib/tipos";

export default function FormularioNegocio({ negocio }: { negocio: Negocio }) {
  const router = useRouter();
  const [f, setF] = useState({
    nombre: negocio.nombre,
    direccion: negocio.direccion ?? "",
    telefono: negocio.telefono ?? "",
    ruc: negocio.ruc ?? "",
    mensaje_ticket: negocio.mensaje_ticket ?? "",
    plazo_fiado_dias: String(negocio.plazo_fiado_dias),
    margen_minimo: String(negocio.margen_minimo),
  });
  const [estado, setEstado] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEstado(null);
    if (!f.nombre.trim()) return setEstado({ tipo: "error", texto: "El nombre del negocio es obligatorio." });
    if (f.ruc && !/^\d{11}$/.test(f.ruc.trim())) return setEstado({ tipo: "error", texto: "El RUC debe tener 11 dígitos." });
    const plazo = Number(f.plazo_fiado_dias);
    if (!Number.isInteger(plazo) || plazo < 1 || plazo > 365)
      return setEstado({ tipo: "error", texto: "El plazo de fiado debe estar entre 1 y 365 días." });
    const margen = Number(f.margen_minimo);
    if (!Number.isFinite(margen) || margen < 0) return setEstado({ tipo: "error", texto: "El margen mínimo no es válido." });

    setGuardando(true);
    const { error } = await crearClienteNavegador()
      .from("negocio")
      .update({
        nombre: f.nombre.trim(),
        direccion: f.direccion.trim() || null,
        telefono: f.telefono.trim() || null,
        ruc: f.ruc.trim() || null,
        mensaje_ticket: f.mensaje_ticket.trim() || null,
        plazo_fiado_dias: plazo,
        margen_minimo: margen,
        actualizado_en: new Date().toISOString(),
      })
      .eq("id", 1);
    setGuardando(false);
    if (error) return setEstado({ tipo: "error", texto: `No se pudo guardar: ${error.message}` });
    setEstado({ tipo: "ok", texto: "Datos guardados." });
    router.refresh();
  }

  return (
    <form onSubmit={guardar} className="tarjeta max-w-2xl space-y-4 p-5">
      {estado && (
        <p
          className={`rounded-lg px-3 py-2 text-sm ${estado.tipo === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}
          role="status"
        >
          {estado.texto}
        </p>
      )}
      <div>
        <label className="etiqueta" htmlFor="n">
          Nombre del negocio *
        </label>
        <input id="n" className="campo" value={f.nombre} onChange={(e) => set("nombre", e.target.value)} />
      </div>
      <div>
        <label className="etiqueta" htmlFor="d">
          Dirección
        </label>
        <input id="d" className="campo" value={f.direccion} onChange={(e) => set("direccion", e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="t">
            Teléfono / WhatsApp
          </label>
          <input id="t" className="campo" inputMode="tel" value={f.telefono} onChange={(e) => set("telefono", e.target.value)} />
        </div>
        <div>
          <label className="etiqueta" htmlFor="r">
            RUC (opcional)
          </label>
          <input id="r" className="campo" inputMode="numeric" maxLength={11} value={f.ruc} onChange={(e) => set("ruc", e.target.value)} />
        </div>
      </div>
      <div>
        <label className="etiqueta" htmlFor="m">
          Mensaje al pie del ticket
        </label>
        <textarea id="m" rows={2} className="campo" value={f.mensaje_ticket} onChange={(e) => set("mensaje_ticket", e.target.value)} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="etiqueta" htmlFor="p">
            Plazo de fiado (días)
          </label>
          <input id="p" className="campo" inputMode="numeric" value={f.plazo_fiado_dias} onChange={(e) => set("plazo_fiado_dias", e.target.value)} />
          <p className="ayuda">Fecha límite de pago por defecto para ventas al fiado.</p>
        </div>
        <div>
          <label className="etiqueta" htmlFor="mm">
            Margen mínimo (%)
          </label>
          <input id="mm" className="campo" inputMode="decimal" value={f.margen_minimo} onChange={(e) => set("margen_minimo", e.target.value)} />
          <p className="ayuda">Se avisa al comprar si el margen queda por debajo.</p>
        </div>
      </div>
      <div className="flex justify-end border-t border-slate-100 pt-4">
        <button className="btn-primario" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </form>
  );
}
