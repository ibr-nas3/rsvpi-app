import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { runHeadcountLocks } from "../src/lock.ts";
import { purgeDate, purgeDue, purgeMedia } from "../src/purge.ts";
import { addGuest, seedWedding, testDb } from "./d1.ts";

const DAY = 86400;

describe("purgeDate", () => {
  it("is 30 days after the last Event ends", () => {
    assert.equal(purgeDate([{ starts_at: 100 }, { starts_at: 50, ends_at: 200 }]), 200 + 30 * DAY);
    assert.equal(purgeDate([]), null);
  });
});

describe("purgeDue", () => {
  it("waits until 30 days after the last Event", async () => {
    const db = testDb();
    seedWedding(db);
    addGuest(db, "men", [["adult", "confirmed"]]);
    assert.deepEqual(await purgeDue(db, 9000 + 30 * DAY - 1), []);
    assert.equal(db.rows<{ n: number }>("SELECT count(*) n FROM contact")[0].n, 1);
  });

  it("deletes every guest's data, keeps Events and anonymous counts, and closes the Wedding", async () => {
    const db = testDb();
    seedWedding(db);
    const g = addGuest(db, "men", [["adult", "confirmed"], ["adult", "unanswered"], ["child", "unanswered"]]);
    db.raw.prepare("UPDATE seat SET attendee_name = 'Sami' WHERE invitation_id = ? AND status = 'confirmed'").run(g.invitation);
    db.raw.prepare("INSERT INTO reserve_entry (id, wedding_id, contact_id, event_id) VALUES ('r', 'w', ?, 'women')").run(g.contact);
    db.raw.prepare("INSERT INTO checkin (id, invitation_id, admitted) VALUES ('k', ?, 1)").run(g.invitation);
    db.exec(`UPDATE wedding SET design = '{"palette":"sage","image":{"key":"w/w/x.png","type":"image/png"}}'`);
    await runHeadcountLocks(db, 1000);

    assert.deepEqual(await purgeDue(db, 9000 + 30 * DAY), ["w"]);
    for (const t of ["contact", "invitation", "seat", "reserve_entry", "checkin"]) {
      assert.equal(db.rows<{ n: number }>(`SELECT count(*) n FROM ${t}`)[0].n, 0, t);
    }
    assert.equal(db.rows<{ n: number }>("SELECT count(*) n FROM event")[0].n, 3);
    assert.deepEqual(
      db.rows("SELECT invitations, seats_allocated, seats_confirmed, admitted, seats_offered, seats_released_at_lock FROM event_stats WHERE event_id = 'men'"),
      [{ invitations: 1, seats_allocated: 1, seats_confirmed: 1, admitted: 1, seats_offered: 3, seats_released_at_lock: 2 }],
    );
    const w = db.rows<{ purged_at: number; design: string }>("SELECT purged_at, design FROM wedding")[0];
    assert.equal(w.purged_at, 9000 + 30 * DAY);
    assert.deepEqual(JSON.parse(w.design), { palette: "sage" });
    assert.deepEqual(await purgeDue(db, 9000 + 31 * DAY), []);
  });
});

describe("purgeMedia", () => {
  it("deletes every object under the Wedding's prefix, page by page", async () => {
    const store = new Set(["w/w/a.png", "w/w/b.jpg", "w/other/c.png"]);
    const bucket = {
      async list(o: { prefix: string; cursor?: string }) {
        // One key per page; the cursor is the last key returned, as R2's cursor marks a position by key.
        const keys = [...store].filter((k) => k.startsWith(o.prefix) && (!o.cursor || k > o.cursor)).sort();
        return { objects: keys.slice(0, 1).map((key) => ({ key })), truncated: keys.length > 1, cursor: keys[0] };
      },
      async delete(keys: string[]) {
        for (const k of keys) store.delete(k);
      },
    };
    assert.equal(await purgeMedia(bucket, "w"), 2);
    assert.deepEqual([...store], ["w/other/c.png"]);
  });
});
