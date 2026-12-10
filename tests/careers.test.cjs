const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../lib/careers.cjs');
const originalFetch = global.fetch;
const originalEnv = { ...process.env };
afterEach(() => { global.fetch = originalFetch; process.env = { ...originalEnv }; });

function application(overrides = {}) {
  return { name: 'Test Applicant', email: 'applicant@example.com', linkedin: 'https://www.linkedin.com/in/test', brands: 'Example brand — growth lead', agencyExperience: 'Yes', location: 'US', note: '', captchaToken: 'test-token', formStartedAt: Date.now() - 5000, ...overrides };
}
async function submit(body, method = 'POST') {
  let status = 200;
  const headers = {};
  return handler({ method, body }, {
    setHeader(key, value) { headers[key] = value; },
    status(value) { status = value; return this; },
    json(payload) { return { status, payload, headers }; }
  });
}
function setup({ captcha = {}, emailFailure = false, slackFailure = false } = {}) {
  process.env.RESEND_API_KEY = 'test';
  process.env.TURNSTILE_SECRET_KEY = 'test';
  process.env.SLACK_CAREERS_WEBHOOK_URL = 'https://hooks.slack.com/services/test';
  delete process.env.CAREERS_TURNSTILE_HOSTNAMES;
  const requests = [];
  global.fetch = async (url, options) => {
    requests.push({ url, ...options });
    if (url.includes('siteverify')) return Response.json({ success: true, hostname: 'campfireads.io', action: 'careers', ...captcha });
    if (url.includes('resend.com')) return emailFailure ? Response.json({ message: 'failed' }, { status: 503 }) : Response.json({ data: [{ id: 'internal' }, { id: 'thank-you' }] });
    return new Response(slackFailure ? 'failed' : 'ok', { status: slackFailure ? 503 : 200 });
  };
  return requests;
}

test('valid application sends the applicant receipt, inbox copy and complete Slack details', async () => {
  const requests = setup();
  const response = await submit(application({ note: 'A note', brands: 'x'.repeat(3000) }));
  assert.equal(response.status, 200);
  assert.equal(response.payload.ok, true);
  assert.equal(response.headers['Cache-Control'], 'no-store');
  assert.equal(requests.length, 3);
  const emails = JSON.parse(requests[1].body);
  assert.deepEqual(emails[0].to, ['info@studiotak.co']);
  assert.deepEqual(emails[1].to, ['applicant@example.com']);
  assert.equal(emails[1].from, 'Campfire by Studio Tak <info@studiotak.co>');
  assert.match(emails[1].text, /received your application/);
  const slack = JSON.parse(requests[2].body);
  assert.ok(slack.blocks.every((b) => !b.text || b.text.text.length <= 3000));
  assert.ok(slack.blocks.some((b) => b.text?.text.includes('A note')));
});

test('invalid or incomplete application cannot send messages', async () => {
  const requests = setup();
  for (const patch of [{ email: 'invalid' }, { linkedin: 'https://linkedin.com.evil.test/in/test' }, { agencyExperience: 'x' }, { location: '' }, { name: '' }, { brands: 'x'.repeat(3001) }, { formStartedAt: Date.now() + 1000 }, { captchaToken: '' }]) assert.equal((await submit(application(patch))).status, 400);
  assert.equal((await submit(null)).status, 400);
  assert.equal((await submit(application(), 'GET')).status, 405);
  assert.equal(requests.length, 0);
});

test('invalid CAPTCHA, hostname and action block delivery', async () => {
  for (const captcha of [{ success: false }, { hostname: 'other.test' }, { action: 'contact' }]) {
    const requests = setup({ captcha });
    assert.equal((await submit(application())).status, 400);
    assert.equal(requests.length, 1);
  }
});

test('missing configuration fails before sending anything', async () => {
  const requests = setup();
  delete process.env.SLACK_CAREERS_WEBHOOK_URL;
  assert.equal((await submit(application())).status, 503);
  assert.equal(requests.length, 0);
});

test('Resend failure does not report success or post to Slack', async () => {
  const requests = setup({ emailFailure: true });
  assert.equal((await submit(application())).status, 502);
  assert.equal(requests.length, 2);
});

test('Slack outage preserves accepted application and inbox backup', async () => {
  const requests = setup({ slackFailure: true });
  assert.equal((await submit(application())).payload.ok, true);
  assert.equal(requests.length, 3);
  assert.deepEqual(JSON.parse(requests[1].body)[0].to, ['info@studiotak.co']);
});

test('retry uses the same Resend key; changed application uses a new key', async () => {
  const requests = setup();
  await submit(application());
  await submit(application({ captchaToken: 'replacement-token' }));
  await submit(application({ brands: 'A different brand' }));
  const keys = requests.filter((r) => r.url.includes('resend.com')).map((r) => r.headers['Idempotency-Key']);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[0], keys[2]);
});

test('user input is escaped in email and remains plain text in Slack', async () => {
  const requests = setup();
  await submit(application({ name: '<script> Person', note: '<!channel>' }));
  assert.ok(!JSON.parse(requests[1].body)[1].html.includes('<script>'));
  const section = JSON.parse(requests[2].body).blocks.find((b) => b.text?.text.includes('<!channel>'));
  assert.equal(section.text.type, 'plain_text');
});
