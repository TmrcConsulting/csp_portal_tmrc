const COUNTRY_LABELS: Record<string, string> = {
  PK: "Pakistan",
  US: "United States",
  GB: "United Kingdom",
  AE: "UAE",
  SA: "Saudi Arabia",
};

const SEGMENT_LABELS: Record<string, string> = {
  commercial: "Commercial",
  education: "Education",
  nonprofit: "Nonprofit",
  government: "Government",
};

export function getPromotionErrorMessage(
  error: unknown,
  filters: { country: string; segment: string }
): { title: string; description: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const country =
    COUNTRY_LABELS[filters.country] ?? filters.country;
  const segment =
    SEGMENT_LABELS[filters.segment] ?? filters.segment;

  if (raw.includes("403") || raw.includes("401")) {
    return {
      title: "Market access denied",
      description: `Your partner account cannot load promotions for ${country} (${segment}).`,
    };
  }

  if (raw.includes("400") || raw.includes("404") || raw.includes("NotFound")) {
    return {
      title: "No promotions for this filter",
      description: `${country} · ${segment} is unavailable or has no active offers. Try Pakistan (PK) with Commercial.`,
    };
  }

  if (raw.includes("429") || raw.includes("throttl")) {
    return {
      title: "Too many requests",
      description: "Partner Center is rate-limiting requests. Wait a moment and try again.",
    };
  }

  return {
    title: "Could not load promotions",
    description: "Partner Center returned an unexpected error. Please try again.",
  };
}
