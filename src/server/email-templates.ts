import "server-only";

// plain html strings with inline styles + tables, email clients are picky

const colors = { rice: "#f4efe6", ink: "#1a1a17", matcha: "#2f3a1c", persimmon: "#d9622b", stone: "#7d776b" };

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function layout({ preview, heading, body }: { preview: string; heading: string; body: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:${colors.rice};font-family:Georgia,'Times New Roman',serif;color:${colors.ink}">
<span style="display:none">${escape(preview)}</span>
<table width="100%" cellpadding="0" cellspacing="0" style="background:${colors.rice};padding:40px 16px"><tr><td align="center">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="font-size:40px;color:${colors.matcha};padding-bottom:32px">KŌ</td></tr>
<tr><td style="font-size:32px;line-height:1.15;color:${colors.matcha};padding-bottom:20px">${escape(heading)}</td></tr>
<tr><td style="font-family:Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:${colors.ink}">${body}</td></tr>
<tr><td style="font-family:Helvetica,Arial,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:${colors.stone};padding-top:40px;border-top:1px solid #e2dccf">
KŌ is a fictional brand · Portfolio demo — this email was never actually sent</td></tr>
</table></td></tr></table></body></html>`;
}

export function otpEmail(otp: string) {
  return {
    subject: `${otp} is your KŌ sign-in code`,
    html: layout({
      preview: `Your sign-in code is ${otp}`,
      heading: "Your sign-in code",
      body: `<p>Enter this code to sign in. It expires in 10 minutes.</p>
<p style="font-family:'Courier New',monospace;font-size:36px;letter-spacing:10px;color:${colors.persimmon};margin:28px 0">${escape(otp)}</p>
<p style="color:${colors.stone}">If you didn't ask for this, you can ignore it.</p>`,
    }),
  };
}

export function welcomeEmail(name: string) {
  return {
    subject: "Welcome to KŌ",
    html: layout({
      preview: "Your account is ready",
      heading: `Welcome, ${name}.`,
      body: `<p>Your account is ready. From here you can check out, follow orders on a live timeline and manage a subscription.</p>
<p>Try coupon <strong style="color:${colors.persimmon}">WELCOME10</strong> for 10% off your first order.</p>`,
    }),
  };
}

const UPDATE_COPY = {
  packed: { subject: "is packed", heading: "Packed with care.", text: "Your tins are sealed and boxed at our Bengaluru warehouse. We'll send tracking as soon as the courier collects them." },
  shipped: { subject: "is on its way", heading: "On its way.", text: "Your order has left our warehouse." },
  delivered: { subject: "was delivered", heading: "Delivered.", text: "Your matcha has arrived. Sift, whisk at 70 °C, and take your time." },
  cancelled: { subject: "was cancelled", heading: "Order cancelled.", text: "Your order was cancelled and nothing will be charged." },
  refunded: { subject: "was refunded", heading: "Refund issued.", text: "Your refund is on its way and usually reaches your account in 5–7 working days." },
} as const;

export function orderUpdateEmail(input: {
  name: string;
  number: string;
  status: keyof typeof UPDATE_COPY;
  detail?: string;
}) {
  const copy = UPDATE_COPY[input.status];
  return {
    subject: `Order ${input.number} ${copy.subject}`,
    html: layout({
      preview: `Order ${input.number} ${copy.subject}`,
      heading: copy.heading,
      body: `<p>Hi ${escape(input.name.split(" ")[0] || "there")},</p>
<p>${copy.text}</p>
${input.detail ? `<p style="background:#ece5d8;padding:14px 16px">${escape(input.detail)}</p>` : ""}
<p style="color:${colors.stone}">Order ${escape(input.number)}</p>`,
    }),
  };
}

export function orderConfirmationEmail(input: {
  name: string;
  number: string;
  items: { name: string; plan: "once" | "subscription"; qty: number; lineTotal: number }[];
  subtotal: number;
  discount: number;
  shipping: number;
  codFee: number;
  total: number;
  gst: number;
  paymentMethod: "razorpay" | "cod";
  url: string;
}) {
  const money = (p: number) => `₹${(p / 100).toLocaleString("en-IN", { minimumFractionDigits: p % 100 ? 2 : 0 })}`;
  const row = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:6px 0;color:${strong ? colors.ink : colors.stone}">${escape(label)}</td><td align="right" style="padding:6px 0;${strong ? "font-size:20px;font-family:Georgia,serif" : ""}">${escape(value)}</td></tr>`;
  const items = input.items
    .map((i) =>
      row(`${i.name} × ${i.qty}${i.plan === "subscription" ? " · every 4 weeks" : ""}`, money(i.lineTotal)),
    )
    .join("");
  return {
    subject: `Order ${input.number} confirmed`,
    html: layout({
      preview: `We've got your order ${input.number}.`,
      heading: "Thank you. It's on our list.",
      body: `<p>Hi ${escape(input.name.split(" ")[0] || "there")}, we've received order <strong>${escape(input.number)}</strong>${
        input.paymentMethod === "cod" ? " — please keep the amount ready for cash on delivery" : " and your payment"
      }. We'll email you again when it ships.</p>
<table width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;border-top:1px solid #e2dccf;border-bottom:1px solid #e2dccf">
${items}
${row("Subtotal", money(input.subtotal))}
${input.discount ? row("Discount", `− ${money(input.discount)}`) : ""}
${row("Shipping", input.shipping ? money(input.shipping) : "Free")}
${input.codFee ? row("Cash-on-delivery fee", money(input.codFee)) : ""}
${row("Total", money(input.total), true)}
</table>
<p style="color:${colors.stone};font-size:13px">Includes ${money(input.gst)} GST (5%).</p>
<p><a href="${escape(input.url)}" style="color:${colors.persimmon}">Follow your order →</a></p>`,
    }),
  };
}
