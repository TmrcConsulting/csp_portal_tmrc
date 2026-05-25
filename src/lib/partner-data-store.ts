"use client";

import { useCallback, useEffect, useState } from "react";
import type { CustomerListItem, DashboardStats, ExpirationSummary } from "@/types/partner-center";
import { appToast, friendlyApiError } from "@/lib/app-toast";
import { fetchWithRetry, parseJsonResponse } from "@/lib/fetch-with-retry";

export type CustomerStatsMap = Record<
  string,
  Pick<
    import("@/types/partner-center").CustomerWithStats,
    "subscriptionCount" | "activeSubscriptionCount" | "totalSeats"
  >
>;

export interface PartnerDataSnapshot {
  customers: CustomerListItem[];
  customerStats: CustomerStatsMap;
  stats: DashboardStats | null;
  promotionCount: number | null;
  expirationSummary: ExpirationSummary | null;
  fetchedAt: number;
}

const TTL_MS = 5 * 60 * 1000;

let store: PartnerDataSnapshot | null = null;
let loadInflight: Promise<PartnerDataSnapshot> | null = null;

export function getCachedPartnerData(): PartnerDataSnapshot | null {
  if (store && Date.now() - store.fetchedAt < TTL_MS) {
    return store;
  }
  return null;
}

export function invalidatePartnerDataCache() {
  store = null;
}

export async function loadPartnerData(
  options: { force?: boolean; refresh?: boolean } = {}
): Promise<PartnerDataSnapshot> {
  const cached = getCachedPartnerData();
  if (!options.force && cached) return cached;
  if (loadInflight && !options.force) return loadInflight;

  const refreshParam = options.refresh ? "?refresh=true" : "";

  loadInflight = (async () => {
    const customersRes = await fetchWithRetry(
      `/api/customers${options.refresh ? "?refresh=true" : ""}`
    );
    const customersData = await parseJsonResponse<{
      customers?: CustomerListItem[];
      error?: string;
    }>(customersRes);

    if (!customersRes.ok) {
      throw new Error(customersData.error ?? "Failed to load customers");
    }

    const statsRes = await fetchWithRetry(
      `/api/dashboard/stats${refreshParam}`
    );
    const statsData = await parseJsonResponse<{
      stats?: DashboardStats;
      customerStats?: CustomerStatsMap;
      expirationSummary?: ExpirationSummary;
      error?: string;
    }>(statsRes);

    if (!statsRes.ok) {
      throw new Error(statsData.error ?? "Failed to load stats");
    }

    let promotionCount: number | null = null;
    try {
      const promosRes = await fetchWithRetry(
        "/api/promotions?country=PK&segment=commercial"
      );
      if (promosRes.ok) {
        const promosData = await parseJsonResponse<{ total?: number }>(
          promosRes
        );
        promotionCount = promosData.total ?? 0;
      } else {
        promotionCount = statsData.stats?.totalPromotions ?? 0;
      }
    } catch {
      promotionCount = statsData.stats?.totalPromotions ?? 0;
    }

    store = {
      customers: customersData.customers ?? [],
      customerStats: statsData.customerStats ?? {},
      stats: statsData.stats ?? null,
      promotionCount,
      expirationSummary: statsData.expirationSummary ?? null,
      fetchedAt: Date.now(),
    };

    return store;
  })();

  try {
    return await loadInflight;
  } finally {
    loadInflight = null;
  }
}

interface UsePartnerDataOptions {
  includePromotions?: boolean;
}

export function usePartnerData(options: UsePartnerDataOptions = {}) {
  const cached = getCachedPartnerData();
  const [data, setData] = useState<PartnerDataSnapshot | null>(cached);
  const [isFullyLoading, setIsFullyLoading] = useState(!cached);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const load = useCallback(async (force = false, refresh = false) => {
    const hasCache = !!getCachedPartnerData();
    if (force) setIsRefreshing(true);
    else if (!hasCache) setIsFullyLoading(true);

    try {
      const result = await loadPartnerData({ force: force || refresh, refresh });
      setData(result);
      if (force) {
        appToast.success("Data refreshed", "Partner Center sync completed.");
      }
    } catch (err) {
      appToast.error(
        "Failed to load data",
        friendlyApiError(err, "Could not sync from Partner Center.")
      );
      if (!getCachedPartnerData()) throw err;
    } finally {
      setIsFullyLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false, false).catch(() => {
      /* toast already shown */
    });
  }, [load]);

  return {
    customers: data?.customers ?? [],
    customerStats: data?.customerStats ?? {},
    stats: data?.stats ?? null,
    promotionCount: options.includePromotions
      ? (data?.promotionCount ?? null)
      : null,
    expirationSummary: data?.expirationSummary ?? null,
    isFullyLoading,
    isRefreshing,
    isReady: !!data && data.customers.length > 0,
    refresh: () => {
      invalidatePartnerDataCache();
      return load(true, true);
    },
  };
}
