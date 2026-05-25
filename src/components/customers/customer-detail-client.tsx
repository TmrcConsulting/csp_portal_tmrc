"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, RefreshCw } from "lucide-react";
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
import { downloadCsv } from "@/lib/export-csv";
import { getLicenseAssignmentSummary } from "@/lib/license-assignment-utils";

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
    return <PageLoading variant="detail" message="Loading customer & subscriptions…" />;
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
    return <PageLoading variant="detail" message="Loading customer & subscriptions…" />;
  }

  const activeSubscriptions = licenses.filter(
    (l) => l.status.toLowerCase() === "active"
  ).length;
  const totalLicenses = licenses.reduce((sum, l) => sum + l.quantity, 0);
  const assignment = getLicenseAssignmentSummary(licenses);

  function exportProfileCsv() {
    if (!customer) return;
    downloadCsv(
      `${customer.companyName.replace(/[^\w.-]+/g, "_")}-profile.csv`,
      ["Field", "Value"],
      [
        ["Company", customer.companyName],
        ["Domain", customer.domain],
        ["Tenant ID", customer.tenantId],
        ["Relationship", customer.relationship],
        ["Contact", customer.contactName],
        ["Email", customer.contactEmail],
        ["Phone", customer.phoneNumber],
        ["Address", customer.addressLine1],
        ["City", customer.city],
        ["State", customer.state],
        ["Country", customer.country],
        ["Postal Code", customer.postalCode],
      ]
    );
  }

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
          {
            label: "Active Subscriptions",
            value: activeSubscriptions,
            accent: "text-success",
          },
          {
            label: "Assigned Licenses",
            value:
              assignment.assigned != null && assignment.total != null
                ? `${assignment.assigned} / ${assignment.total}`
                : "—",
            accent: "text-primary",
            hint:
              assignment.assigned != null
                ? "Licenses assigned to users"
                : "Assignment data unavailable",
          },
          { label: "Total Licenses", value: totalLicenses, accent: "text-foreground" },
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
            {"hint" in item && item.hint ? (
              <p className="text-muted-foreground mt-0.5 text-[10px]">{item.hint}</p>
            ) : null}
          </div>
        ))}
      </div>

      <Tabs defaultValue="licenses" className="space-y-3">
        <TabsList className="h-9">
          <TabsTrigger value="licenses" className="text-xs">
            Subscriptions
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
            Each row is one subscription. The Licenses column is how many seats
            that subscription includes (e.g. 1 subscription · 5 licenses).
          </p>
          <LicensesTable licenses={licenses} />
        </TabsContent>

        <TabsContent value="profile" className="space-y-2">
          <div className="flex justify-end">
            <Button size="sm" className="h-8 text-xs" onClick={exportProfileCsv}>
              <Download className="size-3" />
              Export profile
            </Button>
          </div>
          <CustomerProfilePanel customer={customer} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
