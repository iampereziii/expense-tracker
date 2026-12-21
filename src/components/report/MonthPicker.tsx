"use client";

import { Button } from "@/components/ui/Button";

/** ‹ Nov 2026 › — steps the Expenses view one month at a time. */
export function MonthPicker({
  month,
  onPrevious,
  onNext,
  nextDisabled,
}: {
  month: Date;
  onPrevious: () => void;
  onNext: () => void;
  nextDisabled: boolean;
}) {
  return (
    <div className="mt-3 flex items-center justify-between gap-2">
      <Button variant="ghost" aria-label="Previous month" onClick={onPrevious}>
        ‹
      </Button>
      <p data-testid="picked-month" aria-live="polite" className="font-semibold">
        {month.toLocaleDateString(undefined, { month: "short", year: "numeric" })}
      </p>
      <Button variant="ghost" aria-label="Next month" onClick={onNext} disabled={nextDisabled}>
        ›
      </Button>
    </div>
  );
}
