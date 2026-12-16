import { escapeHtml, formatEtb } from '../mail/format';

export interface OrderLine {
  name: string;
  priceSantim: number;
}

export interface ConfirmationView {
  orderId: number;
  restaurantName: string;
  lines: OrderLine[];
  totalSantim: number;
  link: string;
}

// Lock-screen friendly: order number, restaurant and total.
export function confirmationSubject(v: ConfirmationView): string {
  return `Order #${v.orderId} confirmed: ${v.restaurantName}, ${formatEtb(v.totalSantim)}`;
}

// Carries the same facts as the HTML version: order, restaurant, items, total and the link.
export function confirmationText(v: ConfirmationView): string {
  const items = v.lines.map((l) => `- ${l.name}: ${formatEtb(l.priceSantim)}`);
  return [
    `Your order #${v.orderId} at ${v.restaurantName} is confirmed.`,
    '',
    'Items:',
    ...items,
    '',
    `Total: ${formatEtb(v.totalSantim)}`,
    '',
    `View your order: ${v.link}`,
    '',
    'Addis Eats',
  ].join('\n');
}

export function confirmationHtml(v: ConfirmationView): string {
  const rows = v.lines
    .map(
      (l) =>
        `<tr><td style="padding:6px 0">${escapeHtml(l.name)}</td>` +
        `<td style="padding:6px 0;text-align:right">${formatEtb(l.priceSantim)}</td></tr>`,
    )
    .join('');

  return `<!doctype html>
<html>
<body style="margin:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding:24px">
<table role="presentation" width="560" cellpadding="24" cellspacing="0" style="background:#ffffff;border-radius:8px;max-width:560px;width:100%">
<tr><td>
<h1 style="font-size:20px;margin:0 0 8px">Order #${v.orderId} confirmed</h1>
<p style="margin:0 0 16px">Your order at <strong>${escapeHtml(v.restaurantName)}</strong> is confirmed.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #dddddd;border-bottom:1px solid #dddddd">
${rows}
<tr><td style="padding:10px 0;font-weight:bold">Total</td>
<td style="padding:10px 0;text-align:right;font-weight:bold">${formatEtb(v.totalSantim)}</td></tr>
</table>
<p style="margin:24px 0 0">
<a href="${escapeHtml(v.link)}" style="background:#c0392b;color:#ffffff;padding:12px 18px;border-radius:6px;text-decoration:none;display:inline-block">View your order</a>
</p>
<p style="font-size:12px;color:#777777;margin:24px 0 0">Addis Eats</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
