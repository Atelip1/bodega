import Proximamente from "@/components/Proximamente";

export const metadata = { title: "Nueva venta" };

export default function Page() {
  return (
    <Proximamente
      titulo="Nueva venta"
      semana={3}
      entregable="E3 · 15/12/2026"
      incluye={[
        "Búsqueda por nombre o código y lectura con la cámara del celular",
        "Carrito con total en tiempo real; no deja vender con stock 0",
        "Venta por monto (granel) y producto «Varios»",
        "Pago en efectivo con vuelto, Yape, Plin, tarjeta y fiado",
        "Ticket para enviar por WhatsApp",
      ]}
    />
  );
}
