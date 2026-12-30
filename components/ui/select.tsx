"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import type { OpcionIngresoAdicional } from "@/lib/types";
import { cn, formatSoles } from "@/lib/utils";

export const OPCION_ADICIONAL_A_LABEL = "Cuenta como gasto del ingreso adicional con un fin";
export const OPCION_ADICIONAL_B_LABEL = "No se cuenta como gasto con un fin del ingreso adicional";

export function IngresoAdicionalSelect({
  value,
  onValueChange,
  disponible,
}: {
  value: OpcionIngresoAdicional;
  onValueChange: (value: OpcionIngresoAdicional) => void;
  disponible: number;
}) {
  const esConFin = value === "con_fin";
  return (
    <SelectPrimitive.Root value={value} onValueChange={(next) => onValueChange(next as OpcionIngresoAdicional)}>
      <SelectPrimitive.Trigger
        className={cn(
          "flex min-h-10 w-full items-center justify-between gap-2 rounded-xl border border-[#111111]/15 bg-white/75 px-3 py-2 text-left text-sm text-[#111111] outline-none ring-[#00C2B5]/35 focus:border-[#00C2B5] focus:ring-2"
        )}
      >
        <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
          <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
            {esConFin ? OPCION_ADICIONAL_A_LABEL : OPCION_ADICIONAL_B_LABEL}
          </span>
          {esConFin && (
            <span className="shrink-0 whitespace-nowrap text-xs font-medium tabular-nums text-muted">
              Disponible: {formatSoles(Math.max(0, disponible))}
            </span>
          )}
        </span>
        <span className="sr-only">
          <SelectPrimitive.Value />
        </span>
        <SelectPrimitive.Icon className="shrink-0">
          <ChevronDown className="h-4 w-4 text-muted" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="glass-modal z-[80] max-h-72 w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl"
        >
          <SelectPrimitive.Viewport className="p-1">
            <SelectPrimitive.Item
              value="con_fin"
              className="flex cursor-pointer items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-sm text-[#111111] outline-none data-[highlighted]:bg-[#00C2B5]/18"
            >
              <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
                <SelectPrimitive.ItemText>{OPCION_ADICIONAL_A_LABEL}</SelectPrimitive.ItemText>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 pt-0.5 text-xs font-medium tabular-nums text-muted whitespace-nowrap">
                <span>Disponible: {formatSoles(Math.max(0, disponible))}</span>
                <SelectPrimitive.ItemIndicator>
                  <Check className="h-4 w-4 text-[#111111]" />
                </SelectPrimitive.ItemIndicator>
              </span>
            </SelectPrimitive.Item>
            <SelectPrimitive.Item
              value="sin_fin"
              className="flex cursor-pointer items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-sm text-[#111111] outline-none data-[highlighted]:bg-[#00C2B5]/18"
            >
              <span className="min-w-0 flex-1 whitespace-normal break-words leading-snug">
                <SelectPrimitive.ItemText>{OPCION_ADICIONAL_B_LABEL}</SelectPrimitive.ItemText>
              </span>
              <SelectPrimitive.ItemIndicator className="shrink-0 pt-0.5">
                <Check className="h-4 w-4 text-[#111111]" />
              </SelectPrimitive.ItemIndicator>
            </SelectPrimitive.Item>
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

export function OrigenSelect({
  value,
  onValueChange,
  placeholder = "Elige el origen",
  options,
}: {
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  options: readonly string[];
}) {
  return (
    <SelectPrimitive.Root value={value || undefined} onValueChange={onValueChange}>
      <SelectPrimitive.Trigger
        className={cn(
          "flex h-10 w-full items-center justify-between rounded-xl border border-[#111111]/15 bg-white/75 px-3 text-sm text-[#111111] outline-none ring-[#00C2B5]/35 focus:border-[#00C2B5] focus:ring-2"
        )}
      >
        <SelectPrimitive.Value placeholder={placeholder} />
        <SelectPrimitive.Icon>
          <ChevronDown className="h-4 w-4 text-muted" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={4}
          className="glass-modal z-[80] max-h-72 w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl"
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option}
                value={option}
                className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm text-[#111111] outline-none data-[highlighted]:bg-[#00C2B5]/18"
              >
                <SelectPrimitive.ItemText>{option}</SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check className="h-4 w-4 text-[#111111]" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
