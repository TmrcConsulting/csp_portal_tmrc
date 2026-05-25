import { ExpirationTicker } from "@/components/dashboard/expiration-ticker";
import type { ExpirationSummary } from "@/types/partner-center";

interface ExpirationTickerProps {
  summary: ExpirationSummary | null;
  loading?: boolean;
}

export function ExpirationAlertBanner({ summary, loading }: ExpirationTickerProps) {
  if (loading || !summary) {
    return (
      <div className="glass-card flex h-10 items-center overflow-hidden rounded-lg border px-4">
        <p className="text-muted-foreground animate-pulse text-xs">
          Checking subscription expirations…
        </p>
      </div>
    );
  }

  return <ExpirationTicker summary={summary} />;
}
