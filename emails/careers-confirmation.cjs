const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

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
    html: `<div style="background:#f7f4ef;padding:32px 16px"><div style="max-width:560px;margin:auto;background:#fff;padding:32px;font-family:Arial,sans-serif;color:#202020;font-size:16px;line-height:1.6"><p style="font-size:22px;font-weight:700">Campfire Ads</p>${paragraphs.map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`).join('')}</div></div>`
  };
};
