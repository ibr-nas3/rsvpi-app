import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formStateFromDb, formStateFromSubmission, plan, type InvitationRow, type SeatRow } from "../src/rsvp.ts";

const NOW = 1_000;
const inv = (id: string, over: Partial<InvitationRow> = {}): InvitationRow => ({
  id,
  status: "pending",
  needs_reconfirm: 0,
  message_to_couple: null,
  headcount_lock_at: 2_000,
  locked_at: null,
  ...over,
});
const seat = (id: string, invitation_id: string, kind: "adult" | "child", over: Partial<SeatRow> = {}): SeatRow => ({
  id,
  invitation_id,
  kind,
  status: "unanswered",
  released_reason: null,
  attendee_name: null,
  is_lap_infant: 0,
  dietary_flags: null,
  dietary_note: null,
  dietary_consent_at: null,
  ...over,
});

// The Haddad family: men's hall 2 adults; women's hall 1 adult + 3 children.
const invitations = [inv("men"), inv("women")];
const seats = [
  seat("m1", "men", "adult"),
  seat("m2", "men", "adult"),
  seat("w1", "women", "adult"),
  seat("w2", "women", "child"),
  seat("w3", "women", "child"),
  seat("w4", "women", "child"),
];
const form = (entries: Array<[string, string]>) => {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
};
const run = (entries: Array<[string, string]>, invs = invitations, ss = seats) =>
  plan(formStateFromSubmission(form(entries), invs, ss), invs, ss, NOW);

describe("formStateFromDb", () => {
  it("pre-ticks only the first Seat of an unanswered Invitation", () => {
    const s = formStateFromDb(invitations, seats);
    assert.equal(s.invitations.women.choice, null);
    assert.deepEqual(
      ["w1", "w2", "w3", "w4"].map((id) => s.invitations.women.seats[id].coming),
      [true, false, false, false],
    );
  });

  it("hides Seats taken back by the host or the Headcount Lock", () => {
    const ss = [...seats.slice(0, 2), seat("m3", "men", "adult", { status: "released", released_reason: "host" })];
    assert.deepEqual(Object.keys(formStateFromDb([inv("men")], ss).invitations.men.seats), ["m1", "m2"]);
  });
});

describe("plan", () => {
  it("confirms ticked Seats without names and Releases the rest", () => {
    const r = run([
      ["r.men", "accept"],
      ["c.m1", "1"],
      ["c.m2", "1"],
      ["r.women", "accept"],
      ["c.w1", "1"],
      ["c.w2", "1"],
    ]);
    assert.ok(r.ok);
    const by = Object.fromEntries(r.plan.seats.map((s) => [s.seatId, s]));
    assert.equal(by.m1.status, "confirmed");
    assert.equal(by.m1.name, null);
    assert.equal(by.w3.status, "released");
    assert.equal(by.w3.releasedReason, "contact");
    assert.deepEqual(
      r.plan.invitations.map((i) => i.status),
      ["responded", "responded"],
    );
  });

  it("declining Releases every Seat and keeps the message", () => {
    const r = run([
      ["r.women", "decline"],
      ["m.women", "Mabrook! We'll be travelling."],
    ]);
    assert.ok(r.ok);
    assert.ok(r.plan.seats.every((s) => s.status === "released" && s.releasedReason === "declined"));
    assert.equal(r.plan.seats.length, 4);
    assert.deepEqual(r.plan.invitations, [
      { invitationId: "women", status: "declined", message: "Mabrook! We'll be travelling.", respondedAt: NOW },
    ]);
  });

  it("leaves an Invitation untouched when no choice is made", () => {
    const r = run([["r.men", "decline"]]);
    assert.ok(r.ok);
    assert.ok(r.plan.seats.every((s) => s.invitationId === "men"));
  });

  it("rejects accepting with nobody ticked", () => {
    const r = run([["r.men", "accept"]]);
    assert.deepEqual(r, { ok: false, errors: { "r.men": "errPickOne" } });
  });

  it("requires a name and consent for dietary notes", () => {
    const r = run([
      ["r.women", "accept"],
      ["c.w1", "1"],
      ["d.w1", "nuts"],
    ]);
    assert.deepEqual(r, { ok: false, errors: { "n.w1": "errNameForDiet", consent: "errConsent" } });
  });

  it("saves dietary notes with name and consent, and ignores unknown flags", () => {
    const r = run([
      ["r.women", "accept"],
      ["c.w2", "1"],
      ["n.w2", "Lina"],
      ["d.w2", "nuts"],
      ["d.w2", "<script>"],
      ["t.w2", "Sesame too"],
      ["i.w2", "1"],
      ["consent", "1"],
    ]);
    assert.ok(r.ok);
    const lina = r.plan.seats.find((s) => s.seatId === "w2")!;
    assert.deepEqual(
      { name: lina.name, flags: lina.flags, note: lina.note, infant: lina.infant, consentAt: lina.consentAt },
      { name: "Lina", flags: ["nuts"], note: "Sesame too", infant: true, consentAt: NOW },
    );
  });

  it("ignores the lap-infant flag on adult Seats", () => {
    const r = run([
      ["r.men", "accept"],
      ["c.m1", "1"],
      ["i.m1", "1"],
    ]);
    assert.ok(r.ok);
    assert.equal(r.plan.seats.find((s) => s.seatId === "m1")!.infant, false);
  });

  it("ignores Invitations past their Headcount Lock", () => {
    const invs = [inv("men", { headcount_lock_at: NOW }), inv("women", { locked_at: 900 })];
    const r = run(
      [
        ["r.men", "decline"],
        ["r.women", "decline"],
      ],
      invs,
    );
    assert.deepEqual(r, { ok: true, plan: { seats: [], invitations: [] } });
  });

  it("ignores Seats that belong to someone else's Invitation", () => {
    const r = run([
      ["r.men", "accept"],
      ["c.m1", "1"],
      ["c.someone-elses-seat", "1"],
    ]);
    assert.ok(r.ok);
    assert.ok(r.plan.seats.every((s) => ["m1", "m2"].includes(s.seatId)));
  });

  it("rejects over-long text", () => {
    const r = run([
      ["r.men", "accept"],
      ["c.m1", "1"],
      ["n.m1", "x".repeat(101)],
    ]);
    assert.deepEqual(r, { ok: false, errors: { "n.m1": "errTooLong" } });
  });
});

describe("plan for hosts", () => {
  it("lets a host reply after the Headcount Lock", () => {
    const invs = [inv("men", { locked_at: 900 })];
    const ss = seats.slice(0, 2);
    const r = plan(
      formStateFromSubmission(form([["r.men", "decline"]]), invs, ss),
      invs,
      ss,
      NOW,
      { host: true },
    );
    assert.ok(r.ok);
    assert.equal(r.plan.invitations[0].status, "declined");
  });
});

describe("guest-count dropdowns", () => {
  it("confirms the first N adult and child Seats from the chosen counts", () => {
    const r = run([
      ["r.women", "accept"],
      ["na.women", "1"],
      ["nc.women", "2"],
      ["n.w2", "Lina"],
      ["n.w4", "ignored: not coming"],
    ]);
    assert.ok(r.ok);
    const status = Object.fromEntries(r.plan.seats.map((u) => [u.seatId, [u.status, u.name]]));
    assert.deepEqual(status, {
      w1: ["confirmed", null],
      w2: ["confirmed", "Lina"],
      w3: ["confirmed", null],
      w4: ["released", null],
    });
  });

  it("fills already-confirmed Seats first, so a changed count keeps their names", () => {
    const ss = [seat("m1", "men", "adult"), seat("m2", "men", "adult", { status: "confirmed", attendee_name: "Huda" })];
    const r = plan(formStateFromSubmission(form([["r.men", "accept"], ["na.men", "1"]]), [inv("men")], ss), [inv("men")], ss, NOW);
    assert.ok(r.ok);
    assert.deepEqual(
      r.plan.seats.map((u) => [u.seatId, u.status]),
      [["m2", "confirmed"], ["m1", "released"]],
    );
  });

  it("caps a count above the allotment and rejects zero people when accepting", () => {
    const over = run([["r.men", "accept"], ["na.men", "9"]]);
    assert.ok(over.ok);
    assert.equal(over.plan.seats.filter((u) => u.status === "confirmed").length, 2);
    const none = run([["r.women", "accept"], ["na.women", "0"], ["nc.women", "0"]]);
    assert.ok(!none.ok);
    assert.equal(none.errors["r.women"], "errPickOne");
  });

  it("ignores counts that aren't small whole numbers", () => {
    const r = run([["r.men", "accept"], ["na.men", "-1"]]);
    assert.ok(!r.ok);
  });
});
