export interface PartnerCenterTokenResponse {
  token_type: string;
  expires_in: number;
  ext_expires_in: number;
  access_token: string;
}

export interface PartnerCenterAddress {
  country?: string;
  region?: string;
  city?: string;
  state?: string;
  addressLine1?: string;
  addressLine2?: string;
  postalCode?: string;
  phoneNumber?: string;
}

export interface PartnerCenterCustomer {
  id: string;
  companyProfile?: {
    tenantId?: string;
    domain?: string;
    companyName?: string;
    links?: { self?: { uri?: string; method?: string; headers?: unknown[] } };
  };
  billingProfile?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    culture?: string;
    language?: string;
    companyName?: string;
    defaultAddress?: PartnerCenterAddress;
  };
  relationshipToPartner?: string;
  allowDelegatedAccess?: boolean;
  userCredentials?: {
    userName?: string;
    password?: string;
  };
  associatedPartnerId?: string;
  attributes?: {
    objectType?: string;
    etag?: string;
  };
}

export interface PartnerCenterCustomersResponse {
  totalCount?: number;
  items: PartnerCenterCustomer[];
  links?: {
    self?: { uri?: string; method?: string; headers?: unknown[] };
    next?: { uri?: string; method?: string; headers?: unknown[] };
    previous?: { uri?: string; method?: string; headers?: unknown[] };
  };
  attributes?: {
    objectType?: string;
  };
}

export interface PartnerCenterSubscription {
  id: string;
  offerId?: string;
  offerName?: string;
  friendlyName?: string;
  productType?: { id?: string; displayName?: string };
  quantity?: number;
  unitType?: string;
  creationDate?: string;
  effectiveStartDate?: string;
  commitmentStartDate?: string;
  commitmentEndDate?: string;
  termDuration?: string;
  status?: string;
  autoRenewEnabled?: boolean;
  billingType?: string;
  billingCycle?: string;
  contractType?: string;
  orderId?: string;
  isTrial?: boolean;
  publisherName?: string;
  attributes?: {
    objectType?: string;
    etag?: string;
  };
  links?: {
    self?: { uri?: string; method?: string; headers?: unknown[] };
    offer?: { uri?: string; method?: string; headers?: unknown[] };
  };
}

export interface PartnerCenterSubscriptionsResponse {
  totalCount?: number;
  items: PartnerCenterSubscription[];
  links?: {
    self?: { uri?: string; method?: string; headers?: unknown[] };
    next?: { uri?: string; method?: string; headers?: unknown[] };
  };
  attributes?: {
    objectType?: string;
  };
}

export interface CustomerListItem {
  id: string;
  companyName: string;
  domain: string;
  tenantId: string;
  relationship: string;
  country: string;
  city: string;
  contactName: string;
  contactEmail: string;
}

export interface CustomerDetail extends CustomerListItem {
  addressLine1: string;
  addressLine2: string;
  state: string;
  postalCode: string;
  phoneNumber: string;
  culture: string;
  language: string;
  allowDelegatedAccess: boolean;
  associatedPartnerId: string;
}

export interface CustomerWithStats extends CustomerListItem {
  subscriptionCount: number;
  activeSubscriptionCount: number;
  totalSeats: number;
}

export interface LicenseItem {
  id: string;
  offerId: string;
  offerName: string;
  friendlyName: string;
  quantity: number;
  unitType: string;
  status: string;
  billingCycle: string;
  billingType: string;
  autoRenewEnabled: boolean;
  effectiveStartDate: string;
  commitmentStartDate: string;
  commitmentEndDate: string;
  creationDate: string;
  contractType: string;
  termDuration: string;
  productType: string;
  isTrial: boolean;
  publisherName: string;
  orderId: string;
  /** Seats assigned to users (Partner Center subscribedSkus consumedUnits) */
  assignedSeats: number | null;
  /** Unassigned seats available for assignment */
  availableSeats: number | null;
}

export interface PartnerCenterSubscribedSku {
  activeUnits?: number;
  availableUnits?: number;
  consumedUnits?: number;
  totalUnits?: number;
  capabilityStatus?: string;
  productSku?: {
    id?: string;
    name?: string;
    skuPartNumber?: string;
    licenseGroupId?: string;
  };
}

export interface PartnerCenterSubscribedSkusResponse {
  totalCount?: number;
  items: PartnerCenterSubscribedSku[];
}

export interface SubscribedSkuItem {
  productSkuId: string;
  productName: string;
  skuPartNumber: string;
  consumedUnits: number;
  totalUnits: number;
  availableUnits: number;
  activeUnits: number;
}

export interface PartnerCenterPromotion {
  id: string;
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  properties?: {
    isAutoApplicable?: boolean;
  };
  requiredProducts?: Array<{
    productId?: string;
    skuId?: string;
    termDuration?: string;
    billingCycle?: string;
    term?: {
      duration?: string;
      billingCycle?: string;
    };
    pricingPolicies?: Array<{
      policyType?: string;
      value?: string;
    }>;
  }>;
  pricingPolicies?: Array<{
    policyType?: string;
    value?: string;
  }>;
  promotionConstraints?: {
    seatConstraints?: Array<{
      minSeats?: number;
      maxSeats?: number;
      type?: string;
    }>;
    assetOwnershipLimits?: Array<{
      minAssets?: number;
      maxAssets?: number;
      type?: string;
    }>;
  };
}

export interface PartnerCenterPromotionsResponse {
  totalCount?: number;
  items: PartnerCenterPromotion[];
  links?: {
    next?: { uri?: string };
  };
}

export interface PromotionItem {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  isAutoApplicable: boolean;
  discountPercent: string;
  minSeats: number | null;
  maxSeats: number | null;
  productCount: number;
  products: string;
}

export interface DashboardStats {
  totalCustomers: number;
  totalSubscriptions: number;
  activeSubscriptions: number;
  totalSeats: number;
  totalPromotions: number;
  subscriptionsByStatus: Record<string, number>;
  customersByRelationship: Record<string, number>;
}

export type ExpirationWindow = 7 | 30 | 60;

export interface ExpirationBucketCounts {
  subscriptions: number;
  seats: number;
  customers: number;
}

export interface ExpirationSummary {
  within7: ExpirationBucketCounts;
  within30: ExpirationBucketCounts;
  within60: ExpirationBucketCounts;
}

export interface ExpiringSubscriptionItem {
  customerId: string;
  companyName: string;
  domain: string;
  subscriptionId: string;
  offerName: string;
  friendlyName: string;
  quantity: number;
  status: string;
  autoRenewEnabled: boolean;
  commitmentEndDate: string;
  daysRemaining: number;
}

export interface ExpiringCustomerRow {
  customerId: string;
  companyName: string;
  domain: string;
  expiringSubscriptionCount: number;
  expiringSeats: number;
  earliestEndDate: string;
  daysRemaining: number;
  subscriptions: Array<{
    id: string;
    offerName: string;
    friendlyName: string;
    quantity: number;
    commitmentEndDate: string;
    daysRemaining: number;
  }>;
}

export interface UnifiedSubscriptionRow {
  customerId: string;
  companyName: string;
  domain: string;
  tenantId: string;
  relationship: string;
  country: string;
  city: string;
  contactName: string;
  contactEmail: string;
  subscriptionId: string;
  offerId: string;
  offerName: string;
  friendlyName: string;
  productType: string;
  quantity: number;
  unitType: string;
  status: string;
  billingCycle: string;
  billingType: string;
  autoRenewEnabled: boolean;
  effectiveStartDate: string;
  commitmentStartDate: string;
  commitmentEndDate: string;
  creationDate: string;
  contractType: string;
  termDuration: string;
  isTrial: boolean;
  publisherName: string;
  orderId: string;
}

export interface DashboardData {
  stats: DashboardStats;
  customers: CustomerWithStats[];
}
