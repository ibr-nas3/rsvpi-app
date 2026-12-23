import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_DESIGN, TEMPLATES, applyTemplate, cardSpec, designFromForm, isTemplate, openingLine, parseDesign, templateOf, themeCss, verseLines } from "../src/design.ts";

const form = (entries: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};

describe("parseDesign", () => {
  it("falls back to the default Theme for missing, broken or unknown values", () => {
    assert.deepEqual(parseDesign(null), DEFAULT_DESIGN);
    assert.deepEqual(parseDesign("{not json"), DEFAULT_DESIGN);
    const d = parseDesign(JSON.stringify({ palette: "neon", fonts: "modern", ornament: "arch", monogram: "A & S" }));
    assert.equal(d.palette, "ivory");
    assert.equal(d.fonts, "modern");
    assert.equal(d.ornament, "arch");
    assert.equal(d.monogram, "A & S");
  });

  it("round-trips what the Design page saves", () => {
    const { design } = designFromForm(
      form({ palette: "emerald", fonts: "classic", ornament: "none", monogram: "A&S", opening: "bismillah", verse: "rum21", "hosts.en": "Together with their families", "hosts.ar": "بحضور الأهل" }),
      ["en", "ar"],
    );
    assert.deepEqual(parseDesign(JSON.stringify(design)), design);
  });
});

describe("designFromForm", () => {
  it("keeps Wording only for the Wedding's languages and reports over-long text", () => {
    const r = designFromForm(form({ "hosts.en": "x".repeat(301), "hosts.fr": "ignored", "greeting.ar": "أهلاً" }), ["en", "ar"]);
    assert.ok(r.errors["hosts.en"]);
    assert.deepEqual(Object.keys(r.design.hosts), ["en"]);
    assert.deepEqual(r.greeting, { ar: { text: "أهلاً", status: "published" } });
  });
});

describe("Wording", () => {
  it("shows the Bismillah in Arabic on every page", () => {
    const d = { ...DEFAULT_DESIGN, opening: "bismillah" as const };
    assert.equal(openingLine(d, "en", "en")?.lang, "ar");
  });

  it("adds an English meaning to Ar-Rum 30:21 except on Arabic pages", () => {
    const d = { ...DEFAULT_DESIGN, verse: "rum21" as const };
    assert.deepEqual(verseLines(d, "en", "en").map((v) => v.lang), ["ar", "en"]);
    assert.deepEqual(verseLines(d, "ar", "en").map((v) => v.lang), ["ar"]);
  });

  it("uses custom text in the page language, else the default language", () => {
    const d = { ...DEFAULT_DESIGN, verse: "custom" as const, verseCustom: { en: { text: "May Allah bless them", status: "published" } } };
    assert.equal(verseLines(d, "ar", "en")[0].text, "May Allah bless them");
  });
});

describe("themeCss", () => {
  it("sets palette and font tokens at the given scope", () => {
    const css = themeCss({ ...DEFAULT_DESIGN, palette: "blush", fonts: "modern" }, ".preview");
    assert.match(css, /^\.preview\{--bg:#fcf7f5;/);
    assert.match(css, /--serif:Italiana/);
  });
});

describe("Design image", () => {
  const key = "w/w_placeholder/abcdefghijklmnopqrstuvwxyz012345.png";

  it("keeps a valid stored image and drops a malformed key", () => {
    assert.deepEqual(parseDesign(JSON.stringify({ image: { key, type: "image/png" } })).image, { key, type: "image/png" });
    assert.equal(parseDesign(JSON.stringify({ image: { key: "../../etc/passwd", type: "image/png" } })).image, null);
  });

  it("keeps the current image when the Design page is saved (the upload has its own form)", () => {
    const current = { ...DEFAULT_DESIGN, image: { key, type: "image/png" } };
    assert.deepEqual(designFromForm(form({ palette: "blush", imageStyle: "emblem" }), ["en"], current).design.image, current.image);
    assert.equal(designFromForm(form({ imageStyle: "emblem" }), ["en"], current).design.imageStyle, "emblem");
  });
});

describe("cardSpec", () => {
  it("draws from the Design and Wording, falling back to a generic headline", () => {
    const d = { ...DEFAULT_DESIGN, monogram: "A & S", opening: "bismillah" as const, hosts: { en: { text: "Ahmad and Sara invite you", status: "published" } } };
    const spec = cardSpec(d, "en", false, "Your invitation", "10 – 17 April 2027");
    assert.equal(spec.headline, "Ahmad and Sara invite you");
    assert.equal(spec.monogram, "A & S");
    assert.ok(spec.opening);
    assert.equal(cardSpec(DEFAULT_DESIGN, "en", false, "Your invitation", "").headline, "Your invitation");
  });
});

describe("Templates", () => {
  it("change only the look, keeping Wording, monogram and images", () => {
    const mine = { ...DEFAULT_DESIGN, monogram: "A & S", opening: "bismillah" as const, hosts: { en: { text: "Ahmad and Sara", status: "published" } } };
    const next = applyTemplate(mine, "midnight");
    assert.deepEqual([next.palette, next.fonts, next.ornament], ["midnight", "classic", "star"]);
    assert.equal(next.monogram, "A & S");
    assert.equal(next.opening, "bismillah");
    assert.deepEqual(next.hosts, mine.hosts);
  });

  it("recognise the Template in use, and only real Template names", () => {
    assert.equal(templateOf(applyTemplate(DEFAULT_DESIGN, "desert")), "desert");
    assert.equal(templateOf({ ...DEFAULT_DESIGN, palette: "sage", fonts: "classic", ornament: "none" }), null);
    assert.ok(isTemplate("rose"));
    assert.ok(!isTemplate("toString") && !isTemplate("__proto__") && !isTemplate(undefined));
  });

  it("all survive a save and reload", () => {
    for (const key of Object.keys(TEMPLATES) as Array<keyof typeof TEMPLATES>) {
      const d = applyTemplate(DEFAULT_DESIGN, key);
      assert.equal(templateOf(parseDesign(JSON.stringify(d))), key);
    }
  });
});
