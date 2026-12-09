import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderControls(raw: string): string {
  return raw.replace(/[\r\n\0]/g, ' ').trim();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    const smtpConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
    res.json({ ok: true, smtpConfigured });
  });

  app.post('/api/book-viewing', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ ok: false, error: 'Invalid request payload.' });
      return;
    }

    const name = stripHeaderControls(String(body.name ?? '')).slice(0, 100);
    const email = stripHeaderControls(String(body.email ?? '')).slice(0, 120);
    const phone = stripHeaderControls(String(body.phone ?? '')).slice(0, 40);
    const preferredDate = stripHeaderControls(String(body.preferredDate ?? '')).slice(0, 20);
    const residenceInterest = stripHeaderControls(String(body.residenceInterest ?? 'General Inquiry')).slice(0, 140);
    const message = String(body.message ?? '').trim().slice(0, 1200);

    if (name.length < 2) {
      res.status(400).json({ ok: false, error: 'Please provide your full name.' });
      return;
    }
    if (!EMAIL_RE.test(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    if (phone.length < 5) {
      res.status(400).json({ ok: false, error: 'Please enter a valid contact phone number.' });
      return;
    }
    if (!DATE_RE.test(preferredDate)) {
      res.status(400).json({ ok: false, error: 'Please choose a valid preferred date.' });
      return;
    }

    const referenceCode = `VSP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpHost = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
    const smtpPort = Number(process.env.SMTP_PORT || '465');
    const smtpSecure = process.env.SMTP_SECURE !== 'false';
    const recipient = stripHeaderControls(
      process.env.CONTACT_RECIPIENT_EMAIL?.trim() || smtpUser || ''
    );

    if (!smtpUser || !smtpPass || !recipient) {
      res.status(200).json({
        ok: true,
        referenceCode,
        emailDispatched: false,
        confirmationSent: false,
        notice:
          'Viewing request recorded. Configure SMTP_USER and SMTP_PASS environment variables to enable live email delivery.',
      });
      return;
    }

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });

      // 1. Dispatch inquiry email to the Sales Gallery
      await transporter.sendMail({
        from: `"Vespera Residences Concierge" <${smtpUser}>`,
        to: recipient,
        replyTo: email,
        subject: `Private Viewing Request [${referenceCode}] — ${name}`,
        text: [
          `Reference: ${referenceCode}`,
          `Name: ${name}`,
          `Email: ${email}`,
          `Phone: ${phone}`,
          `Preferred Date: ${preferredDate}`,
          `Residence: ${residenceInterest}`,
          `Message: ${message || 'None provided'}`,
        ].join('\n'),
        html: `
          <div style="font-family: Georgia, serif; color: #181b20; max-width: 600px; padding: 24px; border: 1px solid #e5dfd3;">
            <p style="font-size: 12px; letter-spacing: 0.1em; text-transform: uppercase; color: #9c7b48; margin: 0;">Vespera Residences</p>
            <h2 style="margin: 8px 0 16px;">New Private Viewing Request (${escapeHtml(referenceCode)})</h2>
            <p><strong>Visitor:</strong> ${escapeHtml(name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(email)}</p>
            <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
            <p><strong>Preferred Date:</strong> ${escapeHtml(preferredDate)}</p>
            <p><strong>Residence of Interest:</strong> ${escapeHtml(residenceInterest)}</p>
            <p><strong>Message:</strong><br/>${escapeHtml(message || 'No additional notes.')}</p>
          </div>
        `,
      });

      // 2. Dispatch automatic confirmation email to the visitor
      let confirmationSent = false;
      try {
        await transporter.sendMail({
          from: `"Vespera Residences" <${smtpUser}>`,
          to: email,
          subject: `Your Private Viewing Confirmation [${referenceCode}] — Vespera Residences`,
          text: [
            `Dear ${name},`,
            '',
            `Thank you for scheduling a private viewing at Vespera Residences.`,
            `Reference: ${referenceCode}`,
            `Preferred Date: ${preferredDate}`,
            `Residence: ${residenceInterest}`,
            '',
            `Waterfront Sales Gallery: 18 Harbor Promenade, Marina District`,
            `Our senior architectural advisor will confirm your exact arrival window shortly.`,
          ].join('\n'),
          html: `
            <div style="font-family: Georgia, serif; color: #181b20; max-width: 600px; padding: 28px; border: 1px solid #e5dfd3; background: #faf8f2;">
              <p style="font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: #9c7b48; margin: 0;">Vespera Residences</p>
              <h2 style="margin: 10px 0 16px; font-weight: 500;">Your Private Viewing Is Reserved</h2>
              <p style="font-family: sans-serif; font-size: 14px; line-height: 1.6;">
                Dear ${escapeHtml(name)}, thank you for requesting a private tour at the Vespera Waterfront Pavilion.
              </p>
              <div style="background: #ffffff; border: 1px solid #e5dfd3; padding: 16px; margin: 18px 0; font-family: sans-serif; font-size: 13px;">
                <p style="margin: 4px 0;"><strong>Reference Code:</strong> ${escapeHtml(referenceCode)}</p>
                <p style="margin: 4px 0;"><strong>Preferred Date:</strong> ${escapeHtml(preferredDate)}</p>
                <p style="margin: 4px 0;"><strong>Residence:</strong> ${escapeHtml(residenceInterest)}</p>
                <p style="margin: 4px 0;"><strong>Location:</strong> 18 Harbor Promenade, Marina District</p>
              </div>
              <p style="font-family: sans-serif; font-size: 13px; color: #5a5e66;">
                A senior architectural advisor will reach out at ${escapeHtml(phone)} to finalize your appointment time.
              </p>
            </div>
          `,
        });
        confirmationSent = true;
      } catch {
        confirmationSent = false;
      }

      res.status(200).json({
        ok: true,
        referenceCode,
        emailDispatched: true,
        confirmationSent,
      });
    } catch (err) {
      console.error('SMTP dispatch failed:', err instanceof Error ? err.message : 'Unknown error');
      res.status(502).json({
        ok: false,
        error: 'Unable to send email through the SMTP server. Please verify SMTP configuration.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Vespera Residences server listening on http://localhost:${port}`);
  });
}

startServer();
