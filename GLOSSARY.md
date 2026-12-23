# RSVP

Invitations, replies and door admission for a couple's wedding events (e.g. nikah/aqd and walimah), from guest list through to check-in.

## Guest list

**Wedding**:
One couple's whole celebration, which owns its Contacts, Events and everything about them. Nothing is shared between Weddings.
_Avoid_: Account, Tenant, Project, Celebration

**Contact**:
A real person the hosts know, held once per Wedding no matter how many Invitations they receive. Carries phone number and host notes.
_Avoid_: Person, Guest, Invitee

**Host Group**:
A host-defined grouping of Invitations by whose list they came from, such as "bride's side" or "groom's side".
_Avoid_: Side, Family, Team

**Share Link**:
A revocable read-only link that shows one Host Group's Invitations and RSVPs to the other family, without an admin login.
_Avoid_: Viewer access, Guest admin

**Reserve List**:
Contacts the hosts would invite if Seats free up, visible only to hosts. Guests never see it or join it themselves.
_Avoid_: Waitlist, B-list

## Events

**Occasion**:
A host-defined grouping of Events that share a venue and roll up into one catering total, such as a walimah split into men's and women's halls.
_Avoid_: Parent event, Function

**Event**:
One gathering a Contact can be invited to and RSVP for separately, with its own capacity, such as "Nikah" or "Women's Walimah".
_Avoid_: Sub-event, Session, Hall

**Event Update**:
A host-posted change to an Event or Occasion, either notify-only or asking Contacts to re-confirm their RSVP.
_Avoid_: Announcement, Change notice

## Invitations and replies

**Invitation**:
One Contact's invitation to one Event, carrying a fixed number of Adult Seats and Child Seats.
_Avoid_: Invite, Ticket

**Personal Link**:
The single private link a Contact uses to see and answer all of their Invitations.
_Avoid_: Invite link, Magic link, RSVP link

**RSVP**:
A Contact's answer to an Invitation: either confirming some of its Seats or declining, optionally with a message to the couple.
_Avoid_: Response, Reply

**Seat**:
One place at an Event allocated to an Invitation, either an Adult Seat or a Child Seat.
_Avoid_: Plus-one, +n, Slot, Spot

**Confirmed**:
The state of a Seat the Contact has said will be used. A Confirmed Seat is kept even if no Attendee is named on it.
_Avoid_: Accepted, Booked

**Attendee**:
A named person occupying a Seat on an Invitation, named by the Contact when replying or by a host on their behalf.
_Avoid_: Guest, Plus-one

**Release**:
Giving an allocated Seat back to the Event's capacity, either by the Contact when replying or automatically at the Headcount Lock for Seats never answered.
_Avoid_: Cancel, Free up

**Headcount Lock**:
The single deadline per Event after which guests can no longer change their RSVP, unanswered Seats are Released and catering numbers are final.
_Avoid_: Cutoff, Freeze, RSVP deadline

**Gift Link**:
The couple's own payment link (bank, wallet or payment page), shown to guests as an optional way to send a gift. The app never handles or records the money.
_Avoid_: Registry, Payment, Checkout

## Door

**Check-in**:
Admitting some number of people against an Invitation at the door, reducing its remaining Confirmed headcount. Records how many entered, not who.
_Avoid_: Scan, Entry, Admission

**Check-in Code**:
The opaque code in an Invitation's QR, used only to Check in. It is distinct from the Personal Link and cannot open or change the RSVP.
_Avoid_: Ticket, QR token, Pass

**Door Link**:
A revocable link that opens Check-in and lookup for a single Event only, valid only on that Event's day, given to door staff instead of an account.
_Avoid_: Scanner login, Staff account

**Door Exception**:
A logged decision by door staff to admit people beyond what an Invitation's remaining headcount allows.
_Avoid_: Override, Manual entry
