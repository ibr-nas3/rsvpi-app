// A D1-shaped wrapper around node:sqlite with every migration applied, for testing SQL modules.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import type { Db, Stmt } from "../src/sql.ts";

const root = join(import.meta.dirname, "..");

class Statement implements Stmt {
  private raw: DatabaseSync;
  readonly sql: string;
  private args: unknown[];
  constructor(raw: DatabaseSync, sql: string, args: unknown[] = []) {
    this.raw = raw;
    this.sql = sql;
    this.args = args;
  }
  bind(...values: unknown[]): Stmt {
    return new Statement(this.raw, this.sql, values);
  }
  private params = () => this.args.map((v) => (typeof v === "boolean" ? Number(v) : v)) as SQLInputValue[];
  allSync<T>(): T[] {
    return this.raw.prepare(this.sql).all(...this.params()).map((r) => ({ ...r })) as T[];
  }
  runSync() {
    return { meta: { changes: Number(this.raw.prepare(this.sql).run(...this.params()).changes) } };
  }
  async all<T>() {
    return { results: this.allSync<T>() };
  }
  async first<T>() {
    return (this.allSync<T>()[0] ?? null) as T | null;
  }
  async run() {
    return this.runSync();
  }
}

export function testDb(): Db & { raw: DatabaseSync; exec(sql: string): void; rows<T>(sql: string, ...args: unknown[]): T[] } {
  const raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON");
  const dir = join(root, "migrations");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) raw.exec(readFileSync(join(dir, f), "utf8"));
  return {
    raw,
    prepare: (sql) => new Statement(raw, sql),
    async batch(statements) {
      raw.exec("BEGIN");
      try {
        // A statement that returns rows (SELECT, RETURNING) still runs; D1 reports changes for both.
        const out = statements.map((s) => (s as Statement).runSync());
        raw.exec("COMMIT");
        return out;
      } catch (e) {
        raw.exec("ROLLBACK");
        throw e;
      }
    },
    exec: (sql) => raw.exec(sql),
    rows: <T>(sql: string, ...args: unknown[]) => raw.prepare(sql).all(...(args as SQLInputValue[])).map((r) => ({ ...r })) as T[],
  };
}

/** A Wedding with one Event (lock at t=1000, starts at t=5000, capacity 10) and an Occasion of two halls. */
export function seedWedding(db: ReturnType<typeof testDb>): void {
  db.exec(`
    INSERT INTO wedding (id, name, timezone, default_lang, languages) VALUES ('w', 'Test', 'UTC', 'en', '["en"]');
    INSERT INTO occasion (id, wedding_id, name_i18n) VALUES ('oc', 'w', '{"en":{"text":"Walimah"}}');
    INSERT INTO event (id, wedding_id, occasion_id, name_i18n, starts_at, headcount_lock_at, capacity, venue_name)
      VALUES ('men', 'w', 'oc', '{"en":{"text":"Men"}}', 5000, 1000, 10, 'Hall'),
             ('women', 'w', 'oc', '{"en":{"text":"Women"}}', 5000, 1000, 10, 'Hall'),
             ('nikah', 'w', NULL, '{"en":{"text":"Nikah"}}', 9000, 8000, 4, 'Home');
  `);
}

let n = 0;
/** A Contact with one Invitation to `event` holding the given Seats (statuses), returning ids. */
export function addGuest(db: ReturnType<typeof testDb>, event: string, seats: Array<["adult" | "child", "unanswered" | "confirmed"]>, name = `Guest ${++n}`) {
  const c = `c${++n}`;
  const i = `i${n}`;
  db.raw.prepare("INSERT INTO contact (id, wedding_id, display_name, personal_token) VALUES (?, 'w', ?, ?)").run(c, name, `tok${n}`.padEnd(24, "x"));
  db.raw.prepare("INSERT INTO invitation (id, wedding_id, contact_id, event_id, checkin_code) VALUES (?, 'w', ?, ?, ?)").run(i, c, event, `cc${n}`);
  seats.forEach(([kind, status], k) => {
    db.raw.prepare("INSERT INTO seat (id, invitation_id, kind, status) VALUES (?, ?, ?, ?)").run(`${i}s${k}`, i, kind, status);
  });
  if (seats.some(([, st]) => st === "confirmed")) {
    db.raw.prepare("UPDATE invitation SET status = 'responded', responded_at = 1 WHERE id = ?").run(i);
  }
  return { contact: c, invitation: i };
}
