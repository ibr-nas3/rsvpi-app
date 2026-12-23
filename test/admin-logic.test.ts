import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { catererCsv, filterGuests, seatChange, seatCount, type Guest } from "../src/admin-logic.ts";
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

describe("catererCsv", () => {
  it("totals per Event, lists dietary notes, and defuses formulas", () => {
    const csv = catererCsv(
      ["Men's walimah", "Women's walimah"],
      [
        { eventName: "Men's walimah", kind: "adult", attendeeName: null, isLapInfant: 0, dietaryFlags: null, dietaryNote: null, changedAfterLock: 0 },
        { eventName: "Women's walimah", kind: "adult", attendeeName: "Umm Sami", isLapInfant: 0, dietaryFlags: null, dietaryNote: null, changedAfterLock: 0 },
        { eventName: "Women's walimah", kind: "child", attendeeName: "Lina", isLapInfant: 1, dietaryFlags: '["nuts"]', dietaryNote: "=HYPERLINK(\"x\")", changedAfterLock: 1 },
      ],
    );
    const lines = csv.trim().split("\r\n");
    assert.equal(lines[1], "Men's walimah,1,0,0,1,0");
    assert.equal(lines[2], "Women's walimah,1,1,1,2,1");
    assert.equal(lines[5], `Women's walimah,Lina,Nut allergy,"'=HYPERLINK(""x"")",yes`);
    assert.ok(!csv.includes("+962"));
  });
});
