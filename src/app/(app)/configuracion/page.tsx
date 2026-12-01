import Encabezado from "@/components/Encabezado";
import { obtenerNegocio, requerirAdmin } from "@/lib/sesion";
import FormularioNegocio from "./FormularioNegocio";

export const metadata = { title: "Datos del negocio" };

/** RF-USU-04: nombre, dirección y datos del ticket. */
export default async function ConfiguracionPage() {
  await requerirAdmin();
  const negocio = await obtenerNegocio();
  return (
    <>
      <Encabezado titulo="Datos del negocio" subtitulo="Aparecen en el menú y en el ticket que se envía por WhatsApp." />
      {negocio ? <FormularioNegocio negocio={negocio} /> : <p className="text-sm text-red-600">No se encontró la configuración.</p>}
    </>
  );
}
