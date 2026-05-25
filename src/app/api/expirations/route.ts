import { NextResponse } from "next/server";
import {
  fetchDashboardStats,
  getCachedExpirationData,
  invalidatePartnerServerCache,
} from "@/lib/microsoft/partner-center-client";
import {
  filterByWindow,
} from "@/lib/expiration-utils";
import type { ExpirationWindow } from "@/types/partner-center";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

function parseWindow(value: string | null): ExpirationWindow {
  const num = Number(value);
  if (num === 30 || num === 60) return num;
  return 7;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const window = parseWindow(searchParams.get("window"));
    const refresh = searchParams.get("refresh") === "true";

    if (refresh) {
      invalidatePartnerServerCache();
    }

    let cached = getCachedExpirationData();
    if (!cached) {
      const data = await fetchDashboardStats();
      cached = {
        expirationSummary: data.expirationSummary,
        expiringSubscriptions: data.expiringSubscriptions,
      };
    }

    const filtered = filterByWindow(cached.expiringSubscriptions, window);
    const subscriptions = [...filtered].sort(
      (a, b) => a.daysRemaining - b.daysRemaining
    );

    return NextResponse.json({
      window,
      summary: cached.expirationSummary,
      subscriptions,
      total: subscriptions.length,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load expirations";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
