# The admin is a separate Worker on its own hostname behind Cloudflare Access

The admin runs as a second Worker, `rsvpi-admin`, built from the same code and bound to the same D1 database as the guest Worker `rsvpi`, but deployed with `ROLE=admin` (`wrangler deploy --env admin`). Cloudflare Access's one-click protection for `workers.dev` covers a whole hostname, not a path, so the admin can't share the guests' hostname without putting guests behind a login too. A separate Worker gives the admin its own hostname to protect while we have no custom domain. The split is also defence in depth: the guest Worker never routes `/admin` at all, and the admin Worker re-verifies Access's signed JWT on every request and checks the email against `wedding_admin`, so a misconfigured Access policy doesn't open the admin. When a custom domain arrives, the admin Worker is routed at `<domain>/admin*` with an Access application on that path, and no code changes.

## Consequences

- Deploys are two commands (`npm run deploy` and `npm run deploy:admin`), and both Workers must stay on the same database and migrations.
- The admin Worker needs `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` from the Access application. Until they're set, it refuses everyone.
- Local development uses `ACCESS_DEV_EMAIL` in `.dev.vars`, which is honoured only for requests to localhost.
