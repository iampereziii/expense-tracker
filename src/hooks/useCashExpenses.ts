"use client";

import { useMemo } from "react";
import { useQueryData } from "./useQueryData";
import { addMonths } from "@/lib/report";
import { cashExpensesBetweenQuery } from "@/services/expenses";
import type { Expense } from "@/types";

/**
 * One month's cash expenses plus the client-computed total (Rule 7: derived,
 * never stored). `monthStart` is local midnight on the 1st. Idle until `enabled`,
 * since rules reject reads before sign-in.
 */
export function useCashExpenses(
  enabled: boolean,
  monthStart: Date,
): { expenses: Expense[]; total: number; loading: boolean } {
  const fromMs = monthStart.getTime();
  const toMs = addMonths(monthStart, 1).getTime();
  const { data, loading } = useQueryData<Expense>(
    () => (enabled ? cashExpensesBetweenQuery(new Date(fromMs), new Date(toMs)) : null),
    [enabled, fromMs, toMs],
  );
  const total = useMemo(() => data.reduce((sum, e) => sum + (e.amount || 0), 0), [data]);
  return { expenses: data, total, loading };
}
