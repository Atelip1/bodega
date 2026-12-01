"use client";

import { useActionState, useState, useTransition } from "react";
import { UserPlus } from "lucide-react";
import { formatoFecha } from "@/lib/formato";
import type { Perfil, Rol } from "@/lib/tipos";
import { actualizarUsuario, crearUsuario, type Resultado } from "./acciones";

export default function VistaUsuarios({
  usuarios,
  miId,
  puedeCrear,
}: {
  usuarios: Perfil[];
  miId: string;
  puedeCrear: boolean;
}) {
  const [resultado, accionCrear, creando] = useActionState<Resultado | null, FormData>(crearUsuario, null);
  const [aviso, setAviso] = useState<Resultado | null>(null);
  const [pendiente, iniciar] = useTransition();

  function cambiar(id: string, cambios: { rol?: Rol; activo?: boolean }) {
    iniciar(async () => setAviso(await actualizarUsuario(id, cambios)));
  }

  const mensaje = aviso ?? resultado;

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
      <section>
        {mensaje && (
          <p
            className={`mb-3 rounded-lg px-4 py-3 text-sm ${mensaje.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}
            role="status"
          >
            {mensaje.mensaje}
          </p>
        )}
        <ul className="tarjeta divide-y divide-slate-100">
          {usuarios.map((u) => {
            const yo = u.id === miId;
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">
                    {u.nombre} {yo && <span className="text-xs text-slate-400">(usted)</span>}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {u.email} · desde {formatoFecha(u.creado_en)}
                  </p>
                </div>
                {!u.activo && <span className="insignia bg-amber-50 text-amber-700">Pendiente de activar</span>}
                <select
                  className="campo w-auto py-1.5"
                  value={u.rol}
                  disabled={yo || pendiente}
                  onChange={(e) => cambiar(u.id, { rol: e.target.value as Rol })}
                  aria-label={`Rol de ${u.nombre}`}
                >
                  <option value="vendedor">Vendedor</option>
                  <option value="admin">Administrador</option>
                </select>
                <button className="btn-chico" disabled={yo || pendiente} onClick={() => cambiar(u.id, { activo: !u.activo })}>
                  {u.activo ? "Desactivar" : "Activar"}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="tarjeta h-fit p-5">
        <h2 className="mb-3 flex items-center gap-2 font-semibold">
          <UserPlus className="h-4 w-4" aria-hidden /> Nuevo usuario
        </h2>
        {!puedeCrear ? (
          <p className="text-sm text-slate-600">
            Para crear usuarios desde aquí configure <code className="rounded bg-slate-100 px-1">SUPABASE_SERVICE_ROLE_KEY</code>.
            Mientras tanto, créelos en Supabase → Authentication → Add user; aparecerán en esta lista como «Pendiente de
            activar».
          </p>
        ) : (
          <form action={accionCrear} className="space-y-3">
            <div>
              <label className="etiqueta" htmlFor="un">
                Nombre
              </label>
              <input id="un" name="nombre" className="campo" required />
            </div>
            <div>
              <label className="etiqueta" htmlFor="ue">
                Correo
              </label>
              <input id="ue" name="email" type="email" className="campo" required autoComplete="off" />
            </div>
            <div>
              <label className="etiqueta" htmlFor="uc">
                Contraseña inicial
              </label>
              <input id="uc" name="clave" type="password" className="campo" minLength={8} required autoComplete="new-password" />
              <p className="ayuda">Mínimo 8 caracteres. Entréguela personalmente.</p>
            </div>
            <div>
              <label className="etiqueta" htmlFor="ur">
                Rol
              </label>
              <select id="ur" name="rol" className="campo" defaultValue="vendedor">
                <option value="vendedor">Vendedor</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            <button className="btn-primario w-full" disabled={creando}>
              {creando ? "Creando…" : "Crear usuario"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
