import assert from "node:assert/strict";
import { test } from "node:test";
import { readCatalog } from "../lib/projects/catalog.ts";

// Keep positions tied across page boundaries and restart UUID order at each position.
function projects(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String((index + 701) % 1204).padStart(12, "0")}`,
    position: index < 503 ? 0 : 1,
  }));
}

for (const count of [0, 100, 1001]) {
  test(`catalog returns all ${count} projects in position and UUID order`, async () => {
    const rows = projects(count);
    let calls = 0;
    const result = await readCatalog(async (after, limit) => {
      assert.ok(++calls <= Math.floor(count / limit) + 1, "cursor must advance");
      assert.ok(limit <= 100, "cover IDs fit in a single request");
      const remaining = after
        ? rows.filter(
            (row) =>
              row.position > after.position ||
              (row.position === after.position && row.id > after.id),
          )
        : rows;
      return remaining.slice(0, limit);
    });
    assert.deepEqual(result, rows);
  });
}

test("a later page failure does not return a partial project catalog", async () => {
  const failure = new Error("Page unavailable");
  await assert.rejects(
    readCatalog(async (after, limit) => {
      if (after) throw failure;
      return projects(limit);
    }),
    failure,
  );
});
