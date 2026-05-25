import { NextResponse } from "next/server";
import { fetchDashboardData } from "@/lib/microsoft/partner-center-client";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET() {
  try {
    const data = await fetchDashboardData();
    return NextResponse.json(data);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load dashboard";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
