"use client";

import { useMemo } from "react";
import { useQueryData } from "./useQueryData";
import { cashExpensesSinceQuery } from "@/services/expenses";
import type { Expense } from "@/types";

/**
 * Cash expenses since `from` plus the client-computed total (Rule 7: derived,
 * never stored). Idle until `enabled`, since rules reject reads before sign-in.
 */
export function useCashExpenses(
  enabled: boolean,
  from: Date,
): { expenses: Expense[]; total: number; loading: boolean } {
  const fromMs = from.getTime();
  const { data, loading } = useQueryData<Expense>(
    () => (enabled ? cashExpensesSinceQuery(new Date(fromMs)) : null),
    [enabled, fromMs],
  );
  const total = useMemo(() => data.reduce((sum, e) => sum + (e.amount || 0), 0), [data]);
  return { expenses: data, total, loading };
}
