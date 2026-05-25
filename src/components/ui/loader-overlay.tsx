import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";

interface LoaderOverlayProps {
  visible: boolean;
  message?: string;
  className?: string;
}

export function LoaderOverlay({
  visible,
  message = "Loading…",
  className,
}: LoaderOverlayProps) {
  if (!visible) return null;

  return (
    <div
      className={cn(
        "loader-overlay pointer-events-auto absolute inset-0 z-20 flex flex-col items-center justify-center gap-3",
        className
      )}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <Spinner size="lg" />
      <p className="text-muted-foreground text-xs font-medium">{message}</p>
    </div>
  );
}
