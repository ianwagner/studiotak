const { careersLayout, escapeHtml } = require('./careers-layout.cjs');

module.exports = function careersConfirmation(name) {
  const greeting = `Hi ${name.split(/\s+/)[0]},`;
  const paragraphs = [
    greeting,
    'Thanks for applying to be a Business Development Partner at Campfire Ads. We’ve received your application.',
    'We read every application. If your experience and network look like a good fit, we’ll reach out to arrange a call.',
    'Thanks for taking the time to tell us about yourself.',
    'The Campfire team\nby Studio Tak'
  ];
  return {
    subject: 'Thanks for applying to Campfire Ads',
    text: paragraphs.join('\n\n'),
    html: careersLayout({
      title: 'Thanks for applying.',
      preheader: 'Your Business Development Partner application is in. Here’s what happens next.',
      content: `${paragraphs.slice(0, 2).map((p) => `<p style="margin:0 0 20px;">${escapeHtml(p)}</p>`).join('')}
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#fff4eb" style="margin:24px 0;background:#fff4eb;border-left:3px solid #ff700b;"><tr><td style="padding:18px 20px;color:#3e3a38;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;"><p style="margin:0 0 4px;font-weight:700;">What happens next</p><p style="margin:0;">${escapeHtml(paragraphs[2])}</p></td></tr></table>
        <p style="margin:0 0 20px;">${escapeHtml(paragraphs[3])}</p>
        <p style="margin:0;">The Campfire team</p>`,
      footer: 'You’re receiving this because you applied for a role at Campfire Ads.'
    })
  };
};
