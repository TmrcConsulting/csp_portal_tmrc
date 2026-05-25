"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Download,
  RefreshCw,
  Search,
} from "lucide-react";
import type { UnifiedSubscriptionRow } from "@/types/partner-center";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { downloadCsv } from "@/lib/export-csv";
import { formatExpiringInExport } from "@/lib/expiration-utils";
import { formatDate } from "@/lib/utils";
import {
  AutoRenewBadge,
  CompanyNameCell,
  ExpiringInBadge,
  SubscriptionNameCell,
  SubscriptionStatusBadge,
} from "@/components/subscriptions/subscription-display-cells";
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

interface SubscriptionsTableProps {
  subscriptions: UnifiedSubscriptionRow[];
  onRefresh?: () => void;
  isLoading?: boolean;
  isReady?: boolean;
  initialStatusTab?: string;
  initialAutoRenewTab?: "all" | "on";
}

type SortKey =
  | "companyName"
  | "domain"
  | "friendlyName"
  | "status"
  | "quantity"
  | "commitmentEndDate";

const COLUMN_COUNT = 17;

function SortBtn({
  label,
  active,
  asc,
  onClick,
  align = "left",
}: {
  label: string;
  active?: boolean;
  asc?: boolean;
  onClick: () => void;
  align?: "left" | "right" | "center";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex w-full items-center gap-1 hover:text-foreground ${
        align === "right"
          ? "justify-end"
          : align === "center"
            ? "justify-center"
            : "justify-start"
      } ${active ? "text-foreground" : ""}`}
    >
      {label}
      <ArrowUpDown
        className={`size-3 shrink-0 ${active && !asc ? "rotate-180" : ""}`}
      />
    </button>
  );
}

export function SubscriptionsTable({
  subscriptions,
  onRefresh,
  isLoading = false,
  isReady = false,
  initialStatusTab = "all",
  initialAutoRenewTab = "all",
}: SubscriptionsTableProps) {
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState(initialStatusTab);
  const [autoRenewTab, setAutoRenewTab] = useState<"all" | "on">(
    initialAutoRenewTab
  );
  const [sortKey, setSortKey] = useState<SortKey>("companyName");
  const [sortAsc, setSortAsc] = useState(true);
  const [pageSize, setPageSize] = useState(25);

  const statusTabs = useMemo(() => {
    const counts: Record<string, number> = { all: subscriptions.length };
    for (const row of subscriptions) {
      const status = row.status.toLowerCase();
      counts[status] = (counts[status] ?? 0) + 1;
    }
    return counts;
  }, [subscriptions]);

  const autoRenewOnCount = useMemo(
    () => subscriptions.filter((row) => row.autoRenewEnabled).length,
    [subscriptions]
  );

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    let result = subscriptions.filter((row) => {
      const matchesSearch =
        !query ||
        [
          row.companyName,
          row.domain,
          row.tenantId,
          row.country,
          row.city,
          row.friendlyName,
          row.offerName,
          row.offerId,
          row.productType,
          row.status,
          row.billingCycle,
          row.billingType,
          row.publisherName,
          row.orderId,
          row.subscriptionId,
          String(row.quantity),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        statusTab === "all" || row.status.toLowerCase() === statusTab;

      const matchesAutoRenew =
        autoRenewTab === "all" || row.autoRenewEnabled;

      return matchesSearch && matchesStatus && matchesAutoRenew;
    });

    result = [...result].sort((a, b) => {
      if (sortKey === "quantity") {
        const diff = a.quantity - b.quantity;
        return sortAsc ? diff : -diff;
      }
      const aVal = (a[sortKey] ?? "").toLowerCase();
      const bVal = (b[sortKey] ?? "").toLowerCase();
      if (aVal < bVal) return sortAsc ? -1 : 1;
      if (aVal > bVal) return sortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [subscriptions, search, statusTab, autoRenewTab, sortKey, sortAsc]);

  const pagination = useClientPagination(filteredRows, {
    pageSize,
    resetDeps: [search, statusTab, autoRenewTab, sortKey, sortAsc],
  });

  const uniqueCustomers = useMemo(
    () => new Set(filteredRows.map((row) => row.customerId)).size,
    [filteredRows]
  );

  const activeSubscriptionCount = useMemo(
    () =>
      filteredRows.filter((row) => row.status.toLowerCase() === "active").length,
    [filteredRows]
  );

  const totalLicenses = useMemo(
    () => filteredRows.reduce((sum, row) => sum + row.quantity, 0),
    [filteredRows]
  );

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc((prev) => !prev);
    else {
      setSortKey(key);
      setSortAsc(key === "companyName");
    }
  }

  function exportCsv() {
    downloadCsv(
      "csp-subscriptions.csv",
      [
        "Subscription",
        "Company",
        "Status",
        "Expiring In",
        "Auto Renew",
        "Licenses",
        "Unit",
        "Domain",
        "Product Type",
        "Billing Cycle",
        "Billing Type",
        "Term",
        "Contract",
        "Start Date",
        "End Date",
        "Trial",
        "Offer ID",
        "Subscription ID",
        "Order ID",
        "Tenant ID",
      ],
      filteredRows.map((row) => [
        row.friendlyName,
        row.companyName,
        row.status,
        formatExpiringInExport(row.commitmentEndDate),
        row.autoRenewEnabled ? "Yes" : "No",
        row.quantity,
        row.unitType,
        row.domain,
        row.productType,
        row.billingCycle,
        row.billingType,
        row.termDuration,
        row.contractType,
        row.effectiveStartDate,
        row.commitmentEndDate,
        row.isTrial ? "Yes" : "No",
        row.offerId,
        row.subscriptionId,
        row.orderId,
        row.tenantId,
      ])
    );
  }

  const showData = isReady;
  const topStatuses = Object.entries(statusTabs)
    .filter(([key]) => key !== "all")
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      <div className="grid shrink-0 grid-cols-2 gap-2 sm:grid-cols-4">
        {[
          {
            label: "Subscriptions",
            value: showData ? filteredRows.length : "—",
            hint: "Subscription rows",
          },
          {
            label: "Customers",
            value: showData ? uniqueCustomers : "—",
            hint: "Unique tenants",
          },
          {
            label: "Active Subscriptions",
            value: showData ? activeSubscriptionCount : "—",
            hint: "Status = active",
          },
          {
            label: "Total Licenses",
            value: showData ? totalLicenses.toLocaleString() : "—",
            hint: "Sum of license seats",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-lg border bg-card/60 px-3 py-2"
          >
            <p className="text-muted-foreground text-[10px] uppercase tracking-wide">
              {item.label}
            </p>
            <p className="mt-0.5 text-lg font-bold tabular-nums">{item.value}</p>
            <p className="text-muted-foreground mt-0.5 text-[10px]">{item.hint}</p>
          </div>
        ))}
      </div>

      <div className="flex shrink-0 flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Tabs value={statusTab} onValueChange={setStatusTab}>
            <TabsList className="h-8 flex-wrap">
              <TabsTrigger value="all" className="px-2.5 text-xs">
                All ({statusTabs.all ?? 0})
              </TabsTrigger>
              {topStatuses.map(([status, count]) => (
                <TabsTrigger
                  key={status}
                  value={status}
                  className="px-2.5 text-xs capitalize"
                >
                  {status} ({count})
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <Tabs value={autoRenewTab} onValueChange={(v) => setAutoRenewTab(v as "all" | "on")}>
            <TabsList className="h-8">
              <TabsTrigger value="all" className="px-2.5 text-xs">
                All Renewals
              </TabsTrigger>
              <TabsTrigger value="on" className="px-2.5 text-xs">
                Auto Renew On
                {showData && (
                  <Badge variant="secondary" className="ml-1.5 px-1 py-0 text-[10px]">
                    {autoRenewOnCount}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
            <Input
              placeholder="Search all columns…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs"
              disabled={!showData}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {onRefresh && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={onRefresh}
                disabled={isLoading}
              >
                <RefreshCw
                  className={isLoading ? "size-3 animate-spin" : "size-3"}
                />
                Refresh
              </Button>
            )}
            <Button
              size="sm"
              className="h-8 text-xs"
              onClick={exportCsv}
              disabled={!showData}
            >
              <Download className="size-3" />
              Export ({showData ? filteredRows.length : 0})
            </Button>
          </div>
        </div>
      </div>

      <div className="subscriptions-table-wrap glass-card relative min-h-0 flex-1">
        <LoaderOverlay
          visible={isLoading}
          message={
            isReady
              ? "Refreshing subscriptions…"
              : "Loading all customer subscriptions from Partner Center…"
          }
        />
        <div className="table-scroll-both">
          <Table className="data-table compact-table sticky-table-head w-max min-w-full">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>
                  <SortBtn
                    label="Subscription"
                    active={sortKey === "friendlyName"}
                    asc={sortAsc}
                    onClick={() => toggleSort("friendlyName")}
                  />
                </TableHead>
                <TableHead>
                  <SortBtn
                    label="Company"
                    active={sortKey === "companyName"}
                    asc={sortAsc}
                    onClick={() => toggleSort("companyName")}
                  />
                </TableHead>
                <TableHead className="text-center">
                  <SortBtn
                    label="Status"
                    active={sortKey === "status"}
                    asc={sortAsc}
                    onClick={() => toggleSort("status")}
                    align="center"
                  />
                </TableHead>
                <TableHead className="text-center">Expiring In</TableHead>
                <TableHead className="text-center">Auto Renew</TableHead>
                <TableHead className="text-right">
                  <SortBtn
                    label="Licenses"
                    active={sortKey === "quantity"}
                    asc={sortAsc}
                    onClick={() => toggleSort("quantity")}
                    align="right"
                  />
                </TableHead>
                <TableHead>Domain</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Billing</TableHead>
                <TableHead>Term</TableHead>
                <TableHead>Start</TableHead>
                <TableHead>
                  <SortBtn
                    label="End"
                    active={sortKey === "commitmentEndDate"}
                    asc={sortAsc}
                    onClick={() => toggleSort("commitmentEndDate")}
                  />
                </TableHead>
                <TableHead>Trial</TableHead>
                <TableHead>Offer ID</TableHead>
                <TableHead>Subscription ID</TableHead>
                <TableHead>Order ID</TableHead>
                <TableHead>Tenant ID</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!showData ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={COLUMN_COUNT} className="h-[320px]" />
                </TableRow>
              ) : pagination.paginatedItems.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMN_COUNT}
                    className="text-muted-foreground h-24 text-center text-xs"
                  >
                    No subscriptions match your filters.
                  </TableCell>
                </TableRow>
              ) : (
                pagination.paginatedItems.map((row) => (
                  <TableRow key={`${row.customerId}-${row.subscriptionId}`}>
                    <TableCell>
                      <SubscriptionNameCell
                        friendlyName={row.friendlyName}
                        offerName={row.offerName}
                        subtitle={row.contractType}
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
                      <ExpiringInBadge endDate={row.commitmentEndDate} />
                    </TableCell>
                    <TableCell className="text-center">
                      <AutoRenewBadge enabled={row.autoRenewEnabled} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {row.quantity}
                      <span className="text-muted-foreground text-[10px]">
                        {" "}
                        {row.unitType}
                      </span>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {row.domain}
                    </TableCell>
                    <TableCell>{row.productType}</TableCell>
                    <TableCell className="capitalize">
                      <p>{row.billingCycle}</p>
                      <p className="text-muted-foreground text-[10px] capitalize">
                        {row.billingType}
                      </p>
                    </TableCell>
                    <TableCell className="cell-mono">{row.termDuration}</TableCell>
                    <TableCell>{formatDate(row.effectiveStartDate)}</TableCell>
                    <TableCell>{formatDate(row.commitmentEndDate)}</TableCell>
                    <TableCell>
                      {row.isTrial ? (
                        <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                          Trial
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="cell-mono text-muted-foreground">
                      {row.offerId}
                    </TableCell>
                    <TableCell className="cell-mono text-muted-foreground">
                      {row.subscriptionId}
                    </TableCell>
                    <TableCell className="cell-mono text-muted-foreground">
                      {row.orderId}
                    </TableCell>
                    <TableCell className="cell-mono text-muted-foreground">
                      {row.tenantId}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      <PaginationControls
        page={showData ? pagination.page : 1}
        totalPages={showData ? pagination.totalPages : 1}
        total={showData ? pagination.total : 0}
        from={showData ? pagination.from : 0}
        to={showData ? pagination.to : 0}
        pageSize={pageSize}
        onPageChange={pagination.setPage}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
