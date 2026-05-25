import { Suspense } from "react";
import { ExpirationsPageClient } from "@/components/expirations/expirations-page-client";
import { PageLoading } from "@/components/ui/page-loading";

export default function ExpirationsPage() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <Suspense fallback={<PageLoading variant="table" message="Loading expirations…" />}>
        <ExpirationsPageClient />
      </Suspense>
    </div>
  );
}
