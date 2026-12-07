import nodemailer from 'nodemailer';

function getMailConfig() {
  const host = process.env.SMTP_HOST || 'smtp.office365.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === 'true';
  const user = process.env.SMTP_USER || 'info@inkerrobotics.com';
  const pass = process.env.SMTP_PASS || '';
  const to = process.env.NOTIFY_EMAIL || 'info@inkerrobotics.com';
  // Microsoft 365 requires the From address to match the authenticated mailbox
  // (or an alias/Send-As address granted to that account).
  const from = process.env.MAIL_FROM || `Inker Robotics Website <${user}>`;
  return { host, port, secure, user, pass, to, from };
}

function createTransporter() {
  const cfg = getMailConfig();
  if (!cfg.pass) {
    throw new Error('SMTP_PASS is not set');
  }
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    requireTLS: !cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
    tls: {
      minVersion: 'TLSv1.2',
    },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
  });
  return { transporter, cfg };
}

interface InquiryPayload {
  name: string;
  organization?: string;
  phone: string;
  email: string;
  location?: string;
  inquiryType: string;
  message: string;
}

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

function esc(v: string): string {
  return v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export async function sendInquiryNotification(raw: InquiryPayload) {
  // Everything below is user-submitted; escape it before it goes into the HTML email.
  const data: InquiryPayload = {
    name: esc(raw.name),
    organization: raw.organization ? esc(raw.organization) : undefined,
    phone: esc(raw.phone),
    email: esc(raw.email),
    location: raw.location ? esc(raw.location) : undefined,
    inquiryType: raw.inquiryType,
    message: esc(raw.message),
  };
  const type = TYPE_LABELS[data.inquiryType] ?? esc(data.inquiryType);
  const plainType = TYPE_LABELS[raw.inquiryType] ?? raw.inquiryType;

  const html = `
    <div style="font-family:Inter,sans-serif;max-width:600px;margin:0 auto;background:#fff;border:1px solid #E4DED1;border-radius:8px;overflow:hidden;">
      <div style="background:#0B1730;padding:24px 32px;">
        <p style="margin:0;font-size:11px;letter-spacing:0.15em;color:#F37021;font-weight:700;">INKER ROBOTICS</p>
        <h1 style="margin:8px 0 0;color:#fff;font-size:20px;font-weight:700;">New Website Inquiry</h1>
      </div>
      <div style="padding:32px;">
        <table style="width:100%;border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:8px 0;color:#56627A;width:160px;">Name</td><td style="padding:8px 0;color:#0B1730;font-weight:600;">${data.name}</td></tr>
          ${data.organization ? `<tr><td style="padding:8px 0;color:#56627A;">Organization</td><td style="padding:8px 0;color:#0B1730;">${data.organization}</td></tr>` : ''}
          <tr><td style="padding:8px 0;color:#56627A;">Phone</td><td style="padding:8px 0;color:#0B1730;">${data.phone}</td></tr>
          <tr><td style="padding:8px 0;color:#56627A;">Email</td><td style="padding:8px 0;color:#0B1730;">${data.email}</td></tr>
          ${data.location ? `<tr><td style="padding:8px 0;color:#56627A;">Location</td><td style="padding:8px 0;color:#0B1730;">${data.location}</td></tr>` : ''}
          <tr><td style="padding:8px 0;color:#56627A;">Inquiry Type</td><td style="padding:8px 0;"><span style="background:rgba(243,112,33,0.12);color:#F37021;padding:3px 10px;border-radius:3px;font-size:12px;font-weight:600;">${type}</span></td></tr>
        </table>
        <div style="margin-top:24px;padding:20px;background:#F6F3EC;border-radius:6px;">
          <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.08em;color:#56627A;font-weight:600;">MESSAGE</p>
          <p style="margin:0;color:#0B1730;font-size:15px;line-height:1.6;">${data.message.replace(/\n/g, '<br/>')}</p>
        </div>
        <div style="margin-top:28px;">
          <a href="${process.env.FRONTEND_URL ?? 'https://inkerrobotics.com'}/admin/inquiries" style="display:inline-block;background:#F37021;color:#fff;text-decoration:none;padding:12px 24px;border-radius:4px;font-size:14px;font-weight:600;">View in Admin Panel →</a>
        </div>
      </div>
      <div style="padding:16px 32px;border-top:1px solid #E4DED1;font-size:12px;color:#56627A;">
        This notification was sent automatically from the Inker Robotics website contact form.
      </div>
    </div>
  `;

  const textLines = [
    'New Website Inquiry — Inker Robotics',
    '',
    `Name: ${raw.name}`,
    raw.organization ? `Organization: ${raw.organization}` : null,
    `Phone: ${raw.phone}`,
    `Email: ${raw.email}`,
    raw.location ? `Location: ${raw.location}` : null,
    `Inquiry Type: ${plainType}`,
    '',
    'Message:',
    raw.message,
  ].filter((line): line is string => line !== null);

  const { transporter, cfg } = createTransporter();
  await transporter.sendMail({
    from: cfg.from,
    to: cfg.to,
    replyTo: raw.email,
    subject: `New Inquiry: ${plainType} — ${raw.name}`,
    text: textLines.join('\n'),
    html,
  });
}

/*
 * TEMPORARY diagnostic for "emails don't arrive". Verifies the Office 365 SMTP
 * handshake and sends one test email, returning Nodemailer's response. Never
 * exposes SMTP_PASS. Remove once mail is confirmed working.
 */
export async function mailDiagnostics() {
  const cfg = getMailConfig();
  const report: Record<string, unknown> = {
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    smtpUser: cfg.user,
    smtpPass: cfg.pass ? `SET (${cfg.pass.length} chars)` : 'NOT SET',
    to: cfg.to,
    from: cfg.from,
  };
  if (!cfg.pass) return report;

  const { transporter } = createTransporter();
  try {
    await transporter.verify();
    report.verify = { ok: true };
  } catch (e) {
    report.verify = { ok: false, error: e instanceof Error ? e.message : String(e) };
    return report;
  }

  try {
    const info = await transporter.sendMail({
      from: cfg.from,
      to: cfg.to,
      subject: 'Inker website — Office 365 SMTP mail test',
      text: 'This is a test email from the Inker Robotics website mail check (Office 365 SMTP via Nodemailer).',
      html: '<p>This is a test email from the Inker Robotics website mail check (Office 365 SMTP via Nodemailer).</p>',
    });
    report.testSend = { ok: true, messageId: info.messageId, accepted: info.accepted, rejected: info.rejected };
  } catch (e) {
    report.testSend = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  return report;
}
