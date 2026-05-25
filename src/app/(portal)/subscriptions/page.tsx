import { Suspense } from "react";
import { SubscriptionsPageClient } from "@/components/subscriptions/subscriptions-page-client";
import { PageLoading } from "@/components/ui/page-loading";

export default function SubscriptionsPage() {
  return (
    <div className="subscriptions-page flex min-h-0 flex-1 flex-col overflow-hidden">
      <Suspense
        fallback={
          <PageLoading
            fullscreen
            message="Loading subscriptions…"
          />
        }
      >
        <SubscriptionsPageClient />
      </Suspense>
    </div>
  );
}
