import { NextResponse } from "next/server";
import {
  fetchDashboardStats,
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

    const data = await fetchDashboardStats();
    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load dashboard stats";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
