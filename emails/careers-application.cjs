const { careersLayout, escapeHtml } = require('./careers-layout.cjs');

module.exports = function careersApplication(details, applicationId) {
  const rows = details.map(([label, value]) => `<tr><td style="padding:16px 0;border-bottom:1px solid #e5e2e0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;overflow-wrap:anywhere;word-break:break-word;"><p style="margin:0 0 5px;color:#6a6664;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;">${escapeHtml(label)}</p><p style="margin:0;color:#1b1817;">${escapeHtml(value).replace(/\n/g, '<br>')}</p></td></tr>`).join('');
  return careersLayout({
    title: 'New careers application.',
    preheader: 'A new Business Development Partner application has arrived.',
    content: `<p style="margin:0 0 8px;">New application for <strong>Business Development Partner</strong>. Reply to this email to contact the applicant.</p><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${rows}</table><p style="margin:24px 0 0;color:#6a6664;font-size:11px;line-height:1.5;word-break:break-all;">Reference: ${escapeHtml(applicationId)}</p>`,
    footer: 'Internal application copy · Campfire careers'
  });
};
