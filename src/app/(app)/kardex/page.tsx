import Proximamente from "@/components/Proximamente";
import { requerirAdmin } from "@/lib/sesion";

export const metadata = { title: "Kardex valorizado" };

export default async function Page() {
  await requerirAdmin();
  return (
    <Proximamente
      titulo="Kardex valorizado"
      semana={2}
      entregable="E2 · 07/12/2026"
      incluye={[
        "Por producto: entradas, salidas, saldo en cantidad y en soles",
        "Costo promedio ponderado en cada movimiento",
        "Filtro por fechas",
      ]}
    />
  );
}
