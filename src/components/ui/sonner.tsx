"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster({ ...props }: ToasterProps) {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      position="top-right"
      richColors={false}
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "group toast !bg-card !text-foreground !border-border !shadow-lg !rounded-lg",
          title: "!text-sm !font-medium",
          description: "!text-muted-foreground !text-xs",
          closeButton: "!bg-muted !text-muted-foreground !border-border",
        },
      }}
      {...props}
    />
  );
}
