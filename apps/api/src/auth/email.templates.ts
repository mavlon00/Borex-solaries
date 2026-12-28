interface EmailContent {
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character]!;
  });
}

function layout(
  title: string,
  content: string,
  footer = 'If you did not request this, you can safely ignore this email.',
): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;background:#f3f6f8;color:#17212b;font-family:Arial,Helvetica,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f6f8;padding:32px 16px">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e5eaee;border-radius:16px">
          <tr><td style="padding:32px 36px 12px">
            <div style="font-size:22px;font-weight:700;letter-spacing:1px;color:#116466">BOREX</div>
          </td></tr>
          <tr><td style="padding:12px 36px 36px;font-size:16px;line-height:1.65">
            ${content}
            <p style="margin:28px 0 0;color:#65727e;font-size:13px">${escapeHtml(footer)}</p>
          </td></tr>
        </table>
        <p style="margin:18px 0 0;color:#75818b;font-size:12px">Borex · Secure solar planning</p>
      </td></tr>
    </table>
  </body>
</html>`;
}

function button(label: string, url: string): string {
  return `<p style="margin:26px 0"><a href="${escapeHtml(url)}" style="display:inline-block;padding:13px 22px;border-radius:8px;background:#116466;color:#ffffff;font-weight:700;text-decoration:none">${escapeHtml(label)}</a></p>`;
}

export function verificationEmail(
  name: string,
  verificationUrl: string,
): EmailContent {
  const safeName = escapeHtml(name);
  return {
    html: layout(
      'Verify your email address',
      `<h1 style="margin:0 0 12px;font-size:24px;line-height:1.3">Confirm your email</h1>
       <p>Hello ${safeName},</p>
       <p>Thanks for creating a Borex account. Confirm this address to keep your account details up to date.</p>
       ${button('Verify email address', verificationUrl)}
       <p style="color:#65727e;font-size:13px">This link expires in 24 hours and can only be used once.</p>`,
    ),
    text: `Hello ${name},\n\nThanks for creating a Borex account. Confirm your email address:\n${verificationUrl}\n\nThis link expires in 24 hours and can only be used once.\n\nIf you did not request this, you can safely ignore this email.\nBorex · Secure solar planning`,
  };
}

export function passwordResetEmail(resetUrl: string): EmailContent {
  return {
    html: layout(
      'Reset your password',
      `<h1 style="margin:0 0 12px;font-size:24px;line-height:1.3">Reset your password</h1>
       <p>We received a request to reset the password for your Borex account.</p>
       ${button('Choose a new password', resetUrl)}
       <p style="color:#65727e;font-size:13px">This link expires in 30 minutes and can only be used once.</p>`,
    ),
    text: `We received a request to reset the password for your Borex account.\n\nChoose a new password:\n${resetUrl}\n\nThis link expires in 30 minutes and can only be used once.\n\nIf you did not request this, you can safely ignore this email.\nBorex · Secure solar planning`,
  };
}

export function passwordChangedEmail(name: string): EmailContent {
  return {
    html: layout(
      'Password changed',
      `<h1 style="margin:0 0 12px;font-size:24px;line-height:1.3">Password updated</h1>
       <p>Hello ${escapeHtml(name)},</p>
       <p>The password for your Borex account was just changed. All existing sessions have been signed out.</p>`,
      'If you did not make this change, reset your password immediately.',
    ),
    text: `Hello ${name},\n\nThe password for your Borex account was just changed. All existing sessions have been signed out.\n\nIf you did not make this change, use the password recovery flow immediately.\nBorex · Secure solar planning`,
  };
}
