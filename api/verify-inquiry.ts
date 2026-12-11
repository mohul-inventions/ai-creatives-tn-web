import { verifyAndConsumeToken } from './_lib/verification.js';

interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  send: (body: string) => void;
  redirect: (statusOrUrl: number | string, url?: string) => void;
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).send('Method Not Allowed');
  }

  const rawToken = req.query?.token;
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken;
  const verificationSecret = process.env.VERIFICATION_SECRET?.trim();
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const senderEmail = process.env.VERIFICATION_FROM_EMAIL?.trim() || 'AI CREATIVES TN <onboarding@resend.dev>';
  const agencyEmail = process.env.AGENCY_INBOX_EMAIL?.trim() || 'aicreativestn@gmail.com';

  if (!token || !verificationSecret || !resendApiKey) {
    return res.status(400).send('Invalid or unconfigured verification request.');
  }

  const verified = verifyAndConsumeToken(token, verificationSecret);
  if (!verified.ok || !verified.payload) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(400).send(`
      <!doctype html>
      <html lang="en">
        <body style="background:#050505;color:#fff;font-family:Cambria,Georgia,serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;">
          <div style="max-width:480px;border:1px solid rgba(160,32,240,0.4);border-radius:16px;padding:32px;background:#0b0b10;">
            <h1 style="margin:0 0 12px;font-size:24px;">Verification Failed</h1>
            <p style="color:#a1a1aa;line-height:1.6;">${verified.error || 'Invalid or expired link.'}</p>
            <a href="/#contact" style="display:inline-block;margin-top:16px;padding:10px 20px;border-radius:999px;background:#a020f0;color:#fff;text-decoration:none;">Return to Contact Form</a>
          </div>
        </body>
      </html>
    `);
  }

  const { name, businessName, email, phone, service, description } = verified.payload;

  const forwardRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: senderEmail,
      to: [agencyEmail],
      reply_to: email,
      subject: `[Email + OTP Verified] ${service} — ${businessName}`,
      text: [
        'Verified Project Inquiry — AI CREATIVES TN',
        `Name: ${name}`,
        `Business: ${businessName}`,
        `Verified Email: ${email}`,
        `Verified Mobile: ${phone}`,
        `Service Required: ${service}`,
        '',
        'Project Description:',
        description,
      ].join('\n'),
    }),
  });

  if (!forwardRes.ok) {
    return res.status(502).send('Email verified, but forwarding to agency inbox failed. Please contact aicreativestn@gmail.com.');
  }

  return res.redirect(302, '/?verified=1#contact');
}
