import Encabezado from "@/components/Encabezado";
import { crearClienteServidor } from "@/lib/supabase/server";
import { requerirAdmin } from "@/lib/sesion";
import type { Perfil } from "@/lib/tipos";
import VistaUsuarios from "./VistaUsuarios";

export const metadata = { title: "Usuarios" };

export default async function UsuariosPage() {
  const yo = await requerirAdmin();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("perfiles").select("*").order("creado_en");
  const puedeCrear = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY);

  return (
    <>
      <Encabezado
        titulo="Usuarios"
        subtitulo="Administrador: ve costos, cambia precios y anula ventas. Vendedor: vende, sin ver costos ni ganancias."
      />
      <VistaUsuarios usuarios={(data ?? []) as Perfil[]} miId={yo.id} puedeCrear={puedeCrear} />
    </>
  );
}
