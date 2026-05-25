"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { UnifiedSubscriptionRow } from "@/types/partner-center";
import { SubscriptionsTable } from "@/components/subscriptions/subscriptions-table";
import { appToast, friendlyApiError } from "@/lib/app-toast";
import { fetchWithRetry, parseJsonResponse } from "@/lib/fetch-with-retry";

export function SubscriptionsPageClient() {
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status")?.toLowerCase() ?? "all";

  const [subscriptions, setSubscriptions] = useState<UnifiedSubscriptionRow[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadSubscriptions = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const response = await fetchWithRetry(
        `/api/subscriptions${isRefresh ? "?refresh=true" : ""}`
      );
      const data = await parseJsonResponse<{
        subscriptions?: UnifiedSubscriptionRow[];
        error?: string;
      }>(response);

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to load subscriptions");
      }

      setSubscriptions(data.subscriptions ?? []);
      if (isRefresh) {
        appToast.success("Subscriptions updated");
      }
    } catch (err) {
      appToast.error(
        "Failed to load subscriptions",
        friendlyApiError(err, "Could not sync subscription data.")
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSubscriptions(false);
  }, [loadSubscriptions]);

  const isReady = !loading && subscriptions.length >= 0;

  return (
    <div className="subscriptions-page page-container page-enter flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      <section className="shrink-0">
        <h1 className="page-title">Subscriptions</h1>
        <p className="page-subtitle">
          {loading
            ? "Syncing all customer subscriptions from Partner Center…"
            : `${subscriptions.length} subscription rows · customer info + license counts per subscription`}
        </p>
      </section>

      <SubscriptionsTable
        subscriptions={subscriptions}
        onRefresh={() => loadSubscriptions(true)}
        isLoading={loading || refreshing}
        isReady={isReady}
        initialStatusTab={initialStatus}
      />
    </div>
  );
}
