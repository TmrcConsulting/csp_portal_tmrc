"use client";

import { cn } from "@/lib/utils";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";

type PageLoadingVariant = "dashboard" | "table" | "detail";

interface PageLoadingProps {
  variant?: PageLoadingVariant;
  message?: string;
  className?: string;
  fullscreen?: boolean;
}

export function PageLoading({
  variant = "table",
  message = "Syncing from Partner Center…",
  className,
  fullscreen = false,
}: PageLoadingProps) {
  const content = (
    <>
      <div className="flex flex-col items-center gap-4">
        <Spinner size="lg" />
        <p className="text-muted-foreground text-sm font-medium">{message}</p>
      </div>

      {variant === "dashboard" && (
        <div className="mt-8 w-full max-w-6xl space-y-4 px-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-xl" />
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            <Skeleton className="h-44 rounded-xl lg:col-span-2" />
            <Skeleton className="h-44 rounded-xl" />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-56 rounded-xl" />
          </div>
        </div>
      )}

      {variant === "table" && (
        <div className="mt-8 w-full max-w-4xl space-y-3 px-4">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-8 w-full max-w-sm" />
          <Skeleton className="h-64 w-full rounded-lg" />
        </div>
      )}

      {variant === "detail" && (
        <div className="mt-8 w-full max-w-4xl space-y-3 px-4">
          <Skeleton className="h-8 w-64" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-28 rounded-md" />
            ))}
          </div>
          <Skeleton className="h-72 w-full rounded-lg" />
        </div>
      )}
    </>
  );

  if (fullscreen) {
    return (
      <div
        className={cn(
          "bg-background page-loading flex min-h-[calc(100dvh-3rem)] w-full flex-1 flex-col items-center justify-center",
          className
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <div className={cn("page-container page-loading", className)}>
      <div className="flex flex-col items-center pt-10 pb-6">{content}</div>
    </div>
  );
}
