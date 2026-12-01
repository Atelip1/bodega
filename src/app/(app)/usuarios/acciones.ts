"use server";

import { revalidatePath } from "next/cache";
import { crearClienteAdmin, crearClienteServidor } from "@/lib/supabase/server";
import { obtenerSesion } from "@/lib/sesion";
import type { Rol } from "@/lib/tipos";

export type Resultado = { ok: boolean; mensaje: string };

async function esAdminActual() {
  const s = await obtenerSesion();
  return s?.perfil?.activo && s.perfil.rol === "admin" ? s.perfil : null;
}

/** Crea un usuario (vendedor o admin) con correo y contraseña. Solo administrador. */
export async function crearUsuario(_: Resultado | null, datos: FormData): Promise<Resultado> {
  if (!(await esAdminActual())) return { ok: false, mensaje: "Solo el administrador puede crear usuarios." };

  const nombre = String(datos.get("nombre") ?? "").trim();
  const email = String(datos.get("email") ?? "").trim().toLowerCase();
  const clave = String(datos.get("clave") ?? "");
  const rol = (datos.get("rol") === "admin" ? "admin" : "vendedor") as Rol;

  if (!nombre) return { ok: false, mensaje: "Escriba el nombre." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, mensaje: "El correo no es válido." };
  if (clave.length < 8) return { ok: false, mensaje: "La contraseña debe tener al menos 8 caracteres." };

  const admin = crearClienteAdmin();
  if (!admin)
    return {
      ok: false,
      mensaje: "Falta SUPABASE_SERVICE_ROLE_KEY en el servidor. Mientras tanto, cree el usuario en Supabase > Authentication y actívelo aquí.",
    };

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: clave,
    email_confirm: true,
    user_metadata: { nombre },
  });
  if (error || !data.user) {
    const msg = error?.message ?? "";
    return { ok: false, mensaje: msg.includes("already") ? "Ya existe un usuario con ese correo." : `No se pudo crear: ${msg}` };
  }

  // El trigger crea el perfil como vendedor inactivo; aquí se le asigna rol y se activa.
  const { error: e2 } = await admin.from("perfiles").update({ nombre, rol, activo: true }).eq("id", data.user.id);
  if (e2) return { ok: false, mensaje: `Usuario creado, pero no se pudo activar: ${e2.message}` };

  await admin.from("auditoria").insert({
    tabla: "perfiles",
    accion: "CREAR_USUARIO",
    registro_id: data.user.id,
    detalle: { email, rol },
    usuario_id: (await esAdminActual())?.id,
  });

  revalidatePath("/usuarios");
  return { ok: true, mensaje: `Usuario ${email} creado como ${rol === "admin" ? "administrador" : "vendedor"}.` };
}

/** Cambia rol o estado de un usuario. Usa la sesión del admin: RLS lo valida en la base de datos. */
export async function actualizarUsuario(id: string, cambios: { rol?: Rol; activo?: boolean }): Promise<Resultado> {
  if (!(await esAdminActual())) return { ok: false, mensaje: "Solo el administrador puede modificar usuarios." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("perfiles").update(cambios).eq("id", id);
  if (error) {
    return {
      ok: false,
      mensaje: error.message.includes("propio") ? "No puede cambiar su propio rol ni desactivarse." : error.message,
    };
  }
  revalidatePath("/usuarios");
  return { ok: true, mensaje: "Usuario actualizado." };
}
