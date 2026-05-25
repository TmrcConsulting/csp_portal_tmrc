import { CustomerDetailClient } from "@/components/customers/customer-detail-client";

interface CustomerDetailPageProps {
  params: Promise<{ customerId: string }>;
}

export default async function CustomerDetailPage({
  params,
}: CustomerDetailPageProps) {
  const { customerId } = await params;
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <CustomerDetailClient customerId={customerId} />
    </div>
  );
}
