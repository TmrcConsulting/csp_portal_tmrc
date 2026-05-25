import { NextResponse } from "next/server";
import { fetchPromotions } from "@/lib/microsoft/partner-center-client";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const country = searchParams.get("country") ?? undefined;
    const segment = searchParams.get("segment") ?? undefined;
    const promotions = await fetchPromotions(country, segment);
    return NextResponse.json({ promotions, total: promotions.length });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch promotions";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
