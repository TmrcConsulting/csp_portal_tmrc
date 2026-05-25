"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw, Search } from "lucide-react";
import type { ExpirationSummary, ExpirationWindow, ExpiringCustomerRow } from "@/types/partner-center";
import { EXPIRATION_WINDOWS } from "@/lib/expiration-utils";
import { appToast, friendlyApiError } from "@/lib/app-toast";
import { fetchWithRetry, parseJsonResponse } from "@/lib/fetch-with-retry";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoaderOverlay } from "@/components/ui/loader-overlay";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/utils";

function windowBadgeVariant(days: number): "destructive" | "warning" | "secondary" {
  if (days <= 7) return "destructive";
  if (days <= 30) return "warning";
  return "secondary";
}

export function ExpirationsPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialWindow = (Number(searchParams.get("window")) || 7) as ExpirationWindow;
  const validWindow = EXPIRATION_WINDOWS.includes(initialWindow) ? initialWindow : 7;

  const [window, setWindow] = useState<ExpirationWindow>(validWindow);
  const [customers, setCustomers] = useState<ExpiringCustomerRow[]>([]);
  const [summary, setSummary] = useState<ExpirationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(20);

  const loadExpirations = useCallback(
    async (selectedWindow: ExpirationWindow, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const response = await fetchWithRetry(
          `/api/expirations?window=${selectedWindow}${isRefresh ? "&refresh=true" : ""}`
        );
        const data = await parseJsonResponse<{
          customers?: ExpiringCustomerRow[];
          summary?: ExpirationSummary;
          error?: string;
        }>(response);

        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load expirations");
        }

        setCustomers(data.customers ?? []);
        setSummary(data.summary ?? null);
      } catch (err) {
        appToast.error(
          "Failed to load expirations",
          friendlyApiError(err, "Could not load expiring subscriptions.")
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadExpirations(window);
  }, [window, loadExpirations]);

  const handleWindowChange = (value: string) => {
    const next = Number(value) as ExpirationWindow;
    setWindow(next);
    router.replace(`/expirations?window=${next}`, { scroll: false });
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((row) =>
      [row.companyName, row.domain, row.customerId]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [customers, search]);

  const pagination = useClientPagination(filtered, {
    pageSize,
    resetDeps: [search, window],
  });

  const isReady = !loading && customers.length >= 0;

  return (
    <div className="page-container page-enter space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Subscription Expirations</h1>
          <p className="page-subtitle">
            Active subscriptions ending within {window} days ·{" "}
            {customers.length} customer{customers.length === 1 ? "" : "s"}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs"
          onClick={() => loadExpirations(window, true)}
          disabled={loading || refreshing}
        >
          <RefreshCw className={refreshing ? "size-3 animate-spin" : "size-3"} />
          Refresh
        </Button>
      </div>

      <Tabs value={String(window)} onValueChange={handleWindowChange}>
        <TabsList className="h-8">
          {EXPIRATION_WINDOWS.map((days) => (
            <TabsTrigger key={days} value={String(days)} className="px-3 text-xs">
              {days} days
              {summary && (
                <Badge variant="secondary" className="ml-1.5 px-1 py-0 text-[10px]">
                  {days === 7
                    ? summary.within7.customers
                    : days === 30
                      ? summary.within30.customers
                      : summary.within60.customers}
                </Badge>
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
          <Input
            placeholder="Search company or domain…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 pl-8 text-xs"
            disabled={!isReady}
          />
        </div>
      </div>

      <div className="glass-card table-scroll relative min-h-[320px]">
        <LoaderOverlay
          visible={loading || refreshing}
          message={loading ? "Loading expirations…" : "Refreshing…"}
        />
        <Table className="compact-table w-max min-w-full">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="min-w-[220px]">Company</TableHead>
              <TableHead className="min-w-[140px]">Domain</TableHead>
              <TableHead className="min-w-[120px] text-right">Expiring Subs</TableHead>
              <TableHead className="min-w-[100px] text-right">Seats</TableHead>
              <TableHead className="min-w-[110px]">Earliest End</TableHead>
              <TableHead className="min-w-[90px] text-center">Days Left</TableHead>
              <TableHead className="min-w-[200px]">Subscriptions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.paginatedItems.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-muted-foreground h-20 text-center text-xs"
                >
                  {loading
                    ? "Loading…"
                    : `No active subscriptions ending within ${window} days.`}
                </TableCell>
              </TableRow>
            ) : (
              pagination.paginatedItems.map((row) => (
                <TableRow
                  key={row.customerId}
                  className="hover:bg-muted/50 cursor-pointer"
                  onClick={() => router.push(`/customers/${row.customerId}`)}
                >
                  <TableCell className="font-medium">{row.companyName}</TableCell>
                  <TableCell className="text-muted-foreground">{row.domain}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.expiringSubscriptionCount}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.expiringSeats.toLocaleString()}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(row.earliestEndDate)}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={windowBadgeVariant(row.daysRemaining)}
                      className="px-1.5 py-0 text-[10px] tabular-nums"
                    >
                      {row.daysRemaining}d
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <p className="max-w-[240px] truncate text-[10px]">
                      {row.subscriptions
                        .map((s) => s.friendlyName || s.offerName)
                        .join(", ")}
                    </p>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <PaginationControls
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        from={pagination.from}
        to={pagination.to}
        pageSize={pageSize}
        onPageChange={pagination.setPage}
        onPageSizeChange={setPageSize}
      />

      <p className="text-muted-foreground text-[10px]">
        Click a row to open the customer detail page. Only active subscriptions with a
        commitment end date within the selected window are shown.
      </p>
    </div>
  );
}
