import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "./supabase/server";
import type { Negocio, Perfil } from "./tipos";

/** Usuario y perfil de la sesión actual (una sola consulta por petición). */
export const obtenerSesion = cache(async () => {
  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: perfil } = await supabase.from("perfiles").select("*").eq("id", user.id).maybeSingle<Perfil>();
  return { user, perfil };
});

export const obtenerNegocio = cache(async () => {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("negocio").select("*").eq("id", 1).maybeSingle<Negocio>();
  return data;
});

/** Exige un usuario activo; devuelve su perfil. */
export async function requerirUsuario(): Promise<Perfil> {
  const sesion = await obtenerSesion();
  if (!sesion) redirect("/login");
  if (!sesion.perfil?.activo) redirect("/login?motivo=inactivo");
  return sesion.perfil;
}

/** Exige rol administrador (RF-USU-02); el vendedor vuelve al inicio. */
export async function requerirAdmin(): Promise<Perfil> {
  const perfil = await requerirUsuario();
  if (perfil.rol !== "admin") redirect("/?aviso=solo-admin");
  return perfil;
}
