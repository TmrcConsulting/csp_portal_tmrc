"use client";



import { useCallback, useEffect, useMemo, useState } from "react";

import { useRouter, useSearchParams } from "next/navigation";

import { RefreshCw, Search, Download } from "lucide-react";

import type {

  ExpirationSummary,

  ExpirationWindow,

  ExpiringSubscriptionItem,

} from "@/types/partner-center";

import {

  EXPIRATION_WINDOWS,

  formatExpiringInDisplay,

} from "@/lib/expiration-utils";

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

import { downloadCsv } from "@/lib/export-csv";

import {

  AutoRenewBadge,

  CompanyNameCell,

  ExpiringInBadge,

  SubscriptionNameCell,

  SubscriptionStatusBadge,

} from "@/components/subscriptions/subscription-display-cells";



const COLUMN_COUNT = 8;



export function ExpirationsPageClient() {

  const router = useRouter();

  const searchParams = useSearchParams();

  const initialWindow = (Number(searchParams.get("window")) || 7) as ExpirationWindow;

  const validWindow = EXPIRATION_WINDOWS.includes(initialWindow) ? initialWindow : 7;



  const [window, setWindow] = useState<ExpirationWindow>(validWindow);

  const [subscriptions, setSubscriptions] = useState<ExpiringSubscriptionItem[]>([]);

  const [summary, setSummary] = useState<ExpirationSummary | null>(null);

  const [loading, setLoading] = useState(true);

  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");

  const [pageSize, setPageSize] = useState(20);

  const [autoRenewTab, setAutoRenewTab] = useState<"all" | "on">("all");



  const loadExpirations = useCallback(

    async (selectedWindow: ExpirationWindow, isRefresh = false) => {

      if (isRefresh) setRefreshing(true);

      else setLoading(true);



      try {

        const response = await fetchWithRetry(

          `/api/expirations?window=${selectedWindow}${isRefresh ? "&refresh=true" : ""}`

        );

        const data = await parseJsonResponse<{

          subscriptions?: ExpiringSubscriptionItem[];

          summary?: ExpirationSummary;

          error?: string;

        }>(response);



        if (!response.ok) {

          throw new Error(data.error ?? "Failed to load expirations");

        }



        setSubscriptions(data.subscriptions ?? []);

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

    let result = subscriptions;

    if (autoRenewTab === "on") {
      result = result.filter((row) => row.autoRenewEnabled);
    }

    const query = search.trim().toLowerCase();

    if (!query) return result;

    return result.filter((row) =>

      [

        row.companyName,

        row.domain,

        row.friendlyName,

        row.offerName,

        row.status,

        row.customerId,

      ]

        .join(" ")

        .toLowerCase()

        .includes(query)

    );

  }, [subscriptions, search, autoRenewTab]);



  const autoRenewOnCount = useMemo(

    () => subscriptions.filter((row) => row.autoRenewEnabled).length,

    [subscriptions]

  );



  const pagination = useClientPagination(filtered, {

    pageSize,

    resetDeps: [search, window, autoRenewTab],

  });



  const isReady = !loading && subscriptions.length >= 0;



  function exportCsv() {

    downloadCsv(

      `csp-expirations-${window}d.csv`,

      [

        "Subscription",

        "Company",

        "Domain",

        "Status",

        "Expiring In",

        "Auto Renew",

        "Licenses",

        "End Date",

        "Customer ID",

        "Subscription ID",

      ],

      filtered.map((row) => [

        row.friendlyName || row.offerName,

        row.companyName,

        row.domain,

        row.status,

        formatExpiringInDisplay(row.daysRemaining),

        row.autoRenewEnabled ? "Yes" : "No",

        row.quantity,

        row.commitmentEndDate,

        row.customerId,

        row.subscriptionId,

      ])

    );

  }



  return (

    <div className="page-container page-enter space-y-4">

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

        <div>

          <h1 className="page-title">Subscription Expirations</h1>

          <p className="page-subtitle">

            Active subscriptions ending within {window} days ·{" "}

            {subscriptions.length} subscription

            {subscriptions.length === 1 ? "" : "s"}

          </p>

        </div>

        <div className="flex gap-1.5">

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

          <Button

            size="sm"

            className="h-8 text-xs"

            onClick={exportCsv}

            disabled={!isReady || filtered.length === 0}

          >

            <Download className="size-3" />

            Export ({filtered.length})

          </Button>

        </div>

      </div>



      <Tabs value={String(window)} onValueChange={handleWindowChange}>

        <TabsList className="h-8">

          {EXPIRATION_WINDOWS.map((days) => (

            <TabsTrigger key={days} value={String(days)} className="px-3 text-xs">

              {days} days

              {summary && (

                <Badge variant="secondary" className="ml-1.5 px-1 py-0 text-[10px]">

                  {days === 7

                    ? summary.within7.subscriptions

                    : days === 30

                      ? summary.within30.subscriptions

                      : summary.within60.subscriptions}

                </Badge>

              )}

            </TabsTrigger>

          ))}

        </TabsList>

      </Tabs>



      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">

        <Tabs value={autoRenewTab} onValueChange={(v) => setAutoRenewTab(v as "all" | "on")}>

          <TabsList className="h-8">

            <TabsTrigger value="all" className="px-2.5 text-xs">

              All Renewals

            </TabsTrigger>

            <TabsTrigger value="on" className="px-2.5 text-xs">

              Auto Renew On

              {isReady && (

                <Badge variant="secondary" className="ml-1.5 px-1 py-0 text-[10px]">

                  {autoRenewOnCount}

                </Badge>

              )}

            </TabsTrigger>

          </TabsList>

        </Tabs>

        <div className="relative min-w-0 flex-1 sm:max-w-xs">

          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />

          <Input

            placeholder="Search subscription or company…"

            value={search}

            onChange={(e) => setSearch(e.target.value)}

            className="h-8 pl-8 text-xs"

            disabled={!isReady}

          />

        </div>

      </div>

      <div className="glass-card table-scroll table-scroll-both max-h-[min(70vh,720px)] relative min-h-[320px]">

        <LoaderOverlay

          visible={loading || refreshing}

          message={loading ? "Loading expirations…" : "Refreshing…"}

        />

        <Table className="data-table compact-table sticky-table-head w-max min-w-full">

          <TableHeader>

            <TableRow className="hover:bg-transparent">

              <TableHead>Subscription</TableHead>

              <TableHead>Company</TableHead>

              <TableHead className="text-center">Status</TableHead>

              <TableHead className="text-center">Expiring In</TableHead>

              <TableHead className="text-center">Auto Renew</TableHead>

              <TableHead className="text-right">Licenses</TableHead>

              <TableHead>End Date</TableHead>

              <TableHead className="text-muted-foreground">Domain</TableHead>

            </TableRow>

          </TableHeader>

          <TableBody>

            {pagination.paginatedItems.length === 0 ? (

              <TableRow>

                <TableCell

                  colSpan={COLUMN_COUNT}

                  className="text-muted-foreground h-20 text-center text-xs"

                >

                  {loading

                    ? "Loading…"

                    : `No active subscriptions ending within ${window} days.`}

                </TableCell>

              </TableRow>

            ) : (

              pagination.paginatedItems.map((row) => (

                <TableRow key={`${row.customerId}-${row.subscriptionId}`}>

                  <TableCell>

                    <SubscriptionNameCell

                      friendlyName={row.friendlyName}

                      offerName={row.offerName}

                    />

                  </TableCell>

                  <TableCell>

                    <CompanyNameCell

                      companyName={row.companyName}

                      customerId={row.customerId}

                    />

                  </TableCell>

                  <TableCell className="text-center">

                    <SubscriptionStatusBadge status={row.status} />

                  </TableCell>

                  <TableCell className="text-center">

                    <ExpiringInBadge daysRemaining={row.daysRemaining} />

                  </TableCell>

                  <TableCell className="text-center">

                    <AutoRenewBadge enabled={row.autoRenewEnabled} />

                  </TableCell>

                  <TableCell className="text-right tabular-nums">

                    {row.quantity}

                  </TableCell>

                  <TableCell className="whitespace-nowrap">

                    {formatDate(row.commitmentEndDate)}

                  </TableCell>

                  <TableCell className="text-muted-foreground">

                    {row.domain}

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

        Only active subscriptions with a commitment end date within 60 days are

        tracked. Expiring badges show days remaining (e.g. 7 days, 321 days).

      </p>

    </div>

  );

}

