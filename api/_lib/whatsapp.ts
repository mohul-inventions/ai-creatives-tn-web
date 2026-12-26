function cleanEnv(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.replace(/[\r\n]/g, '').trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function getWhatsAppCloudConfig() {
  const accessToken = cleanEnv(process.env.WHATSAPP_CLOUD_ACCESS_TOKEN);
  const phoneNumberId = cleanEnv(process.env.WHATSAPP_PHONE_NUMBER_ID);
  const adminNotifyNumber = cleanEnv(process.env.WHATSAPP_VERIFY_NUMBER).replace(/\D/g, '');
  const appSecret = cleanEnv(process.env.WHATSAPP_APP_SECRET);
  const webhookVerifyToken = cleanEnv(process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN);

  return {
    accessToken,
    phoneNumberId,
    adminNotifyNumber,
    appSecret,
    webhookVerifyToken,
    isOutboundConfigured: Boolean(accessToken && phoneNumberId),
  };
}

export async function sendWhatsAppTextMessage(
  toDigits: string,
  bodyText: string,
): Promise<{ ok: boolean; error?: string }> {
  const { accessToken, phoneNumberId } = getWhatsAppCloudConfig();
  const recipient = toDigits.replace(/\D/g, '');

  if (!accessToken || !phoneNumberId) {
    return {
      ok: false,
      error:
        'WHATSAPP_CLOUD_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID are not configured on the server.',
    };
  }

  if (!recipient) {
    return { ok: false, error: 'Recipient WhatsApp number is missing.' };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: recipient,
          type: 'text',
          text: {
            preview_url: false,
            body: bodyText,
          },
        }),
      },
    );

    if (!res.ok) {
      const errData = (await res.json().catch(() => null)) as
        | { error?: { message?: string } }
        | null;
      return {
        ok: false,
        error: errData?.error?.message || `WhatsApp Cloud API failed (HTTP ${res.status}).`,
      };
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'WhatsApp Cloud API network error.',
    };
  }
}

export function buildAdminVerifiedNotificationText(lead: {
  name: string;
  businessName: string;
  verifiedPhone: string;
  service: string;
  verifiedAtIso: string;
}): string {
  return [
    'AI CREATIVES TN — New Verified Enquiry',
    `Customer Name: ${lead.name}`,
    `Business Name: ${lead.businessName}`,
    `Verified WhatsApp: ${lead.verifiedPhone}`,
    `Requested Service: ${lead.service}`,
    `Verified At: ${lead.verifiedAtIso}`,
    'Verification Status: VERIFIED',
  ].join('\n');
}
