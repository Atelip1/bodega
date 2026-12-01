import { crearClienteServidor } from "@/lib/supabase/server";
import { requerirUsuario } from "@/lib/sesion";
import type { Categoria, ProductoAdmin } from "@/lib/tipos";
import VistaProductos from "./VistaProductos";

export const metadata = { title: "Productos" };

export default async function ProductosPage({ searchParams }: PageProps<"/productos">) {
  const perfil = await requerirUsuario();
  const esAdmin = perfil.rol === "admin";
  const { filtro } = await searchParams;
  const supabase = await crearClienteServidor();

  // El vendedor consulta la vista SIN costos; el admin, la vista con costo y margen (RF-USU-02).
  const [productos, categorias] = await Promise.all([
    supabase.from(esAdmin ? "v_productos_admin" : "v_productos").select("*").order("codigo"),
    supabase.from("categorias").select("id, nombre, activo").order("nombre"),
  ]);

  return (
    <VistaProductos
      esAdmin={esAdmin}
      productos={(productos.data ?? []) as ProductoAdmin[]}
      categorias={(categorias.data ?? []) as Categoria[]}
      soloReponer={filtro === "reponer"}
      error={productos.error?.message}
    />
  );
}
