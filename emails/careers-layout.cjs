const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function careersLayout({ title, preheader, content, footer }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>@media only screen and (max-width:480px){.email-pad{padding-left:24px!important;padding-right:24px!important}.email-title{font-size:36px!important}}</style>
</head>
<body style="margin:0;padding:0;background:#f9f7f6;color:#1b1817;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f9f7f6" style="width:100%;background:#f9f7f6;">
    <tr><td align="center" style="padding:32px 16px 48px;">
      <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#ffffff" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #d9d5d3;border-radius:12px;">
        <tr><td class="email-pad" style="padding:28px 32px 24px;border-bottom:1px solid #e5e2e0;">
          <a href="https://campfireads.io" style="text-decoration:none;"><img src="https://campfire.studiotak.co/brand/campfire-dark.png" width="160" alt="Campfire" style="display:block;width:160px;max-width:100%;height:auto;border:0;outline:none;text-decoration:none;"></a>
        </td></tr>
        <tr><td class="email-pad" style="padding:32px 32px 0;">
          <p style="margin:0 0 14px;color:#c94e00;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;letter-spacing:1.5px;line-height:1.4;text-transform:uppercase;">Campfire / Careers</p>
          <h1 class="email-title" style="margin:0;color:#1b1817;font-family:Georgia,'Times New Roman',serif;font-size:42px;font-weight:400;letter-spacing:-1.4px;line-height:1.12;">${escapeHtml(title)}</h1>
        </td></tr>
        <tr><td class="email-pad" style="padding:26px 32px 32px;color:#3e3a38;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.65;">${content}</td></tr>
        <tr><td class="email-pad" style="padding:0 32px 30px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-top:1px solid #e5e2e0;"><tr><td style="padding-top:22px;color:#6a6664;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;">
            <p style="margin:0 0 10px;font-weight:700;color:#3e3a38;">Campfire by Studio Tak</p>
            <p style="margin:0 0 10px;">${escapeHtml(footer)}</p>
            <p style="margin:0;"><a href="https://campfireads.io/privacy/" style="color:#6a6664;text-decoration:underline;">Privacy Policy</a><span style="color:#cdc8c5;">&nbsp; · &nbsp;</span><a href="https://www.studiotak.co/terms-of-service" style="color:#6a6664;text-decoration:underline;">Terms of Service</a></p>
          </td></tr></table>
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`;
}

module.exports = { careersLayout, escapeHtml };
