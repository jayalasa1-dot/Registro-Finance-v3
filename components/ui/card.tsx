import { cn } from "@/lib/utils";
import { type ReactNode } from "react";

const accents = {
  success: "border-l-accent",
  danger: "border-l-danger",
  warning: "border-l-warning",
  info: "border-l-accent",
  primary: "border-l-primary",
} as const;

export function Card({
  children,
  accent = "primary",
  className,
}: {
  children: ReactNode;
  accent?: keyof typeof accents;
  className?: string;
}) {
  return (
    <section className={cn("glass-surface rounded-2xl p-5 border-l-4", accents[accent], className)}>
      {children}
    </section>
  );
}
