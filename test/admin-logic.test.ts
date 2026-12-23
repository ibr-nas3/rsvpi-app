import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { catererCsv, cateringPlan, filterGuests, guestsCsv, outcome, seatChange, seatCount, type CatererSeat, type Guest } from "../src/admin-logic.ts";
import type { SeatRow } from "../src/rsvp.ts";

const seat = (id: string, kind: "adult" | "child", status: SeatRow["status"] = "unanswered", reason: SeatRow["released_reason"] = null): SeatRow => ({
  id,
  invitation_id: "inv",
  kind,
  status,
  released_reason: status === "released" ? (reason ?? "contact") : null,
  attendee_name: null,
  is_lap_infant: 0,
  dietary_flags: null,
  dietary_note: null,
  dietary_consent_at: null,
});

describe("seatChange", () => {
  it("adds unanswered Seats when growing", () => {
    assert.deepEqual(seatChange([seat("a1", "adult")], 3, 2), { ok: true, add: { adult: 2, child: 2 }, remove: [], deleteInvitation: false });
  });

  it("removes unanswered Seats first, then released ones, when shrinking", () => {
    const seats = [seat("a1", "adult", "confirmed"), seat("a2", "adult", "released"), seat("a3", "adult"), seat("a4", "adult")];
    assert.deepEqual(seatChange(seats, 2, 0), { ok: true, add: { adult: 0, child: 0 }, remove: ["a3", "a4"], deleteInvitation: false });
    assert.deepEqual(seatChange(seats, 1, 0), { ok: true, add: { adult: 0, child: 0 }, remove: ["a3", "a4", "a2"], deleteInvitation: false });
  });

  it("refuses to remove confirmed Seats", () => {
    const seats = [seat("a1", "adult", "confirmed"), seat("a2", "adult", "confirmed"), seat("a3", "adult")];
    const r = seatChange(seats, 1, 0);
    assert.equal(r.ok, false);
    assert.match((r as { error: string }).error, /2 adult Seats are confirmed/);
  });

  it("ignores Seats the host or the Headcount Lock already took back", () => {
    const seats = [seat("a1", "adult"), seat("a2", "adult", "released", "headcount_lock")];
    assert.deepEqual(seatChange(seats, 2, 0), { ok: true, add: { adult: 1, child: 0 }, remove: [], deleteInvitation: false });
  });

  it("0/0 removes the Invitation when nothing is confirmed", () => {
    assert.deepEqual(seatChange([seat("a1", "adult"), seat("c1", "child")], 0, 0), {
      ok: true,
      add: { adult: 0, child: 0 },
      remove: ["a1", "c1"],
      deleteInvitation: true,
    });
    assert.equal(seatChange([seat("a1", "adult", "confirmed")], 0, 0).ok, false);
  });

  it("rejects invalid counts", () => {
    assert.equal(seatChange([], Number.NaN, 0).ok, false);
    assert.equal(seatChange([], 31, 0).ok, false);
    assert.equal(seatChange([], -1, 0).ok, false);
  });

  it("parses form values", () => {
    assert.equal(seatCount(""), 0);
    assert.equal(seatCount(" 4 "), 4);
    assert.ok(Number.isNaN(seatCount("4a")));
  });
});

describe("filterGuests", () => {
  const inv = (eventId: string, status: "pending" | "responded" | "declined", hostGroup = "Groom's side", needsReconfirm = false) => ({
    invitationId: eventId,
    eventId,
    status,
    needsReconfirm,
    hostGroup,
    allocated: 2,
    confirmed: status === "responded" ? 2 : 0,
  });
  const guests: Guest[] = [
    { id: "1", name: "Abu Sami Haddad", phone: "+962795550101", lang: "en", notes: null, invitations: [inv("men", "responded"), inv("women", "pending")] },
    { id: "2", name: "Mariam Al-Khatib", phone: "+962795550104", lang: "ar", notes: null, invitations: [inv("women", "declined", "Bride's side", true)] },
    { id: "3", name: "Yousef Darwish", phone: null, lang: "ar", notes: null, invitations: [] },
  ];
  const ids = (f: Parameters<typeof filterGuests>[1]) => filterGuests(guests, f).map((g) => g.id);

  it("matches filters within one Invitation", () => {
    assert.deepEqual(ids({ event: "women", status: "pending" }), ["1"]);
    assert.deepEqual(ids({ event: "men", status: "pending" }), []);
    assert.deepEqual(ids({ group: "Bride's side" }), ["2"]);
    assert.deepEqual(ids({ status: "reconfirm" }), ["2"]);
  });

  it("searches names and phone digits", () => {
    assert.deepEqual(ids({ q: "haddad" }), ["1"]);
    assert.deepEqual(ids({ q: "0104" }), ["2"]);
    assert.deepEqual(ids({}), ["1", "2", "3"]);
  });
});

describe("cateringPlan", () => {
  const events = [
    { id: "nikah", name: "Nikah", occasionId: null },
    { id: "men", name: "Men's walimah", occasionId: "oc" },
    { id: "women", name: "Women's walimah", occasionId: "oc" },
  ];
  const s = (eventId: string, kind: "adult" | "child", extra: Partial<CatererSeat> = {}): CatererSeat => ({
    eventId, eventName: eventId, kind, attendeeName: null, isLapInfant: 0, dietaryFlags: null, dietaryNote: null, changedAfterLock: 0, ...extra,
  });
  const seats = [s("nikah", "adult"), s("men", "adult"), s("men", "adult"), s("men", "child"), s("women", "adult"), s("women", "child"), s("women", "child", { isLapInfant: 1, changedAfterLock: 1 })];
  const plan = (childrenSeating: string | null) => cateringPlan(events, [{ id: "oc", name: "Walimah", childrenSeating }], seats);

  it("rolls the halls of an Occasion into one total; lap infants need no meal", () => {
    const [nikah, walimah] = plan(null);
    assert.deepEqual(nikah.total, { adults: 1, children: 0, infants: 0, meals: 1, late: 0 });
    assert.equal(walimah.name, "Walimah");
    assert.deepEqual(walimah.places.map((p) => [p.name, p.adults, p.children, p.meals]), [["Men's walimah", 2, 1, 3], ["Women's walimah", 1, 1, 2]]);
    assert.deepEqual(walimah.total, { adults: 3, children: 2, infants: 1, meals: 5, late: 1 });
  });

  it("moves every child of the Occasion to the hall where children sit", () => {
    const [, walimah] = plan("women");
    assert.deepEqual(walimah.places.map((p) => [p.name, p.adults, p.children, p.infants]), [["Men's walimah", 2, 0, 0], ["Women's walimah", 1, 2, 1]]);
    assert.deepEqual(walimah.total, plan(null)[1].total);
  });

  it("or to a children's area of their own, and ignores a hall from another Occasion", () => {
    assert.deepEqual(plan("separate")[1].places.map((p) => [p.name, p.adults, p.children]), [["Men's walimah", 2, 0], ["Women's walimah", 1, 0], ["Children's area", 0, 2]]);
    assert.equal(plan("nikah")[1].seating.kind, "own");
  });
});

describe("catererCsv", () => {
  it("lists places, Occasion totals and dietary notes, and defuses formulas", () => {
    const seats: CatererSeat[] = [
      { eventId: "men", eventName: "Men's walimah", kind: "adult", attendeeName: null, isLapInfant: 0, dietaryFlags: null, dietaryNote: null, changedAfterLock: 0 },
      { eventId: "women", eventName: "Women's walimah", kind: "child", attendeeName: "Lina", isLapInfant: 0, dietaryFlags: '["nuts"]', dietaryNote: "=HYPERLINK(\"x\")", changedAfterLock: 1 },
    ];
    const groups = cateringPlan(
      [{ id: "men", name: "Men's walimah", occasionId: "oc" }, { id: "women", name: "Women's walimah", occasionId: "oc" }],
      [{ id: "oc", name: "Walimah", childrenSeating: null }],
      seats,
    );
    const lines = catererCsv(groups, seats).trim().split("\r\n");
    assert.equal(lines[0], "Place,Adults,Children,Lap infants (no meal),Meals,Changed after lock");
    assert.equal(lines[1], "Walimah: Men's walimah,1,0,0,1,0");
    assert.equal(lines[2], "Walimah: Women's walimah,0,1,0,1,1");
    assert.equal(lines[3], "Walimah: total,1,1,0,2,1");
    assert.equal(lines[6], `Women's walimah,Lina,Nut allergy,"'=HYPERLINK(""x"")",yes`);
  });
});

describe("outcome", () => {
  it("measures what the lock released and, once entered, the no-shows", () => {
    assert.deepEqual(outcome({ offered: 200, released_at_lock: 30, confirmed: 150, attended: null }), { releasedShare: 0.15, noShows: null, noShowShare: null, extra: null });
    assert.deepEqual(outcome({ offered: 200, released_at_lock: 30, confirmed: 150, attended: 138 }), { releasedShare: 0.15, noShows: 12, noShowShare: 0.08, extra: 0 });
    assert.deepEqual(outcome({ offered: 0, released_at_lock: 0, confirmed: 0, attended: 4 }), { releasedShare: null, noShows: 0, noShowShare: null, extra: 4 });
  });
});

describe("guestsCsv", () => {
  it("gives each guest a row with their reply per Event, and defuses formulas", () => {
    const g: Guest = {
      id: "c", name: "=Abu Sami", phone: "+962795550101", lang: "ar", notes: null,
      invitations: [{ invitationId: "i", eventId: "men", status: "responded", needsReconfirm: false, hostGroup: "Groom's side", allocated: 3, confirmed: 2 }],
    };
    const lines = guestsCsv([g], [{ id: "men", name: "Men's walimah" }, { id: "nikah", name: "Nikah" }]).trim().split("\r\n");
    assert.equal(lines[0], "Name,Phone,Language,Side,Notes,Men's walimah: reply,Men's walimah: confirmed,Men's walimah: Seats,Nikah: reply,Nikah: confirmed,Nikah: Seats");
    assert.equal(lines[1], "'=Abu Sami,'+962795550101,ar,Groom's side,,Replied,2,3,,,");
  });
});
