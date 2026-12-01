import Proximamente from "@/components/Proximamente";
import { requerirAdmin } from "@/lib/sesion";

export const metadata = { title: "Compras" };

export default async function Page() {
  await requerirAdmin();
  return (
    <Proximamente
      titulo="Compras"
      semana={2}
      entregable="E2 · 07/12/2026"
      incluye={[
        "Registro de compras con proveedor, documento y precio de compra",
        "Margen resultante frente al precio de venta",
        "Aumento de stock y recálculo del costo promedio",
      ]}
    />
  );
}
