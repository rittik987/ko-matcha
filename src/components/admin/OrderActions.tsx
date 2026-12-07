"use client";

import { useState, useTransition } from "react";
import { ACTION_META, type OrderAction } from "@/lib/orders";
import { updateOrderStatus } from "@/server/admin-actions";

export function OrderActions({ orderId, actions }: { orderId: string; actions: OrderAction[] }) {
  const [pending, start] = useTransition();
  const [running, setRunning] = useState<OrderAction | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const run = (action: OrderAction) => {
    const meta = ACTION_META[action];
    if (meta.confirm && !window.confirm(meta.confirm)) return;
    setNotice(null);
    setRunning(action);
    start(async () => {
      const res = await updateOrderStatus({ orderId, action });
      setRunning(null);
      setNotice(res.ok ? { ok: true, text: res.message ?? "Updated." } : { ok: false, text: res.error });
    });
  };

  return (
    <div className="space-y-3">
      {actions.length === 0 && <p className="text-xs text-stone">No further actions — this order is closed.</p>}
      <div className="flex flex-wrap gap-3">
        {actions.map((a) => {
          const meta = ACTION_META[a];
          return (
            <button
              key={a}
              onClick={() => run(a)}
              disabled={pending}
              className={`px-5 py-3 text-[11px] uppercase tracking-[0.25em] transition-colors disabled:opacity-50 ${
                meta.danger ? "border border-persimmon/50 text-persimmon hover:bg-persimmon hover:text-rice" : "bg-ink text-rice hover:bg-matcha"
              }`}
            >
              {running === a ? "Working…" : meta.label}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className={`min-h-4 text-xs ${notice?.ok === false ? "text-persimmon" : "text-matcha"}`}>
        {notice?.text}
      </p>
    </div>
  );
}
