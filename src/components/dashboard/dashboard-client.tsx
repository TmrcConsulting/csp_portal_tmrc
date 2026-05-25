"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Armchair,
  Clock,
  Package,
  RefreshCw,
  Tag,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import {
  ActiveRateGauge,
  QuickLinksPanel,
  SubscriptionStatusChart,
  TopCustomersChart,
} from "@/components/dashboard/dashboard-charts";
import { ExpirationAlertBanner } from "@/components/dashboard/expiration-alert-banner";
import { KpiCard, MetricTile } from "@/components/dashboard/kpi-card";
import { AnimatedNumber } from "@/components/dashboard/animated-counter";
import { usePartnerData } from "@/lib/partner-data-store";
import { Button } from "@/components/ui/button";
import { PageLoading } from "@/components/ui/page-loading";

export function DashboardClient() {
  const {
    customers,
    customerStats,
    stats,
    promotionCount,
    expirationSummary,
    isFullyLoading,
    isRefreshing,
    refresh,
  } = usePartnerData({ includePromotions: true });

  const topCustomers = useMemo(() => {
    return customers
      .map((c) => ({
        name: c.companyName,
        seats: customerStats[c.id]?.totalSeats ?? 0,
        active: customerStats[c.id]?.activeSubscriptionCount ?? 0,
      }))
      .filter((c) => c.seats > 0);
  }, [customers, customerStats]);

  const avgSeats =
    stats && stats.totalCustomers > 0
      ? Math.round(stats.totalSeats / stats.totalCustomers)
      : 0;

  const avgSubsPerCustomer =
    stats && stats.totalCustomers > 0
      ? (stats.totalSubscriptions / stats.totalCustomers).toFixed(1)
      : "0";

  if (isFullyLoading && !stats) {
    return (
      <PageLoading
        variant="dashboard"
        fullscreen
        message="Building your dashboard from Partner Center…"
      />
    );
  }

  if (!stats) {
    return (
      <div className="flex min-h-[calc(100dvh-3rem)] flex-1 flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground text-sm">Dashboard data unavailable.</p>
        <Button size="sm" className="h-8 text-xs" onClick={() => refresh()}>
          <RefreshCw className="size-3" />
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="page-container page-enter dashboard-grid space-y-4 overflow-y-auto">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Microsoft CSP Partner Center · Real-time portfolio analytics
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground hidden text-xs sm:inline">
            Last sync: {isRefreshing ? "Refreshing…" : "Live"}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => refresh()}
            disabled={isRefreshing}
          >
            <RefreshCw className={isRefreshing ? "size-3 animate-spin" : "size-3"} />
            Refresh
          </Button>
        </div>
      </section>

      <ExpirationAlertBanner
        summary={expirationSummary}
        loading={isFullyLoading || isRefreshing}
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        <KpiCard
          title="Customers"
          value={stats.totalCustomers ?? customers.length}
          icon={Users}
          loading={isRefreshing}
          href="/customers"
          accent="blue"
          subtitle="CSP tenants"
          square
        />
        <KpiCard
          title="Active Subscriptions"
          value={stats.activeSubscriptions ?? 0}
          icon={Zap}
          loading={isRefreshing}
          href="/subscriptions?status=active"
          accent="green"
          subtitle="Currently active"
          square
        />
        <KpiCard
          title="Total Licenses"
          value={stats.totalSeats ?? 0}
          icon={Armchair}
          loading={isRefreshing}
          href="/subscriptions"
          accent="cyan"
          subtitle="Seats across all subscriptions"
          square
        />
        <KpiCard
          title="Promotions"
          value={promotionCount ?? stats.totalPromotions ?? 0}
          icon={Tag}
          loading={isRefreshing && promotionCount === null}
          href="/promotions"
          accent="purple"
          subtitle="Available offers"
          square
        />
        <KpiCard
          title="Expiring Soon"
          value={
            expirationSummary?.within7.seats ||
            expirationSummary?.within7.subscriptions ||
            0
          }
          icon={Clock}
          loading={isFullyLoading || isRefreshing}
          href="/expirations?window=7"
          accent="amber"
          subtitle={
            expirationSummary
              ? `${expirationSummary.within7.customers} customers · licenses · 7 days`
              : "Active subs ending"
          }
          square
        />
      </section>

      <section className="grid grid-cols-3 gap-2 sm:gap-3">
        <MetricTile
          label="Expiring · 7 days"
          numericValue={expirationSummary?.within7.seats ?? 0}
          loading={isFullyLoading || isRefreshing}
          className="border-warning/20 bg-warning/5"
          href="/expirations?window=7"
        />
        <MetricTile
          label="Expiring · 30 days"
          numericValue={expirationSummary?.within30.seats ?? 0}
          loading={isFullyLoading || isRefreshing}
          href="/expirations?window=30"
        />
        <MetricTile
          label="Expiring · 60 days"
          numericValue={expirationSummary?.within60.seats ?? 0}
          loading={isFullyLoading || isRefreshing}
          href="/expirations?window=60"
        />
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        <div
          className="dashboard-card dashboard-stagger glass-card lg:col-span-2 rounded-xl border bg-gradient-to-br from-primary/10 via-card/80 to-card/80 p-5"
          style={{ "--delay": "200ms" } as React.CSSProperties}
        >
          <Link href="/subscriptions" className="block transition-opacity hover:opacity-95">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
                Total Subscriptions
              </p>
              <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">
                <AnimatedNumber
                  value={stats.totalSubscriptions ?? 0}
                  loading={isRefreshing}
                />
              </p>
              <p className="text-muted-foreground mt-1 flex items-center gap-1 text-xs">
                <TrendingUp className="text-success size-3" />
                Across {stats.totalCustomers ?? 0} customer tenants
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              <MetricTile
                label="Avg Licenses"
                numericValue={avgSeats}
                loading={isRefreshing}
              />
              <MetricTile
                label="Avg Subs"
                value={avgSubsPerCustomer}
                loading={isRefreshing}
              />
              <MetricTile
                label="Promotions"
                numericValue={promotionCount ?? stats.totalPromotions ?? 0}
                loading={isRefreshing && promotionCount === null}
              />
            </div>
          </div>

          {!isRefreshing && (
            <div className="mt-5 space-y-2">
              {Object.entries(stats.subscriptionsByStatus)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 4)
                .map(([status, count]) => {
                  const pct =
                    stats.totalSubscriptions > 0
                      ? (count / stats.totalSubscriptions) * 100
                      : 0;
                  const color =
                    status === "active"
                      ? "bg-success"
                      : status === "deleted"
                        ? "bg-muted-foreground/40"
                        : status === "disabled"
                          ? "bg-warning"
                          : "bg-destructive/70";

                  return (
                    <div key={status} className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-muted-foreground capitalize">{status}</span>
                        <span className="font-medium tabular-nums">
                          {count} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ease-out ${color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
          </Link>
        </div>

        <ActiveRateGauge
          active={stats.activeSubscriptions ?? 0}
          total={stats.totalSubscriptions ?? 0}
          loading={isRefreshing}
        />
      </section>

      <section>
        <SubscriptionStatusChart
          data={stats.subscriptionsByStatus ?? {}}
          loading={isRefreshing}
        />
      </section>

      <section className="grid gap-3 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TopCustomersChart data={topCustomers} loading={isRefreshing} />
        </div>
        <QuickLinksPanel />
      </section>

      <section
        className="dashboard-stagger flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed px-4 py-3"
        style={{ "--delay": "600ms" } as React.CSSProperties}
      >
        <p className="text-muted-foreground text-xs">
          Data sourced from Microsoft Partner Center API
        </p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
            <Link href="/subscriptions">
              <Package className="size-3" />
              Subscriptions
            </Link>
          </Button>
          <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
            <Link href="/customers">
              <Users className="size-3" />
              Customers
            </Link>
          </Button>
          <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
            <Link href="/promotions">
              <Tag className="size-3" />
              Promotions
            </Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
