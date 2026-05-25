export function subscriptionStatusVariant(
  status: string
): "success" | "warning" | "destructive" | "secondary" {
  const normalized = status.toLowerCase();
  if (normalized === "active") return "success";
  if (
    normalized === "suspended" ||
    normalized === "expired" ||
    normalized === "deleted"
  ) {
    return "destructive";
  }
  if (
    normalized === "pending" ||
    normalized === "pendingactivation" ||
    normalized === "disabled"
  ) {
    return "warning";
  }
  return "secondary";
}
