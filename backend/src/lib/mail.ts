import nodemailer from 'nodemailer';
import { Resend } from 'resend';

const FALLBACK_RESEND_FROM = 'Inker Website <onboarding@resend.dev>';

function getMailConfig() {
  const host = process.env.SMTP_HOST || 'smtp.office365.com';
  const port = Number(process.env.SMTP_PORT) || 587;
  const secure = process.env.SMTP_SECURE === 'true';
  const user = process.env.SMTP_USER || 'info@inkerrobotics.com';
  const pass = process.env.SMTP_PASS || '';
  const resendKey = process.env.RESEND_API_KEY || '';
  const to = process.env.NOTIFY_EMAIL || 'info@inkerrobotics.com';
  // Prefer SMTP if SMTP_PASS is set, otherwise use Resend if RESEND_API_KEY is set.
  const provider: 'smtp' | 'resend' | 'none' = pass ? 'smtp' : resendKey ? 'resend' : 'none';
  const defaultFrom =
    provider === 'smtp'
      ? `Inker Robotics Website <${user}>`
      : 'Inker Robotics Website <noreply@inkerrobotics.com>';
  const from = process.env.MAIL_FROM || defaultFrom;
  return { provider, host, port, secure, user, pass, resendKey, to, from };
}

function createSmtpTransporter(cfg: ReturnType<typeof getMailConfig>) {
  return nodemailer.createTransport({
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
  const cfg = getMailConfig();
  if (cfg.provider === 'none') {
    throw new Error('Neither RESEND_API_KEY nor SMTP_PASS is set');
  }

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

  const subject = `New Inquiry: ${plainType} — ${raw.name}`;
  const text = textLines.join('\n');

  if (cfg.provider === 'smtp') {
    const transporter = createSmtpTransporter(cfg);
    await transporter.sendMail({
      from: cfg.from,
      to: cfg.to,
      replyTo: raw.email,
      subject,
      text,
      html,
    });
    return;
  }

  // Resend provider (default when RESEND_API_KEY is set and SMTP_PASS is not)
  const resend = new Resend(cfg.resendKey);
  const message = {
    to: cfg.to,
    replyTo: raw.email,
    subject,
    text,
    html,
  };
  let { error } = await resend.emails.send({ from: cfg.from, ...message });

  // Sender domain not verified yet → retry from Resend's test sender.
  if (error && /domain|verif|not allowed|own email/i.test(error.message ?? '')) {
    console.warn(`[mail] ${cfg.from} refused (${error.message}). Retrying from ${FALLBACK_RESEND_FROM}.`);
    ({ error } = await resend.emails.send({ from: FALLBACK_RESEND_FROM, ...message }));
  }
  if (error) throw new Error(`Resend: ${error.name ?? 'error'} — ${error.message}`);
}

/*
 * TEMPORARY diagnostic for "emails don't arrive". Checks the active mail
 * provider (SMTP if SMTP_PASS is set, otherwise Resend) and sends one test
 * email to NOTIFY_EMAIL. Never exposes secrets. Remove once confirmed working.
 */
export async function mailDiagnostics() {
  const cfg = getMailConfig();
  const report: Record<string, unknown> = {
    activeProvider: cfg.provider,
    to: cfg.to,
    from: cfg.from,
    resendKey: cfg.resendKey ? `${cfg.resendKey.slice(0, 6)}… (${cfg.resendKey.length} chars)` : 'NOT SET',
    smtpPass: cfg.pass ? `SET (${cfg.pass.length} chars)` : 'NOT SET',
  };

  if (cfg.provider === 'none') {
    return report;
  }

  if (cfg.provider === 'smtp') {
    report.smtp = { host: cfg.host, port: cfg.port, secure: cfg.secure, user: cfg.user };
    const transporter = createSmtpTransporter(cfg);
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

  // Resend diagnostics
  const resend = new Resend(cfg.resendKey);
  try {
    const domains = await resend.domains.list();
    report.domainsOnThisResendAccount = domains.error
      ? { error: domains.error }
      : ((domains.data as any)?.data ?? domains.data ?? []).map((d: any) => ({
          name: d.name,
          status: d.status,
          region: d.region,
        }));
  } catch (e) {
    report.domainsOnThisResendAccount = { error: String(e) };
  }

  const send = await resend.emails.send({
    from: cfg.from,
    to: cfg.to,
    subject: 'Inker website — Resend mail test',
    text: 'This is a test email from the Inker Robotics website mail check (Resend).',
    html: '<p>This is a test email from the Inker Robotics website mail check (Resend).</p>',
  });
  report.testSend = send.error ? { ok: false, error: send.error } : { ok: true, id: (send.data as any)?.id };
  return report;
}
