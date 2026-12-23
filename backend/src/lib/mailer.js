import nodemailer from 'nodemailer';
import { config } from '../config.js';

let transporter;
export const emailConfigured = () => Boolean(config.smtp.host && config.smtp.user && config.smtp.pass && config.smtp.from);

function getTransporter() {
  if (!emailConfigured()) {
    const err = new Error('Email is not configured on the server (set SMTP_HOST, SMTP_USER, SMTP_PASS and EMAIL_FROM).');
    err.code = 'EMAIL_NOT_CONFIGURED';
    throw err;
  }
  transporter ||= nodemailer.createTransport({
    host: config.smtp.host, port: config.smtp.port, secure: config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
  });
  return transporter;
}

const shell = (title, body) => `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;color:#1f2d2a">
<h2 style="margin:0 0 16px;color:#1f5f4a">NutriFit</h2><h3 style="margin:0 0 12px">${title}</h3>${body}
<p style="margin-top:28px;font-size:12px;color:#6b7a76">If you did not request this, you can safely ignore this email.</p></div>`;

// NOTE: neither the code nor the reset link is ever written to the logs.
export async function sendOtpEmail(to, name, code) {
  await getTransporter().sendMail({
    from: config.smtp.from, to, subject: 'Your NutriFit verification code',
    text: `Hi ${name},\n\nYour NutriFit verification code is ${code}. It expires in 5 minutes.\n\nIf you did not sign up, ignore this email.`,
    html: shell('Verify your email', `<p>Hi ${escapeHtml(name)}, use this code to finish creating your account:</p>
<p style="font-size:32px;letter-spacing:8px;font-weight:700;margin:16px 0">${code}</p><p>The code expires in <strong>5 minutes</strong>.</p>`),
  });
}

export async function sendResetEmail(to, link) {
  await getTransporter().sendMail({
    from: config.smtp.from, to, subject: 'Reset your NutriFit password',
    text: `We received a request to reset your NutriFit password.\n\nOpen this link within 1 hour: ${link}\n\nIf you did not ask for this, ignore this email.`,
    html: shell('Reset your password', `<p>We received a request to reset your password. This link works for <strong>1 hour</strong> and only once.</p>
<p style="margin:20px 0"><a href="${link}" style="background:#1f5f4a;color:#fff;padding:12px 20px;border-radius:6px;text-decoration:none">Choose a new password</a></p>
<p style="font-size:12px;color:#6b7a76">Or paste this link into your browser:<br>${link}</p>`),
  });
}

const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
