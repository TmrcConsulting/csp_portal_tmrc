"use client";

import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { LicenseItem } from "@/types/partner-center";
import { downloadCsv } from "@/lib/export-csv";
import { formatExpiringInExport } from "@/lib/expiration-utils";
import { formatDate } from "@/lib/utils";
import {
  AutoRenewBadge,
  ExpiringInBadge,
  SubscriptionNameCell,
  SubscriptionStatusBadge,
} from "@/components/subscriptions/subscription-display-cells";

interface LicensesTableProps {
  licenses: LicenseItem[];
  showExport?: boolean;
}

function AssignedSeatsCell({ license }: { license: LicenseItem }) {
  if (license.assignedSeats == null) {
    return <span className="text-muted-foreground">—</span>;
  }

  const total = license.quantity;
  const assigned = license.assignedSeats;
  const allAssigned = assigned >= total;
  const noneAssigned = assigned === 0;

  return (
    <div className="space-y-1">
      <p className="font-medium tabular-nums">
        {assigned} / {total}
      </p>
      <Badge
        variant={allAssigned ? "success" : noneAssigned ? "outline" : "warning"}
        className="px-1.5 py-0 text-[10px] tabular-nums"
      >
        {allAssigned
          ? "Fully assigned"
          : noneAssigned
            ? "Unassigned"
            : `${total - assigned} available`}
      </Badge>
    </div>
  );
}

export function LicensesTable({ licenses, showExport = true }: LicensesTableProps) {
  if (licenses.length === 0) {
    return (
      <div className="text-muted-foreground flex h-20 items-center justify-center rounded-lg border border-dashed text-xs">
        No subscriptions found.
      </div>
    );
  }

  function exportCsv() {
    downloadCsv(
      "customer-subscriptions.csv",
      [
        "Subscription",
        "Status",
        "Expiring In",
        "Auto Renew",
        "Licenses",
        "Assigned",
        "Available",
        "Unit",
        "Billing Cycle",
        "Billing Type",
        "Term",
        "Created",
        "Start Date",
        "Commit Start",
        "End Date",
        "Trial",
        "Publisher",
        "Offer ID",
        "Order ID",
      ],
      licenses.map((license) => [
        license.friendlyName,
        license.status,
        formatExpiringInExport(license.commitmentEndDate),
        license.autoRenewEnabled ? "Yes" : "No",
        license.quantity,
        license.assignedSeats ?? "",
        license.availableSeats ?? "",
        license.unitType,
        license.billingCycle,
        license.billingType,
        license.termDuration,
        license.creationDate,
        license.effectiveStartDate,
        license.commitmentStartDate,
        license.commitmentEndDate,
        license.isTrial ? "Yes" : "No",
        license.publisherName,
        license.offerId,
        license.orderId,
      ])
    );
  }

  return (
    <div className="space-y-2">
      {showExport && (
        <div className="flex justify-end">
          <Button size="sm" className="h-8 text-xs" onClick={exportCsv}>
            <Download className="size-3" />
            Export ({licenses.length})
          </Button>
        </div>
      )}
      <div className="glass-card table-scroll table-scroll-both max-h-[min(70vh,720px)]">
        <Table className="data-table compact-table sticky-table-head w-max min-w-full">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Subscription</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-center">Expiring In</TableHead>
              <TableHead className="text-center">Auto Renew</TableHead>
              <TableHead>Licenses</TableHead>
              <TableHead>Assigned</TableHead>
              <TableHead>Billing</TableHead>
              <TableHead>Term</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>Commit Start</TableHead>
              <TableHead>End Date</TableHead>
              <TableHead>Trial</TableHead>
              <TableHead>Publisher</TableHead>
              <TableHead>Offer ID</TableHead>
              <TableHead>Order ID</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {licenses.map((license) => (
              <TableRow key={license.id}>
                <TableCell>
                  <SubscriptionNameCell
                    friendlyName={license.friendlyName}
                    subtitle={`${license.productType} · ${license.contractType}`}
                  />
                </TableCell>
                <TableCell className="text-center">
                  <SubscriptionStatusBadge status={license.status} />
                </TableCell>
                <TableCell className="text-center">
                  <ExpiringInBadge endDate={license.commitmentEndDate} />
                </TableCell>
                <TableCell className="text-center">
                  <AutoRenewBadge enabled={license.autoRenewEnabled} />
                </TableCell>
                <TableCell className="tabular-nums">
                  {license.quantity}
                  <span className="text-muted-foreground text-[10px]">
                    {" "}
                    {license.unitType}
                  </span>
                </TableCell>
                <TableCell>
                  <AssignedSeatsCell license={license} />
                </TableCell>
                <TableCell className="capitalize">
                  <p>{license.billingCycle}</p>
                  <p className="text-muted-foreground text-[10px] capitalize">
                    {license.billingType}
                  </p>
                </TableCell>
                <TableCell className="cell-mono">{license.termDuration}</TableCell>
                <TableCell>{formatDate(license.creationDate)}</TableCell>
                <TableCell>{formatDate(license.effectiveStartDate)}</TableCell>
                <TableCell>{formatDate(license.commitmentStartDate)}</TableCell>
                <TableCell>{formatDate(license.commitmentEndDate)}</TableCell>
                <TableCell>
                  {license.isTrial ? (
                    <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                      Trial
                    </Badge>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell>{license.publisherName}</TableCell>
                <TableCell className="cell-mono text-muted-foreground">
                  {license.offerId}
                </TableCell>
                <TableCell className="cell-mono text-muted-foreground">
                  {license.orderId}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
