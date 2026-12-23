# Competitive landscape: wedding invitation and RSVP tools

All sources accessed 2026-12-23. Terms follow [GLOSSARY.md](../../GLOSSARY.md) and [v1-scope.md](../v1-scope.md).

**Method and caveats.** I used search results only to find which products exist. Every claim below comes from the product's own site, help centre, pricing page, privacy policy or app-store listing. Most pages were read through an automated fetch-and-summarise tool. A few sites block automated fetching (RSVPify, parts of The Knot, Evite, Partiful, Zola's help centre, Meta's developer docs). For those, the claim comes from the search engine's extract of that same primary page and is marked *(search extract)*. "Unconfirmed" means no primary source was found. The market is very fragmented (dozens of small vendors per country), so this covers the products that came up repeatedly, not every product. Coverage of Egypt, the Levant and Turkey is thin because I found few dedicated products there (see §3.4).

---

## 1. Summary

- **Saudi Arabia is the most developed market and is crowded.** At least a dozen vendors (Kart, Azaiem, Luqya, da3wa.online, Hayyacom, Dinvite, Lamsa Daawa, Masrra, Wethaq, Invite Smart/Mazoom, Hayakm) sell the same bundle: WhatsApp delivery, one-tap RSVP, per-guest QR, door scanning on a phone. Prices are one-off per event, about 1–3.5 SAR per guest.
- **Check-in, WhatsApp delivery and per-guest links are commodities in the Gulf, not differentiators.** Even partial group entry, a fixed number of people per QR, and separate men's and women's gates that reject the wrong hall's QR already exist (Lamsa Daawa, Azaiem, Invited.ae, The Private Wedding App).
- **Nobody models segregated halls as one gathering.** Vendors tell hosts to create two separate invitations or events for the men's and women's halls (Invited.ae, Masrra). I found no product that rolls the halls up into one Occasion with one catering total, sets per-Invitation adult and child Seats per Event, and Releases unanswered Seats at a per-Event lock.
- **Privacy is weak everywhere.** Zola, Joy and The Knot say they sell or share personal data for targeted advertising. Kart keeps data "permanently" once an order completes. No vendor I found says it deletes guest data automatically after the event.
- **Language support is shallow.** Most Saudi tools are Arabic-only or Arabic/English. Western tools barely support RTL: The Knot says translation works with "a standard English keyboard", and Joy cannot translate its RSVP page. Mixed-language diaspora families (Arabic + English + Urdu/Malay, EU/UK guests) are poorly served.
- **WhatsApp itself is now a competitor for simple cases.** WhatsApp Events (Nov 2026) has browser RSVP for people without WhatsApp, a plus-one option and reminders, for free.
- **Templates are cheap and abundant** (141 designs for RM10 at reception.my). Arabic calligraphy, Hijri dates and video invitations are already offered in the Gulf. Templates are table stakes, not a moat.

---

## 2. Comparison table

Terse summary of §3, where each cell is cited. "–" means not found on the primary source (unconfirmed). Prices are as published on the access date.

| Product (market) | Guest count model | Multi-event | Segregated halls | Languages / RTL | WhatsApp | Design customisation | Check-in / exports | Pricing | Privacy |
|---|---|---|---|---|---|---|---|---|---|
| **Kart** (KSA) | Per named guest; declined invite refunds a credit | – | – | Arabic | Vendor-sent, one-tap reply; SMS fallback; co-inviters per family side | 20+ templates, upload own, custom design | QR after accept, Apple Wallet, phone scan | 194.99 SAR / 50 invites (Basic) to 499.99 | Keeps data "permanently" after order |
| **Azaiem** (KSA) | QR tied to a set number of entrants | – | – | AR/EN | Vendor's verified WA Business account; personal link | Custom image, notes icons (children, photography) | Browser scanner, live stats | 89 SAR (RSVP only), 224 SAR (RSVP+QR), one-off | Policy linked, retention – |
| **Luqya** (KSA) | Host sets companion count per guest; family sub-links with limits | – | – | AR (EN site) ; Hijri/Gregorian dates | Free: manual link; paid: vendor number with accept/decline buttons | Themes, editable text | QR, live attendance | Free ≤10 guests; 99–549 SAR (50–500 guests) | No sale; ad pixels not on guest pages; data stored outside KSA |
| **da3wa.online** (Gulf) | – | One event per purchase (implied) | Women's-hall privacy; scoped receptionist accounts | Arabic | Vendor bulk WA, personalised card with name + QR | Calligraphy, Islamic patterns, motion video invites, music | Single-use QR, auto reminders | 2.50–3.50 SAR/guest or 51–205 SAR/event | – |
| **Hayyacom** (KSA) | – | – | Separate men's and women's design categories | AR/EN site | WA, SMS, email | Design team | QR entry + on-site staff | – | "Highest privacy", no details |
| **Dinvite** (KSA) | Companion count per guest; each companion gets own QR | Event types incl. aqd qiran, queen party | – | Arabic | WA, one-tap reply | Ready designs | QR, no duplicate entry | Credits, prices – | – |
| **Lamsa Daawa** (KSA) | Set count per invitation; partial entry | Multiple events, guests per event | Separate men's/women's gates that reject other category | Arabic; Hijri dates | Link via WA or printed QR | – | Gate scan, staff can't see phone numbers | Not published ("coming soon") | Hashed QR codes; retention – |
| **Masrra** (KSA) | Guest states companion count | Two separate invitations for men/women | Via separate invitations | Arabic | Tap-to-send from own WA, or vendor number ("Wasl") | Templates, upload own | Optional QR | Per guest-count package, – | – |
| **Invited.ae** (UAE) | QR carries confirmed seat count | "First event free" | Advises two separate occasions + female scanner | AR/EN | WA with Yes/No buttons; QR sent in chat | Arabic calligraphy studio, AI calligraphy, tashkeel | QR add-on, door staff service | Free ≤100 guests first event; QR AED 1,500; staff from AED 1,800 | – |
| **The Private Wedding App** (Gulf) | Pass covers guest + registered party; group or per-person check-in | Per-event RSVP | Door operator picks hall; counts per hall | 16 incl. Arabic, Hebrew | Share links via WA | – | Browser scanner, ~20 s refresh | AED 699 lifetime or AED 74.99/mo | Scanner link shows names, tables, meals |
| **Wethaq** (KSA app) | – | – | – | AR/EN listing | WA or SMS | Ready + custom design | Guard account scans QR | $59.99–599.99 guest packs | Collects name, phone, email |
| **Invite Smart / Mazoom** (KSA app) | – | – | – | EN listing | – | Image per guest; paid watermark removal | QR scan/verify | 49.99–499.99 SAR | "Data Not Collected" label |
| **Weddingkart** (India) | Guest taps 1–9 people, or fixed | Per-event replies | – | EN | Meta BSP; RSVP buttons in chat; own number option | Message templates | Excel/Google Sheets export | ₹5,999–14,999 + GST per wedding | App labels: identifiers used for tracking |
| **eInvit** (India) | Plus-ones at RSVP; open/fixed – | Per-function yes/no (Premium+) | – | Indian scripts; EN/Malayalam/Hindi copilot | Tap-to-send from host's own number; no API | 60+ templates, 20 opening animations, music, 10 s video | QR passes, offline volunteer links, caterer + dietary PDF | ₹0–4,999 one-off | No sale, no ad trackers; page expires with plan |
| **MyGuestWork** (India) | Plus-ones by name if host allows | Up to 10 functions; per-household link asks only its functions | – | – | Tap-to-send from host's phone; no API | 12 designs, upload own, 20 fonts, custom fonts | Headcount per function export | – | GA4, Clarity, Meta Pixel |
| **Vihaya** (India) | One booking, a QR per guest | Each function a sub-event with own list, capacity, gate | – | – | QR tickets via WA | Custom fields | Scanner scoped per function; CSV for caterers | Free events ₹0 | – |
| **reception.my** (Malaysia) | Host caps guests per RSVP | – | – | BM/EN/bilingual | Link opens from WA | 141 templates, colours, fonts, music, envelope animation | Apple Wallet QR; CSV with dietary notes | RM10 per event | Viewer role sees totals only; retention – |
| **Tuan Majlis** (Malaysia) | – | – | – | Malay | Link via WA | Catalogue or upload; music; gallery | Excel export | RM59.90 one-off | – |
| **Viding** (Indonesia) | Limit per event or per named guest | "Split invitation" into sessions | – | ID/EN/MS support | "Auto Blast" from verified Viding sender | Theme, text, fonts, colours, music | QR guest book, seating on scan | – | – |
| **Ketukin** (Indonesia) | Guest states count | – | – | ID/EN toggle | One-click per guest, ready message | 16 themes incl. religious; wax seal; music; custom domain add-on | QR e-ticket | Rp249k–799k, unlimited guests | Access period 3–12 months |
| **NikahKapan** (Indonesia) | – | Extra event sections | – | – | wa.me manual, vendor broadcast, or own token | Colours, fonts, animation, music, YouTube, custom domain | QR scan + export | Rp77k–717k | Active 90–365 days |
| **WhatsApp Events** (Meta) | One plus-one toggle | One event | – | All WA languages | Native | Cover photo | – | Free | Hides host number from strangers |
| **Zola** (US) | Pre-set plus-one per guest; closed list | Per-event invite lists | – | No translation feature found | – | Templates | – | Free (registry-funded) | Sells/shares for targeted ads |
| **The Knot** (US) | Secure RSVP (closed) or open +N | – | – | "Standard English keyboard"; RSVP page not translatable | – | Templates | – | Free | Sharing for targeted ads "may be a sale" |
| **Joy** (US) | 0–20 plus-ones per guest, or open | Tag-based private events | – | Limited UI languages; RSVP page not translatable | Paid add-on: SMS in US/CA, WhatsApp elsewhere | Free + premium designs | No door check-in found | Free core; paid cards/messaging | "We sell certain personal data" |
| **RSVPify** (US) | Host sets additional guests per invitee | Sub-events (Gold) | – | – | WhatsApp notifications page exists, details – | Branding | Check-in on business plans | Free ≤100; Gold $10/mo | – |
| **Paperless Post** (US) | Host allows extra guests; kids count toggle; capacity | Per-event billing | – | – | SMS/email | Premium cards, envelopes, custom URL | – | ~$0.48/Coin × recipients; Pro $250/yr | – |
| **Evite** (US) | Global cap +9 per RSVP; adults/children split | – | – | – | – | Free (ads) / premium | – | $17.99–99.99 per event; Pro $249.99/yr | Ads on free invites |
| **Greenvelope** (US) | Plus-ones via questions | Multi-event RSVP | – | EN/ES/DE/FR/NL | WhatsApp, Messenger, SMS | Upload own artwork | – | From $19 per mailing, priced per person | No ads |
| **Minted** (US) | Max party size per guest | – | – | – | – | Artist designs | – | Free; custom domain $15/yr | – |
| **Partiful** (US) | Global 0–9 +1s | – | – | – | – | Premium designs | – | Free; Plus $4.99/mo | Phone login required |
| **Luma** (global) | Group registration up to 100; capacity | – | – | – | Blasts incl. WhatsApp | – | Check-in; CSV | Free; Plus $59/mo | – |

---

## 3. Per-product notes

### 3.1 Saudi Arabia and the Gulf

**Kart (كرت), Riyadh.** Sources: <https://www.kart.sa/wedding-invitations>, <https://www.kart.sa/privacy-policy>.
- Invitations go to each named guest over WhatsApp, with SMS for guests without WhatsApp. Contacts are picked from the host's phone contacts. Guests accept or decline with one tap in WhatsApp, with no app.
- A declined or cancelled invitation goes back to the host's balance, so they can invite someone else. Packages include "compensatory invitations" for declines (8 on Basic, 25 on Premium). This is the closest thing I found to a Reserve List, and it is driven by credits.
- Additional inviters (for example, relatives on each family side) send their own allotted invitations, and the host sees all replies on one screen. This is similar to Host Groups.
- Four invitation types: RSVP+barcode, RSVP only, barcode only, neither. The barcode is issued after acceptance, can be added to Apple Wallet, and is scanned at the door on the host's or a supervisor's phone.
- Automatic reminder the day before, plus reminders to non-responders.
- More than 20 templates, upload your own, or a custom design (Premium). The Business plan sends from the organisation's own number.
- Pricing (SAR incl. VAT): Basic 194.99 / 50 invitations, Premium 359.99 / 50, Business 499.99 / 50. The FAQ also says "from 99.95 SAR for 25", which is inconsistent with the pricing table.
- Plus-ones, multi-event and segregated halls: not mentioned.
- Privacy: "نحتفظ بالبيانات بشكل دائم عند اكتمال الطلب، ولغاية 3 أشهر إذا لم يكتمل" (data is kept permanently when an order completes, up to 3 months if not). The policy says Kart does not sell or rent data for marketing. Phone numbers are partly masked on the host dashboard.

**Azaiem (عزايم).** Source: <https://azaiem.com/>.
- Saudi weddings, engagements, graduations and corporate events. Claims 1,500+ events.
- Invitations are sent in one batch through Azaiem's verified WhatsApp Business account, personalised with the guest's name. The guest opens a personal link and taps accept or decline. Accepting issues a QR entry card and the location. Declining can include a congratulations message.
- **"Each QR code is tied to a set number of permitted entrants and is deactivated once that number is reached."** This is a fixed allotment.
- Supervisor portal in any phone browser, no app. Live stats and email alerts on check-in.
- Arabic or English invitations. Icons for event notes such as children's policy and photography rules.
- One-off per event: 89 SAR (RSVP only), 224 SAR (RSVP+QR). Packages range from 25 to 500 guests.
- Multi-event and segregation: not mentioned. Retention: not stated, though there is an account-deletion form.

**Luqya (لُقيا).** Sources: <https://luqya.co/>, <https://luqya.co/privacy>.
- Hosts add guests and a companion count for each. **Family members add their own guests through a dedicated link, up to a limit the host sets.** This is close to rsvpi's v2 "edit logins scoped to one Host Group".
- Free plan: personal links that the host shares manually. Paid plans send from Luqya's official WhatsApp number with accept/decline buttons.
- QR entry code per guest and real-time attendance.
- Hijri or Gregorian dates. Site in Arabic, with an English version.
- One-off pricing: free up to 10 guests; 99 SAR (50 guests), 179 (100), 299 (200), 399 (300), 549 (500).
- Privacy: acts as processor for guest data; "لا نبيع بياناتك الشخصية" (we do not sell your personal data). Snapchat, TikTok, Meta and Google ad tools run only with consent and not on guest invitation pages. Data is stored with providers outside Saudi Arabia. Retention is "a reasonable period", not a fixed one. The policy references the Saudi PDPL but says it is not a claim of full compliance.

**da3wa.online (دعوة أونلاين).** Sources: <https://da3wa.online/sa>, <https://da3wa.online/%D8%AF%D8%B9%D9%88%D8%A7%D8%AA-%D8%B2%D9%81%D8%A7%D9%81-%D8%A7%D9%84%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A%D8%A9>.
- Country pages for KSA, UAE, Kuwait, Qatar, Bahrain and Oman.
- Guests get a personalised card on WhatsApp showing their name and entry barcode, and confirm with one tap, with no app. Excel import. Bulk send with one click, with scheduling. Automatic reminders 1–2 days before.
- The QR "لا يُستخدم مرتين" (cannot be used twice). A supervisor with limited permissions scans it. It stresses privacy "خاصة في القاعات المخصصة للنساء" (especially in women's halls). "حساب موظفة الاستقبال محدود بالمناسبة المخصصة له فقط" (the female receptionist's account is limited to its assigned event). This is the same idea as rsvpi's Door Link.
- Templates: classic designs with Arabic calligraphy and Islamic patterns, modern minimal designs, motion-graphics video invitations with optional music.
- Pricing: 2.50 or 3.50 SAR per guest; or 51 / 205 SAR per event.
- Companions, multi-event and retention: not stated.

**Hayyacom (حياكم), Jeddah, since 2018.** Sources: <https://hayyacom.com/ar>, <https://hayyacom.com/en>, <https://hayyacom.com/en/privacy-policy>.
- Weddings and conferences. Sends by WhatsApp, SMS or email. Live invitation statistics. A professional staff team handles guest entry with barcodes. Attendance records after the event. Claims 1M+ guests served.
- **Separate "Women's designs" and "Men's designs" categories** (`/en/designs?category=women|men`).
- Pricing, companions and languages: not published. The privacy page summary promises "appropriate organizational and technical measures" but states no retention period.

**Dinvite.** Source: <https://dinvite.sa/wedding-invitation-design>.
- Covers weddings, aqd qiran (marriage contract), "queen parties" and receptions. Guests can be added manually or from Excel, with **a companion count per guest; each companion gets their own card and QR**. Guests confirm or decline with one tap, with no account. Credit-based ("رصيد بدل اشتراك"); prices not published. Free demo invitation sent to your phone.

**Lamsa Daawa (لمسة دعوة).** Source: <https://lamsadaawa.com/>.
- **"بوابة مستقلة لكل قسم، لا تقبل إلا دعوات فئتها"**: an independent gate per section (men's/women's) that accepts only invitations of its category, and alerts with directions to the right gate. This is the same as rsvpi's "wrong hall" rejection.
- **Each invitation has a set number of people. Partial entry is supported** (e.g. 2 of 4 now, 2 later), and the count cannot be exceeded even when scanned on several devices at once. This is the same as rsvpi's Check-in model.
- Staff cannot see guests' phone numbers. QR codes are random, stored in a non-usable form, and reissuing one invalidates the old one.
- Multiple events, each with its own venue and date. Arabic only; Hijri and Gregorian dates.
- Tiers Basic (one gate), Featured (men's and women's gates, WhatsApp sending, live stats), Luxury (multiple gates, VIP tags, day-of support). All marked "coming soon", with no prices.

**Masrra (مسرّة).** Source: <https://masrra.com/sa/wedding-invitations>.
- **Create one invitation or two separate ones (men's and women's), each with its own date, venue, guest list, RSVP and counter.** Guests state how many companions they bring.
- Sending: the host sends personal links from their own WhatsApp (tap-to-send style), or the "Wasl" package sends from Masrra's official number. QR entry is optional.
- Templates or upload your own design. Free to design; pay on publish, priced by guest count (no figures on the page).

**Hayakm (حياكم app).** Source: <https://www.hayakm.com/%D8%AF%D8%B9%D9%88%D8%A7%D8%AA-%D8%A7%D9%84%D9%83%D8%AA%D8%B1%D9%88%D9%86%D9%8A%D8%A9>. Design and send through WhatsApp, track confirmations, from 1.50 SAR per guest, with free invitations in the app. Nothing else confirmed.

**Wethaq (وثاق) app.** Source: <https://apps.apple.com/us/app/id1372034037?l=en-us>. Invitation cards with a QR per guest, sent by SMS or WhatsApp. Guests accept or decline. A guard account scans at the entrance. Ready-made or custom designs. In-app purchases: guest packs $59.99–$599.99, custom design $19.99. 112 ratings, last updated Aug 2024. Privacy label: name, phone and email linked to the user.

**Invite Smart (Mazoom).** Source: <https://apps.apple.com/sa/app/id1485707176>. Seller: Mazoom for Communications and IT. Generates an image per guest with a unique QR, and scans and verifies codes. In-app purchases (SAR): 15 guests 49.99 … 200 guests 249.99; Unlimited 499.99; **"Remove Logo watermark" 49.99**, which shows the vendor's branding on the invitation is a deliberate distribution channel. Privacy label "Data Not Collected". WhatsApp is not mentioned in the listing.

**Munasbti (مناسبتي).** <https://munasbti.com/>. The homepage only showed a header for e-invitations with barcode, WhatsApp sending and RSVP. A search extract mentioned 50 free barcodes and a 60 SAR RSVP service: unconfirmed.

**Invited (invited.ae), Dubai; part of Modern Press, est. 1959.** Sources: <https://www.invited.ae/blog/qr-code-wedding-invitations?lang=ar>, <https://www.invited.ae/rsvp>, <https://www.invited.ae/pricing>.
- Invitations on WhatsApp with **Yes/No buttons in the chat**. The personal QR image arrives in the same chat after accepting. Reminders 3 days before and on the day.
- **"The code carries only the confirmed headcount"**: a scan shows the guest's name and confirmed seats; a re-scan shows the time of the first entry.
- **For men's and women's events: send as two separate occasions** so each guest only gets their hall's code, assign a female family member or staff to scan in the women's hall, and state photography bans in the QR message.
- Arabic/English site and invitations. Card studio with an Arabic calligraphy library, AI calligraphy and tashkeel (vowel marks): PRO $5, MAX $10 per 90 days.
- Pricing: first event free up to 100 guests (send + WhatsApp replies); Send+QR from AED 1,500; with door staff from AED 3,300; staff AED 1,800 per 5-hour shift. Extra guests AED 399–749 per 100 (the page is inconsistent). Also a print business; offers door staffing as a service.
- Sending number (API, vendor number or host's own), multi-event and retention: not stated.

**The Private Wedding App.** Source: <https://www.theprivateweddingapp.com/ar/blog/wedding-invitation-barcode-entry-pass>.
- Gulf-focused (AED pricing). After RSVP, a signed personal QR pass covers the guest and their registered party. The scanner can admit the whole group or one person at a time.
- **Guests RSVP per event. The door operator picks the event first, so arrivals are counted separately per hall.**
- 16 languages including Arabic and Hebrew. Browser scanner, no app; live counts refresh about every 20 seconds; duplicate warning.
- AED 699 lifetime ($189) or AED 74.99/month; no per-guest fee.
- Privacy weakness: "anyone with the scanner link can see guest names, tables, and meal choices". Rotating the link disables the old one. Retention: not stated.

### 3.2 South Asia (India, Pakistan) and WhatsApp-API tools

**Weddingkart (India), Meta Business Solution Provider.** Sources: <https://www.weddingkart.co/docs/collect/rsvp-management>, <https://www.weddingkart.co/pricing>, <https://apps.apple.com/au/app/weddingkart/id6661023772>.
- RSVP happens **inside WhatsApp via buttons**: "Attending – 1 Person" … "Attending – 9 People", or "Not Attending". The number is the guest's total party size; the latest tap wins.
- Fixed alternative: turning off "Ask how many are coming" counts a Yes as 1 person or keeps a number already saved for that event.
- Per-event replies: "Replies count for" can target specific events; answers do not copy across events.
- Sends from Weddingkart's number with ready templates, or from the host's own number with Meta-approved templates.
- Export to Excel and Google Sheets (Summary tab plus per-guest answers and RSVP history). Also voice-AI calls, ID and travel-ticket collection, and a shared team inbox.
- Pricing per wedding: Basic ₹5,999 + GST (2,000 credits); Standard ₹14,999 + GST (6,000 credits); 5-wedding season pack ₹59,999 + GST. 1 credit per WhatsApp message to an Indian number, 3 to a US number.
- App privacy label: identifiers used for tracking; phone, contacts and photos linked to the user.
- Docs claim WhatsApp groups and broadcasts get 40–50% response versus 85–95% with buttons. This is a vendor claim and unverified.

**eInvit (India, Kerala).** Source: <https://einvit.in/>.
- **No Meta Business API**: it generates a pre-filled WhatsApp link per guest that the host sends from their own number with a tap. This is the same as rsvpi's tap-to-send. Reminder links for non-responders.
- Per-function yes/no (Premium+). Plus-ones and meal choices at RSVP; the dashboard counts people, not replies.
- Check-in Desk with QR passes, per-event check-in and offline volunteer links (Ultimate plan); CSV attendance export.
- **PDF host reports, including "RSVP and headcount forecast with a 'plan for' number" and a "one-page caterer and dietary brief"** on every plan.
- 60+ templates, 20 opening animations, drag-and-drop editor, music, 10-second video invitations, background video loop, livestream links. Names in Indian scripts.
- One-off: Free (8 days live), ₹499 / 50 guests … ₹4,999 Event Pro (3 events, 2,000 guests, seating).
- Privacy: does not sell data or share it with advertisers or brokers; no third-party ad trackers; the invitation page expires with the plan. Guest-data retention after expiry is not stated.

**MyGuestWork (India).** Source: <https://myguestwork.com/indian-wedding-e-invite>.
- **One guest list for the whole celebration; each guest is marked for their functions; one link per household asks only about its functions**, with a "coming to everything" shortcut. Up to 10 functions per event.
- Plus-ones by name only if the host allows them. Reply-by date; answers can change until then. Headcount per function for catering.
- **No WhatsApp Business API, no bulk or SMS sending: the host taps each guest and their own WhatsApp opens with the message ready.**
- 12 Indian-themed designs or upload your own; 20 fonts plus custom font upload; editable wording and colours.
- Prices not listed. Uses GA4, Microsoft Clarity (session recording) and Meta Pixel (hashed email sent to Meta on signup).

**Vihaya Events (India).** Source: <https://vihaya.app/wedding-event-ticketing-india>.
- Each function (mehendi, haldi, sangeet, ceremony, reception) is a sub-event with its own venue, list, capacity and check-in gate. **Scanners are scoped per function, so a pass for one function is rejected at another.** Family helpers can run one function's entry without seeing other lists.
- QR tickets delivered on WhatsApp and email. CSV export for caterers and hotels. Free for free events; 1.75–4.5% fee on paid tickets.

**Shadiyana (Pakistan app).** Source: <https://apps.apple.com/pk/app/shadiyana-plan-your-shadi/id6741158634>. A planning app with Mehndi/Barat/Walima timelines, digital invites and RSVP tracking, vendor booking. Free. Privacy label: identifiers and usage data used for third-party advertising. How RSVP works per event: unconfirmed. I found no other dedicated Pakistani e-invite/RSVP product with a primary source.

### 3.3 Malaysia and Indonesia

**reception.my (Malaysia).** Sources: <https://www.reception.my/ms/features/kad-kahwin-digital>, <https://www.reception.my/ms>.
- 141 templates. Edit names, colours, fonts and wording with live preview; YouTube background music; photo gallery; envelope-opening animation with your own stamp image; countdown.
- "Tetapkan had tetamu setiap RSVP" (the host sets a guest limit per RSVP). "Maybe" answers are optional; guests can update their answers.
- Dashboard shows host party and dietary notes. **CSV export with guest counts and dietary notes.**
- Malay, English or bilingual, where guests pick the RSVP language. Apple Wallet pass with QR. DuitNow QR for money gifts ("Salam Kasih"), equivalent to rsvpi's Gift Link.
- Roles: editor, and viewer (sees totals only, not guest details). Close to rsvpi's Share Link idea, inverted.
- **RM10 per event, one-off**, up to 1,000 RSVPs. Retention: not stated.

**Tuan Majlis (Malaysia).** Source: <https://tuanmajlis.com/>. One link via WhatsApp. Online RSVP with live totals and Excel export "for catering and seating". Upload your own artwork. Music, gallery, money gift via bank or QR. RM59.90 one-off. Plus-ones and retention: not stated.

Other Malaysian vendors seen only in search extracts (Lakarra RM25–55, Myeka RM29–59, JomRSVP RM30–60, Portal Kahwin from RM30) were not verified; jomrsvp.my returned 403. The pattern: RM10–60 one-off, with RSVP and money-gift QR often locked to higher tiers.

**Viding (Indonesia/Malaysia).** Source: <https://viding.co/en/faq/undangan-digital>.
- **"Split Invitation": one invitation split into several event sessions for one payment, each with its own link.**
- "You can … limit the number of guests attending the event either generally or per individual guest name": a per-guest allotment is supported.
- "Auto Blast WhatsApp" from the dashboard; the sender "(Viding) is WhatsApp-verified" with a green tick.
- QR check-in; the Digital Guest Book shows the guest's seat on a tablet after scanning. Editable theme, wording, photos, section order, music, font and colours. Changing the domain after sending invalidates QR codes. Prices: not on the page.

**Ketukin (Indonesia).** Source: <https://ketukin.com/>. Sealed-envelope opening animation, wax seals, music, 16 themes including religious and traditional styles, ID/EN toggle. Personal letters per group or per guest. One-click WhatsApp per guest. QR e-tickets. "Amplop Digital" (bank and e-wallet details). Custom domain add-on Rp150,000. Packages Rp249k / 499k / 799k with unlimited guests and 3/6/12-month access.

**Samawakan (Indonesia).** Source: <https://samawakan.com/>. Personalised guest links (the cover greets the guest by name). Akad and resepsi shown separately with their own times and countdowns. Guests state attendance and number of people. Music, gallery, love-story timeline, digital envelope (bank, e-wallet, QRIS). Rp84,900–99,500, active 365 days, 1,000–2,000 guests.

**NikahKapan (Indonesia).** Source: <https://nikahkapan.com/>. Three WhatsApp modes: **manual wa.me template (tap-to-send)**, broadcast from NikahKapan's number (monthly quota), or the user's own NusaBlast token. QR check-in with a live welcome screen and export. Colours, fonts, animation scenes, music library, YouTube, custom domain (Platinum or add-on Rp299k). Rp77k (90 days) to Rp717k.

Indonesian invitation wording conventionally opens with Bismillah and often quotes QS Ar-Rum 30:21. That comes from a wording guide (<https://www.popbela.com/relationship/married/nafi-khoiriyah/kata-kata-undangan-pernikahan>), not a product page, so treat it as context, not a product feature.

### 3.4 Egypt, Levant, Turkey

- I found **no dedicated Egyptian, Jordanian, Lebanese or Palestinian RSVP platform** with a primary source. Arabic searches returned Jotform, Canva (with an `ar_eg` locale), Renderforest and freelancer listings on Khamsat/Mostaql that build one-off invitation sites shared by WhatsApp link (e.g. <https://khamsat.com/programming/custom-website-development/4452112>). The Gulf vendor da3wa.online has no Egypt or Levant pages. Unconfirmed whether this means low demand, low willingness to pay, or just poor search coverage.
- **Daawa** (iOS, Bahrain store, <https://apps.apple.com/bh/app/daawa/id6463821345>): RSVP, SMS/email/WhatsApp sharing, QR entry, 10 invitations $9.99 *(search extract; listing not fetched)*.
- **Turkey: Davetiy** (<https://apps.apple.com/tr/app/davetiy-dijital-davetiye/id6749772789?l=tr>): video, image or link invitations with AI voiceover and music; sharing via WhatsApp/Instagram/SMS; attendance (LCV) tracking added in v1.0.6; credit packs ₺499.99–999.99; 2 ratings. No guest counts or QR. I found no established Turkish RSVP platform; Turkish search results were dominated by Joy, Jotform and Canva localisations.

### 3.5 WhatsApp itself

**WhatsApp Events.** Sources: <https://blog.whatsapp.com/whatsapp-events-brings-people-together-beyond-the-group-chat> (5 Nov 2026), <https://faq.whatsapp.com/1482432896760587/> *(search extract)*.
- A new "Events Home" for creating invites and managing RSVPs. People without WhatsApp "can see details and RSVP without downloading the app" in a browser, with name and phone.
- Responses: Going, Going with guest, Maybe, Not going. Host setting "Allow guests" permits **one** extra guest. Custom reminders. Cover photo. Host's number hidden from guests they don't know.
- No per-guest allotments, children, multiple events, check-in, exports or languages beyond the app's own. It is free and already on every guest's phone, which sets a floor: rsvpi must be clearly better than this for anything simple.

**Meta pricing for the Business API.** Source: <https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing> *(search extract; the page timed out)*. Per-message pricing since 1 July 2025, charged on delivery. Marketing templates are always charged, with rates by recipient country code. Utility templates inside an open service window were free from July 2025, scheduled to become chargeable from 1 Oct 2026 (current status unconfirmed). Vendor-sent invitations at scale therefore carry a per-message cost that tap-to-send avoids.

### 3.6 Western wedding and event tools

**Zola.** Sources: <https://www.zola.com/faq/115003104072-how-do-i-add-plus-ones->, <https://www.zola.com/faq/360002580111-how-do-i-choose-who-s-invited-to-my-events->, <https://www.zola.com/faq/115003103872-can-i-collect-rsvps-for-multiple-events->, <https://www.zola.com/privacy> *(help pages via search extract; privacy fetched)*.
- Closed guest list; the host adds a plus-one per guest in advance (name can be "unknown"); guests cannot add their own. Per-event invite lists via "Invite Guests to Events"; guests RSVP only to their events.
- Languages: no translation feature found (unconfirmed). Free, funded by registry and marketplace.
- Privacy (updated 20 Nov 2026): identifiers, internet activity and location are "sold or shared" for advertising; data shared with social platforms "to show you more relevant ads". Retention "as long as we reasonably consider it necessary".

**The Knot.** Sources: <https://helpcenter.theknot.com/hc/en-us/articles/360043138791-Can-our-guests-add-more-guests-to-their-party-when-RSVPing>, <https://helpcenter.theknot.com/hc/en-us/articles/22999063008404-Can-My-Website-Be-Translated-Into-Another-Language>, <https://www.theknotww.com/privacy-policy> *(search extracts)*.
- Open RSVP lets guests add any number of +1s. "Secure RSVP" allows only listed names.
- Translation: "you can change most titles and text to your native language (using a standard English keyboard)", but some text such as the RSVP page cannot be changed. That rules out proper Arabic/RTL.
- Privacy: giving data to ad providers for targeted advertising "may be considered a 'sale'".

**Joy (withjoy).** Sources: <https://withjoy.com/online-rsvp/>, <https://withjoy.com/help/en/articles/8343360-adding-plus-ones-and-parties>, <https://withjoy.com/help/en/articles/16145121-setting-up-your-website-for-guests-in-multiple-languages>, <https://withjoy.com/help/en/articles/10168216-designing-and-sending-premium-digital-cards>, <https://withjoy.com/guest-messaging/>, <https://privacy.withjoy.com/> *(help pages via search extract)*.
- **Plus-ones per guest from 0 to 20, named or blank**, plus an "Allow Any Guest to Add +1s" switch that Joy itself warns "people will misuse". Parties (households): one person RSVPs for the group.
- Private events are shown only to guests with matching tags.
- Languages: "a limited set of languages for its interface"; the RSVP page "cannot be duplicated" or translated, so hosts write separate questions per language tag. Duplicated page text is "translated once and won't update".
- Text sending is a paid add-on: SMS for US/Canada, **WhatsApp for all other numbers**, with no SMS retry if the number isn't on WhatsApp. No door check-in found.
- Free core. Privacy (updated 28 Aug 2026): "We 'sell' certain personal data to third parties" (identifiers, internet activity); targeted advertising. Guest identifiers may go to ad networks.

**RSVPify.** Sources: <https://rsvpify.com/pricing/personal-events/>, <https://rsvpify.com/pricing/>, <https://rsvpify.com/check-in/>, <https://rsvpify.com/whatsapp-event-notifications/> *(site returns 403; all via search extract)*.
- Personal events: free up to 100 guests; Gold $10/mo (300 guests, sub-events such as rehearsal and ceremony); Platinum $15/mo (500 guests, capacity limits). Check-in is on business plans only. Hosts control "exactly how many additional guests each invitee can bring". A WhatsApp notifications page exists; its details are unconfirmed.

**Paperless Post.** Sources: <https://www.paperlesspost.com/pricing>, <https://www.paperlesspost.com/features> *(features via search extract)*.
- Pay per recipient in Coins (sample 3-Coin send = $1.44, about $0.48/Coin) or Paperless Pro $250/yr for 250 guests. Inviting the same person to 3 events counts as 3 guests.
- Host chooses whether each guest can bring others; "Request number of kids attending" toggle; maximum capacity; deadline. SMS and email; WhatsApp not mentioned. Languages: unconfirmed.

**Evite.** Sources: <https://support.evite.com/premium/what-is-premium/premium-pricing>, <https://support.evite.com/products/invitations/manage-and-edit-guest-list/limit-per-guest>, <https://support.evite.com/products/invitations/mobile-apps/android-app/adults-vs.-children-rsvp> *(search extracts)*.
- "Max number of additional guests per RSVP (max. +9)", one value for the whole list, not per guest. "Family headcount" splits adults and children. Separate max-capacity setting.
- Free invitations carry ads. Premium per event: $17.99 (12 guests) to $99.99 (750); Pro $249.99/yr.

**Greenvelope.** Source: <https://www.greenvelope.com/pricing>. Flat one-off fee per mailing from $19, priced by number of people (a family of four counts as four). Multi-event RSVP. Guest experience in EN/ES/DE/FR/NL. **WhatsApp, Messenger, SMS and links.** Upload your own artwork. **"No ads … for hosts or guests."**

**Minted.** Sources: <https://www.minted.com/online-invitations>, <https://www.minted.com/wedding-websites> *(search extract; page ~4 years old)*. Free digital invitations with RSVP and no guest account. Plus-ones via "maximum party size" per guest. Free wedding site; custom domain $15/yr.

**Partiful.** Sources: <https://help.partiful.com/hc/en-us/articles/27354376389403-Does-Partiful-cost-money>, <https://partiful.com/plus>, <https://help.partiful.com/hc/en-us/articles/28596000672923-I-want-to-bring-more-1s-than-the-RSVP-screen-allows-me-to-bring>, <https://help.partiful.com/en-us/articles/15525331-how-can-i-send-partiful-invites-via-email> *(search extracts)*. Free core; Plus $4.99/mo for cosmetic perks. Host sets +1s from 0 to 9 (one value per event). **Guests must log in with a phone number to RSVP.** Party-oriented, not wedding-oriented.

**Luma.** Sources: <https://luma.com/pricing>, <https://help.luma.com/p/group-registration> *(group registration via search extract)*. Free: unlimited guests, check-in, CSV, blasts by email/SMS/push/**WhatsApp** (500 sends/week). Plus $59/mo annual. Group registration up to 100 tickets per guest with no per-guest limit. Built for community and professional events, not weddings.

### 3.7 UK one-off invitation sites (added for pricing)

Read on each product's own page on 2026-12-23, for [pricing.md](../pricing.md). None of these pages says whether VAT is included, except RSVP Websites ("no VAT is added").

- **NoorWeds** (UK, Muslim weddings). <https://noorweds.com/>. "From £49.99 · paid once · unlimited guests": Signature Invitation £49.99 for one event; Celebration Suite £100 for mehndi, nikah and walima, each with its own invitation; bespoke from £150. No free tier; full refund if you never share the invitation.
- **Invites by Najm** (UK, Muslim weddings on WhatsApp). <https://invitesbynajm.co.uk/>. Whole wedding £49 (£24.50 until 31 January as a launch offer), covering every event and family; "made for you" £99. A free card with no replies. Each family's link replies only for the seats it was given.
- **Kindly Reply** (UK). <https://kindlyreply.co.uk/>. Paid when you send, once: £39 up to 150 guests; £79 unlimited guests with a caterer report; £129 with a photo gallery. Guest data deleted 12 months after the wedding.
- **Invitea** (UK). <https://invitea.co/>. Invitation and RSVP free with unlimited guests; Premium £19.99 per wedding (photos, music, separate evening invitations); bespoke £99.99.
- **RSVP Websites** (UK). <https://rsvpwebsites.com/pricing>. £40 launch price (usually £59), any number of guests, live for a year; also priced in USD, EUR, AUD and CAD. Paid through Stripe.
- **You Got An Invite** (UK), from its own blog post <https://yougotaninvite.com/blog/digital-wedding-invitation-cost-uk>, not its pricing page: free up to 50 guests per event; £35 up to 150; £53 up to 250; £75 unlimited with several events.
- **Our Invite** (UK). <https://www.ourinvite.co.uk/>. Free in beta; "planned launch price: £9.99 one-off", unlimited guests.

The two Muslim-specific UK products charge £49 or more for a whole nikah-and-walimah wedding. Western UK tools are cheaper per event (£0–40) but price by guests per event and don't model several halls.

---

## 4. Gaps for Muslim and Arab weddings

1. **Segregated halls as one gathering.** The best practice in the market is "send two separate invitations/occasions" (Invited.ae, Masrra). That means two lists, two links per family and two counts the host adds up by hand. Lamsa Daawa and The Private Wedding App separate the halls at the door, but I found nothing that rolls men's and women's halls into one Occasion with one catering total, or that states which hall covers children.
2. **Fixed adult and child Seats per Invitation per Event.** Fixed totals per invitation exist (Azaiem, Lamsa Daawa, Invited.ae, Viding, Joy 0–20). Adult/child splits exist only as a global toggle (Evite, Paperless Post). Nobody combines a per-Invitation adult+child allotment that differs by Event.
3. **A deadline that does something.** Deadlines exist (MyGuestWork, Paperless Post), and Kart refunds declined invitations as credit. No product found automatically Releases unanswered Seats at a lock and then prompts the host to use a Reserve List. Hosts' real pain (no-shows, unanswered invitations, uninvited extras) is handled only at the door.
4. **Privacy and retention.** No Gulf vendor states a retention period; Kart keeps data permanently; Luqya stores data outside KSA. Western majors sell/share data for ads. Scanner links leak guest names at The Private Wedding App. No one advertises automatic deletion after the event or dietary notes held only with consent.
5. **Multilingual households.** Saudi tools are Arabic or Arabic/English. Western tools can't translate the RSVP page (Joy, The Knot). Only The Private Wedding App lists 16 languages. Diaspora weddings mixing Arabic, English, Urdu, Malay, Turkish or French are underserved, especially with per-guest preferred language.
6. **Household links that span both halls and several Events.** Indian tools (MyGuestWork) do "one link per household, only its functions". Gulf tools issue one card or QR per guest or per hall. Combining a single Personal Link with per-Event, per-hall Invitations is not offered in the Arab-market tools I found.
7. **Cultural content as structure, not decoration.** Arabic calligraphy, Islamic patterns, Hijri dates and men's/women's design sets exist (da3wa, Invited.ae, Luqya, Hayyacom). Hall rules as structured notes exist only at Azaiem (icons for children and photography). Structured nikah/aqd vs walimah wording, du'a lines and bilingual parallel text were not found as product features (unconfirmed).
8. **Egypt, Levant, Turkey, Pakistan** have no visible dedicated product; couples use Canva, freelancers or Gulf tools. This is a market gap, but willingness to pay there is unconfirmed.

---

## 5. Candidate moats for rsvpi, ranked

Honest framing: almost nothing here is technically hard to copy. Saudi vendors already ship QR check-in, WhatsApp delivery and even hall-scoped gates. Defensibility comes from **depth of the guest-count workflow, a positioning that incumbents can't easily adopt, and local relationships**, not from features.

1. **End-to-end headcount correctness for segregated multi-Event weddings.** This covers Occasion roll-up, per-Event adult/child Seats, Headcount Lock with Release, Reserve List prompts, hall-scoped Door Links and the caterer export.
   - *Why defensible:* each piece exists somewhere (fixed entrants at Azaiem, hall gates at Lamsa Daawa, caterer brief at eInvit, per-function lists at MyGuestWork, credit refunds at Kart), but no one chains them. Gulf vendors price per guest or per invitation (da3wa 2.50–3.50 SAR/guest; Kart per 50 invitations; Luqya by guest band). A household-and-Seat model with Releases cuts across their pricing unit, so they have a commercial reason not to copy it.
   - *Why not:* a competent team could build the data model in weeks. The moat is product judgement and polish, and it lasts only while rsvpi stays focused.
   - *Build:* mostly in v1 scope already. Missing pieces: per-Occasion catering totals in the export, children-hall display, and measuring whether the Lock actually reduces no-shows.
2. **Diaspora positioning: GDPR-grade, multilingual, segregation-aware, WhatsApp-first (UK/EU/North America Muslim weddings with guests in the Gulf or South Asia).**
   - *Why defensible:* Gulf tools are SAR/AED-priced, Arabic-centric, store data without stated retention, and some run ad pixels. Western tools sell or share data and handle RTL poorly. Serving the intersection needs all of these at once; incumbents on either side would have to change their business model or market.
   - *Why not:* it's a niche. The Private Wedding App already sells 16 languages and AED pricing to this crowd.
   - *Build:* privacy policy and DPA (already noted for self-serve), EU hosting statement, pricing in GBP/EUR, Urdu/Malay/Turkish/French language packs.
3. **Privacy as a product property: no ads, no trackers on guest pages, purge 30 days after the last Event, dietary notes by consent.**
   - *Evidence:* Zola, Joy and The Knot sell/share for ads; Kart keeps data "permanently"; MyGuestWork runs Meta Pixel and Clarity; Luqya and eInvit are the only ones with explicit no-sale statements, and neither has a deletion date.
   - *Why defensible:* ad- and registry-funded incumbents can't match it without losing revenue; a purge date is a verifiable promise.
   - *Why not:* small vendors can claim the same at no cost, and most hosts may not choose on privacy (unconfirmed). It is a trust differentiator, not a lock-in.
   - *Build:* already in scope. Publish the purge in plain words on the Personal Link page; no third-party scripts at all.
4. **Local partnerships with halls, caterers, planners and print shops in one city or region.**
   - *Evidence:* Invited.ae is part of a print house running since 1959 and sells door staff (AED 1,800 per shift); Hayyacom sells on-site reception teams; Ketukin and NikahKapan sell wedding-organiser reseller packs.
   - *Why defensible:* relationships and referrals compound and are slow to copy. This is the most defensible item but the costliest.
   - *Why not:* it is a services business. It conflicts with "no client JS, self-serve later" lean operations, and it only works in a market where the founders are present.
   - *Build:* a caterer-facing export format agreed with 2–3 caterers or halls, a hall "door kit" (printed Door Link QR, hotspot guidance), and a planner account later.
5. **Arabic-first, culturally fluent wording and templates** (Islamic openings, nikah/walimah conventions, Hijri dates, men's and women's design variants, hall rules as structured fields).
   - *Evidence:* da3wa, Invited.ae, Luqya and Hayyacom already do calligraphy, Hijri dates and gendered designs.
   - *Why not defensible:* easily copied. It's table stakes for the Arab market and a differentiator only against Western tools.
   - *Build:* see §6.
6. **WhatsApp-native distribution.** Not a moat. Every Gulf vendor, Weddingkart (Meta BSP) and WhatsApp Events itself have it. Tap-to-send from the host's phone (shared with eInvit, MyGuestWork, Masrra, NikahKapan) has real advantages: no per-message Meta cost, no 250/day cap, and messages arrive from a known number. Keep it, but don't count on it.
7. **QR Check-in.** Not a moat; it is a commodity in KSA, and partial-group entry and wrong-hall rejection already exist (Lamsa Daawa, Vihaya). rsvpi's choice to show counts, never Attendee names, at the door is a privacy edge over The Private Wedding App, whose scanner link shows names, tables and meals.
8. **Guest-to-host virality.** Weak. Weddings are one-off purchases. Mazoom charging 49.99 SAR to remove its watermark shows vendors treat the invitation as an ad channel. Each invitation reaches hundreds of future hosts. rsvpi could add a discreet footer once self-serve exists, but it conflicts with the "elegant, no branding" invitation and is easily copied. Conversion rates: unconfirmed.
9. **Guest-behaviour data.** Weak, and in tension with the 30-day purge. Anonymous aggregates (share of Seats Released at the Lock, no-show rate by Occasion type) could tune default Seat suggestions and catering "plan for" numbers (eInvit already offers a forecast). That isn't a moat.

---

## 6. Implications for invitation templates

### What competitors offer
- **Breadth is cheap:** 141 templates at reception.my (RM10/event), 60+ at eInvit, 20+ at Kart, 16 themes at Ketukin, 12 at MyGuestWork.
- **Common customisation:** colours and fonts (reception.my, eInvit, NikahKapan, Viding, MyGuestWork with 20 fonts plus custom upload); photo gallery; background music (nearly universal in Malaysia, Indonesia and India); envelope or seal opening animation (reception.my, Ketukin, eInvit); video invitations (da3wa motion graphics, eInvit 10 s, Davetiy AI video); custom domain as a paid add-on (Ketukin Rp150k, NikahKapan, Minted $15/yr, Paperless Plus).
- **Bring your own card** is offered widely (Kart, Masrra, Tuan Majlis, MyGuestWork, Greenvelope, Invited.ae): many couples already have a designer-made card image.
- **Arab-market specifics:** Arabic calligraphy and Islamic patterns (da3wa), calligraphy studio with tashkeel (Invited.ae), Hijri dates (Luqya, Lamsa Daawa), **separate men's and women's design sets** (Hayyacom), hall-rule icons for children and photography (Azaiem), a personalised card image with the guest's name sent in WhatsApp (da3wa).

### What matters most in these markets (inferred from the above; preferences themselves unconfirmed)
1. The **WhatsApp preview**: the first thing a guest sees is the message and its link preview, not the page. Gulf vendors send a personalised card image in the chat.
2. **Correct Arabic typography and RTL**, with Hijri and Gregorian dates side by side.
3. **Wording conventions**: Islamic opening, the inviting family's names, nikah/walimah phrasing, optional Qur'an verse or du'a, bilingual parallel text.
4. **Hall information as structure**: which hall, entrance, children's hall, photography rule, dress code.
5. Visual identity (palette, ornament, the couple's own card image) comes after these. Music, video and animation are popular in Southeast and South Asia but conflict with rsvpi's no-client-JS principle and add little to an RSVP.

### Recommended minimal template system for rsvpi
Keep it server-rendered and data-driven. A template is a **theme plus wording**, not a page builder.

1. **Theme** (per Wedding, optionally overridden per Occasion so a women's walimah can look different from the men's):
   - palette tokens (4–5 CSS custom properties: background, surface, ink, accent, muted), from a few curated palettes plus one custom accent;
   - a font pair from self-hosted fonts, with one Latin and one Arabic face per pair (e.g. a naskh and a display face), chosen together so Arabic is never an afterthought;
   - one ornament set (SVG border/arch/pattern) from 3–5 options, including "none";
   - optional hero image: the couple's own card or artwork upload, shown as-is. This is "bring your own card" and covers most custom-design demand at near-zero cost.
2. **Wording blocks** (per language, host-written or "Suggest translation", RTL automatic):
   - opening: none / Bismillah / Islamic greeting / custom;
   - invitation line with the inviting family's names (from the parents, the couple, or both), with presets for nikah/aqd and walimah;
   - optional verse or du'a line (with presets, e.g. Ar-Rum 30:21), editable;
   - closing line.
3. **Structured Occasion/Event fields rendered by the theme**, not free text: dates (Gregorian + optional Hijri), venue and map, hall/entrance, children's hall, photography rule, dress code. These become small icons or lines, like Azaiem's notes icons.
4. **WhatsApp link preview:** one server-rendered Open Graph image per Wedding (or per Occasion) built from the theme. Avoid per-guest names in the OG image, because link previews are fetched by third parties.
5. **Out of scope for templates:** music, video, client-side animation (a CSS-only reveal is the most that fits), drag-and-drop layout, custom domains (already a v1 "Won't"). Revisit only if paying couples ask.

The smallest useful version is **3 palettes × 2 font pairs × 3 ornament options, plus the upload-your-own-card option and the wording blocks in English and Arabic**. That gives couples meaningful choice, keeps every combination tested for RTL, and puts effort where Gulf competitors are strong (Arabic typography, wording) rather than where they are commoditised (template count).
