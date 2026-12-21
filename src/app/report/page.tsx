"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import { useAllCategories } from "@/hooks/useAllCategories";
import { useCashExpenses } from "@/hooks/useCashExpenses";
import { deleteCashExpense } from "@/services/expenses";
import { Card } from "@/components/ui/Card";
import { SyncIndicator } from "@/components/SyncIndicator";
import { CategoryBreakdown } from "@/components/report/CategoryBreakdown";
import { ExpenseList } from "@/components/report/ExpenseList";
import { formatPHP } from "@/lib/money";
import {
  groupByDay,
  spendByCategory,
  startOfMonth,
  sumRows,
  toReportRow,
  type ReportRow,
} from "@/lib/report";
import type { Category } from "@/types";

/**
 * Spending view (cash-only brief, ADR-0005). One page: this month's cash spent →
 * spend by category (CSS bars, no chart library) → every cash expense grouped by
 * day, deletable. Tapping a category filters the list. Reads come from the
 * Firestore cache, so it works offline like the rest of the app.
 */
export default function ReportPage() {
  const { user, ready, configured } = useAuth();
  const enabled = ready && configured && !!user;

  const { categories } = useAllCategories(enabled);

  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const monthStart = startOfMonth(new Date());
  const { expenses, loading: expensesLoading } = useCashExpenses(enabled, monthStart);

  const categoriesById = useMemo(
    () => new Map<string, Category>(categories.map((c) => [c.id, c])),
    [categories],
  );
  const rows = useMemo(() => expenses.map((e) => toReportRow(e)), [expenses]);
  const spent = sumRows(rows);
  const spend = useMemo(() => spendByCategory(rows), [rows]);
  const groups = useMemo(
    () => groupByDay(categoryFilter ? rows.filter((r) => r.categoryId === categoryFilter) : rows),
    [rows, categoryFilter],
  );

  function handleDelete(row: ReportRow) {
    const name = categoriesById.get(row.categoryId)?.name ?? "expense";
    const note = row.note ? ` (${row.note})` : "";
    if (!window.confirm(`Delete ${formatPHP(row.amount)} · ${name}${note}? This can't be undone.`)) {
      return;
    }
    setError(null);
    deleteCashExpense(row.id, () => setError("Couldn't delete that expense. Try again."));
  }

  const filteredName = categoryFilter ? categoriesById.get(categoryFilter)?.name : null;

  return (
    <section className="pt-6 pb-24">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">Expenses</h1>
        <SyncIndicator />
      </div>

      <Card tone="sunken" className="mt-3">
        <p className="text-xs uppercase tracking-wide text-ink-muted">
          Cash spent · {monthStart.toLocaleDateString(undefined, { month: "long" })}
        </p>
        <p className="text-3xl font-bold tabular-nums">{formatPHP(spent)}</p>
        <p className="mt-1 text-xs text-ink-muted">
          {rows.length} {rows.length === 1 ? "expense" : "expenses"}
        </p>
      </Card>

      {spend.length > 0 ? (
        <Card className="mt-3">
          <CategoryBreakdown
            spend={spend}
            categoriesById={categoriesById}
            selectedId={categoryFilter}
            onSelect={setCategoryFilter}
          />
        </Card>
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 rounded-xl bg-danger-bg px-3 py-2 text-sm text-danger-fg">
          {error}
        </p>
      ) : null}

      <div className="mt-5 flex items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold">
          {filteredName ? `${filteredName} expenses` : "All expenses"}
        </h2>
        {categoryFilter ? (
          <button
            type="button"
            onClick={() => setCategoryFilter(null)}
            className="rounded-full px-3 py-1 text-sm font-medium text-brand active:bg-surface-sunken"
          >
            Show all
          </button>
        ) : null}
      </div>

      <div className="mt-2">
        {!expensesLoading && rows.length === 0 ? (
          <Card className="text-sm text-ink-muted">
            No cash spent this month yet.{" "}
            <Link href="/" className="font-medium text-brand">
              Log an expense
            </Link>
          </Card>
        ) : (
          <ExpenseList
            groups={groups}
            categoriesById={categoriesById}
            onDelete={handleDelete}
          />
        )}
      </div>
    </section>
  );
}
