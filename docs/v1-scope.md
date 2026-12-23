# v1 scope

Confirmed 2026-12-23. v1 is built for one real Wedding (see the [README](../README.md) for its facts, which are **placeholders**: walimah 17 Apr 2027, about 15 weeks of build time). The model stays clean enough to reuse for other couples, but nothing in v1 serves more than one Wedding's hosts. Terms are defined in [GLOSSARY.md](../GLOSSARY.md); architectural decisions are in [adr/](./adr).

## MoSCoW

### Must

- **Wedding setup:** Occasions and Events, with segregated halls as separate Events ([ADR 0001](./adr/0001-segregated-halls-are-separate-events.md)). Each Occasion states which hall covers children, as display text.
- **Guest list:** Contacts and Host Groups. CSV import with columns name, phone, Host Group, language, and one column per Event giving seats as `adults/children`. Manual quick-add. CSV export.
- **Invitations:** Adult and Child Seats per Invitation. The admin suggests +2 adults and up to 9 children by default, with no hard limit, and shows a soft warning when allocated Seats exceed an Event's capacity.
- **Personal Link page:** this is the only landing page (there is no public page). It greets the Contact by name and shows details of only the Events they are invited to, with all their Invitations together.
- **RSVP:** confirm some Seats, or decline with an optional message to the couple. Naming Attendees is optional, except that a Seat carrying a dietary note must be named. Hosts can enter or edit RSVPs on a Contact's behalf.
- **Headcount Lock:** one per Event, a few days before the caterer's deadline. Seats never answered are Released, then the host is prompted to invite from the Reserve List; nothing is automatic. After the lock, only hosts can change RSVPs, and late changes are flagged in the caterer export.
- **Dietary and allergy notes:** per Attendee, a few checkboxes plus free text, with an explicit consent checkbox ("shared with the caterer only"). The caterer export contains counts and notes per Event, with no phone numbers.
- **Tap-to-send WhatsApp:** the admin generates a message containing the Personal Link in the Contact's language and opens WhatsApp on the host's phone. This is used for invitations and for reminders to Contacts not opted in to the bot.
- **Check-in:** one QR code per Invitation, containing only an opaque token. Each hall has an online scanner (one phone plus a hotspot) that shows the live remaining Confirmed headcount and admits part of a group at a time. It rejects other halls' QR codes with "wrong hall". Manual lookup by Contact name or the last 4 digits of the phone shows the Contact name, Event and remaining count, never Attendee names. Door Exceptions are logged.
- **Retention:** 30 days after the last Event, Contacts, Attendees, notes and phone numbers are purged automatically. Only anonymous counts survive. Hosts are prompted to export before the purge.
- **Languages:** English by default. Hosts add languages and write in them, or click "Suggest translation", which produces a draft (via the Claude API) that the host must review before publishing. Only host-written text is translated, never guest-entered text. Right-to-left languages switch the layout automatically. Each Contact has a preferred language, and the page has a language toggle.

### Should

- **Opt-in WhatsApp bot:** only messages Contacts who ticked "send me reminders and updates on WhatsApp" on their Personal Link page. It handles Accept/Decline for single-seat Invitations in chat, the day-before reminder with QR codes, and updates. Naming several Attendees or editing an RSVP hands off to the Personal Link page, which is the single source of truth. Templates are submitted to Meta per language when a translation is published. Until one is approved, the English template plus the Personal Link is sent.
- **Event changes:** the host picks **notify only** (WhatsApp to opted-in Contacts, a banner on the page for everyone else) or **ask to re-confirm** (Confirmed Seats are marked as needing re-confirmation but held until the Headcount Lock). Edits to an Occasion reach all its Events.
- **Calendar and maps:** an add-to-calendar file per Confirmed Event, a Google Maps link and a short directions note.
- **Reminders:** to unanswered Contacts 7 and 2 days before the Headcount Lock; to Confirmed Contacts the day before the Event, with their QR codes.
- **Segmentation:** filters by Event × Host Group × RSVP status (unanswered, Confirmed, declined, needs re-confirmation), with bulk actions to send a reminder, export, or copy tap-to-send links.
- **Gift Link:** an optional host-written text block with the couple's own payment link (bank, wallet, payment page). The app never handles or records money.

### Could (v2)

- Edit logins scoped to one Host Group: each side edits its own list and sees only hall totals.

### Won't (v1)

Photo sharing · registry or in-app checkout · public landing page · seating chart · email/SMS · offline scanning · custom branding or domains per couple · signup and billing for other couples · Zapier/CRM/MCP integrations · guestbook and polls.

If time runs short, the bot is the first thing to slip; tap-to-send already covers what it does.

## Later: self-serve for other couples

Reconfirmed 2026-12-23: v1 serves our own Wedding only. Other couples setting up their own Weddings comes after it. The model is already multi-Wedding (each Wedding owns its data, and the admin is scoped by `wedding_admin`). What's missing:

- **Login anyone can sign up for** (email link or passkey). This replaces Cloudflare Access, which is a fixed list of up to 50 people.
- **Setup screens** for a Wedding, its Occasions and Events (today a JSON file and the import command), and guest-list CSV upload in the browser.
- **Legal and abuse:** data-processing terms for couples, since we'd hold other couples' guest data, and protection against signups that spam people over WhatsApp. Guests already have a privacy page (`/privacy`) in every guest language.
- **Checkout:** prices are decided and the Plan cap is built ([pricing.md](pricing.md): free up to 50 households, then £29 and £49, one-off per Wedding). What's left is a Paddle seller account and a webhook that sets the Plan after payment.

## Access

| Address | Who | Protected by |
|---|---|---|
| `/admin/*` on the admin Worker (`rsvpi-admin`, its own hostname) | Hosts (couple) | Cloudflare Access with an email code on that whole hostname; the app also checks Access's signed token and the `wedding_admin` list ([ADR 0003](./adr/0003-admin-is-a-separate-worker-behind-access.md)) |
| `/s/<token>` (Share Link) | The other family, read-only for one Host Group | Secret revocable link |
| `/door/<token>` (Door Link) | Door staff, for one Event | Secret revocable link, valid on that Event's day only |
| `/i/<token>` (Personal Link) | Guests | Secret link per Contact |
| `/pricing`, `/privacy` | Anyone | Public, `noindex`; they show no Wedding's data |

Until there's a custom domain, guests use `rsvpi.rsvpi-app.workers.dev` and the admin uses its own Worker at `rsvpi-admin.rsvpi-app.workers.dev`, with Access on that whole hostname (Access protects whole `workers.dev` hostnames, not paths). With a domain, the admin Worker moves to `<domain>/admin*`. Access is a v1-only choice: it doesn't support public signup, so login gets rebuilt when other couples are onboarded.

## Stack

One TypeScript app on Cloudflare Workers. Data in D1. Cron Triggers run reminders, Releases at the Headcount Lock and the 30-day purge. Secrets (WhatsApp token, Claude API key) are kept in Infisical.

## Known limits (accepted)

- Check-in caps how many people are admitted per Invitation and blocks casual reuse of links. It does not verify identity, stop someone screenshotting a QR to use unused Seats, or record which Attendees came in.
- WhatsApp: as of the last check, an unverified business can message 250 unique people per 24 hours, so invitations go out in batches. Meta may silently cap marketing-category messages per person, which is one reason first contact is tap-to-send.
