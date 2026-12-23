# Pricing (proposal, not live)

Status: groundwork for self-serve, which comes after our own wedding ([v1-scope.md](v1-scope.md)). Nothing here is built. Prices and the free tier are open decisions for the owner. Competitor prices come from [research/competitors.md](research/competitors.md) (accessed 2026-12-23).

## Who we price for first

Muslim couples in the UK, EU and North America whose guests are spread across the Gulf, the Levant, South Asia or Southeast Asia (moat 2 in the research). They compare us with Western tools priced in GBP/EUR/USD, not with Gulf vendors priced per guest in SAR/AED. Gulf, Malaysian and Indonesian prices are far lower (RM10–60 a wedding in Malaysia). Regional prices there are a later, separate decision.

## Unit: one Wedding, priced by households, not guests

- One payment covers one Wedding and all its Events (nikah, both walimah halls, mehndi…). Every feature is included: Design and Templates, Printed Invitations, Reserve List, caterer export, all languages.
- Tiers count **Contacts (households)**, not Seats or guests. A household of 6 costs the same as a household of 1, and Seats Released at the Headcount Lock cost nothing. This is the research's point about pricing units: per-guest vendors (da3wa 2.50–3.50 SAR/guest, Kart per 50 invitations) earn more when hosts over-invite, so they have a reason not to copy a Release-first workflow.
- No subscriptions. A wedding is a one-off. The Private Wedding App's AED 74.99/month is the exception, and it also sells a lifetime licence.

## Proposed tiers

Prices are set per currency (rounded "shelf" prices), not converted from GBP at the day's exchange rate. Consumer prices are shown **including VAT** in the UK and EU.

| Tier | Households | Events | GBP | EUR | USD |
|---|---|---|---|---|---|
| Nikah | up to 25 | 1 | free | free | free |
| Wedding | up to 300 | unlimited | £49 | €59 | $59 |
| Large wedding | up to 1,000 | unlimited | £89 | €99 | $99 |

Anchors (same tier of features where possible):

- The Private Wedding App, Gulf diaspora, 16 languages: AED 699 lifetime (about $189).
- Gulf per-guest vendors, 300 guests: about 300–1,050 SAR (about £60–220), mostly WhatsApp delivery included.
- Greenvelope: from $19 per mailing, priced per person. Evite premium: $17.99–99.99 per event. Paperless Post: about $0.48 per recipient.
- Free-to-host Western tools (Zola, Joy, Minted) are paid for by registries and ads. Our answer is the privacy promise, not a lower price.

The free Nikah tier covers a small family nikah end to end. It also lets couples try the guest page, the Design and the Reserve List before paying for the walimah.

## Money and tax (to confirm with an accountant before launch)

- Use a payment provider that acts as **merchant of record**, which collects and files VAT/sales tax in each buyer's country. Selling digital services to consumers in the EU and UK means charging the buyer's local VAT rate, so selling directly would mean registering for UK VAT and the EU One-Stop Shop ourselves.
- Store each price as an integer in the currency's minor unit (pence, cents) per currency, never as a converted float. Display with `Intl.NumberFormat(lang, { style: "currency", currency })`, so "£49", "49 €" and "$59" follow each guest-page language's conventions.
- The app never handles card details. The Gift Link rule ("the app never handles money") stays separate: it concerns guests' gifts to the couple, not our fees.

## What building it will need (later)

- `wedding.plan` (tier) and `wedding.currency`, a household cap checked when adding guests and on import, and an upgrade path that never blocks a guest's reply.
- A pricing page in each guest-page language (the same six), with the privacy promise beside the price.
- Receipts, refund policy (proposal: full refund until the first invitation is sent), and data-processing terms for couples ([v1-scope.md](v1-scope.md), "Legal and abuse").
- WhatsApp Business API messages, if ever offered, passed through at cost. Tap-to-send stays free.

## Open decisions

1. Price points, and whether the free tier is 25 households or one Event of any size.
2. Whether Large is needed at launch or comes on request.
3. Merchant-of-record provider.
4. Regional prices (MYR, IDR, PKR, SAR/AED) and the markets to open after the UK/EU.
