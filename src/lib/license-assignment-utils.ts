import type { LicenseItem, SubscribedSkuItem } from "@/types/partner-center";

function normalizeProductKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/\(no teams\)/gi, "")
    .replace(/microsoft 365/gi, "m365")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokenSet(value: string): Set<string> {
  return new Set(
    normalizeProductKey(value)
      .split(" ")
      .filter((token) => token.length > 1)
  );
}

function nameMatchScore(licenseName: string, skuName: string): number {
  const a = tokenSet(licenseName);
  const b = tokenSet(skuName);
  if (a.size === 0 || b.size === 0) return 0;

  let overlap = 0;
  for (const token of a) {
    if (b.has(token)) overlap++;
  }

  return overlap / Math.max(a.size, b.size);
}

export function matchLicenseToSku(
  license: LicenseItem,
  skus: SubscribedSkuItem[],
  usedSkuIds: Set<string>
): SubscribedSkuItem | null {
  const offerId = license.offerId.toLowerCase();

  const exactOffer = skus.find(
    (sku) =>
      !usedSkuIds.has(sku.productSkuId) &&
      sku.productSkuId.toLowerCase() === offerId
  );
  if (exactOffer) return exactOffer;

  const partialOffer = skus.find(
    (sku) =>
      !usedSkuIds.has(sku.productSkuId) &&
      (offerId.includes(sku.productSkuId.toLowerCase()) ||
        sku.productSkuId.toLowerCase().includes(offerId))
  );
  if (partialOffer) return partialOffer;

  const licenseLabel = license.friendlyName || license.offerName;
  let best: { sku: SubscribedSkuItem; score: number } | null = null;

  for (const sku of skus) {
    if (usedSkuIds.has(sku.productSkuId)) continue;

    const score = Math.max(
      nameMatchScore(licenseLabel, sku.productName),
      nameMatchScore(licenseLabel, sku.skuPartNumber),
      nameMatchScore(license.offerName, sku.productName)
    );

    if (score >= 0.5 && (!best || score > best.score)) {
      best = { sku, score };
    }
  }

  return best?.sku ?? null;
}

export function enrichLicensesWithAssignment(
  licenses: LicenseItem[],
  skus: SubscribedSkuItem[]
): LicenseItem[] {
  if (skus.length === 0) {
    return licenses.map((license) => ({
      ...license,
      assignedSeats: null,
      availableSeats: null,
    }));
  }

  const usedSkuIds = new Set<string>();

  return licenses.map((license) => {
    const sku = matchLicenseToSku(license, skus, usedSkuIds);
    if (sku) {
      usedSkuIds.add(sku.productSkuId);
      return {
        ...license,
        assignedSeats: sku.consumedUnits,
        availableSeats: sku.availableUnits,
      };
    }

    return {
      ...license,
      assignedSeats: null,
      availableSeats: null,
    };
  });
}

export function getLicenseAssignmentSummary(licenses: LicenseItem[]): {
  assigned: number | null;
  total: number | null;
} {
  const withAssignment = licenses.filter((l) => l.assignedSeats != null);
  if (withAssignment.length === 0) {
    return { assigned: null, total: null };
  }

  return {
    assigned: withAssignment.reduce((sum, l) => sum + (l.assignedSeats ?? 0), 0),
    total: withAssignment.reduce((sum, l) => sum + l.quantity, 0),
  };
}
