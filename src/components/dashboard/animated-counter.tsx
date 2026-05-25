"use client";

import { useEffect, useState } from "react";

export function useAnimatedNumber(
  target: number,
  duration = 900,
  enabled = true
): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    if (target === 0) {
      setValue(0);
      return;
    }

    const startTime = performance.now();

    function tick(now: number) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }, [target, duration, enabled]);

  return value;
}

export function AnimatedNumber({
  value,
  loading,
  formatter = (n) => n.toLocaleString(),
}: {
  value: number;
  loading?: boolean;
  formatter?: (n: number) => string;
}) {
  const animated = useAnimatedNumber(loading ? 0 : value, 900, !loading);

  if (loading) return <span className="text-muted-foreground">—</span>;

  return <>{formatter(animated)}</>;
}
