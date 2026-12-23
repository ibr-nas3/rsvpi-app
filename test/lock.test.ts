import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runHeadcountLocks } from "../src/lock.ts";
import { addGuest, seedWedding, testDb } from "./d1.ts";

const seats = (db: ReturnType<typeof testDb>, inv: string) =>
  db.rows<{ status: string; released_reason: string | null }>("SELECT status, released_reason FROM seat WHERE invitation_id = ? ORDER BY id", inv);

describe("runHeadcountLocks", () => {
  it("does nothing before the lock", async () => {
    const db = testDb();
    seedWedding(db);
    const g = addGuest(db, "men", [["adult", "unanswered"]]);
    assert.deepEqual(await runHeadcountLocks(db, 999), { released: 0, locked: 0 });
    assert.equal(seats(db, g.invitation)[0].status, "unanswered");
  });

  it("Releases unanswered Seats at the lock, keeps Confirmed ones, and locks each due Event once", async () => {
    const db = testDb();
    seedWedding(db);
    const g = addGuest(db, "men", [["adult", "confirmed"], ["adult", "unanswered"], ["child", "unanswered"]]);
    const later = addGuest(db, "nikah", [["adult", "unanswered"]]);
    assert.deepEqual(await runHeadcountLocks(db, 1000), { released: 2, locked: 2 });
    assert.deepEqual(seats(db, g.invitation), [
      { status: "confirmed", released_reason: null },
      { status: "released", released_reason: "headcount_lock" },
      { status: "released", released_reason: "headcount_lock" },
    ]);
    assert.equal(seats(db, later.invitation)[0].status, "unanswered");
    assert.deepEqual(await runHeadcountLocks(db, 1001), { released: 0, locked: 0 });
    assert.equal(db.rows<{ locked_at: number }>("SELECT locked_at FROM event WHERE id = 'men'")[0].locked_at, 1000);
  });

  it("gives a Reserve List Invitation its own deadline after the lock", async () => {
    const db = testDb();
    seedWedding(db);
    await runHeadcountLocks(db, 1000);
    const r = addGuest(db, "men", [["adult", "unanswered"]]);
    db.raw.prepare("UPDATE invitation SET reply_by = 3000 WHERE id = ?").run(r.invitation);
    await runHeadcountLocks(db, 2000);
    assert.equal(seats(db, r.invitation)[0].status, "unanswered");
    assert.deepEqual(await runHeadcountLocks(db, 3000), { released: 1, locked: 0 });
  });
});
