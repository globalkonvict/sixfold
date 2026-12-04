"""Summarise daily orders into a CSV report."""
from __future__ import annotations

import csv
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path


@dataclass(frozen=True)
class DailyTotal:
    day: date
    orders: int
    revenue_cents: int = 0
    tags: list[str] = field(default_factory=list)

    @property
    def average(self) -> float:
        return self.revenue_cents / self.orders if self.orders else 0.0


def write_report(rows: list[DailyTotal], out: Path) -> int:
    """Write rows to `out` and return how many were written."""
    with out.open("w", newline="") as fh:
        writer = csv.writer(fh)
        writer.writerow(["day", "orders", "revenue", "average"])
        for row in sorted(rows, key=lambda r: r.day):
            writer.writerow([row.day.isoformat(), row.orders, f"{row.revenue_cents / 100:.2f}", round(row.average, 2)])
    return len(rows)


if __name__ == "__main__":
    print(write_report([DailyTotal(date.today(), 3, 12_450, ["web"])], Path("report.csv")))
