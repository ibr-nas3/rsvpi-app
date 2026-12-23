import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, it } from "node:test";
import {
  buildImportSql,
  inviteMessage,
  normalizePhone,
  parseCsv,
  parseGuests,
  parseSeats,
  whatsappLink,
  zonedToUnix,
  type WeddingConfig,
} from "../scripts/lib/import.ts";

const root = join(import.meta.dirname, "..");
const config = JSON.parse(readFileSync(join(root, "seed/wedding.json"), "utf8")) as WeddingConfig;
const guestsCsv = readFileSync(join(root, "seed/guests.csv"), "utf8");

describe("parseCsv", () => {
  it("handles quotes, doubled quotes, commas, CRLF and a BOM", () => {
    assert.deepEqual(parseCsv('﻿a,b\r\n"x, y","say ""hi"""\r\n\r\n'), [
      ["a", "b"],
      ["x, y", 'say "hi"'],
    ]);
  });
});

describe("normalizePhone", () => {
  it("normalizes international, 00-prefixed and local numbers", () => {
    assert.equal(normalizePhone("+962 79 555 0101"), "+962795550101");
    assert.equal(normalizePhone("00962795550101"), "+962795550101");
    assert.equal(normalizePhone("079-555-0101", "+962"), "+962795550101");
    assert.equal(normalizePhone("  "), null);
  });
  it("refuses local numbers without a default country code, and junk", () => {
    assert.throws(() => normalizePhone("0795550101"));
    assert.throws(() => normalizePhone("+12"));
  });
});

describe("parseSeats", () => {
  it("reads adults/children", () => {
    assert.deepEqual(parseSeats("2/3"), { adults: 2, children: 3 });
    assert.deepEqual(parseSeats("2"), { adults: 2, children: 0 });
    assert.equal(parseSeats(""), null);
    assert.throws(() => parseSeats("0/0"));
    assert.throws(() => parseSeats("two"));
  });
});

describe("zonedToUnix", () => {
  it("converts Amman local time (UTC+3) to UTC", () => {
    assert.equal(zonedToUnix("2027-04-17T19:00", "Asia/Amman"), Date.UTC(2027, 3, 17, 16, 0) / 1000);
  });
  it("handles DST zones", () => {
    assert.equal(zonedToUnix("2027-07-01T12:00", "Europe/London"), Date.UTC(2027, 6, 1, 11, 0) / 1000);
    assert.equal(zonedToUnix("2027-01-01T12:00", "Europe/London"), Date.UTC(2027, 0, 1, 12, 0) / 1000);
  });
});

describe("parseGuests", () => {
  it("parses the seed guests", () => {
    const g = parseGuests(guestsCsv, config);
    assert.equal(g.length, 5);
    const haddad = g.find((x) => x.name === "Abu Sami Haddad")!;
    assert.equal(haddad.phone, "+962795550101");
    assert.deepEqual(haddad.seats, { ev_walimah_men: { adults: 2, children: 0 }, ev_walimah_women: { adults: 1, children: 3 } });
    assert.equal(g.find((x) => x.name === "Yousef Darwish")!.phone, null);
  });
  it("reports every bad line at once", () => {
    const bad = "name,phone,host_group,language,ev_nikah\nA,+962795550101,Nobody,en,1\nB,+962795550101,,xx,1\n";
    assert.throws(() => parseGuests(bad, config), /line 2: host group "Nobody"[\s\S]*line 3: language "xx"/);
  });
  it("rejects duplicate phones and unknown columns", () => {
    assert.throws(
      () => parseGuests("name,phone,host_group,language\nA,+962795550101,,en\nB,+962795550101,,en\n", config),
      /appears twice/,
    );
    assert.throws(() => parseGuests("name,phone,host_group,language,ev_typo\n", config), /ev_typo/);
  });
});

describe("whatsapp links", () => {
  it("builds a wa.me link with the message in the Contact's language", () => {
    const msg = inviteMessage(config, "ar", "خالد", "https://x/i/abc");
    assert.match(msg, /خالد/);
    assert.match(msg, /https:\/\/x\/i\/abc/);
    assert.equal(whatsappLink("+962795550101", "hi there"), "https://wa.me/962795550101?text=hi%20there");
  });
});

describe("buildImportSql against the real schema", () => {
  const dir = mkdtempSync(join(tmpdir(), "rsvpi-test-"));
  const db = join(dir, "t.db");
  after(() => rmSync(dir, { recursive: true, force: true }));
  const sqlite = (sql: string) =>
    execFileSync("sqlite3", ["-bail", "-json", db], { input: `PRAGMA foreign_keys = ON;\n${sql}`, encoding: "utf8" });
  const query = <T>(sql: string): T[] => {
    const out = sqlite(sql).trim();
    return out ? (JSON.parse(out) as T[]) : [];
  };

  it("imports the seed, and a second run changes nothing it shouldn't", () => {
    for (const m of readdirSync(join(root, "migrations")).filter((f) => f.endsWith(".sql")).sort()) sqlite(readFileSync(join(root, "migrations", m), "utf8"));
    const guests = parseGuests(guestsCsv, config);
    sqlite(buildImportSql(config, guests));

    const counts = () =>
      query<{ contacts: number; invitations: number; seats: number; events: number }>(
        `SELECT (SELECT count(*) FROM contact) contacts, (SELECT count(*) FROM invitation) invitations,
                (SELECT count(*) FROM seat) seats, (SELECT count(*) FROM event) events`,
      )[0];
    assert.deepEqual(counts(), { contacts: 5, invitations: 10, seats: 19, events: 3 });

    const haddad = query<{ event_id: string; kind: string; n: number }>(
      `SELECT i.event_id, s.kind, count(*) n FROM seat s JOIN invitation i ON i.id = s.invitation_id
         JOIN contact c ON c.id = i.contact_id WHERE c.phone_e164 = '+962795550101'
        GROUP BY 1, 2 ORDER BY 1, 2`,
    );
    assert.deepEqual(haddad, [
      { event_id: "ev_walimah_men", kind: "adult", n: 2 },
      { event_id: "ev_walimah_women", kind: "adult", n: 1 },
      { event_id: "ev_walimah_women", kind: "child", n: 3 },
    ]);

    const tokens = () => query<{ personal_token: string }>("SELECT personal_token FROM contact ORDER BY id").map((r) => r.personal_token);
    const before = tokens();

    // Second run with a renamed guest and changed seat counts: names update, seats and tokens don't.
    const changed = guestsCsv.replace("Abu Sami Haddad,+962 79 555 0101,Groom's side,en,Sample guest: family split across halls,,2/0,1/3",
      "Abu Sami Haddad (Sami's father),+962 79 555 0101,Bride's side,ar,,,5/0,1/3");
    sqlite(buildImportSql(config, parseGuests(changed, config)));
    assert.deepEqual(counts(), { contacts: 5, invitations: 10, seats: 19, events: 3 });
    assert.deepEqual(tokens(), before);
    const row = query<{ display_name: string; preferred_lang: string; host_group: string }>(
      `SELECT c.display_name, c.preferred_lang, h.name host_group FROM contact c JOIN invitation i ON i.contact_id = c.id
         JOIN host_group h ON h.id = i.host_group_id WHERE c.phone_e164 = '+962795550101' LIMIT 1`,
    )[0];
    assert.deepEqual(row, { display_name: "Abu Sami Haddad (Sami's father)", preferred_lang: "ar", host_group: "Bride's side" });
  });

  it("stores event times as UTC and host text as published i18n JSON", () => {
    const e = query<{ starts_at: number; name_i18n: string }>("SELECT starts_at, name_i18n FROM event WHERE id = 'ev_walimah_men'")[0];
    assert.equal(e.starts_at, Date.UTC(2027, 3, 17, 16, 0) / 1000);
    assert.deepEqual(JSON.parse(e.name_i18n).ar, { text: "وليمة الرجال", status: "published", source: "host" });
  });

  it("escapes quotes in names safely", () => {
    const g = parseGuests("name,phone,host_group,language,ev_nikah\nO'Brien'); DROP TABLE contact;--,+353871234567,,en,1\n", config);
    sqlite(buildImportSql(config, g));
    assert.equal(query<{ n: number }>("SELECT count(*) n FROM contact WHERE display_name LIKE 'O''Brien%'")[0].n, 1);
  });
});

