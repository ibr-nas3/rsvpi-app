// A Wedding's Design (GLOSSARY.md): a Theme (palette, font pair, ornament, monogram) plus its Wording.
// Pure code: parsing, presets and the CSS a Theme produces. Stored as JSON in wedding.design.

import { pickMap, type I18nMap } from "./i18n.ts";
import { isMediaKey } from "./media.ts";

type Tokens = {
  bg: string; card: string; field: string; ink: string; muted: string; line: string;
  gold: string; accent: string; tint: string; tintInk: string; ok: string; okInk: string;
};

export const PALETTES = {
  ivory: {
    label: "Ivory & gold",
    t: { bg: "#fdfcf9", card: "#ffffff", field: "#fdfcf9", ink: "#14120f", muted: "#6f6a62", line: "#e9e3d8",
         gold: "#b8955a", accent: "#86663a", tint: "#f8f3ea", tintInk: "#6e5228", ok: "#f1f5ef", okInk: "#35573c" },
  },
  emerald: {
    label: "Emerald & gold",
    t: { bg: "#f5f2ea", card: "#fffdf8", field: "#fbf8f1", ink: "#0f2e25", muted: "#5b6b63", line: "#e2dccd",
         gold: "#b08d4f", accent: "#1f5a45", tint: "#ecf1ea", tintInk: "#1f4a39", ok: "#e9f1ea", okInk: "#24503a" },
  },
  blush: {
    label: "Blush & rose",
    t: { bg: "#fcf7f5", card: "#ffffff", field: "#fdf9f8", ink: "#2b1d20", muted: "#7a6a6d", line: "#efe2e0",
         gold: "#b07d86", accent: "#8c5160", tint: "#f8ecee", tintInk: "#7a4352", ok: "#f1f5ef", okInk: "#35573c" },
  },
  midnight: {
    label: "Midnight & gold",
    t: { bg: "#f6f5f1", card: "#ffffff", field: "#fafaf7", ink: "#151d33", muted: "#636878", line: "#e3e2dc",
         gold: "#b38f52", accent: "#24365f", tint: "#eef0f5", tintInk: "#24365f", ok: "#eef3ee", okInk: "#2f5338" },
  },
  sage: {
    label: "Sage & cream",
    t: { bg: "#f6f5ee", card: "#fffffb", field: "#fbfaf5", ink: "#232b25", muted: "#667064", line: "#e2e2d6",
         gold: "#a8925c", accent: "#566f59", tint: "#eef1e9", tintInk: "#43593f", ok: "#eef3ec", okInk: "#36553b" },
  },
  burgundy: {
    label: "Burgundy & gold",
    t: { bg: "#fbf7f2", card: "#ffffff", field: "#fdfaf6", ink: "#2a1418", muted: "#75666a", line: "#eee3da",
         gold: "#b38a4e", accent: "#7a2433", tint: "#f7ecec", tintInk: "#6e2230", ok: "#f1f5ef", okInk: "#35573c" },
  },
  terracotta: {
    label: "Sand & terracotta",
    t: { bg: "#faf5ee", card: "#fffdf9", field: "#fcf8f2", ink: "#2e211a", muted: "#78695f", line: "#eee2d4",
         gold: "#bf9862", accent: "#9c4f34", tint: "#f8ece4", tintInk: "#86432b", ok: "#f1f5ef", okInk: "#35573c" },
  },
} satisfies Record<string, { label: string; t: Tokens }>;

/** Font pairs: one Latin display face and one Arabic face, chosen together so Arabic is never an afterthought. */
export const FONT_PAIRS = {
  classic: {
    label: "Classic (Cormorant Garamond + Amiri)",
    serif: `"Cormorant Garamond",Amiri,Georgia,"Times New Roman",serif`, weight: 500,
    arabic: `Amiri,"Cormorant Garamond",Georgia,serif`, arabicWeight: 700,
  },
  modern: {
    label: "Modern (Italiana + Reem Kufi)",
    serif: `Italiana,"Reem Kufi",Georgia,serif`, weight: 400,
    arabic: `"Reem Kufi",Italiana,system-ui,sans-serif`, arabicWeight: 600,
  },
} satisfies Record<string, { label: string; serif: string; weight: number; arabic: string; arabicWeight: number }>;

export const ORNAMENTS = { rule: "Gold rule", star: "Eight-point star", frame: "Double frame", arch: "Arch", none: "None" } as const;
export const OPENINGS = { none: "None", bismillah: "Bismillah", custom: "Your own words" } as const;
export const IMAGE_STYLES = { card: "Full card (your own designed card)", emblem: "Small emblem (monogram, logo or round photo)" } as const;
export const VERSES = { none: "None", rum21: "Ar-Rum 30:21 (spouses, affection and mercy)", custom: "Your own verse or du'a" } as const;

export type Palette = keyof typeof PALETTES;
export type FontPair = keyof typeof FONT_PAIRS;
export type Ornament = keyof typeof ORNAMENTS;
export type Opening = keyof typeof OPENINGS;
export type Verse = keyof typeof VERSES;
export type ImageStyle = keyof typeof IMAGE_STYLES;
export type DesignImage = { key: string; type: string };

export type Design = {
  palette: Palette;
  fonts: FontPair;
  ornament: Ornament;
  /** Short text such as "A & S", drawn in the display face. Empty for none. */
  monogram: string;
  /** An uploaded image (src/media.ts), shown at the top of the greeting; set by its own upload form. */
  image: DesignImage | null;
  imageStyle: ImageStyle;
  /** The Invite Card (GLOSSARY.md): a PNG drawn from this Design, used as the link preview. Never names a Contact. */
  card: DesignImage | null;
  opening: Opening;
  openingCustom: I18nMap;
  /** The line naming who invites, e.g. "Together with their families, Ahmad and Sara invite you…". */
  hosts: I18nMap;
  verse: Verse;
  verseCustom: I18nMap;
};

export const DEFAULT_DESIGN: Design = {
  palette: "ivory",
  fonts: "classic",
  ornament: "rule",
  monogram: "",
  image: null,
  imageStyle: "card",
  card: null,
  opening: "none",
  openingCustom: {},
  hosts: {},
  verse: "none",
  verseCustom: {},
};

/**
 * Templates: ready-made looks (a palette, font pair and ornament) to start from. Choosing one changes
 * only the look; the host's Wording, monogram and image stay.
 */
export const TEMPLATES = {
  classic: { label: "Ivory Classic", blurb: "Timeless ivory and gold with a fine rule.", palette: "ivory", fonts: "classic", ornament: "rule" },
  emerald: { label: "Emerald Arch", blurb: "Deep green under a gold arch.", palette: "emerald", fonts: "classic", ornament: "arch" },
  midnight: { label: "Midnight Star", blurb: "Navy ink with an eight-point star.", palette: "midnight", fonts: "classic", ornament: "star" },
  heritage: { label: "Burgundy Heritage", blurb: "Rich burgundy in a double frame.", palette: "burgundy", fonts: "classic", ornament: "frame" },
  rose: { label: "Blush Modern", blurb: "Soft rose with slender modern letters.", palette: "blush", fonts: "modern", ornament: "frame" },
  garden: { label: "Sage Garden", blurb: "Calm sage and cream, light and airy.", palette: "sage", fonts: "modern", ornament: "rule" },
  desert: { label: "Desert Arch", blurb: "Warm sand and terracotta under an arch.", palette: "terracotta", fonts: "modern", ornament: "arch" },
  minimal: { label: "Simply Ivory", blurb: "No ornament, just type and space.", palette: "ivory", fonts: "modern", ornament: "none" },
} satisfies Record<string, { label: string; blurb: string; palette: Palette; fonts: FontPair; ornament: Ornament }>;

export type Template = keyof typeof TEMPLATES;

export const isTemplate = (v: unknown): v is Template => typeof v === "string" && Object.hasOwn(TEMPLATES, v);

/** The Design with a Template's look; everything else (Wording, monogram, image, card) is kept. */
export function applyTemplate(d: Design, key: Template): Design {
  const { palette, fonts, ornament } = TEMPLATES[key];
  return { ...d, palette, fonts, ornament };
}

/** The Template whose look this Design has, if any. */
export function templateOf(d: Design): Template | null {
  const hit = Object.entries(TEMPLATES).find(([, t]) => t.palette === d.palette && t.fonts === d.fonts && t.ornament === d.ornament);
  return hit ? (hit[0] as Template) : null;
}

export const DESIGN_LIMITS = { monogram: 12, line: 300, verse: 600 } as const;

const BISMILLAH = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";
const RUM_21 = {
  ar: { text: "وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً", cite: "سورة الروم، ٢١" },
  en: {
    text: "And of His signs is that He created for you from yourselves mates that you may find tranquillity in them; and He placed between you affection and mercy.",
    cite: "Qur'an, Ar-Rum 30:21",
  },
};

const oneOf = <T extends string>(v: unknown, options: Record<T, unknown>, fallback: T): T =>
  typeof v === "string" && Object.hasOwn(options, v) ? (v as T) : fallback;

function i18nMap(v: unknown): I18nMap {
  if (!v || typeof v !== "object") return {};
  const out: I18nMap = {};
  for (const [lang, e] of Object.entries(v as Record<string, unknown>)) {
    if (e && typeof e === "object" && typeof (e as { text?: unknown }).text === "string") {
      out[lang] = { text: (e as { text: string }).text, status: (e as { status?: string }).status ?? "published" };
    }
  }
  return out;
}

function parseImage(v: unknown): DesignImage | null {
  if (!v || typeof v !== "object") return null;
  const { key, type } = v as { key?: unknown; type?: unknown };
  return typeof key === "string" && isMediaKey(key) && typeof type === "string" ? { key, type } : null;
}

/** A stored Design, tolerant of missing or unknown values (they fall back to the defaults). */
export function parseDesign(json: string | null | undefined): Design {
  let v: Record<string, unknown> = {};
  try {
    const parsed: unknown = json ? JSON.parse(json) : {};
    if (parsed && typeof parsed === "object") v = parsed as Record<string, unknown>;
  } catch {
    /* default */
  }
  return {
    palette: oneOf(v.palette, PALETTES, DEFAULT_DESIGN.palette),
    fonts: oneOf(v.fonts, FONT_PAIRS, DEFAULT_DESIGN.fonts),
    ornament: oneOf(v.ornament, ORNAMENTS, DEFAULT_DESIGN.ornament),
    monogram: typeof v.monogram === "string" ? v.monogram.slice(0, DESIGN_LIMITS.monogram) : "",
    image: parseImage(v.image),
    imageStyle: oneOf(v.imageStyle, IMAGE_STYLES, DEFAULT_DESIGN.imageStyle),
    card: parseImage(v.card),
    opening: oneOf(v.opening, OPENINGS, DEFAULT_DESIGN.opening),
    openingCustom: i18nMap(v.openingCustom),
    hosts: i18nMap(v.hosts),
    verse: oneOf(v.verse, VERSES, DEFAULT_DESIGN.verse),
    verseCustom: i18nMap(v.verseCustom),
  };
}

type FormLike = { get(name: string): string | File | null };

/** Field names on the Design page. Wording fields are per language: `hosts.en`, `greeting.ar`, ... */
export const designField = {
  palette: "palette", fonts: "fonts", ornament: "ornament", monogram: "monogram", opening: "opening", verse: "verse",
  imageStyle: "imageStyle",
  openingCustom: (l: string) => `opening.${l}`,
  hosts: (l: string) => `hosts.${l}`,
  greeting: (l: string) => `greeting.${l}`,
  verseCustom: (l: string) => `verse.${l}`,
};

/**
 * Read the Design page (or the same fields from a preview URL). Over-long text is reported, not cut.
 * The image itself is not a form field: it comes from `current` (uploads have their own form).
 */
export function designFromForm(
  form: FormLike,
  languages: string[],
  current: Design = DEFAULT_DESIGN,
): { design: Design; greeting: I18nMap; errors: Record<string, string> } {
  const text = (name: string) => {
    const v = form.get(name);
    return typeof v === "string" ? v.trim() : "";
  };
  const errors: Record<string, string> = {};
  const map = (field: (l: string) => string, max: number): I18nMap => {
    const out: I18nMap = {};
    for (const l of languages) {
      const v = text(field(l));
      if (v.length > max) errors[field(l)] = `Keep this under ${max} characters.`;
      if (v) out[l] = { text: v, status: "published" };
    }
    return out;
  };
  const monogram = text(designField.monogram);
  if (monogram.length > DESIGN_LIMITS.monogram) errors[designField.monogram] = `Keep the monogram under ${DESIGN_LIMITS.monogram} characters.`;
  const design: Design = {
    palette: oneOf(text(designField.palette), PALETTES, DEFAULT_DESIGN.palette),
    fonts: oneOf(text(designField.fonts), FONT_PAIRS, DEFAULT_DESIGN.fonts),
    ornament: oneOf(text(designField.ornament), ORNAMENTS, DEFAULT_DESIGN.ornament),
    monogram,
    image: current.image,
    imageStyle: oneOf(text(designField.imageStyle), IMAGE_STYLES, current.imageStyle),
    card: current.card,
    opening: oneOf(text(designField.opening), OPENINGS, DEFAULT_DESIGN.opening),
    openingCustom: map(designField.openingCustom, DESIGN_LIMITS.line),
    hosts: map(designField.hosts, DESIGN_LIMITS.line),
    verse: oneOf(text(designField.verse), VERSES, DEFAULT_DESIGN.verse),
    verseCustom: map(designField.verseCustom, DESIGN_LIMITS.verse),
  };
  return { design, greeting: map(designField.greeting, DESIGN_LIMITS.verse), errors };
}

/** The opening line, e.g. the Bismillah (always in Arabic, as on printed cards). */
export function openingLine(d: Design, lang: string, fallback: string): { text: string; lang: string } | null {
  if (d.opening === "bismillah") return { text: BISMILLAH, lang: "ar" };
  if (d.opening === "custom") {
    const text = pickMap(d.openingCustom, lang, fallback);
    return text ? { text, lang } : null;
  }
  return null;
}

/** The verse or du'a: the Ar-Rum 30:21 preset in Arabic, with an English meaning on non-Arabic pages. */
export function verseLines(d: Design, lang: string, fallback: string): Array<{ text: string; cite?: string; lang: string }> {
  if (d.verse === "rum21") {
    const lines: Array<{ text: string; cite?: string; lang: string }> = [{ ...RUM_21.ar, lang: "ar" }];
    if (lang !== "ar") lines.push({ ...RUM_21.en, lang: "en" });
    return lines;
  }
  if (d.verse === "custom") {
    const text = pickMap(d.verseCustom, lang, fallback);
    return text ? [{ text, lang }] : [];
  }
  return [];
}

/** CSS custom properties for a Theme, applied at `scope` (`:root` on guest pages). */
export function themeCss(d: Design, scope = ":root"): string {
  const p = PALETTES[d.palette].t;
  const f = FONT_PAIRS[d.fonts];
  return `${scope}{--bg:${p.bg};--card:${p.card};--field:${p.field};--ink:${p.ink};--muted:${p.muted};--line:${p.line};` +
    `--gold:${p.gold};--accent:${p.accent};--tint:${p.tint};--tint-ink:${p.tintInk};--ok:${p.ok};--ok-ink:${p.okInk};` +
    `--serif:${f.serif};--serif-weight:${f.weight};--serif-ar:${f.arabic};--serif-ar-weight:${f.arabicWeight}}`;
}

/** What the admin's browser needs to draw the Invite Card (src/card-script.ts). No Contact data. */
export type CardSpec = {
  rtl: boolean;
  colors: { bg: string; card: string; ink: string; muted: string; gold: string; accent: string };
  serif: string;
  serifWeight: number;
  arabic: string;
  arabicWeight: number;
  ornament: Ornament;
  opening: string | null;
  monogram: string;
  headline: string;
  dates: string;
};

export function cardSpec(d: Design, lang: string, rtl: boolean, headline: string, dates: string): CardSpec {
  const p = PALETTES[d.palette].t;
  const f = FONT_PAIRS[d.fonts];
  return {
    rtl,
    colors: { bg: p.bg, card: p.card, ink: p.ink, muted: p.muted, gold: p.gold, accent: p.accent },
    serif: f.serif,
    serifWeight: f.weight,
    arabic: f.arabic,
    arabicWeight: f.arabicWeight,
    ornament: d.ornament,
    opening: openingLine(d, lang, lang)?.text ?? null,
    monogram: d.monogram,
    headline: pickMap(d.hosts, lang, lang) ?? headline,
    dates,
  };
}
