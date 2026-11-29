import nodemailer from 'nodemailer';
import Notification from '../models/Notification.js';
import { env } from '../config/env.js';
import { escapeHtml } from '../utils/helpers.js';

// ── Transporter (lazy-initialised once) ─────────────────────────────────────

/**
 * Returns a configured Nodemailer transport when SMTP credentials are present,
 * or null when they are missing so callers can fall back to console logging.
 *
 * The transport is created once and reused across requests (connection pooling).
 */
let _transport = null;

function getTransport() {
  if (_transport) return _transport;

  const { smtpHost, smtpPort, smtpUser, smtpPass } = env;

  if (!smtpHost || !smtpUser || !smtpPass) {
    return null; // Credentials not configured — fall back to console logging
  }

  _transport = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    // Port 465 uses implicit TLS; all other ports use STARTTLS via `secure: false`
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    // Prevents self-signed-cert errors in dev while still verifying in prod
    tls: {
      rejectUnauthorized: env.nodeEnv === 'production',
    },
  });

  return _transport;
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Sends a plain-text email via Nodemailer.
 * Falls back to console logging when SMTP is not configured.
 *
 * @param {string} to       - Recipient email address
 * @param {string} subject  - Email subject line
 * @param {string} text     - Plain-text body
 * @param {string} [html]   - Optional HTML body (falls back to `text` if omitted)
 * @returns {Promise<void>}
 */
export async function sendEmail(to, subject, text, html) {
  to = String(to).replace(/[\r\n]/g, '');
  subject = String(subject).replace(/[\r\n]/g, ' ');
  const transport = getTransport();

  if (!transport) {
    // Graceful fallback: log to console so development still works without SMTP
    console.log(
      `[email:fallback] SMTP not configured.\n` +
      `  To      : ${to}\n` +
      `  Subject : ${subject}` +
      // In production never write the body to the logs: it can contain password-reset links.
      (env.nodeEnv === 'production' ? '' : `\n  Body    :\n${text}`)
    );
    return;
  }

  const mailOptions = {
    from: env.smtpFrom,
    to,
    subject,
    text,
    // Provide a minimal HTML wrapper when no explicit HTML is supplied
    html: html || `<pre style="font-family:sans-serif;white-space:pre-wrap">${escapeHtml(text)}</pre>`,
  };

  try {
    const info = await transport.sendMail(mailOptions);
    console.log(`[email] Sent to ${to} | messageId: ${info.messageId}`);
  } catch (err) {
    // Log the error but do NOT re-throw — a failed email should never crash the
    // request that triggered it (e.g. password-reset, booking confirmation).
    console.error(`[email] Failed to send to ${to}: ${err.message}`);
  }
}

/**
 * Sends an HTML-rich email. Convenience wrapper around sendEmail.
 *
 * @param {string} to
 * @param {string} subject
 * @param {string} html     - Full HTML body
 * @param {string} [text]   - Plain-text fallback (auto-stripped from HTML if omitted)
 */
export async function sendHtmlEmail(to, subject, html, text) {
  const plainText = text || html.replace(/<[^>]*>/g, ' ').replace(/\s{2,}/g, ' ').trim();
  await sendEmail(to, subject, plainText, html);
}

// ── In-app notification ──────────────────────────────────────────────────────

/**
 * Persists an in-app notification for a user.
 * Messages must never contain confidential therapy details.
 *
 * @param {string} userId
 * @param {string} notificationType
 * @param {string} message
 */
export async function notify(userId, notificationType, message) {
  try {
    await Notification.create({ userId, notificationType, message });
  } catch (err) {
    console.error('[notify] failed to create notification:', err.message);
  }
}

// ── Email templates ──────────────────────────────────────────────────────────

/**
 * Sends a password-reset email with a clear CTA link.
 *
 * @param {string} to         - Patient email
 * @param {string} resetUrl   - Full reset URL including token
 */
export async function sendPasswordResetEmail(to, resetUrl) {
  const subject = 'Reset your Healing With Seema password';

  const text =
    `Hello,\n\n` +
    `We received a request to reset the password for your Healing With Seema account.\n\n` +
    `Click the link below to set a new password (valid for 30 minutes):\n` +
    `${resetUrl}\n\n` +
    `If you did not request this, you can safely ignore this email — your password will not change.\n\n` +
    `– Healing With Seema Team`;

  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
    <body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 0;">
        <tr><td align="center">
          <table width="560" cellpadding="0" cellspacing="0"
                 style="background:#ffffff;border-radius:10px;overflow:hidden;max-width:560px;">
            <!-- Header -->
            <tr>
              <td style="background:linear-gradient(135deg,#6b5b95,#b8a9d9);padding:32px 40px;text-align:center;">
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-0.5px;">
                  Healing With Seema
                </h1>
                <p style="margin:6px 0 0;color:rgba(255,255,255,.85);font-size:13px;">
                  Clinical Psychology &amp; Mental Health
                </p>
              </td>
            </tr>
            <!-- Body -->
            <tr>
              <td style="padding:36px 40px;">
                <h2 style="margin:0 0 12px;font-size:20px;color:#1a1a2e;">Reset Your Password</h2>
                <p style="margin:0 0 20px;font-size:15px;color:#4b4b6b;line-height:1.6;">
                  We received a request to reset the password for your account.
                  Click the button below to create a new password. This link is valid for
                  <strong>30 minutes</strong>.
                </p>
                <table cellpadding="0" cellspacing="0" style="margin:0 auto 24px;">
                  <tr>
                    <td style="border-radius:8px;background:#6b5b95;">
                      <a href="${escapeHtml(resetUrl)}"
                         style="display:inline-block;padding:14px 32px;color:#ffffff;font-size:15px;
                                font-weight:600;text-decoration:none;border-radius:8px;">
                        Reset Password
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 20px;font-size:13px;color:#888;line-height:1.5;">
                  Or copy and paste this URL into your browser:<br>
                  <a href="${escapeHtml(resetUrl)}" style="color:#6b5b95;word-break:break-all;">${escapeHtml(resetUrl)}</a>
                </p>
                <hr style="border:none;border-top:1px solid #eee;margin:24px 0;">
                <p style="margin:0;font-size:13px;color:#aaa;line-height:1.5;">
                  If you did not request a password reset, no action is needed —
                  your account remains secure.
                </p>
              </td>
            </tr>
            <!-- Footer -->
            <tr>
              <td style="background:#f8f7fb;padding:20px 40px;text-align:center;">
                <p style="margin:0;font-size:12px;color:#bbb;">
                  © ${new Date().getFullYear()} Healing With Seema · Islamabad, Pakistan
                </p>
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </body>
    </html>
  `;

  await sendEmail(to, subject, text, html);
}

/**
 * Sends a booking-confirmation email to the patient.
 *
 * @param {object} opts
 * @param {string} opts.to
 * @param {string} opts.patientName
 * @param {string} opts.ticketNumber
 * @param {string} opts.sessionType    - 'online' | 'clinic'
 * @param {string} opts.startTime      - ISO date string
 * @param {number} opts.amount
 * @param {string} opts.currency
 * @param {string} [opts.meetingLink]
 * @param {string} [opts.clinicAddress]
 */
export async function sendBookingConfirmationEmail({
  to,
  patientName,
  ticketNumber,
  sessionType,
  startTime,
  amount,
  currency = 'PKR',
  meetingLink,
  clinicAddress,
}) {
  const subject = `Booking Confirmed — Appointment #${ticketNumber}`;

  const dateStr = new Date(startTime).toLocaleString('en-PK', {
    weekday: 'long', year: 'numeric', month: 'long',
    day: 'numeric', hour: '2-digit', minute: '2-digit',
    timeZone: 'Asia/Karachi',
  });

  const sessionLine =
    sessionType === 'online'
      ? `📹 Online Video Consultation\nJoin Link: ${meetingLink || 'Will be provided by the clinic'}\nInstruction: Please join the video session 5 minutes before your scheduled appointment time.`
      : `🏥 In-Clinic Session\nClinic Address: ${clinicAddress || 'Dr. Seema Psychological Consultancy, F-8 Markaz, Islamabad'}`;

  const text =
    `Hi ${patientName},\n\n` +
    `Your consultation appointment is confirmed!\n\n` +
    `Appointment ID : ${ticketNumber}\n` +
    `Date & Time    : ${dateStr}\n\n` +
    `${sessionLine}\n\n` +
    `Amount         : ${currency} ${amount}\n\n` +
    `Please check your patient dashboard for full details.\n\n` +
    `– Healing With Seema Team`;

  await sendEmail(to, subject, text);
}