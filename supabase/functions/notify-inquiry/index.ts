// Supabase Edge Function: notify-inquiry
// Triggered by a Database Webhook on INSERT into public.inquiries.
// Sends the enquiry to info@inkerrobotics.com through Microsoft 365
// (Microsoft Graph). Mail between mailboxes in the same Microsoft 365
// organisation is delivered internally, so it reaches Outlook even if the
// domain's public MX records point elsewhere.
//
// Secrets (supabase secrets set ...):
//   MS_TENANT_ID, MS_CLIENT_ID, MS_CLIENT_SECRET  - from the Entra app registration
//   MAIL_SENDER    - mailbox the email is sent from, e.g. info@inkerrobotics.com
//   NOTIFY_EMAIL   - where it goes (default info@inkerrobotics.com)
//   WEBHOOK_SECRET - same value as the "x-webhook-secret" header set on the webhook
//   SITE_URL       - optional, e.g. https://inkerrobotics.com

const TYPE_LABELS: Record<string, string> = {
  robotics: 'Robotics Solution',
  raas: 'Robot as a Service',
  ai: 'AI Solution',
  roboparks: 'RoboParks / Partnership',
  edutech: 'EduTech Programs',
  expo: 'Future Tech Expo',
  careers: 'Careers / OJT',
  'industrial-visit': 'Industrial Visit',
  general: 'General Inquiry',
};

const esc = (v: unknown) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

async function getGraphToken(): Promise<string> {
  const tenant = Deno.env.get('MS_TENANT_ID')!;
  const body = new URLSearchParams({
    client_id: Deno.env.get('MS_CLIENT_ID')!,
    client_secret: Deno.env.get('MS_CLIENT_SECRET')!,
    scope: 'https://graph.microsoft.com/.default',
    grant_type: 'client_credentials',
  });
  const res = await fetch(`https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`, {
    method: 'POST',
    body,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(`Token error: ${JSON.stringify(json)}`);
  return json.access_token;
}

Deno.serve(async (req) => {
  const secret = Deno.env.get('WEBHOOK_SECRET');
  if (secret && req.headers.get('x-webhook-secret') !== secret) {
    return new Response('Unauthorized', { status: 401 });
  }

  const payload = await req.json();
  if (payload?.type !== 'INSERT' || !payload?.record) {
    return new Response('Ignored', { status: 200 });
  }
  const r = payload.record;
  const type = TYPE_LABELS[r.inquiryType] ?? esc(r.inquiryType);
  const site = Deno.env.get('SITE_URL') ?? 'https://inkerrobotics.com';
  const sender = Deno.env.get('MAIL_SENDER') ?? 'info@inkerrobotics.com';
  const to = Deno.env.get('NOTIFY_EMAIL') ?? 'info@inkerrobotics.com';

  const row = (label: string, value: unknown) =>
    value
      ? `<tr><td style="padding:8px 0;color:#56627A;width:160px;">${label}</td><td style="padding:8px 0;color:#0B1730;">${esc(value)}</td></tr>`
      : '';

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #E4DED1;border-radius:8px;overflow:hidden;">
      <div style="background:#0B1730;padding:24px 32px;">
        <p style="margin:0;font-size:11px;letter-spacing:0.15em;color:#F37021;font-weight:700;">INKER ROBOTICS</p>
        <h1 style="margin:8px 0 0;color:#fff;font-size:20px;">New Website Inquiry</h1>
      </div>
      <div style="padding:32px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          ${row('Name', r.name)}${row('Organization', r.organization)}${row('Phone', r.phone)}
          ${row('Email', r.email)}${row('Location', r.location)}${row('Inquiry Type', type)}
        </table>
        <div style="margin-top:24px;padding:20px;background:#F6F3EC;border-radius:6px;">
          <p style="margin:0 0 8px;font-size:11px;color:#56627A;font-weight:600;">MESSAGE</p>
          <p style="margin:0;color:#0B1730;font-size:15px;line-height:1.6;">${esc(r.message).replace(/\n/g, '<br/>')}</p>
        </div>
        <p style="margin-top:28px;"><a href="${site}/admin/inquiries" style="background:#F37021;color:#fff;text-decoration:none;padding:12px 24px;border-radius:4px;font-weight:600;">View in Admin Panel →</a></p>
      </div>
    </div>`;

  try {
    const token = await getGraphToken();
    const res = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: {
          subject: `New Inquiry: ${type} — ${r.name ?? ''}`,
          body: { contentType: 'HTML', content: html },
          toRecipients: [{ emailAddress: { address: to } }],
          replyTo: r.email ? [{ emailAddress: { address: r.email, name: r.name ?? '' } }] : [],
        },
        saveToSentItems: false,
      }),
    });
    if (!res.ok) throw new Error(`Graph sendMail ${res.status}: ${await res.text()}`);
    return new Response('Sent', { status: 200 });
  } catch (err) {
    console.error('[notify-inquiry]', err);
    return new Response(String(err), { status: 500 });
  }
});
