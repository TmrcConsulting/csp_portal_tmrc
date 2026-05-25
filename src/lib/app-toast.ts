import { toast } from "sonner";

type ToastVariant = "error" | "success" | "warning" | "info";

const variantStyles: Record<
  ToastVariant,
  { toast: string; title: string; description: string }
> = {
  error: {
    toast:
      "!bg-destructive/12 !border-destructive/35 !text-foreground !shadow-lg",
    title: "!text-destructive !font-semibold",
    description: "!text-destructive/85",
  },
  success: {
    toast: "!bg-success/12 !border-success/35 !text-foreground !shadow-lg",
    title: "!text-success !font-semibold",
    description: "!text-success/85",
  },
  warning: {
    toast: "!bg-warning/12 !border-warning/40 !text-foreground !shadow-lg",
    title: "!text-warning !font-semibold",
    description: "!text-warning/90",
  },
  info: {
    toast: "!bg-primary/10 !border-primary/30 !text-foreground !shadow-lg",
    title: "!text-primary !font-semibold",
    description: "!text-muted-foreground",
  },
};

function show(
  variant: ToastVariant,
  title: string,
  description?: string,
  duration = 5000
) {
  const styles = variantStyles[variant];
  const fn =
    variant === "error"
      ? toast.error
      : variant === "success"
        ? toast.success
        : variant === "warning"
          ? toast.warning
          : toast.info;

  fn(title, {
    description,
    duration,
    classNames: styles,
  });
}

export function friendlyApiError(error: unknown, fallback: string): string {
  const raw = error instanceof Error ? error.message : String(error);

  if (raw.includes("429") || raw.toLowerCase().includes("throttl")) {
    return "Partner Center is busy. Please wait a moment and try again.";
  }
  if (raw.includes("401") || raw.includes("403")) {
    return "Authentication or permission issue with Partner Center.";
  }
  if (raw.includes("Failed to fetch") || raw.includes("NetworkError")) {
    return "Network error. Check your connection and try again.";
  }
  if (raw.includes("404") || raw.toLowerCase().includes("not found")) {
    return "The requested record could not be found in Partner Center.";
  }

  return fallback;
}

export const appToast = {
  error: (title: string, description?: string) =>
    show("error", title, description, 6000),
  success: (title: string, description?: string) =>
    show("success", title, description, 4000),
  warning: (title: string, description?: string) =>
    show("warning", title, description, 5000),
  info: (title: string, description?: string) =>
    show("info", title, description, 4000),
};
