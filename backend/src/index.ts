import 'dotenv/config';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { corsMiddleware } from './middleware/cors';
import contactRouter from './routes/contact';
import adminRouter from './routes/admin';
import contentRouter from './routes/content';
import publicRouter from './routes/public';

/* Startup check — shows in the Render log which settings this process is
   actually using, without printing any secret. */
function describeConfig() {
  const db = process.env.DATABASE_URL;
  let dbInfo = 'NOT SET';
  if (db) {
    try {
      const u = new URL(db);
      dbInfo = `user=${u.username} host=${u.hostname}:${u.port || '5432'}`;
    } catch {
      dbInfo = 'set, but not a valid URL (check for quotes or spaces)';
    }
  }
  const smtpHost = process.env.SMTP_HOST || 'smtp.office365.com';
  const smtpPort = process.env.SMTP_PORT || '587';
  const smtpUser = process.env.SMTP_USER || 'info@inkerrobotics.com';
  const smtpPass = process.env.SMTP_PASS ? `SET (${process.env.SMTP_PASS.length} chars)` : 'NOT SET';
  const resendKey = process.env.RESEND_API_KEY
    ? `${process.env.RESEND_API_KEY.slice(0, 6)}… (${process.env.RESEND_API_KEY.length} chars)`
    : 'NOT SET';
  const mailProvider = process.env.SMTP_PASS ? 'smtp' : process.env.RESEND_API_KEY ? 'resend' : 'NONE';
  console.log(`[config] DATABASE_URL → ${dbInfo}`);
  console.log(`[config] MAIL_PROVIDER → ${mailProvider} (RESEND_API_KEY=${resendKey}, SMTP=${smtpHost}:${smtpPort} user=${smtpUser} pass=${smtpPass})`);
  console.log(`[config] NOTIFY_EMAIL → ${process.env.NOTIFY_EMAIL ?? 'info@inkerrobotics.com'}`);
}
describeConfig();

const app = express();
const PORT = process.env.PORT ?? 4000;

const contactBurstLimiter = rateLimit({ windowMs: 60 * 1000, max: 2, message: { success: false, message: 'Too many submissions, please wait a moment and try again.' } });
const contactLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 3, message: { success: false, message: 'Too many submissions, try again later.' } });

app.use(corsMiddleware);
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/inquiries', contactBurstLimiter, contactLimiter, contactRouter);
app.use('/api/admin', adminRouter);
app.use('/api/cms', contentRouter);
app.use('/api/public', publicRouter);

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[error]', err.message);
  res.status(500).json({ success: false, message: 'Server error' });
});

// Run on its own (Docker/Render, or a separate Hostinger app), the API
// listens itself. Loaded by the root server.js (single Hostinger app), it
// only exports `app` and server.js serves it alongside the website.
if (require.main === module) {
  // Docker keeps the API private on 127.0.0.1; on Hostinger set HOST=0.0.0.0.
  const HOST = process.env.HOST ?? '127.0.0.1';
  app.listen(Number(PORT), HOST, () => {
    console.log(`Inker Robotics API running on http://${HOST}:${PORT}`);
  });
}

export default app;

process.on('uncaughtException', err => console.error('[uncaughtException]', err));
process.on('unhandledRejection', err => console.error('[unhandledRejection]', err));
