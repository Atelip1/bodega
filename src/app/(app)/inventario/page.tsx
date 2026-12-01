import Proximamente from "@/components/Proximamente";
import { requerirAdmin } from "@/lib/sesion";

export const metadata = { title: "Inventario valorizado" };

export default async function Page() {
  await requerirAdmin();
  return (
    <Proximamente
      titulo="Inventario valorizado"
      semana={2}
      entregable="E2 · 07/12/2026"
      incluye={[
        "Stock, costo promedio y valor por producto",
        "Subtotales por categoría y total general",
        "Alertas de stock mínimo, ajustes y mermas con motivo",
      ]}
    />
  );
}
