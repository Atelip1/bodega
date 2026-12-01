// Localización Perú (RNF-10): soles, dd/mm/aaaa, zona horaria de Lima.

export const ZONA_LIMA = "America/Lima";

const soles = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatoSoles(valor: number | string | null | undefined): string {
  const n = Number(valor ?? 0);
  return `S/ ${soles.format(Number.isFinite(n) ? n : 0)}`;
}

export const ETIQUETA_UNIDAD: Record<string, string> = { unidad: "und", kg: "kg", litro: "L" };

/** Cantidad según unidad: enteros para unidades, hasta 3 decimales para granel. */
export function formatoCantidad(valor: number | string | null | undefined, unidad = "unidad"): string {
  const n = Number(valor ?? 0);
  if (unidad === "unidad") return new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 }).format(n);
  const texto = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 3 }).format(n);
  return `${texto} ${ETIQUETA_UNIDAD[unidad] ?? unidad}`;
}

function partes(fecha: Date) {
  const p = new Intl.DateTimeFormat("es-PE", {
    timeZone: ZONA_LIMA,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(fecha);
  const get = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { dia: get("weekday"), dd: get("day"), mm: get("month"), aaaa: get("year"), hh: get("hour"), mi: get("minute") };
}

/** dd/mm/aaaa */
export function formatoFecha(fecha: Date | string): string {
  const { dd, mm, aaaa } = partes(new Date(fecha));
  return `${dd}/${mm}/${aaaa}`;
}

/** HH:mm en hora de Lima */
export function formatoHora(fecha: Date | string): string {
  const { hh, mi } = partes(new Date(fecha));
  return `${hh}:${mi}`;
}

/** "Sábado 28/11/2026" */
export function formatoFechaLarga(fecha: Date | string = new Date()): string {
  const { dia, dd, mm, aaaa } = partes(new Date(fecha));
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${dd}/${mm}/${aaaa}`;
}

/** Fecha de hoy en Lima como aaaa-mm-dd */
export function hoyLima(): string {
  const { dd, mm, aaaa } = partes(new Date());
  return `${aaaa}-${mm}-${dd}`;
}

/** Inicio del día de hoy en Lima (UTC−5, Perú no usa horario de verano), en ISO. */
export function inicioDelDiaLima(): string {
  return `${hoyLima()}T00:00:00-05:00`;
}

export function saludo(): string {
  const h = Number(partes(new Date()).hh);
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}

/** Quita tildes y pasa a minúsculas para búsquedas. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}
