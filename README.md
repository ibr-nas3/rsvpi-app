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
npm run db:migrate:local    # apply migrations to the local D1
npm run dev                 # run locally (wrangler dev)
npm run typecheck
```

**Deploying** (uses Infisical, `prod` by default; set `INFISICAL_ENV` to change):

```sh
npm run db:migrate:remote   # apply migrations to the remote D1
npm run deploy              # deploy the Worker
scripts/wrangler.sh <args>  # any other wrangler command with credentials
```

The Worker is currently a placeholder at <https://rsvpi.rsvpi-app.workers.dev/health>. The `workers.dev` address is to be turned off once a custom domain and Cloudflare Access are in place (see [docs/v1-scope.md](./docs/v1-scope.md)).
