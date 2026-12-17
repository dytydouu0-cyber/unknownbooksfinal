export async function sendOrderEmail(input: { to: string; orderReference: string; amount: string; currency: string }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return { sent: false, reason: 'Email provider not configured.' };
  const html = `<!doctype html><html><body style="margin:0;background:#11100e;color:#eee9df;font-family:Georgia,serif;padding:36px"><div style="max-width:560px;margin:auto;border:1px solid #3a332b;padding:34px"><p style="font:10px monospace;letter-spacing:3px;color:#d98958">UNKNOWNBOOKS</p><h1 style="font-weight:400">Your order is confirmed.</h1><p style="color:#b9b1a5;line-height:1.8">Thank you for choosing Beyond Money. Your payment has been verified and your order is in the fulfilment queue.</p><p style="font:12px monospace;color:#d98958">REFERENCE: ${escapeHtml(input.orderReference)}</p><p style="font-size:20px">${escapeHtml(input.currency)} ${escapeHtml(input.amount)}</p><p style="color:#9b9489;font-size:12px">We will share fulfilment updates when they are available.</p></div></body></html>`;
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [input.to], subject: `UNKNOWNBOOKS order ${input.orderReference}`, html }),
  });
  if (!response.ok) return { sent: false, reason: `Email provider returned ${response.status}.` };
  return { sent: true };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] || char);
}
