// Phone numbers are stored in E.164 form ("+962791234567").

/** "+962 79 123 4567", "00962…" or (with a default country code) "0791234567" → "+962791234567". */
export function normalizePhone(raw: string, defaultCountryCode?: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  let digits = s.replace(/[\s\-().]/g, "");
  if (digits.startsWith("00")) digits = "+" + digits.slice(2);
  if (!digits.startsWith("+")) {
    if (!defaultCountryCode) throw new Error(`phone "${raw}" has no country code and no default_country_code is set`);
    digits = defaultCountryCode + digits.replace(/^0/, "");
  }
  if (!/^\+[1-9]\d{6,14}$/.test(digits)) throw new Error(`phone "${raw}" isn't a valid international number`);
  return digits;
}
