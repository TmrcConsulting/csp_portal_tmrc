import { NextResponse } from "next/server";
import {
  fetchAllCustomers,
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

    const customers = await fetchAllCustomers();
    return NextResponse.json({ customers, total: customers.length });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch customers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
