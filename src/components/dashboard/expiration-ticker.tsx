"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { buildTickerMessages } from "@/lib/expiration-utils";
import type { ExpirationSummary } from "@/types/partner-center";
import { cn } from "@/lib/utils";

interface ExpirationTickerProps {
  summary: ExpirationSummary;
  className?: string;
}

export function ExpirationTicker({ summary, className }: ExpirationTickerProps) {
  const messages = useMemo(() => buildTickerMessages(summary), [summary]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (messages.length <= 1) return;

    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIndex((prev) => (prev + 1) % messages.length);
        setVisible(true);
      }, 280);
    }, 4500);

    return () => clearInterval(interval);
  }, [messages.length]);

  const urgent = summary.within7.seats > 0 || summary.within7.subscriptions > 0;

  return (
    <div
      className={cn(
        "glass-card relative flex h-10 items-center gap-2 overflow-hidden rounded-lg border px-3 md:px-4",
        urgent ? "border-warning/40 bg-warning/5" : "border-border",
        className
      )}
    >
      <div
        className={cn(
          "flex size-6 shrink-0 items-center justify-center rounded-md",
          urgent ? "bg-warning/15 text-warning" : "bg-primary/10 text-primary"
        )}
      >
        <AlertTriangle className="size-3.5" />
      </div>

      <div className="relative min-w-0 flex-1 overflow-hidden">
        <p
          className={cn(
            "truncate text-xs font-medium transition-all duration-300 md:text-[13px]",
            visible ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0",
            urgent ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {messages[index]}
        </p>
      </div>

      {messages.length > 1 && (
        <div className="hidden shrink-0 items-center gap-1 sm:flex">
          {messages.map((_, i) => (
            <span
              key={i}
              className={cn(
                "size-1.5 rounded-full transition-colors",
                i === index ? "bg-primary" : "bg-muted-foreground/30"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
