import { cn } from "@/lib/utils";
import { type InputHTMLAttributes, type SelectHTMLAttributes } from "react";

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-xl border border-[#111111]/15 bg-white/75 px-3 text-sm text-[#111111] outline-none ring-[#00C2B5]/35 placeholder:text-muted focus:border-[#00C2B5] focus:ring-2",
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-xl border border-[#111111]/15 bg-white/75 px-3 text-sm text-[#111111] outline-none ring-[#00C2B5]/35 focus:border-[#00C2B5] focus:ring-2",
        className
      )}
      {...props}
    />
  );
}

export function Label({ children }: { children: React.ReactNode }) {
  return <label className="mb-1 block text-xs font-medium text-muted">{children}</label>;
}
