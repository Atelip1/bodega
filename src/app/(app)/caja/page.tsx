import Proximamente from "@/components/Proximamente";

export const metadata = { title: "Caja" };

export default function Page() {
  return (
    <Proximamente
      titulo="Caja"
      semana={3}
      entregable="E3 · 15/12/2026"
      incluye={[
        "Apertura con monto inicial",
        "Gastos menores y retiros con concepto",
        "Cierre con efectivo contado, sobrante o faltante",
        "Aviso de caja de ayer sin cerrar (cierre tardío)",
      ]}
    />
  );
}
