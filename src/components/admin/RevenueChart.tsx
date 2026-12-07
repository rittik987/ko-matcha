"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/products";

type Point = { month: string; revenue: number; orders: number };

const BAR = "#5b7a26"; // darker than the brand green, that one looked washed out as bars
const monthFmt = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: "UTC" });
const longMonthFmt = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const toDate = (m: string) => new Date(`${m}-01T00:00:00Z`);

// ₹1.2L / ₹45k for the axis
function compactINR(paise: number) {
  const r = paise / 100;
  if (r >= 100_000) return `₹${(r / 100_000).toFixed(r % 100_000 === 0 ? 0 : 1)}L`;
  if (r >= 1_000) return `₹${Math.round(r / 1_000)}k`;
  return `₹${r}`;
}

function niceTicks(max: number, count = 4) {
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

export function RevenueChart({ data }: { data: Point[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [view, setView] = useState<"chart" | "table">("chart");
  const ticks = niceTicks(Math.max(...data.map((d) => d.revenue), 1));
  const top = ticks.at(-1)!;
  const lastIndex = data.length - 1;

  return (
    <div>
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl">Monthly revenue</h2>
          <p className="mt-1 text-xs text-stone">Paid orders, GST included · India time</p>
        </div>
        <div role="tablist" aria-label="Chart view" className="flex border border-ink/15 text-[10px] uppercase tracking-[0.2em]">
          {(["chart", "table"] as const).map((v) => (
            <button
              key={v}
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 ${view === v ? "bg-ink text-rice" : "text-stone hover:text-ink"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {view === "chart" ? (
        <div className="relative pl-12">
          <div className="relative h-64">
            {/* grid + y labels */}
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-ink/10" style={{ bottom: `${(t / top) * 100}%` }}>
                <span className="absolute -left-12 -translate-y-1/2 text-[10px] tabular-nums text-stone">{compactINR(t)}</span>
              </div>
            ))}
            <div className="absolute inset-0 flex items-end gap-[2px]">
              {data.map((d, i) => {
                const label = `${longMonthFmt.format(toDate(d.month))}${i === lastIndex ? " (so far)" : ""}`;
                return (
                  <button
                    key={d.month}
                    type="button"
                    aria-label={`${label}: ${formatPrice(d.revenue)} from ${d.orders} orders`}
                    onMouseEnter={() => setActive(i)}
                    onMouseLeave={() => setActive(null)}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive(null)}
                    className="group relative flex h-full flex-1 items-end justify-center outline-none"
                  >
                    <span
                      className="block w-3/5 max-w-14 rounded-t-[4px] transition-opacity"
                      style={{
                        height: `${(d.revenue / top) * 100}%`,
                        background: BAR,
                        opacity: active === null || active === i ? 1 : 0.45,
                      }}
                    />
                    {active === i && (
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute z-10 w-max -translate-y-3 border border-ink/10 bg-rice px-3 py-2 text-left shadow-lg"
                        // clamp it, otherwise tall bars push the tooltip off the top
                        style={{ bottom: `${Math.min((d.revenue / top) * 100, 62)}%` }}
                      >
                        <span className="block text-[10px] uppercase tracking-[0.2em] text-stone">{label}</span>
                        <span className="mt-1 block font-serif text-xl tabular-nums text-ink">{formatPrice(d.revenue)}</span>
                        <span className="block text-xs text-stone">{d.orders} orders</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-3 flex gap-[2px]">
            {data.map((d, i) => (
              <span key={d.month} className="flex-1 text-center text-[10px] uppercase tracking-[0.15em] text-stone">
                {monthFmt.format(toDate(d.month))}
                {i === lastIndex && "*"}
              </span>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-stone">* month to date</p>
        </div>
      ) : (
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 text-[10px] uppercase tracking-[0.2em] text-stone">
            <tr>
              <th className="py-2 font-normal">Month</th>
              <th className="py-2 text-right font-normal">Orders</th>
              <th className="py-2 text-right font-normal">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10 tabular-nums">
            {data.map((d, i) => (
              <tr key={d.month}>
                <td className="py-2">
                  {longMonthFmt.format(toDate(d.month))}
                  {i === lastIndex && <span className="text-stone"> (so far)</span>}
                </td>
                <td className="py-2 text-right">{d.orders}</td>
                <td className="py-2 text-right">{formatPrice(d.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
