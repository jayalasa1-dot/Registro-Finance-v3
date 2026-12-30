import { cn } from "@/lib/utils";

const styles = {
  neutral: "bg-[#111111]/6 text-[#111111]",
  success: "bg-[#00C2B5]/20 text-[#111111]",
  warning: "bg-warning-light text-warning-dark",
  danger: "bg-danger-light text-danger-dark",
  info: "bg-[#00C2B5]/18 text-[#111111]",
};

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: keyof typeof styles;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", styles[variant], className)}>
      {children}
    </span>
  );
}
