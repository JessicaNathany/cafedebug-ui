import assert from "node:assert/strict";
import test from "node:test";
import { guestListPagination } from "../src/features/guests/services/guest-list-pagination.ts";

test("retiring the seventh active guest sends the empty second page back to page one", () => {
  assert.deepEqual(guestListPagination(2, 2, 1), { page: 2, from: 7, to: 7 });
  assert.deepEqual(guestListPagination(2, 1, 0), { page: 1, from: 0, to: 0 });
  assert.deepEqual(guestListPagination(1, 1, 6), { page: 1, from: 1, to: 6 });
});

test("empty results stay on page one and a shrinking list selects its last valid page", () => {
  assert.deepEqual(guestListPagination(1, 0, 0), { page: 1, from: 0, to: 0 });
  assert.deepEqual(guestListPagination(5, 3, 0), { page: 3, from: 0, to: 0 });
  assert.deepEqual(guestListPagination(3, 3, 4), { page: 3, from: 13, to: 16 });
});
