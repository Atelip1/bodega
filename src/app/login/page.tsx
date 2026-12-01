import { Store } from "lucide-react";
import FormularioLogin from "./FormularioLogin";

export const metadata = { title: "Iniciar sesión" };

const AVISOS: Record<string, string> = {
  inactivo: "Su cuenta aún no está activa. Pida al administrador que la active.",
  inactividad: "Se cerró la sesión por inactividad. Vuelva a ingresar.",
  salir: "Sesión cerrada.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { motivo } = await searchParams;
  const aviso = typeof motivo === "string" ? AVISOS[motivo] : undefined;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-marca-50 to-[#f5f7fb] p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-marca-600 text-white shadow-lg">
            <Store className="h-7 w-7" aria-hidden />
          </div>
          <h1 className="text-2xl font-bold">Sistema de Bodega</h1>
          <p className="text-sm text-slate-500">Ingrese con su correo y contraseña</p>
        </div>
        <div className="tarjeta p-6">
          <FormularioLogin aviso={aviso} cerrarSesionPrevia={Boolean(aviso)} />
        </div>
      </div>
    </main>
  );
}
