"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { crearClienteNavegador } from "@/lib/supabase/client";

export default function FormularioLogin({
  aviso,
  cerrarSesionPrevia,
}: {
  aviso?: string;
  cerrarSesionPrevia: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  // Si llegó por cuenta inactiva o inactividad, se cierra la sesión que hubiera.
  useEffect(() => {
    if (cerrarSesionPrevia) void crearClienteNavegador().auth.signOut();
  }, [cerrarSesionPrevia]);

  async function ingresar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!navigator.onLine) {
      setError("No hay conexión a internet.");
      return;
    }
    setCargando(true);
    const { error } = await crearClienteNavegador().auth.signInWithPassword({ email: email.trim(), password: clave });
    if (error) {
      setCargando(false);
      setError(
        error.message.includes("Invalid login credentials")
          ? "Correo o contraseña incorrectos."
          : error.message.includes("Email not confirmed")
            ? "El correo aún no está confirmado."
            : "No se pudo iniciar sesión. Intente de nuevo.",
      );
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <form onSubmit={ingresar} className="space-y-4">
      {aviso && !error && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" role="status">
          {aviso}
        </p>
      )}
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <div>
        <label htmlFor="email" className="etiqueta">
          Correo
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          className="campo"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nombre@correo.com"
        />
      </div>
      <div>
        <label htmlFor="clave" className="etiqueta">
          Contraseña
        </label>
        <div className="relative">
          <input
            id="clave"
            type={verClave ? "text" : "password"}
            autoComplete="current-password"
            required
            className="campo pr-11"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setVerClave((v) => !v)}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500"
            aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
          >
            {verClave ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <button type="submit" className="btn-primario w-full" disabled={cargando}>
        <LogIn className="h-4 w-4" aria-hidden />
        {cargando ? "Ingresando…" : "Ingresar"}
      </button>
    </form>
  );
}
