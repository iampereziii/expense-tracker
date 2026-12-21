import {
  collection,
  doc,
  query,
  orderBy,
  where,
  setDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  type CollectionReference,
  type Query,
} from "firebase/firestore";
import { getDb, HOUSEHOLD_ID } from "@/lib/firebase";
import { normalizeNote } from "@/lib/note";
import type { NewExpense } from "@/types";

/**
 * Cash expenses (ADR-0005): one flat household collection, no period. The app
 * logs cash spending only; bank and e-wallet spending stays in their own apps.
 */
function cashExpensesCol(): CollectionReference {
  return collection(getDb(), "households", HOUSEHOLD_ID, "cashExpenses");
}

/** Cash expenses dated from `from` up to, not including, `to`, newest first. Range and order on one field need no composite index. */
export function cashExpensesBetweenQuery(from: Date, to: Date): Query {
  return query(
    cashExpensesCol(),
    where("date", ">=", Timestamp.fromDate(from)),
    where("date", "<", Timestamp.fromDate(to)),
    orderBy("date", "desc"),
  );
}

/**
 * Log a cash expense (Rule 2). Deliberately NOT async: offline writes must not
 * block. A pre-generated ref + setDoc (instead of addDoc) hands the id back
 * synchronously, because undo needs it before the network ever answers.
 *
 * `date` is the device clock, not serverTimestamp(): the month view filters on
 * `date`, and a field that only gets its value when the write syncs gives an
 * offline log nothing to compare, so it could drop out of this month's total.
 */
export function addCashExpense(expense: NewExpense, onError?: (error: unknown) => void): string {
  const ref = doc(cashExpensesCol());
  void setDoc(ref, {
    amount: expense.amount,
    categoryId: expense.categoryId,
    date: Timestamp.fromDate(expense.date ?? new Date()),
    note: normalizeNote(expense.note),
    createdAt: serverTimestamp(),
  }).catch((error: unknown) => {
    onError?.(error);
  });
  return ref.id;
}

/** Undo or delete a cash expense. Nothing references an expense doc, so hard delete is safe. */
export function deleteCashExpense(expenseId: string, onError?: (error: unknown) => void): void {
  void deleteDoc(doc(cashExpensesCol(), expenseId)).catch((error: unknown) => {
    onError?.(error);
  });
}
