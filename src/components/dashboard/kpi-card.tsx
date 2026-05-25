"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from "@/components/dashboard/animated-counter";

interface KpiCardProps {
  title: string;
  value: number;
  loading?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  subtitle?: string;
  accent?: "blue" | "green" | "purple" | "amber" | "cyan";
  className?: string;
  square?: boolean;
}

const accentStyles = {
  blue: "from-primary/20 to-primary/5 border-primary/20",
  green: "from-success/20 to-success/5 border-success/20",
  purple: "from-violet-500/20 to-violet-500/5 border-violet-500/20",
  amber: "from-warning/25 to-warning/5 border-warning/25",
  cyan: "from-sky-500/20 to-sky-500/5 border-sky-500/20",
};

const iconAccent = {
  blue: "bg-primary/15 text-primary",
  green: "bg-success/15 text-success",
  purple: "bg-violet-500/15 text-violet-400",
  amber: "bg-warning/15 text-warning",
  cyan: "bg-sky-500/15 text-sky-400",
};

export function KpiCard({
  title,
  value,
  loading,
  icon: Icon,
  href,
  subtitle,
  accent = "blue",
  className,
  square,
}: KpiCardProps) {
  const content = (
    <div
      className={cn(
        "dashboard-card group relative overflow-hidden rounded-xl border bg-gradient-to-br p-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg",
        accentStyles[accent],
        square && "aspect-square flex flex-col justify-between",
        className
      )}
      style={{ animationDelay: "var(--delay, 0ms)" }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-muted-foreground text-[11px] font-medium uppercase tracking-wider">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums lg:text-3xl">
            <AnimatedNumber value={value} loading={loading} />
          </p>
          {subtitle && (
            <p className="text-muted-foreground mt-1 text-xs">{subtitle}</p>
          )}
        </div>
        <div
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 group-hover:scale-110",
            iconAccent[accent]
          )}
        >
          <Icon className="size-5" />
        </div>
      </div>
      <div className="bg-primary/10 absolute -right-6 -bottom-6 size-24 rounded-full blur-2xl transition-opacity group-hover:opacity-80" />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="dashboard-stagger block">
        {content}
      </Link>
    );
  }

  return <div className="dashboard-stagger">{content}</div>;
}

interface MetricTileProps {
  label: string;
  value?: string | number;
  loading?: boolean;
  numericValue?: number;
  className?: string;
  href?: string;
}

export function MetricTile({
  label,
  value,
  loading,
  numericValue,
  className,
  href,
}: MetricTileProps) {
  const content = (
    <>
      <p className="text-muted-foreground text-[10px] uppercase tracking-wide">
        {label}
      </p>
      <p className="mt-0.5 text-lg font-semibold tabular-nums">
        {loading ? (
          "—"
        ) : numericValue !== undefined ? (
          <AnimatedNumber value={numericValue} />
        ) : (
          value
        )}
      </p>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          "dashboard-card dashboard-stagger block rounded-lg border bg-card/60 px-3 py-2.5 transition-colors hover:bg-accent/40",
          className
        )}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className={cn(
        "dashboard-card dashboard-stagger rounded-lg border bg-card/60 px-3 py-2.5",
        className
      )}
    >
      {content}
    </div>
  );
}
