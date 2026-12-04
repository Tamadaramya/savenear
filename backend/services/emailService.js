import nodemailer from 'nodemailer';
import EmailOutbox from '../models/EmailOutbox.js';

const MAX_ATTEMPTS = 8;
const LOCK_TIMEOUT_MS = 10 * 60 * 1000;

function smtpSettings() {
  const user = process.env.SMTP_EMAIL || process.env.SMTP_USER || process.env.EMAIL_FROM;
  const password = process.env.SMTP_PASSWORD || process.env.SMTP_PASS || process.env.SMTP;
  const port = Number(process.env.SMTP_PORT || 587);
  if (!user || !password || !Number.isInteger(port) || port < 1 || port > 65535) return null;
  return {
    user,
    password,
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: process.env.SMTP_SECURE === undefined ? port === 465 : process.env.SMTP_SECURE === 'true',
  };
}

export const emailConfigured = () => Boolean(smtpSettings());

export const appUrl = (path) => {
  const base = (process.env.FRONTEND_URL || process.env.CLIENT_URL?.split(',')[0] || 'http://localhost:5173').trim();
  return new URL(path, base.endsWith('/') ? base : `${base}/`).toString();
};

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}[char]));

export async function queueEmail({ to, subject, html, text, idempotencyKey }) {
  try {
    await EmailOutbox.updateOne(
      { idempotencyKey },
      { $setOnInsert: { to, subject, html, text, idempotencyKey } },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
}

async function deliver(email, transporter, from) {
  await transporter.sendMail({
    from,
    to: email.to,
    subject: email.subject,
    html: email.html,
    text: email.text,
  });
}

export async function processEmailOutbox(batchSize = 25, now = new Date()) {
  const settings = smtpSettings();
  if (!settings) return 0;
  const transporter = nodemailer.createTransport({
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    auth: { user: settings.user, pass: settings.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  const from = process.env.EMAIL_FROM || settings.user;
  let processed = 0;

  try {
    while (processed < batchSize) {
      const email = await EmailOutbox.findOneAndUpdate(
        {
          $or: [
            { status: 'pending', nextAttemptAt: { $lte: now } },
            { status: 'processing', lockedAt: { $lt: new Date(now.getTime() - LOCK_TIMEOUT_MS) } },
          ],
        },
        { $set: { status: 'processing', lockedAt: now }, $inc: { attempts: 1 } },
        { sort: { createdAt: 1 }, new: true }
      );
      if (!email) break;
      processed += 1;

      try {
        await deliver(email, transporter, from);
        await EmailOutbox.updateOne(
          { _id: email._id, status: 'processing' },
          {
            $set: { status: 'sent', sentAt: new Date(), html: '', text: '' },
            $unset: { lockedAt: 1, lastError: 1 },
          }
        );
      } catch (error) {
        const failedPermanently = email.attempts >= MAX_ATTEMPTS;
        const retryDelayMs = Math.min(24 * 60 * 60 * 1000, 60 * 1000 * (2 ** Math.min(email.attempts - 1, 10)));
        const message = String(error.message || 'Email delivery failed').slice(0, 500);
        await EmailOutbox.updateOne(
          { _id: email._id, status: 'processing' },
          {
            $set: {
              status: failedPermanently ? 'failed' : 'pending',
              nextAttemptAt: new Date(now.getTime() + retryDelayMs),
              lastError: message,
              html: failedPermanently ? '' : email.html,
              text: failedPermanently ? '' : email.text,
            },
            $unset: { lockedAt: 1 },
          }
        );
        console.error(`Email delivery failed for outbox item ${email._id}: ${message}`);
      }
    }
  } finally {
    transporter.close();
  }

  return processed;
}

export function startEmailOutboxJob(intervalMs = 5 * 1000) {
  if (!emailConfigured()) {
    console.warn('Email delivery is disabled: set SMTP_EMAIL, SMTP_PASSWORD, and optionally EMAIL_FROM.');
  }
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await processEmailOutbox();
    } catch (error) {
      console.error('Email outbox job failed:', error.message);
    } finally {
      running = false;
    }
  };
  run();
  const timer = setInterval(run, intervalMs);
  timer.unref();
  return timer;
}
