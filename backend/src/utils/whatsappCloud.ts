import { env } from '../config/env';
import { formatLKR } from './currency';

export interface CustomerOrderReceiptParams {
  orderCode: string;
  customerName: string;
  customerPhoneLocal: string;
  whatsappPhoneInternational: string;
  itemsSummary: string;
  subtotal: number;
  deliveryCost: number;
  total: number;
  district: string;
  locale?: string;
}

/**
 * Builds a clean customer-facing receipt text (including Order Code & direct Track Order URL).
 */
export function buildCustomerReceiptMessage(params: CustomerOrderReceiptParams): string {
  const {
    orderCode,
    customerName,
    customerPhoneLocal,
    itemsSummary,
    subtotal,
    deliveryCost,
    total,
    district,
    locale = 'en',
  } = params;

  const baseOrigin = (env.FRONTEND_ORIGIN || 'https://shiftspares.lk').replace(/\/$/, '');
  const localePrefix = locale === 'si' || locale === 'ta' ? `/${locale}` : '';
  const trackUrl = `${baseOrigin}${localePrefix}/track-order?code=${encodeURIComponent(
    orderCode
  )}&phone=${encodeURIComponent(customerPhoneLocal.replace(/\s+/g, ''))}`;

  if (locale === 'si') {
    return [
      `✅ *ShiftLK Spares — ඇණවුම් තහවුරු කිරීම*`,
      `━━━━━━━━━━━━━━━━━━━`,
      `📦 *ඇණවුම් අංකය (Order ID):* *${orderCode}*`,
      `👤 *නම:* ${customerName}`,
      `🛒 *ඇණවුම් කළ අයිතම:*`,
      itemsSummary,
      `━━━━━━━━━━━━━━━━━━━`,
      `💰 අයිතම එකතුව: ${formatLKR(subtotal, 'si')}`,
      `🚚 ප්‍රවාහන ගාස්තුව (${district}): ${formatLKR(deliveryCost, 'si')}`,
      `💳 *මුළු මුදල:* *${formatLKR(total, 'si')}*`,
      `━━━━━━━━━━━━━━━━━━━`,
      `🔍 *ඕනෑම වෙලාවක Order Status බලන්න:*`,
      trackUrl,
      ``,
      `ස්තූතියි! — *ShiftLK Spares* 🏍️⚡`,
    ].join('\n');
  }

  if (locale === 'ta') {
    return [
      `✅ *ShiftLK Spares — ஓடர் உறுதிப்படுத்தல்*`,
      `━━━━━━━━━━━━━━━━━━━`,
      `📦 *ஓடர் இலக்கம் (Order ID):* *${orderCode}*`,
      `👤 *பெயர்:* ${customerName}`,
      `🛒 *ஓடர் செய்த பொருட்கள்:*`,
      itemsSummary,
      `━━━━━━━━━━━━━━━━━━━`,
      `💰 பொருட்கள் மொத்தம்: ${formatLKR(subtotal, 'ta')}`,
      `🚚 விநியோகக் கட்டணம் (${district}): ${formatLKR(deliveryCost, 'ta')}`,
      `💳 *மொத்தத் தொகை:* *${formatLKR(total, 'ta')}*`,
      `━━━━━━━━━━━━━━━━━━━`,
      `🔍 *எப்போது வேண்டுமானாலும் Order Status பார்க்க:*`,
      trackUrl,
      ``,
      `நன்றி! — *ShiftLK Spares* 🏍️⚡`,
    ].join('\n');
  }

  return [
    `✅ *ShiftLK Spares — Order Confirmation*`,
    `━━━━━━━━━━━━━━━━━━━`,
    `📦 *Order ID:* *${orderCode}*`,
    `👤 *Customer:* ${customerName}`,
    `🛒 *Items:*`,
    itemsSummary,
    `━━━━━━━━━━━━━━━━━━━`,
    `💰 Subtotal: ${formatLKR(subtotal, 'en')}`,
    `🚚 Delivery (${district}): ${formatLKR(deliveryCost, 'en')}`,
    `💳 *Total Paid:* *${formatLKR(total, 'en')}*`,
    `━━━━━━━━━━━━━━━━━━━`,
    `🔍 *Track your order anytime:*`,
    trackUrl,
    ``,
    `Thank you for ordering from *ShiftLK Spares*! 🏍️⚡`,
  ].join('\n');
}

export function buildCustomerWhatsAppSaveUrl(
  whatsappPhoneInternational: string,
  message: string
): string {
  const digits = whatsappPhoneInternational.replace(/[^0-9]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Automatically sends the order receipt & Track Order link to the customer's WhatsApp
 * via Meta WhatsApp Cloud API if `WHATSAPP_CLOUD_ACCESS_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID`
 * are configured in `.env`. Never throws — gracefully skips when not configured.
 */
export async function sendCustomerOrderConfirmationWhatsApp(
  params: CustomerOrderReceiptParams
): Promise<{ sent: boolean; skipped?: boolean; error?: string; message: string; saveUrl: string }> {
  const message = buildCustomerReceiptMessage(params);
  const saveUrl = buildCustomerWhatsAppSaveUrl(params.whatsappPhoneInternational, message);

  const token = env.WHATSAPP_CLOUD_ACCESS_TOKEN?.trim();
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!token || !phoneNumberId) {
    return { sent: false, skipped: true, message, saveUrl };
  }

  const recipientDigits = params.whatsappPhoneInternational.replace(/[^0-9]/g, '');
  if (!recipientDigits) {
    return { sent: false, skipped: true, message, saveUrl };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);

    const apiVersion = env.WHATSAPP_API_VERSION || 'v21.0';
    const endpoint = `https://graph.facebook.com/${apiVersion}/${encodeURIComponent(
      phoneNumberId
    )}/messages`;

    const res = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipientDigits,
        type: 'text',
        text: {
          preview_url: true,
          body: message,
        },
      }),
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errText = await res.text().catch(() => `HTTP ${res.status}`);
      return { sent: false, error: errText, message, saveUrl };
    }

    return { sent: true, message, saveUrl };
  } catch (err: any) {
    return {
      sent: false,
      error: err?.message || 'WhatsApp Cloud API request failed',
      message,
      saveUrl,
    };
  }
}
