import { crearClienteServidor } from "@/lib/supabase/server";
import { requerirUsuario } from "@/lib/sesion";
import VistaCategorias from "./VistaCategorias";

export const metadata = { title: "Categorías" };

export default async function CategoriasPage() {
  const perfil = await requerirUsuario();
  const supabase = await crearClienteServidor();
  const [cats, prods] = await Promise.all([
    supabase.from("categorias").select("id, nombre, activo").order("nombre"),
    supabase.from("productos").select("categoria_id"),
  ]);

  const conteo: Record<number, number> = {};
  for (const p of prods.data ?? []) if (p.categoria_id) conteo[p.categoria_id] = (conteo[p.categoria_id] ?? 0) + 1;

  return (
    <VistaCategorias
      esAdmin={perfil.rol === "admin"}
      categorias={(cats.data ?? []).map((c) => ({ ...c, productos: conteo[c.id] ?? 0 }))}
    />
  );
}
