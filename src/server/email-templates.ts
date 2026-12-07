import "server-only";

// Minimal, email-client-safe templates (inline styles, tables). Rendered as HTML strings.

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
