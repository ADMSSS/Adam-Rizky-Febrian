import type { ContactMessageDTO } from '@/lib/types';

export async function sendContactEmailNotification(
  message: ContactMessageDTO
): Promise<boolean> {
  const apiKey = (process.env.RESEND_API_KEY ?? '').trim();
  const to = (process.env.CONTACT_NOTIFY_TO ?? '').trim();
  const from =
    (process.env.CONTACT_NOTIFY_FROM ?? '').trim() ||
    'Portfolio Contact <onboarding@resend.dev>';

  if (!apiKey || !to) {
    return false;
  }

  const cleanHeader = (value: string) => value.replace(/[\r\n]+/g, ' ').trim();

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: message.email,
        subject: `[Portfolio] ${cleanHeader(message.inquiryType)} from ${cleanHeader(message.name)}`,
        text: [
          `Name: ${message.name}`,
          `Email: ${message.email}`,
          `Inquiry: ${message.inquiryType}`,
          '',
          message.message,
        ].join('\n'),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
