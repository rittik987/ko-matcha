"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { payWithRazorpay } from "@/components/checkout/razorpay-client";
import { INDIAN_STATES, MOBILE_RE, PINCODE_RE } from "@/lib/india";
import { formatPrice } from "@/lib/products";
import { commerce } from "@/lib/site";
import { getQuote, lookupPincode, placeOrder } from "@/server/checkout-actions";
import type { PaymentMethod, Quote } from "@/server/orders";

type Address = { fullName: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string };

const input =
  "mt-2 w-full border border-ink/15 bg-transparent px-3 py-3 text-sm outline-none transition-colors focus:border-ink aria-[invalid=true]:border-persimmon";
const labelCls = "text-[10px] uppercase tracking-[0.25em] text-stone";

export function CheckoutForm({
  initialQuote,
  initialMethod,
  razorpayEnabled,
  email,
  defaults,
}: {
  initialQuote: Quote;
  initialMethod: PaymentMethod;
  razorpayEnabled: boolean;
  email: string;
  defaults: Address;
}) {
  const router = useRouter();
  const cart = useCart();
  const [address, setAddress] = useState<Address>(defaults);
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);
  const [quote, setQuote] = useState(initialQuote);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>();
  const [saveAddress, setSaveAddress] = useState(true);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [pinStatus, setPinStatus] = useState<"idle" | "looking" | "found" | "unknown">("idle");
  const [stage, setStage] = useState<"idle" | "placing" | "paying" | "verifying">("idle");
  const [quoting, startQuote] = useTransition();

  const set = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setAddress((a) => ({ ...a, [k]: e.target.value }));
    if (error?.field === k) setError(null);
  };

  const refreshQuote = (next: { method?: PaymentMethod; coupon?: string | undefined }) => {
    startQuote(async () => {
      const q = await getQuote({ method: next.method ?? method, couponCode: "coupon" in next ? next.coupon : appliedCoupon });
      setQuote(q);
      if ("coupon" in next) setAppliedCoupon(next.coupon && !q.couponError ? q.couponCode ?? undefined : undefined);
    });
  };

  const onPincode = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const pin = e.target.value.replace(/\D/g, "").slice(0, 6);
    setAddress((a) => ({ ...a, pincode: pin }));
    if (!PINCODE_RE.test(pin)) return setPinStatus("idle");
    setPinStatus("looking");
    const found = await lookupPincode(pin);
    if (!found) return setPinStatus("unknown");
    setPinStatus("found");
    setAddress((a) => (a.pincode === pin ? { ...a, city: found.city, state: found.state ?? a.state } : a));
  };

  const fieldError = (k: keyof Address) => (error?.field === k ? error.message : null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    // quick checks only, server validates again
    if (!MOBILE_RE.test(address.phone.replace(/\D/g, "").slice(-10)))
      return setError({ field: "phone", message: "Enter a 10-digit Indian mobile number" });
    if (!PINCODE_RE.test(address.pincode)) return setError({ field: "pincode", message: "Enter a valid 6-digit PIN code" });

    setStage("placing");
    const res = await placeOrder({ address, method, couponCode: appliedCoupon, saveAddress }).catch(() => null);
    if (!res) {
      setStage("idle");
      return setError({ message: "Something went wrong. Please try again." });
    }
    if (!res.ok) {
      setStage("idle");
      if (res.quote) setQuote(res.quote);
      return setError({ message: res.error, field: res.field });
    }

    if (!res.razorpay) {
      cart.reload();
      router.push(`/account/orders/${res.orderId}?placed=1`);
      return;
    }

    setStage("paying");
    const outcome = await payWithRazorpay(res.orderId, res.razorpay).catch(() => "dismissed" as const);
    setStage("verifying");
    cart.reload();
    router.push(`/account/orders/${res.orderId}${outcome === "paid" || outcome === "processing" ? "?placed=1" : ""}`);
  }

  const busy = stage !== "idle";
  const blocked = quote.problems.length > 0 || quote.lines.length === 0;
  const cta =
    stage === "placing"
      ? "Reserving your tins…"
      : stage === "paying"
        ? "Complete payment in the Razorpay window…"
        : stage === "verifying"
          ? "Verifying payment…"
          : method === "cod"
            ? `Place order · ${formatPrice(quote.total)}`
            : `Pay ${formatPrice(quote.total)}`;

  return (
    <form onSubmit={submit} noValidate className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <div className="space-y-12">
        <fieldset disabled={busy} className="space-y-5">
          <legend className="font-serif text-3xl">Delivery</legend>
          <p className="text-sm text-stone">Signed in as {email}. We deliver across India.</p>
          <label className="block">
            <span className={labelCls}>Full name</span>
            <input value={address.fullName} onChange={set("fullName")} autoComplete="name" required className={input} aria-invalid={!!fieldError("fullName")} />
            {fieldError("fullName") && <span className="mt-1 block text-xs text-persimmon">{fieldError("fullName")}</span>}
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className={labelCls}>Mobile</span>
              <span className="mt-2 flex border border-ink/15 focus-within:border-ink">
                <span className="grid place-items-center border-r border-ink/15 px-3 text-sm text-stone">+91</span>
                <input
                  value={address.phone}
                  onChange={set("phone")}
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={14}
                  placeholder="98450 12345"
                  required
                  aria-invalid={!!fieldError("phone")}
                  className="w-full bg-transparent px-3 py-3 text-sm outline-none"
                />
              </span>
              {fieldError("phone") && <span className="mt-1 block text-xs text-persimmon">{fieldError("phone")}</span>}
            </label>
            <label className="block">
              <span className={labelCls}>PIN code</span>
              <input
                value={address.pincode}
                onChange={onPincode}
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                placeholder="560038"
                required
                aria-invalid={!!fieldError("pincode")}
                aria-describedby="pin-status"
                className={input}
              />
              <span id="pin-status" aria-live="polite" className="mt-1 block min-h-4 text-xs text-stone">
                {fieldError("pincode") ? (
                  <span className="text-persimmon">{fieldError("pincode")}</span>
                ) : pinStatus === "looking" ? (
                  "Looking up India Post…"
                ) : pinStatus === "found" ? (
                  <span className="text-matcha">
                    ✓ {address.city}, {address.state}
                  </span>
                ) : pinStatus === "unknown" ? (
                  "We couldn't find that PIN — please fill city and state."
                ) : null}
              </span>
            </label>
          </div>
          <label className="block">
            <span className={labelCls}>Flat, house, street</span>
            <input value={address.line1} onChange={set("line1")} autoComplete="address-line1" required className={input} aria-invalid={!!fieldError("line1")} />
            {fieldError("line1") && <span className="mt-1 block text-xs text-persimmon">{fieldError("line1")}</span>}
          </label>
          <label className="block">
            <span className={labelCls}>Area, landmark (optional)</span>
            <input value={address.line2} onChange={set("line2")} autoComplete="address-line2" className={input} />
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className={labelCls}>City</span>
              <input value={address.city} onChange={set("city")} autoComplete="address-level2" required className={input} aria-invalid={!!fieldError("city")} />
              {fieldError("city") && <span className="mt-1 block text-xs text-persimmon">{fieldError("city")}</span>}
            </label>
            <label className="block">
              <span className={labelCls}>State</span>
              <select value={address.state} onChange={set("state")} autoComplete="address-level1" required className={input} aria-invalid={!!fieldError("state")}>
                <option value="">Choose…</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              {fieldError("state") && <span className="mt-1 block text-xs text-persimmon">{fieldError("state")}</span>}
            </label>
          </div>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="size-4 accent-[#2f3a1c]" />
            Save this address for next time
          </label>
        </fieldset>

        <fieldset disabled={busy} className="space-y-4">
          <legend className="font-serif text-3xl">Payment</legend>
          {(
            [
              {
                value: "razorpay",
                title: "UPI, card or netbanking",
                sub: razorpayEnabled ? "Razorpay · test mode — no real money moves" : "Unavailable — Razorpay keys not configured",
                disabled: !razorpayEnabled,
              },
              { value: "cod", title: "Cash on delivery", sub: `Pay the courier · +${formatPrice(commerce.codFee)} handling`, disabled: false },
            ] as const
          ).map((o) => (
            <label
              key={o.value}
              className={`flex cursor-pointer items-center gap-4 border px-5 py-4 transition-colors ${
                method === o.value ? "border-ink bg-rice-deep" : "border-ink/15 hover:border-ink/40"
              } ${o.disabled ? "cursor-not-allowed opacity-50" : ""}`}
            >
              <input
                type="radio"
                name="method"
                value={o.value}
                checked={method === o.value}
                disabled={o.disabled}
                onChange={() => {
                  setMethod(o.value);
                  refreshQuote({ method: o.value });
                }}
                className="size-4 accent-[#d9622b]"
              />
              <span>
                <span className="block text-sm">{o.title}</span>
                <span className="block text-xs text-stone">{o.sub}</span>
              </span>
            </label>
          ))}
          {method === "razorpay" && razorpayEnabled && (
            <div className="border border-dashed border-gold bg-gold/10 p-5 text-sm">
              <p className="text-[10px] uppercase tracking-[0.25em] text-stone">Test details — nothing is charged</p>
              <ul className="mt-3 space-y-1.5">
                <li>
                  UPI: <code className="bg-rice px-1.5">success@razorpay</code> (or <code className="bg-rice px-1.5">failure@razorpay</code> to see a
                  failed payment)
                </li>
                <li>
                  Card: <code className="bg-rice px-1.5">4100 2800 0000 1007</code> · any future expiry · any CVV · OTP any 4+ digits
                </li>
                <li>Netbanking: pick any bank, then choose “Success”.</li>
              </ul>
            </div>
          )}
        </fieldset>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="border border-ink/10 bg-rice-deep p-6 md:p-8">
          <h2 className="font-serif text-2xl">Your order</h2>
          <ul className="mt-6 divide-y divide-ink/10">
            {quote.lines.map((l) => (
              <li key={`${l.slug}-${l.plan}`} className="flex justify-between gap-4 py-3 text-sm">
                <span>
                  <span className="block font-serif text-lg">{l.name}</span>
                  <span className="block text-xs text-stone">
                    {l.plan === "subscription" ? "Every 4 weeks · −15%" : "One-time"} · {l.qty} × {formatPrice(l.unitPrice)}
                  </span>
                </span>
                <span className="tabular-nums">{formatPrice(l.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-ink/10 pt-4">
            {appliedCoupon ? (
              <div className="flex items-center justify-between text-sm">
                <span>
                  Coupon <code className="font-medium tracking-[0.1em]">{appliedCoupon}</code> applied
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setCouponInput("");
                    refreshQuote({ coupon: undefined });
                  }}
                  className="text-[10px] uppercase tracking-[0.2em] text-stone hover:text-persimmon"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex border border-ink/15 bg-rice focus-within:border-ink">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (couponInput) refreshQuote({ coupon: couponInput });
                    }
                  }}
                  placeholder="Coupon code — try WELCOME10"
                  aria-label="Coupon code"
                  maxLength={16}
                  className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm uppercase tracking-[0.1em] outline-none placeholder:normal-case placeholder:tracking-normal"
                />
                <button
                  type="button"
                  disabled={!couponInput || quoting || busy}
                  onClick={() => refreshQuote({ coupon: couponInput })}
                  className="px-4 text-[10px] uppercase tracking-[0.2em] text-ink disabled:text-stone"
                >
                  Apply
                </button>
              </div>
            )}
            {quote.couponError && <p className="mt-2 text-xs text-persimmon">{quote.couponError}</p>}
          </div>

          <dl className={`mt-4 space-y-2 text-sm transition-opacity ${quoting ? "opacity-50" : ""}`}>
            <div className="flex justify-between">
              <dt className="text-stone">Subtotal</dt>
              <dd className="tabular-nums">{formatPrice(quote.subtotal)}</dd>
            </div>
            {quote.discount > 0 && (
              <div className="flex justify-between text-matcha">
                <dt>Discount</dt>
                <dd className="tabular-nums">− {formatPrice(quote.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-stone">Shipping</dt>
              <dd className="tabular-nums">{quote.shipping ? formatPrice(quote.shipping) : "Free"}</dd>
            </div>
            {quote.codFee > 0 && (
              <div className="flex justify-between">
                <dt className="text-stone">Cash-on-delivery fee</dt>
                <dd className="tabular-nums">{formatPrice(quote.codFee)}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-ink/10 pt-3">
              <dt className="text-[10px] uppercase tracking-[0.25em] text-stone">Total</dt>
              <dd className="font-serif text-3xl tabular-nums">{formatPrice(quote.total)}</dd>
            </div>
            <p className="text-right text-xs text-stone">Includes {formatPrice(quote.gst)} GST (5%)</p>
          </dl>

          {quote.problems.map((p) => (
            <p key={p} className="mt-4 bg-persimmon/10 px-4 py-3 text-xs text-persimmon">
              {p}
            </p>
          ))}
          {error && !error.field && (
            <p role="alert" className="mt-4 bg-persimmon/10 px-4 py-3 text-xs text-persimmon">
              {error.message}
            </p>
          )}

          <button
            type="submit"
            disabled={busy || blocked || quoting}
            className="mt-6 w-full bg-persimmon py-4 text-[11px] uppercase tracking-[0.3em] text-rice transition-colors duration-500 hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
          >
            {cta}
          </button>
          <p className="mt-4 text-center text-[11px] text-stone">
            Portfolio demo — no real order is shipped and no real payment is taken. Stock is held for 15 minutes while you pay.
          </p>
        </div>
      </aside>
    </form>
  );
}
