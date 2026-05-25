import { NextResponse } from "next/server";
import {
  fetchCustomerById,
  fetchCustomerSubscriptions,
} from "@/lib/microsoft/partner-center-client";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface RouteContext {
  params: Promise<{ customerId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { customerId } = await context.params;
    const [customer, licenses] = await Promise.all([
      fetchCustomerById(customerId),
      fetchCustomerSubscriptions(customerId),
    ]);

    return NextResponse.json({ customer, licenses });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch customer";
    const status = message.includes("404") ? 404 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
