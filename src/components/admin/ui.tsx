import { STATUS_TONE, statusLabel, type OrderStatus } from "@/lib/orders";


export function StatusBadge({ status, method }: { status: OrderStatus; method?: "razorpay" | "cod" }) {
  return (
    <span className={`inline-block whitespace-nowrap border px-2.5 py-1 text-[10px] uppercase tracking-[0.18em] ${STATUS_TONE[status]}`}>
      {statusLabel(status, method)}
    </span>
  );
}

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

export const formatDate = (d: Date | string) => dateFmt.format(new Date(d));
export const formatDateTime = (d: Date | string) => dateTimeFmt.format(new Date(d));

export function Panel({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`border border-ink/10 bg-rice p-6 md:p-8 ${className}`}>
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="font-serif text-2xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Th({ children, className = "" }: { children?: React.ReactNode; className?: string }) {
  return <th className={`py-3 pr-4 text-[10px] font-normal uppercase tracking-[0.2em] text-stone ${className}`}>{children}</th>;
}
