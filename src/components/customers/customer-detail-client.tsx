"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import type { CustomerDetail, LicenseItem } from "@/types/partner-center";
import { CustomerProfilePanel } from "@/components/customers/customer-profile-panel";
import { LicensesTable } from "@/components/customers/licenses-table";
import { appToast, friendlyApiError } from "@/lib/app-toast";
import { fetchWithRetry, parseJsonResponse } from "@/lib/fetch-with-retry";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LoaderOverlay } from "@/components/ui/loader-overlay";
import { PageLoading } from "@/components/ui/page-loading";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface CustomerDetailClientProps {
  customerId: string;
}

export function CustomerDetailClient({ customerId }: CustomerDetailClientProps) {
  const [customer, setCustomer] = useState<CustomerDetail | null>(null);
  const [licenses, setLicenses] = useState<LicenseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const requestIdRef = useRef(0);

  const loadCustomer = useCallback(
    async (isRefresh = false) => {
      const requestId = ++requestIdRef.current;
      if (isRefresh) setRefreshing(true);
      else {
        setLoading(true);
        setLoadFailed(false);
      }

      try {
        const response = await fetchWithRetry(`/api/customers/${customerId}`);
        if (requestId !== requestIdRef.current) return;

        const data = await parseJsonResponse<{
          customer?: CustomerDetail;
          licenses?: LicenseItem[];
          error?: string;
        }>(response);

        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load customer");
        }

        setCustomer(data.customer ?? null);
        setLicenses(data.licenses ?? []);
        setLoadFailed(false);
      } catch (err) {
        if (requestId !== requestIdRef.current) return;
        setLoadFailed(true);
        appToast.error(
          "Could not load customer",
          friendlyApiError(err, "Partner Center request failed. Tap retry.")
        );
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [customerId]
  );

  useEffect(() => {
    setCustomer(null);
    setLicenses([]);
    setLoadFailed(false);
    loadCustomer(false);
  }, [customerId, loadCustomer]);

  if (loading && !customer) {
    return <PageLoading variant="detail" message="Loading customer & licenses…" />;
  }

  if (loadFailed && !customer) {
    return (
      <div className="page-container space-y-4">
        <Button variant="ghost" size="sm" className="-ml-2 h-7 text-xs" asChild>
          <Link href="/customers" prefetch>
            <ArrowLeft className="size-3" />
            Back to customers
          </Link>
        </Button>
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4">
          <p className="text-muted-foreground text-sm">
            Unable to load this customer right now.
          </p>
          <Button size="sm" className="h-8 text-xs" onClick={() => loadCustomer(true)}>
            <RefreshCw className="size-3" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!customer) {
    return <PageLoading variant="detail" message="Loading customer & licenses…" />;
  }

  const activeLicenses = licenses.filter(
    (l) => l.status.toLowerCase() === "active"
  ).length;
  const totalSeats = licenses.reduce((sum, l) => sum + l.quantity, 0);
  const activeSeats = licenses
    .filter((l) => l.status.toLowerCase() === "active")
    .reduce((sum, l) => sum + l.quantity, 0);

  return (
    <div className="page-container page-enter relative space-y-4">
      <LoaderOverlay visible={refreshing} message="Refreshing customer data…" />

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Button variant="ghost" size="sm" className="-ml-2 h-7 text-xs" asChild>
            <Link href="/customers" prefetch>
              <ArrowLeft className="size-3" />
              Back to customers
            </Link>
          </Button>
          <h1 className="page-title">{customer.companyName}</h1>
          <p className="page-subtitle">
            Customer detail · {customer.domain}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs"
          onClick={() => loadCustomer(true)}
          disabled={refreshing}
        >
          <RefreshCw className={refreshing ? "size-3 animate-spin" : "size-3"} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          { label: "Total Subscriptions", value: licenses.length, accent: "text-foreground" },
          { label: "Active Licenses", value: activeLicenses, accent: "text-success" },
          { label: "Active Seats", value: activeSeats, accent: "text-primary" },
          { label: "Total Seats", value: totalSeats, accent: "text-foreground" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border bg-card/60 px-3 py-2.5"
          >
            <p className="text-muted-foreground text-[10px] uppercase tracking-wide">
              {item.label}
            </p>
            <p className={`mt-0.5 text-xl font-bold tabular-nums ${item.accent}`}>
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="licenses" className="space-y-3">
        <TabsList className="h-9">
          <TabsTrigger value="licenses" className="text-xs">
            Licenses & Subscriptions
            <Badge variant="secondary" className="ml-1.5 px-1.5 py-0 text-[10px]">
              {licenses.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="profile" className="text-xs">
            Company Profile
          </TabsTrigger>
        </TabsList>

        <TabsContent value="licenses" className="space-y-2">
          <p className="text-muted-foreground text-xs">
            Complete subscription list with billing cycles, terms, and license dates.
          </p>
          <LicensesTable licenses={licenses} />
        </TabsContent>

        <TabsContent value="profile">
          <CustomerProfilePanel customer={customer} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
