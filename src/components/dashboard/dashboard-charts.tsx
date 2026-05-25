"use client";

import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STATUS_COLORS: Record<string, string> = {
  active: "#22c55e",
  deleted: "#64748b",
  disabled: "#eab308",
  suspended: "#ef4444",
  expired: "#f97316",
  unknown: "#94a3b8",
};

const RELATIONSHIP_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#06b6d4",
  "#f59e0b",
  "#ec4899",
];

function formatLabel(key: string): string {
  return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string; payload?: { fill?: string } }>;
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="bg-popover border-border rounded-lg border px-3 py-2 text-xs shadow-lg">
      {label && <p className="text-muted-foreground mb-1">{label}</p>}
      {payload.map((entry) => (
        <p key={entry.name} className="font-medium">
          {formatLabel(entry.name)}: {entry.value.toLocaleString()}
        </p>
      ))}
    </div>
  );
}

interface SubscriptionStatusChartProps {
  data: Record<string, number>;
  loading?: boolean;
}

export function SubscriptionStatusChart({
  data,
  loading,
}: SubscriptionStatusChartProps) {
  const chartData = Object.entries(data)
    .map(([name, value]) => ({
      name,
      value,
      fill: STATUS_COLORS[name.toLowerCase()] ?? STATUS_COLORS.unknown,
    }))
    .sort((a, b) => b.value - a.value);

  const total = chartData.reduce((s, d) => s + d.value, 0);

  return (
    <Card className="dashboard-card dashboard-stagger glass-card h-full border-0 py-0">
      <CardHeader className="px-4 pt-4 pb-0">
        <CardTitle className="text-sm font-semibold">
          Subscriptions by Status
        </CardTitle>
        <p className="text-muted-foreground text-xs">
          {loading ? "Loading…" : `${total.toLocaleString()} subscriptions`}
        </p>
      </CardHeader>
      <CardContent className="px-2 pb-4">
        {loading || chartData.length === 0 ? (
          <div className="text-muted-foreground flex h-[220px] items-center justify-center text-xs">
            {loading ? "Fetching data…" : "No subscription data"}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 sm:flex-row">
            <ResponsiveContainer width="100%" height={220} className="min-w-0 flex-1">
              <PieChart>
                <Pie
                  data={chartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                  animationBegin={200}
                  animationDuration={800}
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 px-3 sm:w-36 sm:flex-col sm:justify-center">
              {chartData.map((item) => (
                <div key={item.name} className="flex items-center gap-1.5 text-xs">
                  <span
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.fill }}
                  />
                  <span className="text-muted-foreground capitalize">
                    {item.name}
                  </span>
                  <span className="ml-auto font-medium tabular-nums">
                    {((item.value / total) * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface RelationshipChartProps {
  data: Record<string, number>;
  loading?: boolean;
}

export function RelationshipChart({ data, loading }: RelationshipChartProps) {
  const chartData = Object.entries(data)
    .map(([name, value], i) => ({
      name: formatLabel(name),
      value,
      fill: RELATIONSHIP_COLORS[i % RELATIONSHIP_COLORS.length],
    }))
    .sort((a, b) => b.value - a.value);

  return (
    <Card className="dashboard-card dashboard-stagger glass-card h-full border-0 py-0">
      <CardHeader className="px-4 pt-4 pb-0">
        <CardTitle className="text-sm font-semibold">
          Customers by Relationship
        </CardTitle>
        <p className="text-muted-foreground text-xs">Partner tenant breakdown</p>
      </CardHeader>
      <CardContent className="px-2 pb-4">
        {loading || chartData.length === 0 ? (
          <div className="text-muted-foreground flex h-[220px] items-center justify-center text-xs">
            {loading ? "Fetching data…" : "No customer data"}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.3 }} />
              <Bar
                dataKey="value"
                radius={[6, 6, 0, 0]}
                animationDuration={900}
                animationBegin={300}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

interface TopCustomersChartProps {
  data: Array<{ name: string; seats: number; active: number }>;
  loading?: boolean;
}

export function TopCustomersChart({ data, loading }: TopCustomersChartProps) {
  const chartData = [...data]
    .sort((a, b) => b.seats - a.seats)
    .slice(0, 8)
    .map((d) => ({
      name: d.name.length > 22 ? `${d.name.slice(0, 20)}…` : d.name,
      seats: d.seats,
      active: d.active,
    }));

  return (
    <Card className="dashboard-card dashboard-stagger glass-card border-0 py-0">
      <CardHeader className="px-4 pt-4 pb-0">
        <CardTitle className="text-sm font-semibold">
          Top Customers by Licenses
        </CardTitle>
        <p className="text-muted-foreground text-xs">
          Highest license allocation per tenant
        </p>
      </CardHeader>
      <CardContent className="px-2 pb-4">
        {loading || chartData.length === 0 ? (
          <div className="text-muted-foreground flex h-[240px] items-center justify-center text-xs">
            {loading ? "Fetching data…" : "No license data yet"}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
            >
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--muted)", opacity: 0.3 }} />
              <Bar
                dataKey="seats"
                name="Licenses"
                fill="#3b82f6"
                radius={[0, 4, 4, 0]}
                animationDuration={1000}
                animationBegin={400}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

interface ActiveRateGaugeProps {
  active: number;
  total: number;
  loading?: boolean;
}

export function ActiveRateGauge({ active, total, loading }: ActiveRateGaugeProps) {
  const rate = total > 0 ? Math.round((active / total) * 100) : 0;
  const inactive = total - active;

  return (
    <Card className="dashboard-card dashboard-stagger glass-card h-full border-0 py-0">
      <CardHeader className="px-4 pt-4 pb-0">
        <CardTitle className="text-sm font-semibold">Subscription Health</CardTitle>
        <p className="text-muted-foreground text-xs">Active vs total subscriptions</p>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center px-4 pb-4 pt-2">
        {loading ? (
          <div className="text-muted-foreground flex h-[180px] items-center justify-center text-xs">
            Calculating…
          </div>
        ) : (
          <>
            <div className="relative flex size-36 items-center justify-center">
              <svg className="size-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="var(--muted)"
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="52"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(rate / 100) * 327} 327`}
                  className="gauge-ring transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute text-center">
                <p className="text-3xl font-bold tabular-nums">{rate}%</p>
                <p className="text-muted-foreground text-[10px]">Active</p>
              </div>
            </div>
            <div className="mt-3 grid w-full grid-cols-2 gap-2">
              <div className="rounded-lg border border-success/20 bg-success/10 px-3 py-2 text-center">
                <p className="text-success text-lg font-bold tabular-nums">{active}</p>
                <p className="text-muted-foreground text-[10px]">Active</p>
              </div>
              <div className="rounded-lg border bg-muted/30 px-3 py-2 text-center">
                <p className="text-lg font-bold tabular-nums">{inactive}</p>
                <p className="text-muted-foreground text-[10px]">Other</p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function QuickLinksPanel() {
  return (
    <Card className="dashboard-card dashboard-stagger glass-card h-full border-0 py-0">
      <CardHeader className="px-4 pt-4 pb-2">
        <CardTitle className="text-sm font-semibold">Quick Access</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2 px-4 pb-4">
        {[
          { href: "/subscriptions", label: "All Subscriptions", desc: "Customer + subscription view" },
          { href: "/customers", label: "All Customers", desc: "Browse tenant list" },
          { href: "/expirations?window=7", label: "Expirations", desc: "Subs ending soon" },
          { href: "/promotions", label: "Promotions", desc: "NCE offers & discounts" },
        ].map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="hover:bg-accent/50 flex items-center justify-between rounded-lg border px-3 py-2.5 transition-colors"
          >
            <div>
              <p className="text-sm font-medium">{link.label}</p>
              <p className="text-muted-foreground text-[10px]">{link.desc}</p>
            </div>
            <span className="text-primary text-xs">→</span>
          </a>
        ))}
      </CardContent>
    </Card>
  );
}
