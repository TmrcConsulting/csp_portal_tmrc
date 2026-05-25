"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshCw, Search, Download } from "lucide-react";
import type { PromotionItem } from "@/types/partner-center";
import { useClientPagination } from "@/hooks/use-client-pagination";
import { appToast } from "@/lib/app-toast";
import { fetchWithRetry, parseJsonResponse } from "@/lib/fetch-with-retry";
import { getPromotionErrorMessage } from "@/lib/promotion-errors";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoaderOverlay } from "@/components/ui/loader-overlay";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { downloadCsv } from "@/lib/export-csv";

const COUNTRIES = [
  { code: "PK", label: "Pakistan" },
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "AE", label: "UAE" },
  { code: "SA", label: "Saudi Arabia" },
];

const SEGMENTS = [
  { value: "commercial", label: "Commercial" },
  { value: "education", label: "Education" },
  { value: "nonprofit", label: "Nonprofit" },
  { value: "government", label: "Government" },
];

const DEFAULT_FILTERS = { country: "PK", segment: "commercial" };

export function PromotionsPageClient() {
  const [promotions, setPromotions] = useState<PromotionItem[]>([]);
  const [country, setCountry] = useState(DEFAULT_FILTERS.country);
  const [segment, setSegment] = useState(DEFAULT_FILTERS.segment);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageSize, setPageSize] = useState(20);
  const activeFiltersRef = useRef(DEFAULT_FILTERS);

  const fetchPromotions = useCallback(
    async (
      filters: { country: string; segment: string },
      options?: { isRefresh?: boolean; isInitial?: boolean }
    ) => {
      const hasData = promotions.length > 0;
      if (options?.isInitial || !hasData) setLoading(true);
      else setRefreshing(true);

      try {
        const response = await fetchWithRetry(
          `/api/promotions?country=${encodeURIComponent(filters.country)}&segment=${encodeURIComponent(filters.segment)}`
        );
        const data = await parseJsonResponse<{
          promotions?: PromotionItem[];
          error?: string;
        }>(response);
        if (!response.ok) {
          throw new Error(data.error ?? "Failed to load promotions");
        }

        setPromotions(data.promotions ?? []);
        activeFiltersRef.current = filters;
        setCountry(filters.country);
        setSegment(filters.segment);
        if (options?.isRefresh) {
          appToast.success("Promotions updated");
        }
        return true;
      } catch (err) {
        const { title, description } = getPromotionErrorMessage(err, filters);
        appToast.warning(title, description);
        setCountry(activeFiltersRef.current.country);
        setSegment(activeFiltersRef.current.segment);
        return false;
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [promotions.length]
  );

  useEffect(() => {
    fetchPromotions(DEFAULT_FILTERS, { isInitial: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCountryChange = (value: string) => {
    fetchPromotions({ country: value, segment });
  };

  const handleSegmentChange = (value: string) => {
    fetchPromotions({ country, segment: value });
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return promotions;
    return promotions.filter((p) =>
      [p.name, p.id, p.description, p.products, p.discountPercent,
        p.minSeats != null ? String(p.minSeats) : "",
        p.maxSeats != null ? String(p.maxSeats) : "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [promotions, search]);

  const pagination = useClientPagination(filtered, {
    pageSize,
    resetDeps: [search, country, segment],
  });

  const isTableLoading = loading || refreshing;

  function exportCsv() {
    downloadCsv(
      `csp-promotions-${country}-${segment}.csv`,
      [
        "Promotion",
        "ID",
        "Description",
        "Discount",
        "Min Seats",
        "Max Seats",
        "Start Date",
        "End Date",
        "Product Count",
        "Products",
        "Auto Apply",
      ],
      filtered.map((promo) => [
        promo.name,
        promo.id,
        promo.description,
        promo.discountPercent,
        promo.minSeats,
        promo.maxSeats,
        promo.startDate,
        promo.endDate,
        promo.productCount,
        promo.products,
        promo.isAutoApplicable ? "Yes" : "No",
      ])
    );
  }

  return (
    <div className="page-container page-enter space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Promotions</h1>
          <p className="page-subtitle">
            NCE promotions · {country} ·{" "}
            {SEGMENTS.find((s) => s.value === segment)?.label ?? segment} ·{" "}
            {promotions.length} available
          </p>
        </div>
        <div className="flex gap-1.5">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() =>
              fetchPromotions(activeFiltersRef.current, { isRefresh: true })
            }
            disabled={isTableLoading}
          >
            <RefreshCw className={refreshing ? "size-3 animate-spin" : "size-3"} />
            Refresh
          </Button>
          <Button
            size="sm"
            className="h-8 text-xs"
            onClick={exportCsv}
            disabled={filtered.length === 0}
          >
            <Download className="size-3" />
            Export ({filtered.length})
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2" />
          <Input
            placeholder="Search promotions…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 pl-8 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={country} onValueChange={handleCountryChange}>
            <SelectTrigger className="h-8 w-[148px] text-xs" disabled={isTableLoading}>
              <SelectValue placeholder="Country" />
            </SelectTrigger>
            <SelectContent>
              {COUNTRIES.map((c) => (
                <SelectItem key={c.code} value={c.code} className="text-xs">
                  {c.label} ({c.code})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={segment} onValueChange={handleSegmentChange}>
            <SelectTrigger className="h-8 w-[148px] text-xs" disabled={isTableLoading}>
              <SelectValue placeholder="Segment" />
            </SelectTrigger>
            <SelectContent>
              {SEGMENTS.map((s) => (
                <SelectItem key={s.value} value={s.value} className="text-xs">
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="glass-card table-scroll table-scroll-both max-h-[min(70vh,720px)] relative min-h-[320px]">
        <LoaderOverlay
          visible={isTableLoading}
          message={loading ? "Loading promotions…" : "Updating filters…"}
        />
        <Table className="data-table compact-table sticky-table-head w-max min-w-full">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Promotion</TableHead>
              <TableHead>Discount</TableHead>
              <TableHead className="text-right">Min Seats</TableHead>
              <TableHead className="text-right">Max Seats</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>End Date</TableHead>
              <TableHead>Products</TableHead>
              <TableHead>Auto Apply</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pagination.paginatedItems.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-muted-foreground h-16 text-center text-xs"
                >
                  {isTableLoading
                    ? "Loading…"
                    : "No promotions match your filters."}
                </TableCell>
              </TableRow>
            ) : (
              pagination.paginatedItems.map((promo) => (
                <TableRow key={promo.id}>
                  <TableCell>
                    <p className="font-medium">{promo.name}</p>
                    <p className="text-muted-foreground text-[10px]">{promo.id}</p>
                    {promo.description !== "—" && (
                      <p className="text-muted-foreground mt-0.5 text-[10px]">
                        {promo.description}
                      </p>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="default" className="px-1.5 py-0 text-[10px] tabular-nums">
                      {promo.discountPercent}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {promo.minSeats != null ? promo.minSeats.toLocaleString() : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {promo.maxSeats != null ? promo.maxSeats.toLocaleString() : "—"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(promo.startDate)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(promo.endDate)}
                  </TableCell>
                  <TableCell>
                    <span className="tabular-nums">{promo.productCount}</span>
                    <p className="text-muted-foreground text-[10px]">
                      {promo.products}
                    </p>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={promo.isAutoApplicable ? "success" : "outline"}
                      className="px-1.5 py-0 text-[10px]"
                    >
                      {promo.isAutoApplicable ? "Yes" : "No"}
                    </Badge>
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
    </div>
  );
}
