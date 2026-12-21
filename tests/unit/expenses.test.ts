import { beforeAll, afterAll, describe, it, expect, vi } from "vitest";
import { deleteApp, initializeApp, type FirebaseApp } from "firebase/app";
import {
  disableNetwork,
  getDocsFromCache,
  initializeFirestore,
  memoryLocalCache,
  type Firestore,
} from "firebase/firestore";

/**
 * Runs the real query against Firestore's local cache with the network off, so
 * the month's edges are checked by Firestore itself, not by a mock of it.
 */
const h = vi.hoisted(() => ({ db: null as unknown }));
vi.mock("@/lib/firebase", () => ({ getDb: () => h.db, HOUSEHOLD_ID: "test-household" }));

import { addCashExpense, cashExpensesBetweenQuery } from "@/services/expenses";

describe("cashExpensesBetweenQuery", () => {
  let app: FirebaseApp;

  beforeAll(async () => {
    app = initializeApp({ projectId: "demo-test" }, "expenses-test");
    const db: Firestore = initializeFirestore(app, { localCache: memoryLocalCache() });
    await disableNetwork(db);
    h.db = db;
  });

  afterAll(() => deleteApp(app));

  it("returns only the month's expenses, first and last minute included, newest first", async () => {
    const add = (note: string, date: Date) =>
      addCashExpense({ amount: 10, categoryId: "food", note, date });
    add("oct last minute", new Date(2026, 9, 31, 23, 59));
    add("nov first moment", new Date(2026, 10, 1));
    add("nov last minute", new Date(2026, 10, 30, 23, 59));
    add("dec first moment", new Date(2026, 11, 1));

    const snap = await getDocsFromCache(
      cashExpensesBetweenQuery(new Date(2026, 10, 1), new Date(2026, 11, 1)),
    );
    expect(snap.docs.map((d) => d.get("note"))).toEqual(["nov last minute", "nov first moment"]);
  });
});
