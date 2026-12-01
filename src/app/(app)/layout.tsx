import Estructura from "@/components/Estructura";
import { formatoFechaLarga } from "@/lib/formato";
import { obtenerNegocio, requerirUsuario } from "@/lib/sesion";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const perfil = await requerirUsuario();
  const negocio = await obtenerNegocio();

  return (
    <Estructura
      nombreUsuario={perfil.nombre}
      rol={perfil.rol}
      nombreNegocio={negocio?.nombre ?? "Mi Bodega"}
      fechaHoy={formatoFechaLarga()}
    >
      {children}
    </Estructura>
  );
}
