import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildImportSql, type GuestRow, type WeddingConfig } from "../scripts/lib/import.ts";
import { PLANS, PLAN_IDS, capMessage, currencyFor, formatPrice, nextPlan } from "../src/plans.ts";
import { seedWedding, testDb } from "./d1.ts";

// Imported by path so the Node typecheck doesn't pull in Cloudflare-only types.
const adminDbPath: string = "../src/admin-db.ts";
type NewGuest = { name: string; phone: string | null; lang: string; notes: string | null; hostGroupId: string | null };
const { createGuest, ConflictError } = (await import(adminDbPath)) as {
  createGuest(db: unknown, weddingId: string, plan: string, g: NewGuest): Promise<string>;
  ConflictError: new (message: string) => Error;
};

const addContact = (db: ReturnType<typeof testDb>, k: number, phone: string | null = null) =>
  db.raw
    .prepare("INSERT INTO contact (id, wedding_id, display_name, phone_e164, personal_token) VALUES (?, 'w', ?, ?, ?)")
    .run(`c${k}`, `Guest ${k}`, phone, `tok${k}`.padEnd(24, "x"));

describe("household cap", () => {
  for (const id of PLAN_IDS) {
    it(`the trigger lets the ${id} plan reach ${PLANS[id].households} households and no more`, () => {
      const db = testDb();
      seedWedding(db);
      db.exec(`UPDATE wedding SET plan = '${id}'`);
      for (let k = 0; k < PLANS[id].households; k++) addContact(db, k);
      assert.throws(() => addContact(db, PLANS[id].households), /household cap reached/);
    });
  }

  it("a new Wedding starts on the free plan in GBP", () => {
    const db = testDb();
    seedWedding(db);
    assert.deepEqual(db.rows("SELECT plan, currency FROM wedding"), [{ plan: "free", currency: "GBP" }]);
  });

  it("at the cap, re-importing a Contact who already exists (same phone) is not a new household", () => {
    const db = testDb();
    seedWedding(db);
    for (let k = 0; k < PLANS.free.households; k++) addContact(db, k, `+4479000000${String(k).padStart(2, "0")}`);
    db.raw
      .prepare(
        `INSERT INTO contact (id, wedding_id, display_name, phone_e164, personal_token) VALUES ('again', 'w', 'Renamed', '+447900000000', 'tokagainxxxxxxxxxxxxxxxx')
         ON CONFLICT (wedding_id, phone_e164) WHERE phone_e164 IS NOT NULL DO UPDATE SET display_name = excluded.display_name`,
      )
      .run();
    assert.equal(db.rows<{ n: number }>("SELECT count(*) n FROM contact")[0].n, PLANS.free.households);
    assert.equal(db.rows<{ display_name: string }>("SELECT display_name FROM contact WHERE phone_e164 = '+447900000000'")[0].display_name, "Renamed");
  });

  it("the cap never stops a guest's reply", () => {
    const db = testDb();
    seedWedding(db);
    for (let k = 0; k < PLANS.free.households; k++) addContact(db, k);
    db.exec("INSERT INTO invitation (id, wedding_id, contact_id, event_id, checkin_code) VALUES ('i0', 'w', 'c0', 'men', 'cc0')");
    db.exec("INSERT INTO seat (id, invitation_id, kind) VALUES ('s0', 'i0', 'adult')");
    db.exec("UPDATE seat SET status = 'confirmed' WHERE id = 's0'");
    assert.equal(db.rows<{ status: string }>("SELECT status FROM seat")[0].status, "confirmed");
  });

  it("the admin turns the trigger's error into a message about the plan", async () => {
    const db = testDb();
    seedWedding(db);
    for (let k = 0; k < PLANS.free.households; k++) addContact(db, k);
    await assert.rejects(
      createGuest(db, "w", "free", { name: "One more", phone: null, lang: "en", notes: null, hostGroupId: null }),
      (e) => e instanceof ConflictError && e.message === capMessage("free") && /up to 300/.test(e.message),
    );
  });

  it("the largest plan has nowhere further to go", () => {
    assert.equal(nextPlan("free")?.id, "wedding");
    assert.equal(nextPlan("large"), null);
    assert.doesNotMatch(capMessage("large"), /next plan/);
  });
});

describe("import and plans", () => {
  const config = (plan?: "free" | "wedding" | "large"): WeddingConfig => ({
    wedding: { id: "w", name: "W", timezone: "UTC", default_lang: "en", languages: ["en"], ...(plan ? { plan } : {}) },
    host_groups: [],
    events: [{ id: "e", name: { en: "E" }, starts_at: "2027-04-17T18:00", headcount_lock_at: "2027-04-10T18:00", venue_name: "Hall" }],
  });
  const guests = (n: number): GuestRow[] =>
    Array.from({ length: n }, (_, k) => ({ line: k + 2, name: `G${k}`, phone: null, hostGroup: null, lang: "en", notes: null, seats: { e: { adults: 1, children: 0 } } }));

  it("refuses a guest list larger than the plan before touching the database", () => {
    assert.throws(() => buildImportSql(config(), guests(51)), /51 households, over the free plan's 50/);
    assert.doesNotThrow(() => buildImportSql(config("wedding"), guests(51)));
  });

  it("only overwrites an existing Wedding's plan when the config names one", () => {
    assert.doesNotMatch(buildImportSql(config(), guests(1)), /plan = excluded\.plan/);
    assert.match(buildImportSql(config("large"), guests(1)), /plan = excluded\.plan/);
  });

  it("rejects an unknown plan or currency", () => {
    const bad = config();
    (bad.wedding as { plan: string }).plan = "gold";
    assert.throws(() => buildImportSql(bad, guests(1)), /plan "gold"/);
  });
});

describe("prices", () => {
  it("are set per currency, rising with the cap", () => {
    for (const c of ["GBP", "EUR", "USD"] as const) assert.ok(PLANS.wedding.price![c] < PLANS.large.price![c]);
    assert.equal(PLANS.free.price, null);
  });

  it("are shown whole, in the page language's conventions", () => {
    assert.equal(formatPrice(2900, "GBP", "en"), "£29");
    assert.match(formatPrice(3500, "EUR", "fr"), /^35\s€$/);
    assert.equal(formatPrice(3550, "USD", "en"), "$35.50");
    assert.equal(formatPrice(3500, "USD", "ar"), "$35");
  });

  it("are in the currency asked for, else the visitor's region, else the page language", () => {
    const u = (q = "") => new URL(`https://x/pricing${q}`);
    assert.equal(currencyFor(u("?currency=usd"), "en-GB", "en"), "USD");
    assert.equal(currencyFor(u("?currency=JPY"), null, "en"), "GBP");
    assert.equal(currencyFor(u(), "en-US,en;q=0.9", "en"), "USD");
    assert.equal(currencyFor(u(), "de-DE", "en"), "EUR");
    assert.equal(currencyFor(u(), "tr,en;q=0.8", "tr"), "GBP");
    assert.equal(currencyFor(u(), "fr", "fr"), "EUR");
    assert.equal(currencyFor(u(), "ms-MY", "ms"), "GBP");
  });
});
