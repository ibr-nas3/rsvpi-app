import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addReserve, freeSeats, inviteFromReserve, replyByFor, reserveEntries, reservePrompt } from "../src/reserve.ts";
import { addGuest, seedWedding, testDb } from "./d1.ts";

const entry = (contactId: string, eventId = "men") => ({ contactId, eventId, adults: 2, children: 1, priority: 0, note: null });

describe("Reserve List", () => {
  it("refuses a Contact already invited to the Event, or from another Wedding", async () => {
    const db = testDb();
    seedWedding(db);
    const g = addGuest(db, "men", [["adult", "unanswered"]]);
    assert.equal(await addReserve(db, "w", entry(g.contact)), false);
    assert.equal(await addReserve(db, "other", entry(g.contact, "women")), false);
    assert.equal(await addReserve(db, "w", entry(g.contact, "women")), true);
    assert.equal((await reserveEntries(db, "w")).length, 1);
  });

  it("invites in one step: Invitation with the planned Seats and its own deadline, entry removed", async () => {
    const db = testDb();
    seedWedding(db);
    const g = addGuest(db, "women", [["adult", "unanswered"]]);
    await addReserve(db, "w", entry(g.contact));
    const [e] = await reserveEntries(db, "w");
    assert.equal(await inviteFromReserve(db, "w", e.id, 4000), g.contact);
    const inv = db.rows<{ id: string; reply_by: number }>("SELECT id, reply_by FROM invitation WHERE contact_id = ? AND event_id = 'men'", g.contact)[0];
    assert.equal(inv.reply_by, 4000);
    assert.deepEqual(db.rows("SELECT kind, status FROM seat WHERE invitation_id = ? ORDER BY kind", inv.id), [
      { kind: "adult", status: "unanswered" },
      { kind: "adult", status: "unanswered" },
      { kind: "child", status: "unanswered" },
    ]);
    assert.equal((await reserveEntries(db, "w")).length, 0);
    assert.equal(await inviteFromReserve(db, "w", e.id, 4000), null);
  });

  it("doesn't invite twice if the Contact was invited meanwhile", async () => {
    const db = testDb();
    seedWedding(db);
    const g = addGuest(db, "women", [["adult", "unanswered"]]);
    await addReserve(db, "w", entry(g.contact));
    const [e] = await reserveEntries(db, "w");
    db.raw.prepare("INSERT INTO invitation (id, wedding_id, contact_id, event_id, checkin_code) VALUES ('x', 'w', ?, 'men', 'cx')").run(g.contact);
    assert.equal(await inviteFromReserve(db, "w", e.id, null), null);
    assert.equal(db.rows<{ n: number }>("SELECT count(*) n FROM seat WHERE invitation_id = 'x'")[0].n, 0);
  });
});

describe("replyByFor", () => {
  const ev = { headcount_lock_at: 1000, locked_at: null, starts_at: 100_000 };
  it("keeps the Event's lock while it's ahead", () => assert.deepEqual(replyByFor(ev, 500, 3), { replyBy: null }));
  it("gives days from now after the lock, ending an hour before the Event", () => {
    assert.deepEqual(replyByFor({ ...ev, locked_at: 1000 }, 2000, 3), { replyBy: 100_000 - 3600 });
    assert.deepEqual(replyByFor({ ...ev, starts_at: 1_000_000 }, 2000, 2), { replyBy: 2000 + 2 * 86400 });
  });
  it("refuses once the Event is about to start", () => assert.equal(replyByFor(ev, 100_000 - 60, 3), null));
});

describe("reservePrompt", () => {
  it("prompts only with people waiting and Seats free (or released at the lock, without a capacity)", () => {
    assert.equal(freeSeats({ capacity: 10, allocated: 12 }), 0);
    assert.equal(reservePrompt({ capacity: 10, allocated: 8, released_at_lock: 0 }, 2), true);
    assert.equal(reservePrompt({ capacity: 10, allocated: 10, released_at_lock: 3 }, 2), false);
    assert.equal(reservePrompt({ capacity: null, allocated: 10, released_at_lock: 3 }, 2), true);
    assert.equal(reservePrompt({ capacity: 10, allocated: 2, released_at_lock: 0 }, 0), false);
  });
});
