# Pricing

Status: decided 2026-12-23. Plans, the household cap and the `/pricing` page are built. Checkout is not: it needs a Paddle seller account. Self-serve sign-up still comes after our own wedding ([v1-scope.md](v1-scope.md)). Competitor prices come from [research/competitors.md](research/competitors.md) (§3.7 for the UK, accessed 2026-12-23).

## Who we price for first

Muslim couples in the UK, EU and North America whose guests are spread across the Gulf, the Levant, South Asia or Southeast Asia (moat 2 in the research). They compare us with UK and Western tools priced in GBP/EUR/USD, not with Gulf vendors priced per guest in SAR/AED.

## Unit: one Wedding, priced by households, not guests

- One payment covers one Wedding and all its Events (nikah, both walimah halls, mehndi…). Every feature is included in every plan, the free one too: Design and Templates, Printed Invitations, Reserve List, caterer export, all six guest languages.
- Plans count **Contacts (households)**, not Seats or guests. A household of 6 costs the same as a household of 1, and Seats Released at the Headcount Lock cost nothing. Per-guest vendors (da3wa 2.50–3.50 SAR/guest, Kart per 50 invitations) and per-event tools (You Got An Invite, Kindly Reply by guests) earn more when hosts over-invite, so they have a reason not to copy a Release-first workflow.
- No subscriptions. A wedding is a one-off.

## Plans

Prices are set per currency (rounded "shelf" prices), not converted at the day's exchange rate. UK and EU prices **include VAT**; in the US, sales tax is added at checkout where it applies.

| Plan | Households | Events | GBP | EUR | USD |
|---|---|---|---|---|---|
| Small | up to 50 | unlimited | free | free | free |
| Wedding | up to 300 | unlimited | £29 | €35 | $35 |
| Large wedding | up to 1,000 | unlimited | £49 | €59 | $59 |

The source of truth is `PLANS` in [`src/plans.ts`](../src/plans.ts).

### Why these prices (research, 2026-12-23)

The first proposal was £49/€59/$59 and £89/€99/$99 with a 25-household free tier. UK prices turned out lower, and the two products aimed at the same couples charge £49 or more:

| Product | What a nikah + walimah wedding costs |
|---|---|
| NoorWeds (Muslim, UK) | £49.99 for one event; £100 for mehndi, nikah and walima |
| Invites by Najm (Muslim, UK) | £49 for the whole wedding (£24.50 launch offer to 31 January) |
| Kindly Reply | £39 up to 150 guests; £79 for unlimited guests and a caterer report |
| You Got An Invite | £35 up to 150 guests per event; £75 for unlimited guests and several events |
| RSVP Websites | £40 launch price (usually £59), one event |
| Invitea | free invitation and RSVP; £19.99 Premium |
| Our Invite | free beta; £9.99 planned |

So:

- **Wedding at £29** costs less than every product that offers a caterer report or several events: 41% less than Najm's full price, 71% less than NoorWeds' multi-event suite, and 63% less than Kindly Reply's caterer tier. It sits above Invitea and Our Invite, which offer one event with no halls, Seats or caterer numbers.
- **Large at £49** matches Najm's full price for up to 1,000 households.
- **Small is free up to 50 households with every Event.** That is more generous than You Got An Invite (50 guests per event) or Luqya (10 guests). A small family nikah and walimah fits, and so does trying the guest page, the Design and the Reserve List for real before paying.
- Per-guest Gulf pricing (about 300–1,050 SAR for 300 guests) and The Private Wedding App (AED 699 lifetime) are both far above these prices.

What one sale leaves after VAT and Paddle's fee (5% + 50¢ on the VAT-inclusive price):

| Plan | Price | VAT (UK 20%) | Paddle | Left |
|---|---|---|---|---|
| Wedding | £29 | £4.83 | about £1.85 | about £22.30 |
| Large | £49 | £8.17 | about £2.85 | about £38.00 |

Running costs per Wedding are close to nothing (Workers, D1, R2), so the free plan is affordable. Tap-to-send WhatsApp costs us nothing either.

## How the cap works (built)

- `wedding.plan` (`free`, `wedding`, `large`) and `wedding.currency` (`GBP`, `EUR`, `USD`); see [`migrations/0006_plans.sql`](../migrations/0006_plans.sql). New Weddings start on `free`. Weddings that predate plans (our own) were moved to `large`.
- The SQL trigger `contact_household_cap` refuses a new Contact past the plan's cap. It covers the admin and the CSV import. A Contact re-imported with the same phone is not a new household. The import also refuses early, before touching the database, when the CSV alone is over the cap.
- **The cap never blocks a guest.** It only stops hosts adding new Contacts. Replies, Seats, the Reserve List and invitations to existing Contacts are unaffected. At the cap, the admin says so and names the next plan's cap. The overview shows "N of cap households" and warns from 90%.
- For now, the plan is set by the owner, through `"plan"` in the wedding config or SQL. Checkout will set it once it exists.

## Pricing page (built)

`/pricing` on the guest Worker, in the six guest languages, in GBP, EUR or USD (`?currency=`, else from the visitor's region, else EUR for French and GBP otherwise). The privacy promise and the refund policy sit beside the prices. It says sign-up isn't open yet, and like every page it is `noindex` until it is.

## Decisions (were open)

1. **Price points and free tier:** the plans above. The free tier is 50 households with every Event, not one Event of any size: a cap on Events would penalise the nikah-plus-walimah weddings we're built for.
2. **Large at launch:** yes. It costs nothing to offer (it is a number in `PLANS` and the trigger), and it means the largest weddings aren't turned away.
3. **Merchant of record: Paddle.** 5% + 50¢ per transaction, no monthly fee, sets fixed prices per currency, and files UK and EU VAT as the seller. The others:
   - Lemon Squeezy stopped taking new sellers and shuts down on 31 March 2027.
   - Polar charges new accounts 5% + 50¢ plus 1.5% on non-US cards.
   - Creem is the cheapest (3.9% + 40¢, about £0.40 less per £29 sale), but younger. It is the fallback if Paddle rejects the account.
   - Selling through Stripe directly would mean registering for UK VAT and the EU One-Stop Shop ourselves.
4. **Regional prices:** not at launch. The first market is the UK, EU and North America in GBP/EUR/USD. Regional markets open one at a time, each with its own shelf prices set from that market's research. Malaysia is likely first (Malay is already a guest language; local tools charge RM10–60), then the Gulf (SAR/AED), Indonesia (IDR) and Pakistan (PKR). Visitors from elsewhere see GBP.

## Money and tax

- Paddle is the merchant of record: it collects and files VAT/sales tax in each buyer's country and sends the receipt. The app never handles card details. (To confirm with an accountant before launch.)
- Prices are stored as integers in each currency's minor unit (pence, cents), never as converted floats. They are displayed with `Intl.NumberFormat(lang, { style: "currency", currency, currencyDisplay: "narrowSymbol" })`, so they read "£29", "35 €" or "$35" in each guest-page language. Arabic pages use the English form, because Arabic's own "US$" is reordered on a right-to-left page.
- The Gift Link rule ("the app never handles money") stays separate: it concerns guests' gifts to the couple, not our fees.

## Refunds

Full refund until the first invitation is sent. This is stated on the pricing page.

## Still to build (when self-serve opens)

- Checkout: a Paddle seller account, its products and prices matching `PLANS`, and a webhook that sets `wedding.plan` (and `currency`) after payment. Upgrading pays the difference.
- Sign-up and login ([v1-scope.md](v1-scope.md), "Later").
- Data-processing terms for couples and terms of sale. These need a solicitor and can't be drafted here.
- WhatsApp Business API messages, if ever offered, passed through at cost. Tap-to-send stays free.
