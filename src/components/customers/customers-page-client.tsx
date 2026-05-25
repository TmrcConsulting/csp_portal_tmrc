"use client";

import { useMemo } from "react";
import type { CustomerWithStats } from "@/types/partner-center";
import { usePartnerData } from "@/lib/partner-data-store";
import { CustomersTable } from "@/components/customers/customers-table";

export function CustomersPageClient() {
  const {
    customers,
    customerStats,
    isFullyLoading,
    isRefreshing,
    isReady,
    refresh,
  } = usePartnerData();

  const customersWithStats: CustomerWithStats[] = useMemo(() => {
    return customers
      .map((c) => ({
        ...c,
        subscriptionCount: customerStats[c.id]?.subscriptionCount ?? 0,
        activeSubscriptionCount: customerStats[c.id]?.activeSubscriptionCount ?? 0,
        totalSeats: customerStats[c.id]?.totalSeats ?? 0,
      }))
      .sort((a, b) => a.companyName.localeCompare(b.companyName));
  }, [customers, customerStats]);

  const showTableLoader = isFullyLoading || isRefreshing;

  return (
    <div className="page-container page-enter flex min-h-0 flex-1 flex-col gap-3">
      <section className="shrink-0">
        <h1 className="page-title">Customers</h1>
        <p className="page-subtitle">
          {isFullyLoading
            ? "Syncing tenant profiles & license data from Partner Center…"
            : `${customers.length} tenants · full profile, subscriptions & license seats`}
        </p>
      </section>

      <CustomersTable
        customers={customersWithStats}
        onRefresh={() => refresh()}
        isLoading={showTableLoader}
        isReady={isReady}
      />
    </div>
  );
}
