// Plans: one payment per Wedding, capped by Contacts (households), never by guests or Seats (docs/pricing.md).
// The caps are also enforced in SQL by the contact_household_cap trigger (migrations/0006_plans.sql); test/plans.test.ts
// checks the two agree.

export const PLAN_IDS = ["free", "wedding", "large"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export const CURRENCIES = ["GBP", "EUR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Prices in each currency's minor unit (pence, cents), set per currency rather than converted. */
export type Plan = { id: PlanId; households: number; price: Record<Currency, number> | null };

export const PLANS: Record<PlanId, Plan> = {
  free: { id: "free", households: 50, price: null },
  wedding: { id: "wedding", households: 300, price: { GBP: 2900, EUR: 3500, USD: 3500 } },
  large: { id: "large", households: 1000, price: { GBP: 4900, EUR: 5900, USD: 5900 } },
};

/** English names, for the admin (the pricing page uses the translated planSmall/planWedding/planLarge strings). */
export const PLAN_NAMES: Record<PlanId, string> = { free: "Small (free)", wedding: "Wedding", large: "Large wedding" };

export const isPlanId = (v: unknown): v is PlanId => PLAN_IDS.includes(v as PlanId);
export const isCurrency = (v: unknown): v is Currency => CURRENCIES.includes(v as Currency);

/** The smallest plan above this one, if any: where a host at the cap goes next. */
export function nextPlan(id: PlanId): Plan | null {
  const i = PLAN_IDS.indexOf(id);
  return i < PLAN_IDS.length - 1 ? PLANS[PLAN_IDS[i + 1]] : null;
}

/** "£29", "35 €", "$35": whole amounts without decimals, in the page language's conventions. The narrow symbol
 * is unambiguous for the three currencies offered. Arabic's own symbols are "US$" and "UK£", which a right-to-left
 * page shows as "$US", so Arabic pages get the English form. */
export function formatPrice(minor: number, currency: Currency, lang: string): string {
  const whole = minor % 100 === 0;
  return new Intl.NumberFormat(lang === "ar" ? "en" : lang, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(minor / 100);
}

// Euro area as of 2026 (Bulgaria joined on 1 January 2026).
const EUROZONE = new Set("AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES".split(" "));

/** ?currency= if valid, else from the first Accept-Language entry that names a region, else from the page language. */
export function currencyFor(url: URL, acceptLanguage: string | null, lang: string): Currency {
  const asked = url.searchParams.get("currency")?.toUpperCase();
  if (isCurrency(asked)) return asked;
  for (const part of (acceptLanguage ?? "").split(",")) {
    const region = part.trim().split(";")[0].split("-")[1]?.toUpperCase();
    if (!region || region.length !== 2) continue;
    if (region === "US") return "USD";
    if (EUROZONE.has(region)) return "EUR";
    return "GBP";
  }
  return lang === "fr" ? "EUR" : "GBP";
}

/** Error text the trigger raises; the admin and the import recognise it. */
export const HOUSEHOLD_CAP_ERROR = "household cap reached";

export const isHouseholdCap = (e: unknown) => String((e as Error)?.message ?? e).includes(HOUSEHOLD_CAP_ERROR);

/** What a host sees when adding one more Contact would pass their plan's cap. */
export function capMessage(id: PlanId): string {
  const plan = PLANS[id];
  const next = nextPlan(id);
  const n = (x: number) => x.toLocaleString("en");
  const base = `Your plan covers up to ${n(plan.households)} households, and you've reached it. Guests already invited can still reply.`;
  return next ? `${base} The next plan covers up to ${n(next.households)}.` : base;
}
