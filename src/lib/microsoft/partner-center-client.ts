import { v4 as uuidv4 } from "uuid";
import {
  buildExpirationSummary,
  getDaysUntilEnd,
} from "@/lib/expiration-utils";
import type {
  CustomerDetail,
  CustomerListItem,
  CustomerWithStats,
  DashboardData,
  DashboardStats,
  ExpirationSummary,
  ExpiringSubscriptionItem,
  LicenseItem,
  PartnerCenterCustomer,
  PartnerCenterCustomersResponse,
  PartnerCenterPromotion,
  PartnerCenterPromotionsResponse,
  PartnerCenterSubscribedSku,
  PartnerCenterSubscribedSkusResponse,
  PartnerCenterSubscription,
  PartnerCenterSubscriptionsResponse,
  PartnerCenterTokenResponse,
  PromotionItem,
  SubscribedSkuItem,
  UnifiedSubscriptionRow,
} from "@/types/partner-center";
import { enrichLicensesWithAssignment } from "@/lib/license-assignment-utils";
const PARTNER_CENTER_BASE = "https://api.partnercenter.microsoft.com";
const TOKEN_ENDPOINT = (tenantId: string) =>
  `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;

let cachedToken: { accessToken: string; expiresAt: number } | null = null;

const SERVER_CACHE_TTL = 5 * 60 * 1000;
let customersCache: { data: CustomerListItem[]; at: number } | null = null;
let customersInflight: Promise<CustomerListItem[]> | null = null;
let statsCache: {
  data: Awaited<ReturnType<typeof fetchDashboardStatsUncached>>;
  at: number;
} | null = null;
let statsInflight: Promise<{
  stats: DashboardStats;
  customerStats: Record<
    string,
    Pick<CustomerWithStats, "subscriptionCount" | "activeSubscriptionCount" | "totalSeats">
  >;
  expirationSummary: ExpirationSummary;
  expiringSubscriptions: ExpiringSubscriptionItem[];
  allSubscriptions: UnifiedSubscriptionRow[];
}> | null = null;

export function invalidatePartnerServerCache() {
  customersCache = null;
  statsCache = null;
}

export function getCachedExpirationData(): {
  expirationSummary: ExpirationSummary;
  expiringSubscriptions: ExpiringSubscriptionItem[];
} | null {
  if (!statsCache || Date.now() - statsCache.at >= SERVER_CACHE_TTL) {
    return null;
  }
  return {
    expirationSummary: statsCache.data.expirationSummary,
    expiringSubscriptions: statsCache.data.expiringSubscriptions,
  };
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function partnerHeaders(accessToken: string): HeadersInit {
  return {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
    "Content-Type": "application/json",
    "MS-RequestId": uuidv4(),
    "MS-CorrelationId": uuidv4(),
  };
}

export async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.accessToken;
  }

  const tenantId = getEnv("MS_PARTNER_TENANT_ID");
  const clientId = getEnv("MS_CLIENT_ID");
  const clientSecret = getEnv("MS_CLIENT_SECRET");
  const scope =
    process.env.MS_SCOPE ?? "https://api.partnercenter.microsoft.com/.default";

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
    scope,
  });

  const response = await fetch(TOKEN_ENDPOINT(tenantId), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to obtain access token: ${response.status} ${errorText}`);
  }

  const data = (await response.json()) as PartnerCenterTokenResponse;
  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  return data.access_token;
}

async function partnerFetch<T>(path: string, retries = 3): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < retries; attempt++) {
    const accessToken = await getAccessToken();
    const response = await fetch(`${PARTNER_CENTER_BASE}${path}`, {
      headers: partnerHeaders(accessToken),
      cache: "no-store",
    });

    if (response.ok) {
      return response.json() as Promise<T>;
    }

    const errorText = await response.text();
    const error = new Error(
      `Partner Center API error (${response.status}) for ${path}: ${errorText}`
    );

    if (
      (response.status === 429 || response.status >= 500) &&
      attempt < retries - 1
    ) {
      await delay(900 * (attempt + 1));
      lastError = error;
      continue;
    }

    throw error;
  }

  throw lastError ?? new Error(`Partner Center API failed for ${path}`);
}

export function mapCustomerToListItem(
  customer: PartnerCenterCustomer
): CustomerListItem {
  const profile = customer.companyProfile;
  const billing = customer.billingProfile;
  const address = billing?.defaultAddress;

  return {
    id: customer.id,
    companyName:
      profile?.companyName ?? billing?.companyName ?? "Unknown Company",
    domain: profile?.domain ?? "—",
    tenantId: profile?.tenantId ?? customer.id,
    relationship: customer.relationshipToPartner ?? "—",
    country: address?.country ?? "—",
    city: address?.city ?? "—",
    contactName: [billing?.firstName, billing?.lastName]
      .filter(Boolean)
      .join(" ") || "—",
    contactEmail: billing?.email ?? "—",
  };
}

export function mapCustomerToDetail(
  customer: PartnerCenterCustomer
): CustomerDetail {
  const listItem = mapCustomerToListItem(customer);
  const address = customer.billingProfile?.defaultAddress;

  return {
    ...listItem,
    addressLine1: address?.addressLine1 ?? "—",
    addressLine2: address?.addressLine2 ?? "—",
    state: address?.state ?? address?.region ?? "—",
    postalCode: address?.postalCode ?? "—",
    phoneNumber: address?.phoneNumber ?? "—",
    culture: customer.billingProfile?.culture ?? "—",
    language: customer.billingProfile?.language ?? "—",
    allowDelegatedAccess: customer.allowDelegatedAccess ?? false,
    associatedPartnerId: customer.associatedPartnerId ?? "—",
  };
}

export function mapSubscriptionToLicense(
  subscription: PartnerCenterSubscription
): LicenseItem {
  return {
    id: subscription.id,
    offerId: subscription.offerId ?? "—",
    offerName: subscription.offerName ?? "—",
    friendlyName: subscription.friendlyName ?? subscription.offerName ?? "—",
    quantity: subscription.quantity ?? 0,
    unitType: subscription.unitType ?? "—",
    status: subscription.status ?? "unknown",
    billingCycle: subscription.billingCycle ?? "—",
    billingType: subscription.billingType ?? "—",
    autoRenewEnabled: subscription.autoRenewEnabled ?? false,
    effectiveStartDate: subscription.effectiveStartDate ?? "",
    commitmentStartDate: subscription.commitmentStartDate ?? "",
    commitmentEndDate: subscription.commitmentEndDate ?? "",
    creationDate: subscription.creationDate ?? "",
    contractType: subscription.contractType ?? "—",
    termDuration: subscription.termDuration ?? "—",
    productType: subscription.productType?.displayName ?? subscription.productType?.id ?? "—",
    isTrial: subscription.isTrial ?? false,
    publisherName: subscription.publisherName ?? "—",
    orderId: subscription.orderId ?? "—",
    assignedSeats: null,
    availableSeats: null,
  };
}

function formatDiscountPolicy(
  policyType: string | undefined,
  value: string | undefined
): string | null {
  if (!value) return null;
  const num = parseFloat(value);
  if (Number.isNaN(num)) return value;

  const isPercent =
    policyType?.toLowerCase().includes("percent") ||
    policyType === "PercentDiscount";

  if (isPercent) {
    const pct = num > 0 && num <= 1 ? num * 100 : num;
    const formatted = parseFloat(pct.toFixed(2));
    return `${formatted}%`;
  }

  return value;
}

function extractPromotionDiscount(promotion: PartnerCenterPromotion): string {
  const formatted: string[] = [];

  for (const product of promotion.requiredProducts ?? []) {
    for (const policy of product.pricingPolicies ?? []) {
      if (!policy.policyType?.toLowerCase().includes("discount")) continue;
      const label = formatDiscountPolicy(policy.policyType, policy.value);
      if (label) formatted.push(label);
    }
  }

  for (const policy of promotion.pricingPolicies ?? []) {
    if (!policy.policyType?.toLowerCase().includes("discount")) continue;
    const label = formatDiscountPolicy(policy.policyType, policy.value);
    if (label) formatted.push(label);
  }

  const unique = [...new Set(formatted)];
  if (unique.length === 0) return "—";
  if (unique.length === 1) return unique[0];
  return unique.join(" · ");
}

function extractSeatCaps(promotion: PartnerCenterPromotion): {
  minSeats: number | null;
  maxSeats: number | null;
} {
  const constraints = promotion.promotionConstraints?.seatConstraints ?? [];
  if (constraints.length === 0) {
    return { minSeats: null, maxSeats: null };
  }

  const mins = constraints
    .map((c) => c.minSeats)
    .filter((v): v is number => typeof v === "number");
  const maxs = constraints
    .map((c) => c.maxSeats)
    .filter((v): v is number => typeof v === "number");

  return {
    minSeats: mins.length > 0 ? Math.min(...mins) : null,
    maxSeats: maxs.length > 0 ? Math.max(...maxs) : null,
  };
}

export function mapPromotionToItem(promotion: PartnerCenterPromotion): PromotionItem {
  const products = promotion.requiredProducts ?? [];
  const { minSeats, maxSeats } = extractSeatCaps(promotion);

  return {
    id: promotion.id,
    name: promotion.name ?? promotion.id,
    description: promotion.description ?? "—",
    startDate: promotion.startDate ?? "",
    endDate: promotion.endDate ?? "",
    isAutoApplicable: promotion.properties?.isAutoApplicable ?? false,
    discountPercent: extractPromotionDiscount(promotion),
    minSeats,
    maxSeats,
    productCount: products.length,
    products:
      products
        .map((p) => [p.productId, p.skuId].filter(Boolean).join("/"))
        .join(", ") || "—",
  };
}

export async function fetchPromotions(
  country = process.env.MS_PROMOTION_COUNTRY ?? "PK",
  segment = "commercial"
): Promise<PromotionItem[]> {
  const data = await partnerFetch<PartnerCenterPromotionsResponse>(
    `/v1/productpromotions?country=${encodeURIComponent(country)}&segment=${encodeURIComponent(segment)}`
  );
  return (data.items ?? []).map(mapPromotionToItem);
}

async function fetchInBatches<T, R>(
  items: T[],
  fn: (item: T) => Promise<R>,
  batchSize = 20
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map(fn));
    results.push(...batchResults);
  }
  return results;
}

export async function fetchAllCustomers(): Promise<CustomerListItem[]> {
  if (customersCache && Date.now() - customersCache.at < SERVER_CACHE_TTL) {
    return customersCache.data;
  }
  if (customersInflight) return customersInflight;

  customersInflight = (async () => {
    try {
      const data = await fetchAllCustomersUncached();
      customersCache = { data, at: Date.now() };
      return data;
    } finally {
      customersInflight = null;
    }
  })();

  return customersInflight;
}

async function fetchAllCustomersUncached(): Promise<CustomerListItem[]> {
  const customers: PartnerCenterCustomer[] = [];
  let nextUri: string | undefined = "/v1/customers?size=200";

  while (nextUri) {
    const isAbsolute = nextUri.startsWith("http");
    const accessToken = await getAccessToken();

    const response = await fetch(
      isAbsolute ? nextUri : `${PARTNER_CENTER_BASE}${nextUri}`,
      {
        headers: partnerHeaders(accessToken),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to fetch customers: ${response.status} ${errorText}`
      );
    }

    const data = (await response.json()) as PartnerCenterCustomersResponse;
    customers.push(...(data.items ?? []));
    nextUri = data.links?.next?.uri;
  }

  // List endpoint omits billing profile — enrich via individual customer calls
  const enriched = await fetchInBatches(
    customers,
    async (customer) => {
      try {
        const detail = await partnerFetch<PartnerCenterCustomer>(
          `/v1/customers/${customer.id}`
        );
        return mapCustomerToListItem(detail);
      } catch {
        return mapCustomerToListItem(customer);
      }
    },
    40
  );

  return enriched.sort((a, b) => a.companyName.localeCompare(b.companyName));
}

export async function fetchCustomerById(
  customerId: string
): Promise<CustomerDetail> {
  const customer = await partnerFetch<PartnerCenterCustomer>(
    `/v1/customers/${customerId}`
  );
  return mapCustomerToDetail(customer);
}

export async function fetchCustomerSubscriptions(
  customerId: string
): Promise<LicenseItem[]> {
  const data = await partnerFetch<PartnerCenterSubscriptionsResponse>(
    `/v1/customers/${customerId}/subscriptions`
  );
  return (data.items ?? []).map(mapSubscriptionToLicense);
}

function mapSubscribedSku(item: PartnerCenterSubscribedSku): SubscribedSkuItem | null {
  const productSkuId = item.productSku?.id;
  if (!productSkuId) return null;

  return {
    productSkuId,
    productName: item.productSku?.name ?? "—",
    skuPartNumber: item.productSku?.skuPartNumber ?? "—",
    consumedUnits: item.consumedUnits ?? 0,
    totalUnits: item.totalUnits ?? 0,
    availableUnits: item.availableUnits ?? 0,
    activeUnits: item.activeUnits ?? 0,
  };
}

export async function fetchCustomerSubscribedSkus(
  customerId: string
): Promise<SubscribedSkuItem[]> {
  const data = await partnerFetch<PartnerCenterSubscribedSkusResponse>(
    `/v1/customers/${customerId}/subscribedskus`
  );

  return (data.items ?? [])
    .map(mapSubscribedSku)
    .filter((sku): sku is SubscribedSkuItem => sku != null);
}

export async function fetchCustomerLicenses(
  customerId: string
): Promise<LicenseItem[]> {
  const [licenses, skus] = await Promise.all([
    fetchCustomerSubscriptions(customerId),
    fetchCustomerSubscribedSkus(customerId).catch((error) => {
      console.warn(
        `Subscribed SKU lookup failed for ${customerId}:`,
        error instanceof Error ? error.message : error
      );
      return [] as SubscribedSkuItem[];
    }),
  ]);

  return enrichLicensesWithAssignment(licenses, skus);
}

async function fetchRawCustomerSubscriptions(
  customerId: string
): Promise<PartnerCenterSubscription[]> {
  const data = await partnerFetch<PartnerCenterSubscriptionsResponse>(
    `/v1/customers/${customerId}/subscriptions`
  );
  return data.items ?? [];
}

export function mapSubscriptionToUnifiedRow(
  customer: CustomerListItem,
  subscription: PartnerCenterSubscription
): UnifiedSubscriptionRow {
  const license = mapSubscriptionToLicense(subscription);
  return {
    customerId: customer.id,
    companyName: customer.companyName,
    domain: customer.domain,
    tenantId: customer.tenantId,
    relationship: customer.relationship,
    country: customer.country,
    city: customer.city,
    contactName: customer.contactName,
    contactEmail: customer.contactEmail,
    subscriptionId: license.id,
    offerId: license.offerId,
    offerName: license.offerName,
    friendlyName: license.friendlyName,
    productType: license.productType,
    quantity: license.quantity,
    unitType: license.unitType,
    status: license.status,
    billingCycle: license.billingCycle,
    billingType: license.billingType,
    autoRenewEnabled: license.autoRenewEnabled,
    effectiveStartDate: license.effectiveStartDate,
    commitmentStartDate: license.commitmentStartDate,
    commitmentEndDate: license.commitmentEndDate,
    creationDate: license.creationDate,
    contractType: license.contractType,
    termDuration: license.termDuration,
    isTrial: license.isTrial,
    publisherName: license.publisherName,
    orderId: license.orderId,
  };
}

export async function fetchAllSubscriptions(): Promise<UnifiedSubscriptionRow[]> {
  const { allSubscriptions } = await fetchDashboardStats();
  return allSubscriptions;
}

export async function fetchDashboardStats(): Promise<{
  stats: DashboardStats;
  customerStats: Record<
    string,
    Pick<CustomerWithStats, "subscriptionCount" | "activeSubscriptionCount" | "totalSeats">
  >;
  expirationSummary: ExpirationSummary;
  expiringSubscriptions: ExpiringSubscriptionItem[];
  allSubscriptions: UnifiedSubscriptionRow[];
}> {
  if (statsCache && Date.now() - statsCache.at < SERVER_CACHE_TTL) {
    return statsCache.data;
  }
  if (statsInflight) return statsInflight;

  statsInflight = (async () => {
    try {
      const data = await fetchDashboardStatsUncached();
      statsCache = { data, at: Date.now() };
      return data;
    } finally {
      statsInflight = null;
    }
  })();

  return statsInflight;
}

async function fetchDashboardStatsUncached(): Promise<{
  stats: DashboardStats;
  customerStats: Record<
    string,
    Pick<CustomerWithStats, "subscriptionCount" | "activeSubscriptionCount" | "totalSeats">
  >;
  expirationSummary: ExpirationSummary;
  expiringSubscriptions: ExpiringSubscriptionItem[];
  allSubscriptions: UnifiedSubscriptionRow[];
}> {
  const rawCustomers: PartnerCenterCustomer[] = [];
  let nextUri: string | undefined = "/v1/customers?size=200";

  while (nextUri) {
    const isAbsolute = nextUri.startsWith("http");
    const accessToken = await getAccessToken();

    const response = await fetch(
      isAbsolute ? nextUri : `${PARTNER_CENTER_BASE}${nextUri}`,
      {
        headers: partnerHeaders(accessToken),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Failed to fetch customers: ${response.status} ${errorText}`
      );
    }

    const data = (await response.json()) as PartnerCenterCustomersResponse;
    rawCustomers.push(...(data.items ?? []));
    nextUri = data.links?.next?.uri;
  }

  const subscriptionResults = await fetchInBatches(
    rawCustomers,
    async (customer) => {
      const subscriptions = await fetchRawCustomerSubscriptions(customer.id);
      return { customerId: customer.id, subscriptions };
    },
    40
  );

  const customerMap = new Map(
    rawCustomers.map((customer) => [customer.id, mapCustomerToListItem(customer)])
  );

  const expiringSubscriptions: ExpiringSubscriptionItem[] = [];
  const allSubscriptions: UnifiedSubscriptionRow[] = [];

  let totalPromotions = 0;
  try {
    const promotions = await fetchPromotions();
    totalPromotions = promotions.length;
  } catch {
    totalPromotions = 0;
  }

  const subscriptionsByStatus: Record<string, number> = {};
  const customersByRelationship: Record<string, number> = {};
  const customerStats: Record<
    string,
    Pick<CustomerWithStats, "subscriptionCount" | "activeSubscriptionCount" | "totalSeats">
  > = {};

  let totalSubscriptions = 0;
  let activeSubscriptions = 0;
  let totalSeats = 0;

  for (const { customerId, subscriptions } of subscriptionResults) {
    let activeCount = 0;
    let seats = 0;

    for (const sub of subscriptions) {
      totalSubscriptions++;
      const status = (sub.status ?? "unknown").toLowerCase();
      subscriptionsByStatus[status] = (subscriptionsByStatus[status] ?? 0) + 1;

      const customer = customerMap.get(customerId);
      if (customer) {
        allSubscriptions.push(mapSubscriptionToUnifiedRow(customer, sub));
      }

      if (status === "active") {
        activeSubscriptions++;
        activeCount++;

        const endDate = sub.commitmentEndDate ?? "";
        const daysRemaining = getDaysUntilEnd(endDate);
        if (
          daysRemaining !== null &&
          daysRemaining >= 0 &&
          daysRemaining <= 60 &&
          endDate
        ) {
          expiringSubscriptions.push({
            customerId,
            companyName: customer?.companyName ?? "Unknown Company",
            domain: customer?.domain ?? "—",
            subscriptionId: sub.id,
            offerName: sub.offerName ?? "—",
            friendlyName: sub.friendlyName ?? sub.offerName ?? "—",
            quantity: sub.quantity ?? 0,
            status: sub.status ?? "unknown",
            autoRenewEnabled: sub.autoRenewEnabled ?? false,
            commitmentEndDate: endDate,
            daysRemaining,
          });
        }
      }
      seats += sub.quantity ?? 0;
      totalSeats += sub.quantity ?? 0;
    }

    customerStats[customerId] = {
      subscriptionCount: subscriptions.length,
      activeSubscriptionCount: activeCount,
      totalSeats: seats,
    };
  }

  for (const customer of rawCustomers) {
    const relationship = (customer.relationshipToPartner ?? "unknown").toLowerCase();
    customersByRelationship[relationship] =
      (customersByRelationship[relationship] ?? 0) + 1;
  }

  const stats: DashboardStats = {
    totalCustomers: rawCustomers.length,
    totalSubscriptions,
    activeSubscriptions,
    totalSeats,
    totalPromotions,
    subscriptionsByStatus,
    customersByRelationship,
  };

  const expirationSummary = buildExpirationSummary(expiringSubscriptions);

  allSubscriptions.sort((a, b) => {
    const byCompany = a.companyName.localeCompare(b.companyName);
    if (byCompany !== 0) return byCompany;
    return a.friendlyName.localeCompare(b.friendlyName);
  });

  return { stats, customerStats, expirationSummary, expiringSubscriptions, allSubscriptions };
}

export async function fetchDashboardData(): Promise<DashboardData> {
  const [customers, { stats, customerStats }] = await Promise.all([
    fetchAllCustomers(),
    fetchDashboardStats(),
  ]);

  const customersWithStats: CustomerWithStats[] = customers
    .map((customer) => ({
      ...customer,
      subscriptionCount: customerStats[customer.id]?.subscriptionCount ?? 0,
      activeSubscriptionCount:
        customerStats[customer.id]?.activeSubscriptionCount ?? 0,
      totalSeats: customerStats[customer.id]?.totalSeats ?? 0,
    }))
    .sort((a, b) => a.companyName.localeCompare(b.companyName));

  return { stats, customers: customersWithStats };
}
