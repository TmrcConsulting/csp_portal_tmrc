"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  getDaysUntilEnd,
  expiringBadgeVariant,
  formatExpiringInLabel,
} from "@/lib/expiration-utils";
import { subscriptionStatusVariant } from "@/lib/subscription-utils";

export function SubscriptionNameCell({
  friendlyName,
  offerName,
  subtitle,
}: {
  friendlyName: string;
  offerName?: string;
  subtitle?: string;
}) {
  return (
    <div>
      <p className="font-medium">{friendlyName || offerName || "—"}</p>
      {subtitle ? (
        <p className="text-muted-foreground text-[10px]">{subtitle}</p>
      ) : null}
    </div>
  );
}

export function CompanyNameCell({
  companyName,
  customerId,
}: {
  companyName: string;
  customerId?: string;
}) {
  if (customerId) {
    return (
      <Link
        href={`/customers/${customerId}`}
        prefetch
        className="hover:text-primary font-medium transition-colors"
      >
        {companyName}
      </Link>
    );
  }

  return <span className="font-medium">{companyName}</span>;
}

export function SubscriptionStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant={subscriptionStatusVariant(status)}
      className="px-1.5 py-0 text-[10px] capitalize"
    >
      {status}
    </Badge>
  );
}

export function ExpiringInBadge({
  endDate,
  daysRemaining,
}: {
  endDate?: string;
  daysRemaining?: number | null;
}) {
  const days =
    daysRemaining !== undefined && daysRemaining !== null
      ? daysRemaining
      : endDate
        ? getDaysUntilEnd(endDate)
        : null;

  if (days === null) {
    return <span className="text-muted-foreground">—</span>;
  }

  if (days < 0) {
    return (
      <span className="text-muted-foreground text-[11px]">Expired</span>
    );
  }

  return (
    <Badge
      variant={expiringBadgeVariant(days)}
      className="px-1.5 py-0 text-[10px] tabular-nums whitespace-nowrap"
    >
      {formatExpiringInLabel(days)}
    </Badge>
  );
}

export function AutoRenewBadge({ enabled }: { enabled: boolean }) {
  return (
    <Badge
      variant={enabled ? "success" : "outline"}
      className="px-1.5 py-0 text-[10px]"
    >
      {enabled ? "On" : "Off"}
    </Badge>
  );
}
