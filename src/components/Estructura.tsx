"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Boxes, HandCoins, House, LogOut, Menu, Plus, WifiOff, type LucideIcon } from "lucide-react";
import { MENU, RUTAS_MAS } from "@/lib/navegacion";
import { crearClienteNavegador } from "@/lib/supabase/client";
import type { Rol } from "@/lib/tipos";

const MINUTOS_INACTIVIDAD = 30;

interface Props {
  nombreUsuario: string;
  rol: Rol;
  nombreNegocio: string;
  fechaHoy: string;
  children: React.ReactNode;
}

function activo(ruta: string, href: string) {
  return href === "/" ? ruta === "/" : ruta === href || ruta.startsWith(href + "/");
}

async function cerrarSesion(motivo: "salir" | "inactividad") {
  await crearClienteNavegador().auth.signOut();
  // Recarga completa a propósito: borra de memoria los datos del usuario que salió.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?motivo=${motivo}`);
}

/** Cierre de sesión por inactividad (RNF-05). */
function useCierrePorInactividad() {
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const reiniciar = () => {
      clearTimeout(t);
      t = setTimeout(() => void cerrarSesion("inactividad"), MINUTOS_INACTIVIDAD * 60_000);
    };
    const eventos = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    eventos.forEach((e) => window.addEventListener(e, reiniciar, { passive: true }));
    reiniciar();
    return () => {
      clearTimeout(t);
      eventos.forEach((e) => window.removeEventListener(e, reiniciar));
    };
  }, []);
}

/** Aviso cuando se pierde internet (RNF-04). */
function useEnLinea() {
  const [enLinea, setEnLinea] = useState(true);
  useEffect(() => {
    const act = () => setEnLinea(navigator.onLine);
    act();
    window.addEventListener("online", act);
    window.addEventListener("offline", act);
    return () => {
      window.removeEventListener("online", act);
      window.removeEventListener("offline", act);
    };
  }, []);
  return enLinea;
}

export default function Estructura({ nombreUsuario, rol, nombreNegocio, fechaHoy, children }: Props) {
  const ruta = usePathname();
  const esAdmin = rol === "admin";
  const enLinea = useEnLinea();
  useCierrePorInactividad();

  const pestanas: { href: string; titulo: string; icono: LucideIcon; activa: boolean }[] = [
    { href: "/", titulo: "Inicio", icono: House, activa: ruta === "/" },
    { href: "/vender", titulo: "Vender", icono: Plus, activa: activo(ruta, "/vender") },
    { href: "/productos", titulo: "Productos", icono: Boxes, activa: activo(ruta, "/productos") },
    { href: "/fiado", titulo: "Fiado", icono: HandCoins, activa: activo(ruta, "/fiado") },
    { href: "/mas", titulo: "Más", icono: Menu, activa: activo(ruta, "/mas") || RUTAS_MAS.some((r) => activo(ruta, r)) },
  ];

  return (
    <div className="min-h-dvh lg:pl-60">
      {/* ---------- Menú lateral (PC) ---------- */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-marca-600 text-sm font-bold text-white">
            {nombreNegocio.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{nombreNegocio}</p>
            <p className="text-xs text-slate-500">Sistema de bodega</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Menú principal">
          {MENU.map((g, i) => {
            const items = g.items.filter((it) => esAdmin || !it.soloAdmin);
            if (!items.length) return null;
            return (
              <div key={i} className="mb-3">
                {g.grupo && (
                  <p className="px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">{g.grupo}</p>
                )}
                {items.map((it) => {
                  const a = activo(ruta, it.href);
                  const Icono = it.icono;
                  return (
                    <Link
                      key={it.href}
                      href={it.href}
                      aria-current={a ? "page" : undefined}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition ${
                        a ? "bg-marca-50 font-semibold text-marca-700" : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <Icono className="h-4 w-4 shrink-0" aria-hidden />
                      {it.titulo}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
        <div className="border-t border-slate-200 p-3">
          <p className="truncate px-2 text-sm font-medium">{nombreUsuario}</p>
          <p className="px-2 text-xs text-slate-500">{esAdmin ? "Administrador" : "Vendedor"}</p>
          <button onClick={() => void cerrarSesion("salir")} className="btn-chico mt-2 w-full">
            <LogOut className="h-3.5 w-3.5" aria-hidden /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ---------- Barra superior ---------- */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-marca-600 text-sm font-bold text-white lg:hidden">
              {nombreNegocio.charAt(0).toUpperCase()}
            </div>
            <span className="truncate text-sm text-slate-600">{fechaHoy}</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`insignia ${esAdmin ? "bg-marca-50 text-marca-700" : "bg-emerald-50 text-emerald-700"}`}
              title={nombreUsuario}
            >
              {esAdmin ? "Administrador" : "Vendedor"}
            </span>
            <button
              onClick={() => void cerrarSesion("salir")}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        {!enLinea && (
          <div className="flex items-center gap-2 bg-red-600 px-4 py-2 text-sm font-medium text-white" role="alert">
            <WifiOff className="h-4 w-4" aria-hidden /> Sin conexión a internet. No se pueden guardar cambios hasta que vuelva.
          </div>
        )}
      </header>

      {/* ---------- Contenido ---------- */}
      <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 lg:px-8 lg:pb-10">{children}</main>

      {/* ---------- Pestañas inferiores (celular) ---------- */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Pestañas"
      >
        <ul className="grid grid-cols-5">
          {pestanas.map((p) => {
            const Icono = p.icono;
            return (
              <li key={p.href}>
                <Link
                  href={p.href}
                  aria-current={p.activa ? "page" : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                    p.activa ? "text-marca-700" : "text-slate-500"
                  }`}
                >
                  <span className={`flex h-7 w-12 items-center justify-center rounded-full ${p.activa ? "bg-marca-50" : ""}`}>
                    <Icono className="h-5 w-5" aria-hidden />
                  </span>
                  {p.titulo}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
