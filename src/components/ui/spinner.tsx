import { cn } from "@/lib/utils";

const sizes = {
  sm: "size-5",
  md: "size-8",
  lg: "size-11",
} as const;

interface SpinnerProps {
  size?: keyof typeof sizes;
  className?: string;
  label?: string;
}

export function Spinner({ size = "md", className, label }: SpinnerProps) {
  return (
    <div
      className={cn("spinner-pulse relative inline-flex", sizes[size], className)}
      role="status"
      aria-label={label ?? "Loading"}
    >
      <span className="border-primary/15 absolute inset-0 rounded-full border-2" />
      <span className="spinner-ring border-primary absolute inset-0 rounded-full border-2 border-t-transparent border-r-primary/70" />
      <span className="spinner-ring-reverse border-primary/50 absolute inset-[18%] rounded-full border-2 border-b-transparent border-l-primary/40" />
      <span className="bg-primary/80 absolute inset-[38%] rounded-full shadow-[0_0_10px_var(--primary)]" />
    </div>
  );
}
