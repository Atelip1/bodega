import { supabaseConfigurado } from "@/lib/supabase/env";
import { redirect } from "next/navigation";

export const metadata = { title: "Configurar" };

/** Se muestra solo si faltan las variables de Supabase (primer arranque). */
export default function ConfigurarPage() {
  if (supabaseConfigurado) redirect("/");
  return (
    <main className="mx-auto max-w-xl p-6">
      <div className="tarjeta p-6">
        <h1 className="text-xl font-bold">Falta conectar Supabase</h1>
        <p className="mt-2 text-sm text-slate-600">
          Cree el archivo <code className="rounded bg-slate-100 px-1">.env.local</code> (o configure las variables en
          Vercel) con los datos de su proyecto de Supabase y reinicie la aplicación:
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
{`NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # solo servidor, para crear usuarios`}
        </pre>
        <p className="mt-4 text-sm text-slate-600">Los pasos completos están en el archivo README.md del proyecto.</p>
      </div>
    </main>
  );
}
