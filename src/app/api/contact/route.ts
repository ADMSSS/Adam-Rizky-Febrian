import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/http/api-error';
import { sendContactEmailNotification } from '@/lib/mail/notify';
import { createMessage } from '@/lib/repositories/messages';
import { createRateLimiter, extractClientIp } from '@/lib/security/rate-limit';
import { contactMessageSchema } from '@/lib/validation/schemas';

const contactLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
});

export function resetContactRateLimiter(): void {
  contactLimiter.reset();
}

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const limit = contactLimiter.check(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { success: false, error: 'Too many messages sent. Please wait a few minutes.' },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid JSON payload.' },
      { status: 400 }
    );
  }

  try {
    const parsed = contactMessageSchema.parse(body);

    // Honeypot triggered: silently drop spam without leaking signal
    if (parsed.website && parsed.website.trim().length > 0) {
      return NextResponse.json({ success: true, data: { received: true } });
    }

    const saved = await createMessage(parsed);
    void sendContactEmailNotification(saved);

    return NextResponse.json(
      { success: true, data: { id: saved.id, createdAt: saved.createdAt } },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
