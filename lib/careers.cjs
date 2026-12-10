const { createHash } = require('node:crypto');
const careersConfirmation = require('../emails/careers-confirmation.cjs');
const careersApplication = require('../emails/careers-application.cjs');

const limits = { name: 200, email: 254, linkedin: 2048, brands: 3000, agencyExperience: 3, location: 40, note: 3000 };
const unavailable = 'Application delivery is temporarily unavailable. Please try again shortly.';

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  let input;
  try {
    input = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error();
    if (Buffer.byteLength(JSON.stringify(input)) > 16000) return res.status(413).json({ error: 'Your application is too long.' });
  } catch {
    return res.status(400).json({ error: 'Please complete the form and try again.' });
  }
  const fields = {};
  for (const [key, limit] of Object.entries(limits)) {
    const value = input[key] ?? '';
    if (typeof value !== 'string' || value.length > limit) return res.status(400).json({ error: `Please check the ${key} field (maximum ${limit} characters).` });
    fields[key] = value.trim();
  }
  fields.email = fields.email.toLowerCase();
  let validLinkedin = false;
  try {
    const url = new URL(fields.linkedin);
    validLinkedin = url.protocol === 'https:' && /^(www\.)?linkedin\.com$/i.test(url.hostname) && url.pathname.startsWith('/in/') && url.pathname.length > 4 && !url.username && !url.password;
  } catch { /* Invalid profile URL. */ }
  if (!fields.name || /[\r\n]/.test(fields.name) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email) || !validLinkedin || !fields.brands || !['Yes', 'No'].includes(fields.agencyExperience) || !['US', 'Outside the US, working US hours'].includes(fields.location)) {
    return res.status(400).json({ error: 'Please complete every required field and enter a valid LinkedIn profile.' });
  }
  const elapsed = Date.now() - input.formStartedAt;
  if (typeof input.formStartedAt !== 'number' || !Number.isFinite(elapsed) || elapsed < 900 || elapsed > 86400000) return res.status(400).json({ error: 'Please refresh the page and try again.' });
  if (typeof input.captchaToken !== 'string' || !input.captchaToken || input.captchaToken.length > 2048) return res.status(400).json({ error: 'Please complete the security check.' });

  const { RESEND_API_KEY, TURNSTILE_SECRET_KEY, SLACK_CAREERS_WEBHOOK_URL } = process.env;
  const from = process.env.RESEND_CAREERS_FROM_EMAIL || 'Campfire by Studio Tak <info@studiotak.co>';
  if (!RESEND_API_KEY || !TURNSTILE_SECRET_KEY || !SLACK_CAREERS_WEBHOOK_URL) return res.status(503).json({ error: unavailable });

  try {
    const verification = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: input.captchaToken }),
      signal: AbortSignal.timeout(10000)
    });
    if (!verification.ok) return res.status(503).json({ error: 'The security check is unavailable. Please try again.' });
    const captcha = await verification.json();
    const hosts = (process.env.CAREERS_TURNSTILE_HOSTNAMES || 'campfireads.io,www.campfireads.io').split(',').map((host) => host.trim());
    if (captcha.success !== true || captcha.action !== 'careers' || !hosts.includes(captcha.hostname)) return res.status(400).json({ error: 'The security check expired. Please complete it again.' });
  } catch {
    return res.status(503).json({ error: 'The security check is unavailable. Please try again.' });
  }

  // Content-derived keys keep email retries safe for Resend's 24-hour idempotency window.
  const applicationId = createHash('sha256').update(JSON.stringify(fields)).digest('hex');
  const details = [
    ['Name', fields.name], ['Email', fields.email], ['LinkedIn', fields.linkedin],
    ['Location', fields.location], ['Agency experience', fields.agencyExperience],
    ['Brands and connections', fields.brands], ['Additional notes', fields.note || 'Not provided']
  ];
  const summary = details.map(([label, value]) => `${label}: ${value}`).join('\n\n');
  // Keep a durable inbox copy, so a Slack outage cannot lose an application.
  try {
    const sent = await fetch('https://api.resend.com/emails/batch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `careers-v1/${applicationId}` },
      body: JSON.stringify([
        { from, to: ['info@studiotak.co'], reply_to: fields.email, subject: `Careers application — ${fields.name}`, text: `Business Development Partner\n\n${summary}\n\nReference: ${applicationId}`, html: careersApplication(details, applicationId) },
        { from, to: [fields.email], reply_to: 'info@studiotak.co', ...careersConfirmation(fields.name) }
      ]),
      signal: AbortSignal.timeout(10000)
    });
    const result = await sent.json().catch(() => null);
    if (!sent.ok || result?.data?.length !== 2 || !result.data.every((email) => email.id)) throw new Error('Email delivery not confirmed');
  } catch {
    console.error('Careers email delivery failed', { applicationId });
    return res.status(502).json({ error: 'We couldn’t confirm delivery. Please try again.' });
  }

  let slackDelivered = false;
  try {
    const blocks = [{ type: 'header', text: { type: 'plain_text', text: 'New careers application · Business Development Partner' } }];
    for (const [label, value] of details) {
      const text = `${label}\n${value}`;
      for (let offset = 0; offset < text.length; offset += 2800) blocks.push({ type: 'section', text: { type: 'plain_text', text: text.slice(offset, offset + 2800) } });
    }
    blocks.push({ type: 'context', elements: [{ type: 'plain_text', text: `Reference: ${applicationId}` }] });
    const notification = await fetch(SLACK_CAREERS_WEBHOOK_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'New careers application · Business Development Partner', blocks }),
      signal: AbortSignal.timeout(10000)
    });
    slackDelivered = notification.ok && (await notification.text()).trim() === 'ok';
  } catch { /* The application is already safely in the inbox. */ }
  if (!slackDelivered) console.error('Careers Slack delivery failed; recover from info@studiotak.co', { applicationId });
  return res.status(200).json({ ok: true });
};
