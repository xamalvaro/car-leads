import type { Ad } from "@/leads/newLead";

const STORAGE_KEY = "ad";

/** Keeps the ad's details from the address, which another page of ours may drop. */
export function rememberAd(query: URLSearchParams) {
  const ad: Ad = {
    source: query.get("utm_source") ?? undefined,
    campaign: query.get("utm_campaign") ?? undefined,
    content: query.get("utm_content") ?? undefined,
  };
  if (!Object.values(ad).some(Boolean)) return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(ad));
  } catch {
    // The browser blocks storage. The lead is then saved without its ad.
  }
}

export function rememberedAd(): Ad {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}
