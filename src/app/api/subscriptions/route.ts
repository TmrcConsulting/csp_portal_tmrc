import { NextResponse } from "next/server";
import {
  fetchAllSubscriptions,
  invalidatePartnerServerCache,
} from "@/lib/microsoft/partner-center-client";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("refresh") === "true") {
      invalidatePartnerServerCache();
    }

    const subscriptions = await fetchAllSubscriptions();
    return NextResponse.json({
      subscriptions,
      total: subscriptions.length,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch subscriptions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
