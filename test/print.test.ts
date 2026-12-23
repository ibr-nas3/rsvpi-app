import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { encode } from "uqr";
import { DEFAULT_DESIGN } from "../src/design.ts";
import { printPage, qrSvg } from "../src/print.ts";

describe("qrSvg", () => {
  it("draws every dark module of the Personal Link's QR code, with a quiet zone", () => {
    const link = "https://rsvpi.example/i/abcdefghijklmnopqrstuvwxyz012345";
    const svg = qrSvg(link, "Scan");
    const { data, size } = encode(link, { ecc: "M", border: 0 });
    assert.match(svg, new RegExp(`viewBox="0 0 ${size + 8} ${size + 8}"`));
    const drawn = [...svg.matchAll(/h(\d+)v1/g)].reduce((n, m) => n + Number(m[1]), 0);
    assert.equal(drawn, data.flat().filter(Boolean).length);
  });
});

describe("printPage", () => {
  const ev = { name_i18n: JSON.stringify({ en: { text: "Walimah", status: "published" }, ar: { text: "الوليمة", status: "published" } }), starts_at: 1_807_000_000, headcount_lock_at: 1_806_000_000, venue_name: "Hall", venue_address: null };
  const page = (lang: string) =>
    printPage({
      design: DEFAULT_DESIGN,
      defaultLang: "en",
      languages: ["en", "ar"],
      timezone: "Asia/Amman",
      greetingName: () => "Assalamu alaikum",
      guests: [{ name: "Abu <Sami>", lang, link: "https://x/i/tok", events: [ev] }],
      backHref: "/admin/guests",
    });

  it("prints one escaped card per guest in their language, with the reply deadline", () => {
    const html = page("ar");
    assert.equal(html.match(/<article class="invite"/g)?.length, 1);
    assert.match(html, /dir="rtl"/);
    assert.match(html, /الوليمة/);
    assert.match(html, /Abu &lt;Sami&gt;/);
    assert.match(html, /نرجو التكرم بالرد قبل/);
  });

  it("falls back to the default language for a language the Wedding doesn't use", () => {
    assert.match(page("fr"), /<article class="invite" lang="en"/);
  });
});
