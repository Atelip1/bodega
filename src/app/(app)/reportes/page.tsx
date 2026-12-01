import Proximamente from "@/components/Proximamente";
import { requerirAdmin } from "@/lib/sesion";

export const metadata = { title: "Reportes" };

export default async function Page() {
  await requerirAdmin();
  return (
    <Proximamente
      titulo="Reportes"
      semana={4}
      entregable="E4 · 22/12/2026"
      incluye={[
        "Ventas del día, semana o mes por forma de pago",
        "Ganancia bruta por periodo",
        "Productos más y menos vendidos",
      ]}
    />
  );
}
