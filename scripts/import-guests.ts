#!/usr/bin/env node
// Import a Wedding config + guest CSV into D1, then write each Contact's Personal Link and tap-to-send WhatsApp link.
//
//   node scripts/import-guests.ts --wedding seed/wedding.json --guests seed/guests.csv            # local D1
//   node scripts/import-guests.ts --wedding … --guests … --remote                               # remote D1 (Infisical creds)
//   node scripts/import-guests.ts --wedding … --guests … --dry-run                              # print SQL only
//
// Re-running is safe: it updates names, languages, notes and Host Groups and adds new guests and Invitations.
// It never deletes anyone, never changes a Personal Link, and only sets Seat counts on new Invitations.

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { buildImportSql, csvCell, inviteMessage, parseGuests, whatsappLink, type WeddingConfig } from "./lib/import.ts";

const { values: args } = parseArgs({
  options: {
    wedding: { type: "string" },
    guests: { type: "string" },
    remote: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
    "base-url": { type: "string" },
    db: { type: "string", default: "rsvpi" },
    out: { type: "string" },
  },
});

if (!args.wedding || !args.guests) {
  console.error("usage: node scripts/import-guests.ts --wedding <wedding.json> --guests <guests.csv> [--remote] [--dry-run] [--base-url URL]");
  process.exit(2);
}

const root = resolve(import.meta.dirname, "..");
const config = JSON.parse(readFileSync(args.wedding, "utf8")) as WeddingConfig;
const guests = parseGuests(readFileSync(args.guests, "utf8"), config);
const sql = buildImportSql(config, guests);

if (args["dry-run"]) {
  process.stdout.write(sql);
  process.exit(0);
}

const where = args.remote ? "--remote" : "--local";
const env = { ...process.env, CI: "true", WRANGLER_HIDE_BANNER: "true" };

function wrangler(...rest: string[]): string {
  const [cmd, pre] = args.remote ? [join(root, "scripts/wrangler.sh"), []] : ["npx", ["wrangler"]];
  return execFileSync(cmd, [...pre, ...rest], { cwd: root, env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
}

console.error(`Applying migrations (${where.slice(2)})…`);
wrangler("d1", "migrations", "apply", args.db, where);

const dir = mkdtempSync(join(tmpdir(), "rsvpi-import-"));
try {
  const file = join(dir, "import.sql");
  writeFileSync(file, sql);
  console.error(`Importing ${guests.length} guests and ${config.events.length} events…`);
  try {
    wrangler("d1", "execute", args.db, where, "--file", file, "--yes");
  } catch {
    // Remote file imports occasionally fail transiently; the import is idempotent, so one retry is safe.
    console.error("Import failed; retrying once in 5 seconds…");
    execFileSync("sleep", ["5"]);
    wrangler("d1", "execute", args.db, where, "--file", file, "--yes");
  }
} finally {
  rmSync(dir, { recursive: true, force: true }); // the SQL holds personal data
}

const out = wrangler(
  "d1",
  "execute",
  args.db,
  where,
  "--json",
  "--command",
  `SELECT display_name, phone_e164, preferred_lang, personal_token FROM contact WHERE wedding_id = '${config.wedding.id.replace(/'/g, "''")}' ORDER BY display_name`,
);
type Row = { display_name: string; phone_e164: string | null; preferred_lang: string; personal_token: string };
const rows = (JSON.parse(out.slice(out.indexOf("["))) as Array<{ results: Row[] }>)[0].results;

const base = (args["base-url"] ?? (args.remote ? "https://rsvpi.rsvpi-app.workers.dev" : "http://localhost:8787")).replace(/\/$/, "");
const lines = ["name,phone,language,personal_link,whatsapp_link"];
for (const r of rows) {
  const link = `${base}/i/${r.personal_token}`;
  const wa = r.phone_e164 ? whatsappLink(r.phone_e164, inviteMessage(config, r.preferred_lang, r.display_name, link)) : "";
  lines.push([r.display_name, r.phone_e164 ?? "", r.preferred_lang, link, wa].map(csvCell).join(","));
}

// Personal Links are secrets: out/ is gitignored.
mkdirSync(join(root, "out"), { recursive: true });
const outFile = args.out ?? join(root, "out", `links-${config.wedding.id}-${where.slice(2)}.csv`);
writeFileSync(outFile, lines.join("\n") + "\n", { mode: 0o600 });
console.error(`Done. ${rows.length} Contacts in the Wedding. Links written to ${outFile}`);
