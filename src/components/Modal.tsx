"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Ventana modal: centrada en PC, hoja desde abajo en celular. */
export default function Modal({
  abierto,
  titulo,
  onCerrar,
  children,
  ancho = "sm:max-w-2xl",
}: {
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  children: React.ReactNode;
  ancho?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onCerrar();
      }}
      className={`m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-2xl bg-white p-0 shadow-2xl backdrop:bg-slate-900/40 sm:m-auto ${ancho} sm:rounded-2xl`}
    >
      {abierto && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="text-lg font-bold">{titulo}</h2>
            <button onClick={onCerrar} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Cerrar">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
        </div>
      )}
    </dialog>
  );
}
