"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  Download,
  RefreshCw,
  Search,
} from "lucide-react";
import type { CustomerWithStats } from "@/types/partner-center";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { getInitials } from "@/lib/utils";

interface CustomersTableProps {
  customers: CustomerWithStats[];
  onRefresh?: () => void;
  isLoading?: boolean;
  isReady?: boolean;
}

type SortKey =
  | "companyName"
  | "domain"
  | "country"
  | "relationship"
  | "subscriptionCount"
  | "activeSubscriptionCount"
  | "totalSeats";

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
      <ArrowUpDown className={`size-3 shrink-0 ${active && !asc ? "rotate-180" : ""}`} />
    </button>
  );
}

export function CustomersTable({
  customers,
  onRefresh,
  isLoading = false,
  isReady = false,
}: CustomersTableProps) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("companyName");
  const [sortAsc, setSortAsc] = useState(true);
  const [filterTab, setFilterTab] = useState("all");
  const [pageSize, setPageSize] = useState(20);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();

    let result = customers.filter((customer) => {
      const matchesSearch =
        !query ||
        [
          customer.companyName,
          customer.domain,
          customer.tenantId,
          customer.contactName,
          customer.contactEmail,
          customer.country,
          customer.city,
          customer.relationship,
          String(customer.subscriptionCount),
          String(customer.totalSeats),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);

      const matchesTab =
        filterTab === "all" ||
        customer.relationship.toLowerCase().includes(filterTab);

      return matchesSearch && matchesTab;
    });

    result = [...result].sort((a, b) => {
      if (
        sortKey === "subscriptionCount" ||
        sortKey === "activeSubscriptionCount" ||
        sortKey === "totalSeats"
      ) {
        const diff = a[sortKey] - b[sortKey];
        return sortAsc ? diff : -diff;
      }
      const aVal = a[sortKey].toLowerCase();
      const bVal = b[sortKey].toLowerCase();
      if (aVal < bVal) return sortAsc ? -1 : 1;
      if (aVal > bVal) return sortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [customers, search, filterTab, sortKey, sortAsc]);

  const pagination = useClientPagination(filteredCustomers, {
    pageSize,
    resetDeps: [search, filterTab, sortKey, sortAsc],
  });

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortAsc((prev) => !prev);
    else {
      setSortKey(key);
      setSortAsc(key === "companyName");
    }
  }

  function exportCsv() {
    const rows = filteredCustomers.map((c) =>
      [
        c.companyName,
        c.domain,
        c.tenantId,
        c.contactName,
        c.contactEmail,
        c.relationship,
        c.city,
        c.country,
        c.subscriptionCount,
        c.activeSubscriptionCount,
        c.totalSeats,
      ].join(",")
    );
    const csv = [
      "Company,Domain,TenantId,Contact,Email,Relationship,City,Country,Subscriptions,ActiveLicenses,Seats",
      ...rows,
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "csp-customers.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const showData = isReady;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex shrink-0 flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={filterTab} onValueChange={setFilterTab}>
          <TabsList className="h-8">
            <TabsTrigger value="all" className="px-2.5 text-xs">
              All
            </TabsTrigger>
            <TabsTrigger value="reseller" className="px-2.5 text-xs">
              Reseller
            </TabsTrigger>
            <TabsTrigger value="advisor" className="px-2.5 text-xs">
              Advisor
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
            <Input
              placeholder="Search company, domain, contact, tenant…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs"
              disabled={!showData}
            />
          </div>
          <div className="flex gap-1.5">
            {onRefresh && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={onRefresh}
                disabled={isLoading}
              >
                <RefreshCw className={isLoading ? "size-3 animate-spin" : "size-3"} />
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
              Export ({showData ? filteredCustomers.length : 0})
            </Button>
          </div>
        </div>
      </div>

      <div className="customers-table-wrap glass-card relative min-h-0 flex-1">
        <LoaderOverlay
          visible={isLoading}
          message={
            isReady
              ? "Refreshing customer data…"
              : "Loading customers & subscription data…"
          }
        />
        <div className="table-scroll h-full min-h-[420px]">
          <Table className="customers-table compact-table w-full min-w-[1100px]">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="min-w-[200px] text-left">
                  <SortBtn
                    label="Company Name"
                    active={sortKey === "companyName"}
                    asc={sortAsc}
                    onClick={() => toggleSort("companyName")}
                  />
                </TableHead>
                <TableHead className="min-w-[160px] text-left">
                  <SortBtn
                    label="Domain"
                    active={sortKey === "domain"}
                    asc={sortAsc}
                    onClick={() => toggleSort("domain")}
                  />
                </TableHead>
                <TableHead className="min-w-[280px] text-left">Tenant ID</TableHead>
                <TableHead className="min-w-[130px] text-left">Contact Name</TableHead>
                <TableHead className="min-w-[180px] text-left">Contact Email</TableHead>
                <TableHead className="min-w-[110px] text-center">
                  <SortBtn
                    label="Relationship"
                    active={sortKey === "relationship"}
                    asc={sortAsc}
                    onClick={() => toggleSort("relationship")}
                    align="center"
                  />
                </TableHead>
                <TableHead className="min-w-[100px] text-left">City</TableHead>
                <TableHead className="min-w-[90px] text-left">
                  <SortBtn
                    label="Country"
                    active={sortKey === "country"}
                    asc={sortAsc}
                    onClick={() => toggleSort("country")}
                  />
                </TableHead>
                <TableHead className="min-w-[120px] text-right">
                  <SortBtn
                    label="Subscriptions"
                    active={sortKey === "subscriptionCount"}
                    asc={sortAsc}
                    onClick={() => toggleSort("subscriptionCount")}
                    align="right"
                  />
                </TableHead>
                <TableHead className="min-w-[110px] text-right">
                  <SortBtn
                    label="Active Licenses"
                    active={sortKey === "activeSubscriptionCount"}
                    asc={sortAsc}
                    onClick={() => toggleSort("activeSubscriptionCount")}
                    align="right"
                  />
                </TableHead>
                <TableHead className="min-w-[90px] text-right">
                  <SortBtn
                    label="Total Seats"
                    active={sortKey === "totalSeats"}
                    asc={sortAsc}
                    onClick={() => toggleSort("totalSeats")}
                    align="right"
                  />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!showData ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={11} className="h-[380px]" />
                </TableRow>
              ) : pagination.paginatedItems.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={11}
                    className="text-muted-foreground h-24 text-center text-xs"
                  >
                    No customers match your filters.
                  </TableCell>
                </TableRow>
              ) : (
                pagination.paginatedItems.map((customer) => (
                  <TableRow key={customer.id} className="group">
                    <TableCell className="text-left">
                    <Link
                      href={`/customers/${customer.id}`}
                      prefetch
                      className={`hover:text-primary flex items-center gap-2.5 transition-colors ${isLoading ? "pointer-events-none opacity-60" : ""}`}
                    >
                        <Avatar className="size-7 shrink-0">
                          <AvatarFallback className="text-[10px]">
                            {getInitials(customer.companyName)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{customer.companyName}</span>
                      </Link>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-left">
                      {customer.domain}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-left font-mono text-[10px]">
                      {customer.tenantId}
                    </TableCell>
                    <TableCell className="text-left">{customer.contactName}</TableCell>
                    <TableCell className="text-muted-foreground text-left">
                      {customer.contactEmail}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary" className="px-2 py-0 text-[10px] capitalize">
                        {customer.relationship}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-left">{customer.city}</TableCell>
                    <TableCell className="text-left">{customer.country}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {customer.subscriptionCount}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      <Badge
                        variant={
                          customer.activeSubscriptionCount > 0 ? "success" : "outline"
                        }
                        className="px-1.5 py-0 text-[10px] tabular-nums"
                      >
                        {customer.activeSubscriptionCount}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {customer.totalSeats}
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
