'use server';

import { sendOwnerEmail } from '@/lib/email';

export type HelpResult = { ok: true } | { ok: false; message: string };

const MAX_NAME = 120;
const MAX_EMAIL = 254;
const MAX_ORDER = 40;
const MAX_BODY = 4000;

export async function submitHelpForm(data: {
  name: string;
  email: string;
  orderNumber?: string;
  body: string;
}): Promise<HelpResult> {
  const name = data.name.trim().slice(0, MAX_NAME);
  const email = data.email.trim().slice(0, MAX_EMAIL);
  const orderNumber = data.orderNumber?.trim().slice(0, MAX_ORDER) || '';
  const body = data.body.trim().slice(0, MAX_BODY);

  if (!name) return { ok: false, message: 'Please enter your name.' };
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { ok: false, message: 'Please enter a valid email address.' };
  if (!body) return { ok: false, message: 'Please write your message.' };

  const result = await sendOwnerEmail({
    subject: `Help enquiry from ${name}`,
    text: `From: ${name} <${email}>${orderNumber ? `\nOrder: ${orderNumber}` : ''}\n\n${body}`,
    replyTo: email,
  });

  if (!result.ok) {
    if (result.skipped) return { ok: false, message: 'Email is not configured yet. Please email us directly at notifications@adeclassic.com.' };
    return { ok: false, message: 'Could not send your message right now. Please try again or email notifications@adeclassic.com.' };
  }

  return { ok: true };
}
