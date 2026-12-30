"use client";

import Image from "next/image";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function UserMenu({
  nombre,
  avatarUrl,
  adminAuth = false,
}: {
  nombre: string;
  avatarUrl: string | null;
  adminAuth?: boolean;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        className="glass-surface flex items-center gap-2 rounded-full py-1 pl-1 pr-3 text-[#111111]"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        {avatarUrl ? (
          <Image src={avatarUrl} alt="" width={32} height={32} unoptimized className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111111] text-xs font-semibold text-[#00C2B5]">
            {nombre.slice(0, 1).toUpperCase()}
          </span>
        )}
        <span className="max-w-[9rem] truncate text-sm font-medium">{nombre}</span>
      </button>
      {open && (
        <div role="menu" className="glass-modal absolute right-0 z-50 mt-2 w-44 rounded-xl p-1">
          <button
            type="button"
            role="menuitem"
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#111111] hover:bg-[#00C2B5]/18"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
              if (!adminAuth) {
                try {
                  await createClient().auth.signOut();
                } catch {
                  /* ignora si Supabase no está configurado en el cliente */
                }
              }
              window.location.assign("/login");
            }}
          >
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  );
}
