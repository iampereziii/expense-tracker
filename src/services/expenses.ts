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

function expensesCol(periodId: string): CollectionReference {
  return collection(getDb(), "households", HOUSEHOLD_ID, "periods", periodId, "expenses");
}

/** Expenses for a period, newest first. */
export function expensesQuery(periodId: string): Query {
  return query(expensesCol(periodId), orderBy("date", "desc"));
}

/**
 * Log an expense against the active period (Rule 2).
 *
 * Deliberately NOT async (see original rationale — offline writes must not
 * block). Uses a pre-generated ref + setDoc instead of addDoc so the caller
 * gets the id back synchronously; the undo path needs it before the network
 * ever answers.
 */
export function addExpense(
  periodId: string,
  expense: NewExpense,
  onError?: (error: unknown) => void,
): string {
  const ref = doc(expensesCol(periodId));
  void setDoc(ref, {
    amount: expense.amount,
    categoryId: expense.categoryId,
    date: expense.date ? Timestamp.fromDate(expense.date) : serverTimestamp(),
    note: normalizeNote(expense.note),
    createdAt: serverTimestamp(),
  }).catch((error: unknown) => {
    onError?.(error);
  });
  return ref.id;
}

/**
 * Undo a just-logged expense. Hard delete is safe here — nothing references an
 * expense doc (the archive requirement covers categories/accounts/pots, which
 * ARE referenced). Same fire-and-forget contract as addExpense.
 */
export function deleteExpense(
  periodId: string,
  expenseId: string,
  onError?: (error: unknown) => void,
): void {
  void deleteDoc(doc(expensesCol(periodId), expenseId)).catch((error: unknown) => {
    onError?.(error);
  });
}

/**
 * Cash expenses (ADR-0005): one flat household collection, no period. The app
 * logs cash spending only; bank and e-wallet spending stays in their own apps.
 */
function cashExpensesCol(): CollectionReference {
  return collection(getDb(), "households", HOUSEHOLD_ID, "cashExpenses");
}

/** Cash expenses dated on or after `from`, newest first. Range and order on one field need no composite index. */
export function cashExpensesSinceQuery(from: Date): Query {
  return query(
    cashExpensesCol(),
    where("date", ">=", Timestamp.fromDate(from)),
    orderBy("date", "desc"),
  );
}

/**
 * Log a cash expense. Same synchronous contract as addExpense: pre-generated
 * ref, setDoc never awaited, id returned for undo.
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
