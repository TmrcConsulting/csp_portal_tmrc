import type {
  ExpirationBucketCounts,
  ExpirationSummary,
  ExpirationWindow,
  ExpiringCustomerRow,
  ExpiringSubscriptionItem,
} from "@/types/partner-center";

export const EXPIRATION_WINDOWS: ExpirationWindow[] = [7, 30, 60];
export const MAX_EXPIRATION_DISPLAY_DAYS = 60;

export function expiringBadgeVariant(
  days: number
): "destructive" | "warning" | "secondary" | "outline" {
  if (days < 0) return "secondary";
  if (days <= 7) return "destructive";
  if (days <= 30) return "warning";
  if (days <= 60) return "secondary";
  return "outline";
}

export function formatExpiringInLabel(days: number | null): string {
  if (days === null) return "";
  if (days < 0) return "Expired";
  if (days === 0) return "Today";
  if (days === 1) return "1 day";
  return `${days} days`;
}

export function formatExpiringInDisplay(days: number | null): string {
  return formatExpiringInLabel(days);
}

export function formatExpiringInExport(endDate: string): string {
  return formatExpiringInLabel(getDaysUntilEnd(endDate));
}

export function matchesExpirationWindow(
  item: { status: string; commitmentEndDate: string },
  window: ExpirationWindow | "all"
): boolean {
  if (window === "all") return true;
  if (item.status.toLowerCase() !== "active") return false;
  const days = getDaysUntilEnd(item.commitmentEndDate);
  if (days === null || days < 0) return false;
  return days <= window;
}

export interface ExpirationWindowCounts {
  within7: number;
  within30: number;
  within60: number;
}

export function countActiveExpiringSubscriptions(
  items: Array<{ status: string; commitmentEndDate: string }>
): ExpirationWindowCounts {
  const counts: ExpirationWindowCounts = {
    within7: 0,
    within30: 0,
    within60: 0,
  };

  for (const item of items) {
    if (item.status.toLowerCase() !== "active") continue;
    const days = getDaysUntilEnd(item.commitmentEndDate);
    if (days === null || days < 0 || days > MAX_EXPIRATION_DISPLAY_DAYS) continue;
    counts.within60++;
    if (days <= 30) counts.within30++;
    if (days <= 7) counts.within7++;
  }

  return counts;
}

export function getDaysUntilEnd(endDate: string, now = new Date()): number | null {
  if (!endDate) return null;
  const end = new Date(endDate);
  if (Number.isNaN(end.getTime())) return null;

  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getExpirationWindow(daysRemaining: number): ExpirationWindow | null {
  if (daysRemaining < 0) return null;
  if (daysRemaining <= 7) return 7;
  if (daysRemaining <= 30) return 30;
  if (daysRemaining <= 60) return 60;
  return null;
}

function emptyBucket(): ExpirationBucketCounts {
  return { subscriptions: 0, seats: 0, customers: 0 };
}

export function buildExpirationSummary(
  items: ExpiringSubscriptionItem[]
): ExpirationSummary {
  const within7 = emptyBucket();
  const within30 = emptyBucket();
  const within60 = emptyBucket();

  const customers7 = new Set<string>();
  const customers30 = new Set<string>();
  const customers60 = new Set<string>();

  for (const item of items) {
    const { daysRemaining, customerId, quantity } = item;

    if (daysRemaining <= 60) {
      within60.subscriptions++;
      within60.seats += quantity;
      customers60.add(customerId);
    }
    if (daysRemaining <= 30) {
      within30.subscriptions++;
      within30.seats += quantity;
      customers30.add(customerId);
    }
    if (daysRemaining <= 7) {
      within7.subscriptions++;
      within7.seats += quantity;
      customers7.add(customerId);
    }
  }

  within7.customers = customers7.size;
  within30.customers = customers30.size;
  within60.customers = customers60.size;

  return { within7, within30, within60 };
}

export function filterByWindow(
  items: ExpiringSubscriptionItem[],
  window: ExpirationWindow
): ExpiringSubscriptionItem[] {
  return items.filter((item) => item.daysRemaining <= window);
}

export function groupExpiringByCustomer(
  items: ExpiringSubscriptionItem[]
): ExpiringCustomerRow[] {
  const map = new Map<string, ExpiringCustomerRow>();

  for (const item of items) {
    const existing = map.get(item.customerId);
    if (!existing) {
      map.set(item.customerId, {
        customerId: item.customerId,
        companyName: item.companyName,
        domain: item.domain,
        expiringSubscriptionCount: 1,
        expiringSeats: item.quantity,
        earliestEndDate: item.commitmentEndDate,
        daysRemaining: item.daysRemaining,
        subscriptions: [
          {
            id: item.subscriptionId,
            offerName: item.offerName,
            friendlyName: item.friendlyName,
            quantity: item.quantity,
            commitmentEndDate: item.commitmentEndDate,
            daysRemaining: item.daysRemaining,
          },
        ],
      });
      continue;
    }

    existing.expiringSubscriptionCount++;
    existing.expiringSeats += item.quantity;
    existing.subscriptions.push({
      id: item.subscriptionId,
      offerName: item.offerName,
      friendlyName: item.friendlyName,
      quantity: item.quantity,
      commitmentEndDate: item.commitmentEndDate,
      daysRemaining: item.daysRemaining,
    });

    if (item.daysRemaining < existing.daysRemaining) {
      existing.daysRemaining = item.daysRemaining;
      existing.earliestEndDate = item.commitmentEndDate;
    }
  }

  return [...map.values()].sort((a, b) => a.daysRemaining - b.daysRemaining);
}

export function buildTickerMessages(summary: ExpirationSummary): string[] {
  const messages: string[] = [
    "Your CSP portfolio is synced live from Microsoft Partner Center.",
  ];

  const tiers: Array<{ key: keyof ExpirationSummary; label: string }> = [
    { key: "within7", label: "7 days" },
    { key: "within30", label: "30 days" },
    { key: "within60", label: "60 days" },
  ];

  for (const { key, label } of tiers) {
    const bucket = summary[key];
    if (bucket.seats > 0) {
      messages.push(
        `${bucket.seats.toLocaleString()} licenses expiring within ${label} across ${bucket.customers} customer${bucket.customers === 1 ? "" : "s"}.`
      );
    } else if (bucket.subscriptions > 0) {
      messages.push(
        `${bucket.subscriptions} subscription${bucket.subscriptions === 1 ? "" : "s"} expiring within ${label}.`
      );
    }
  }

  if (summary.within7.customers > 0) {
    messages.push(
      `${summary.within7.customers} customer${summary.within7.customers === 1 ? "" : "s"} need attention — subscriptions ending within 7 days.`
    );
  }

  messages.push("Review expiring subscriptions to renew before seats lapse.");

  return messages;
}
