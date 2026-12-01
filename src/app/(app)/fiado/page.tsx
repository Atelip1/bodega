import Proximamente from "@/components/Proximamente";

export const metadata = { title: "Fiado y clientes" };

export default function Page() {
  return (
    <Proximamente
      titulo="Fiado y clientes"
      semana={4}
      entregable="E4 · 22/12/2026"
      incluye={[
        "Registro y búsqueda de clientes (nombre, apodo, teléfono)",
        "Fiado con fecha límite de pago y límite de crédito",
        "Abonos parciales o totales que entran a caja",
        "Estado de cuenta y deudores vencidos resaltados",
      ]}
    />
  );
}
