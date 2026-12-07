
export type OrderStatus =
  | "pending_payment"
  | "payment_failed"
  | "paid"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Awaiting payment",
  payment_failed: "Payment failed",
  paid: "Paid",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

// COD isn't really "paid" until it's delivered
export function statusLabel(status: OrderStatus, method?: "razorpay" | "cod") {
  return method === "cod" && status === "paid" ? "Confirmed" : STATUS_LABEL[status];
}

export const STATUS_TONE: Record<OrderStatus, string> = {
  pending_payment: "border-gold/60 text-ink/80",
  payment_failed: "border-persimmon/60 text-persimmon",
  paid: "border-gold bg-gold/15 text-ink",
  packed: "border-gold bg-gold/15 text-ink",
  shipped: "border-matcha-soft bg-matcha-soft/15 text-matcha-deep",
  delivered: "border-matcha bg-matcha text-rice",
  cancelled: "border-ink/20 text-stone",
  refunded: "border-ink/20 text-stone",
};

export type OrderAction = "pack" | "ship" | "deliver" | "cancel" | "refund";

export const ACTION_META: Record<OrderAction, { label: string; to: OrderStatus; danger?: boolean; confirm?: string }> = {
  pack: { label: "Mark packed", to: "packed" },
  ship: { label: "Ship order", to: "shipped" },
  deliver: { label: "Mark delivered", to: "delivered" },
  cancel: { label: "Cancel order", to: "cancelled", danger: true, confirm: "Cancel this order and put the stock back?" },
  refund: { label: "Refund", to: "refunded", danger: true, confirm: "Refund the full amount to the customer?" },
};

// prepaid orders get refunded instead of cancelled, we already have the money
export function actionsFor(status: OrderStatus, method: "razorpay" | "cod"): OrderAction[] {
  const stop: OrderAction = method === "razorpay" ? "refund" : "cancel";
  switch (status) {
    case "paid":
      return ["pack", stop];
    case "packed":
      return ["ship", stop];
    case "shipped":
      return ["deliver"];
    case "delivered":
      return ["refund"];
    case "pending_payment":
    case "payment_failed":
      return ["cancel"];
    default:
      return [];
  }
}

export const ORDER_FILTERS = {
  all: { label: "All", statuses: null },
  to_ship: { label: "To ship", statuses: ["paid", "packed"] },
  shipped: { label: "In transit", statuses: ["shipped"] },
  delivered: { label: "Delivered", statuses: ["delivered"] },
  closed: { label: "Cancelled & refunded", statuses: ["cancelled", "refunded", "payment_failed", "pending_payment"] },
} as const satisfies Record<string, { label: string; statuses: OrderStatus[] | null }>;
export type OrderFilter = keyof typeof ORDER_FILTERS;

export const REVENUE_STATUSES: OrderStatus[] = ["paid", "packed", "shipped", "delivered"];
