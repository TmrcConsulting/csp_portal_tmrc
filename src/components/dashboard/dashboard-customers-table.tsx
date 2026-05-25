"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, Search } from "lucide-react";
import type { CustomerWithStats } from "@/types/partner-center";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface DashboardCustomersTableProps {
  customers: CustomerWithStats[];
  statsLoading?: boolean;
  defaultPageSize?: number;
}

export function DashboardCustomersTable({
  customers,
  statsLoading,
  defaultPageSize = 10,
}: DashboardCustomersTableProps) {
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return customers;
    return customers.filter((c) =>
      [c.companyName, c.domain, c.relationship, c.country, c.tenantId]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [customers, search]);

  const pagination = useClientPagination(filtered, {
    pageSize,
    resetDeps: [search],
  });

  return (
    <div className="space-y-2">
      <div className="relative w-full sm:max-w-xs">
        <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
        <Input
          placeholder="Filter customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-8 pl-8 text-xs"
        />
      </div>

      <div className="glass-card table-scroll">
        <Table className="compact-table w-full">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Company</TableHead>
              <TableHead>Domain</TableHead>
              <TableHead>Rel.</TableHead>
              <TableHead className="text-right">Subs</TableHead>
              <TableHead className="text-right">Active</TableHead>
              <TableHead className="text-right">Licenses</TableHead>
              <TableHead className="w-8" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.paginatedItems.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="text-muted-foreground h-16 text-center text-xs"
                >
                  No customers match.
                </TableCell>
              </TableRow>
            ) : (
              pagination.paginatedItems.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>
                    <Link
                      href={`/customers/${customer.id}`}
                      className="group hover:text-primary block max-w-[180px] truncate font-medium transition-colors"
                    >
                      {customer.companyName}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-[140px] truncate">
                    {customer.domain}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] capitalize">
                      {customer.relationship}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {statsLoading ? "…" : customer.subscriptionCount}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {statsLoading ? (
                      "…"
                    ) : (
                      <span
                        className={
                          customer.activeSubscriptionCount > 0
                            ? "text-success"
                            : "text-muted-foreground"
                        }
                      >
                        {customer.activeSubscriptionCount}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {statsLoading ? "…" : customer.totalSeats}
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon" className="size-7" asChild>
                      <Link href={`/customers/${customer.id}`}>
                        <ChevronRight className="size-3.5" />
                      </Link>
                    </Button>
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
        pageSizeOptions={[10, 20, 50]}
        onPageChange={pagination.setPage}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
