import { CalendarClock } from "lucide-react";
import Encabezado from "./Encabezado";

/** Pantalla de un módulo programado para una semana posterior del cronograma. */
export default function Proximamente({
  titulo,
  semana,
  entregable,
  incluye,
}: {
  titulo: string;
  semana: number;
  entregable: string;
  incluye: string[];
}) {
  return (
    <>
      <Encabezado titulo={titulo} />
      <div className="tarjeta p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-marca-50 text-marca-700">
            <CalendarClock className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <p className="font-semibold">
              Este módulo se entrega en la Semana {semana} ({entregable}).
            </p>
            <p className="mt-1 text-sm text-slate-500">La base de datos ya está lista para él. Incluirá:</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {incluye.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </>
  );
}
