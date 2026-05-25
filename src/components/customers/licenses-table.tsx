import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { LicenseItem } from "@/types/partner-center";
import { formatDate } from "@/lib/utils";

function statusVariant(
  status: string
): "success" | "warning" | "destructive" | "secondary" {
  const normalized = status.toLowerCase();
  if (normalized === "active") return "success";
  if (normalized === "suspended" || normalized === "expired" || normalized === "deleted")
    return "destructive";
  if (normalized === "pending" || normalized === "pendingactivation" || normalized === "disabled")
    return "warning";
  return "secondary";
}

interface LicensesTableProps {
  licenses: LicenseItem[];
}

export function LicensesTable({ licenses }: LicensesTableProps) {
  if (licenses.length === 0) {
    return (
      <div className="text-muted-foreground flex h-20 items-center justify-center rounded-lg border border-dashed text-xs">
        No subscriptions found.
      </div>
    );
  }

  return (
    <div className="glass-card table-scroll">
      <Table className="compact-table w-max min-w-full">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="min-w-[180px]">Product</TableHead>
            <TableHead className="min-w-[130px]">Offer ID</TableHead>
            <TableHead className="min-w-[64px]">Quantity</TableHead>
            <TableHead className="min-w-[72px]">Status</TableHead>
            <TableHead className="min-w-[88px]">Billing</TableHead>
            <TableHead className="min-w-[56px]">Term</TableHead>
            <TableHead className="min-w-[96px]">Created</TableHead>
            <TableHead className="min-w-[96px]">Start Date</TableHead>
            <TableHead className="min-w-[108px]">Commit Start</TableHead>
            <TableHead className="min-w-[96px]">End Date</TableHead>
            <TableHead className="min-w-[72px]">Auto Renew</TableHead>
            <TableHead className="min-w-[56px]">Trial</TableHead>
            <TableHead className="min-w-[110px]">Publisher</TableHead>
            <TableHead className="min-w-[88px]">Order ID</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {licenses.map((license) => (
            <TableRow key={license.id}>
              <TableCell>
                <p className="max-w-[200px] truncate font-medium">
                  {license.friendlyName}
                </p>
                <p className="text-muted-foreground truncate text-[10px]">
                  {license.productType} · {license.contractType}
                </p>
              </TableCell>
              <TableCell className="text-muted-foreground max-w-[160px] truncate font-mono text-[10px]">
                {license.offerId}
              </TableCell>
              <TableCell className="tabular-nums whitespace-nowrap">
                {license.quantity}
                <span className="text-muted-foreground text-[10px]">
                  {" "}
                  {license.unitType}
                </span>
              </TableCell>
              <TableCell>
                <Badge
                  variant={statusVariant(license.status)}
                  className="px-1.5 py-0 text-[10px] capitalize"
                >
                  {license.status}
                </Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <p className="capitalize">{license.billingCycle}</p>
                <p className="text-muted-foreground text-[10px] capitalize">
                  {license.billingType}
                </p>
              </TableCell>
              <TableCell className="font-mono text-[10px] whitespace-nowrap">
                {license.termDuration}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {formatDate(license.creationDate)}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {formatDate(license.effectiveStartDate)}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {formatDate(license.commitmentStartDate)}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {formatDate(license.commitmentEndDate)}
              </TableCell>
              <TableCell>
                <Badge
                  variant={license.autoRenewEnabled ? "success" : "outline"}
                  className="px-1.5 py-0 text-[10px]"
                >
                  {license.autoRenewEnabled ? "On" : "Off"}
                </Badge>
              </TableCell>
              <TableCell>
                {license.isTrial ? (
                  <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                    Trial
                  </Badge>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="max-w-[140px] truncate text-[10px]">
                {license.publisherName}
              </TableCell>
              <TableCell className="font-mono text-[10px] whitespace-nowrap">
                {license.orderId}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
