"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import Encabezado from "@/components/Encabezado";
import { crearClienteNavegador } from "@/lib/supabase/client";
import type { Categoria } from "@/lib/tipos";

type Fila = Categoria & { productos: number };

function traducir(e: { code?: string; message: string }) {
  if (e.code === "23505") return "Ya existe una categoría con ese nombre.";
  if (e.code === "23503") return "No se puede eliminar: tiene productos. Desactívela o cambie sus productos de categoría.";
  if (e.code === "42501") return "Solo el administrador puede modificar categorías.";
  return e.message;
}

export default function VistaCategorias({ esAdmin, categorias }: { esAdmin: boolean; categorias: Fila[] }) {
  const router = useRouter();
  const [nueva, setNueva] = useState("");
  const [editId, setEditId] = useState<number | null>(null);
  const [editNombre, setEditNombre] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function ejecutar(fn: () => PromiseLike<{ error: { code?: string; message: string } | null }>) {
    setError(null);
    setOcupado(true);
    const { error } = await fn();
    setOcupado(false);
    if (error) {
      setError(traducir(error));
      return false;
    }
    router.refresh();
    return true;
  }

  const db = () => crearClienteNavegador().from("categorias");

  async function crear(e: React.FormEvent) {
    e.preventDefault();
    const nombre = nueva.trim();
    if (!nombre) return;
    if (await ejecutar(() => db().insert({ nombre }))) setNueva("");
  }

  async function renombrar(id: number) {
    const nombre = editNombre.trim();
    if (!nombre) return;
    if (await ejecutar(() => db().update({ nombre }).eq("id", id))) setEditId(null);
  }

  return (
    <>
      <Encabezado titulo="Categorías" subtitulo="Agrupan los productos: abarrotes, bebidas, lácteos, limpieza, golosinas…" />

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      {esAdmin && (
        <form onSubmit={crear} className="tarjeta mb-4 flex gap-2 p-3">
          <input
            className="campo"
            placeholder="Nueva categoría"
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            aria-label="Nombre de la nueva categoría"
          />
          <button className="btn-primario shrink-0" disabled={ocupado || !nueva.trim()}>
            <Plus className="h-4 w-4" aria-hidden /> Agregar
          </button>
        </form>
      )}

      <ul className="tarjeta divide-y divide-slate-100">
        {categorias.length === 0 && <li className="px-4 py-6 text-sm text-slate-500">No hay categorías.</li>}
        {categorias.map((c) => (
          <li key={c.id} className={`flex flex-wrap items-center gap-3 px-4 py-3 ${c.activo ? "" : "opacity-60"}`}>
            {editId === c.id ? (
              <>
                <input
                  className="campo max-w-xs flex-1"
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && void renombrar(c.id)}
                  aria-label="Nuevo nombre"
                />
                <button className="btn-chico" onClick={() => renombrar(c.id)} disabled={ocupado} aria-label="Guardar">
                  <Check className="h-4 w-4" />
                </button>
                <button className="btn-chico" onClick={() => setEditId(null)} aria-label="Cancelar">
                  <X className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{c.nombre}</p>
                  <p className="text-xs text-slate-500">
                    {c.productos} {c.productos === 1 ? "producto" : "productos"}
                    {!c.activo && " · inactiva"}
                  </p>
                </div>
                {esAdmin && (
                  <div className="flex gap-2">
                    <button
                      className="btn-chico"
                      onClick={() => {
                        setEditId(c.id);
                        setEditNombre(c.nombre);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden /> Renombrar
                    </button>
                    <button
                      className="btn-chico"
                      disabled={ocupado}
                      onClick={() => ejecutar(() => db().update({ activo: !c.activo }).eq("id", c.id))}
                    >
                      {c.activo ? "Desactivar" : "Activar"}
                    </button>
                    {c.productos === 0 && (
                      <button
                        className="btn-chico text-red-600"
                        disabled={ocupado}
                        onClick={() => ejecutar(() => db().delete().eq("id", c.id))}
                        aria-label={`Eliminar ${c.nombre}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
