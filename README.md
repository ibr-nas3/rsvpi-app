# rsvi-app

Invitations, RSVPs and door check-in for a nikah/aqd and walimah, built for one real wedding first, with a model clean enough to reuse for other couples later. Domain language lives in [GLOSSARY.md](./GLOSSARY.md), the confirmed v1 scope in [docs/v1-scope.md](./docs/v1-scope.md), and decisions in [docs/adr](./docs/adr).

## First Wedding: facts

> **PLACEHOLDERS:** invented for design purposes. Replace with the real details.

| | |
|---|---|
| Nikah/aqd | Sat 10 April 2027, afternoon, small family gathering |
| Walimah | Sat 17 April 2027, evening, separate men's and women's halls |
| Location | Amman, Jordan |
| Languages | English by default; host adds Arabic (right-to-left) |
| Guests in EU/UK | Yes, some, so GDPR applies |
| Expected size | ~40 at the nikah, ~350 across both walimah halls |

## Getting started

A TypeScript Worker on Cloudflare with a D1 database (`rsvpi`). The schema is in [`migrations/`](./migrations), explained in [docs/data-model.md](./docs/data-model.md).

**Prerequisites:** Node, and the [Infisical CLI](https://infisical.com/docs/cli/overview) logged in to the EU instance (`infisical login --domain https://eu.infisical.com/api`). Cloudflare credentials (`CF_ACCOUNT_ID`, `CF_SUPERADMIN_TOKEN`) live in the Infisical project named in `.infisical.json`; `scripts/wrangler.sh` injects them as wrangler's `CLOUDFLARE_*` variables, so nothing secret sits in the repo.

```sh
npm install
npm run seed:local          # migrate the local D1 and import the placeholder wedding (seed/)
npm run dev                 # run locally at http://localhost:8787
npm test                    # unit tests + import tests against the real schema (needs sqlite3)
npm run typecheck
```

### Importing a guest list

Until the admin exists, guests come in through a Wedding config (JSON) and a guest CSV. See [`seed/wedding.json`](./seed/wedding.json) and [`seed/guests.csv`](./seed/guests.csv) for the format. Guest CSV columns are `name, phone, host_group, language, notes`, plus one column per Event id holding Seats as `adults/children` (e.g. `1/3`). Leave the cell blank if that guest isn't invited to that Event. The config's optional `"plan"` (`free`, `wedding` or `large`) sets the Wedding's household cap; a new Wedding without one starts on `free` (50 households).

```sh
npm run import -- --wedding my-wedding.json --guests guests.csv            # local D1
npm run import -- --wedding my-wedding.json --guests guests.csv --remote   # live D1 (Infisical creds)
npm run import -- --wedding my-wedding.json --guests guests.csv --dry-run  # print the SQL only
```

It writes `out/links-<wedding>-<local|remote>.csv` with each Contact's Personal Link and a tap-to-send WhatsApp link in their language. `out/` is gitignored because Personal Links are secrets. Re-running is safe: it updates names, languages, notes and Host Groups and adds new guests and Invitations, but it never deletes anyone, never changes a Personal Link, and only sets Seat counts on Invitations that are new.

### Admin

The admin (`/admin`: overview, guest list, replying on a guest's behalf, Seats, adding guests, caterer export) is a second Worker, `rsvpi-admin`, from the same code with `ROLE=admin` ([ADR 0003](./docs/adr/0003-admin-is-a-separate-worker-behind-access.md)). Admins are emails in the `wedding_admin` table, and Cloudflare Access signs them in.

To run it locally, copy `.dev.vars.example` to `.dev.vars` and set your email. Add that email to `wedding_admin`, then start both Workers:

```sh
npx wrangler d1 execute rsvpi --local --command "INSERT INTO wedding_admin (wedding_id, email) VALUES ('w_placeholder', 'you@example.com')"
npm run dev            # guests, http://localhost:8787
npm run dev:admin      # admin, http://localhost:8788/admin (in a second terminal)
```

**Deploying** (uses Infisical, `prod` by default; set `INFISICAL_ENV` to change):

```sh
npm run db:migrate:remote   # apply migrations to the remote D1
npm run deploy              # deploy the guest Worker
npm run deploy:admin        # deploy the admin Worker (needs ACCESS_TEAM_DOMAIN and ACCESS_AUD in wrangler.jsonc)
scripts/wrangler.sh <args>  # any other wrangler command with credentials
```

The Worker serves guests' Personal Link pages at `/i/<token>` and a health check at <https://rsvpi.rsvpi-app.workers.dev/health>. The `workers.dev` address is to be turned off once a custom domain and Cloudflare Access are in place (see [docs/v1-scope.md](./docs/v1-scope.md)).
