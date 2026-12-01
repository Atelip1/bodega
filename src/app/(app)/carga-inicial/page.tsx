import Proximamente from "@/components/Proximamente";
import { requerirAdmin } from "@/lib/sesion";

export const metadata = { title: "Carga inicial" };

export default async function Page() {
  await requerirAdmin();
  return (
    <Proximamente
      titulo="Carga inicial desde Excel"
      semana={2}
      entregable="E2 · 07/12/2026"
      incluye={[
        "Plantillas de Excel para productos y clientes con deuda",
        "Vista previa con errores por fila; no se importa nada hasta corregirlos",
        "El stock entra como movimiento INICIAL",
      ]}
    />
  );
}
