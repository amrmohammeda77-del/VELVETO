import type { Language, OrderStatus, PaymentStatus } from '../types/commerce';

/**
 * Normalize Egyptian mobile numbers to +201XXXXXXXXX.
 * Accepts 010/011/012/015 formats with optional +20 or 0020 or spaces/dashes.
 */
export function normalizeEgyptPhone(raw: string): string | null {
  const cleaned = String(raw || '').replace(/[\s\-()]/g, '');
  let digits = cleaned;
  if (digits.startsWith('+20')) {
    digits = '0' + digits.slice(3);
  } else if (digits.startsWith('0020')) {
    digits = '0' + digits.slice(4);
  } else if (digits.startsWith('20') && digits.length === 12) {
    digits = '0' + digits.slice(2);
  }
  if (!/^01[0125][0-9]{8}$/.test(digits)) {
    return null;
  }
  return `+2${digits}`;
}

export function isValidEgyptPhone(raw: string): boolean {
  return normalizeEgyptPhone(raw) !== null;
}

/**
 * Format integer minor units (piasters) into EGP without floating-point arithmetic errors.
 */
export function formatEGP(piasters: number, lang: Language = 'ar'): string {
  const safe = Number.isFinite(piasters) ? Math.round(piasters) : 0;
  const whole = Math.floor(Math.abs(safe) / 100);
  const frac = Math.abs(safe) % 100;
  const sign = safe < 0 ? '-' : '';
  const formattedWhole = whole.toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG');
  const formattedFrac = frac > 0 ? `.${frac.toString().padStart(2, '0')}` : '';
  return lang === 'ar'
    ? `${sign}${formattedWhole}${formattedFrac} ج.م.`
    : `${sign}${formattedWhole}${formattedFrac} EGP`;
}

export function piastersToEgpNumber(piasters: number): number {
  return Math.round(piasters) / 100;
}

export function egpToPiasters(egp: number): number {
  return Math.round(egp * 100);
}

export function formatBottleSize(sizeMl: number, label: string, lang: Language): string {
  if (sizeMl > 1) {
    return lang === 'ar' ? `${sizeMl} مللي` : `${sizeMl} ml`;
  }
  return label;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, { ar: string; en: string }> = {
  pending: { ar: 'قيد المراجعة', en: 'Pending' },
  awaiting_payment: { ar: 'بانتظار الدفع', en: 'Awaiting Payment' },
  payment_confirmed: { ar: 'تم تأكيد الدفع', en: 'Payment Confirmed' },
  confirmed: { ar: 'مؤكد', en: 'Confirmed' },
  processing: { ar: 'جاري التجهيز', en: 'Processing' },
  preparing: { ar: 'يتم التغليف', en: 'Preparing' },
  shipped: { ar: 'تم الشحن', en: 'Shipped' },
  out_for_delivery: { ar: 'في الطريق إليك', en: 'Out for Delivery' },
  delivered: { ar: 'تم التوصيل', en: 'Delivered' },
  cancelled: { ar: 'ملغي', en: 'Cancelled' },
  returned: { ar: 'مرتجع', en: 'Returned' },
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, { ar: string; en: string }> = {
  unpaid: { ar: 'غير مدفوع', en: 'Unpaid' },
  pending: { ar: 'قيد التحصيل / الانتظار', en: 'Pending Collection' },
  paid: { ar: 'مدفوع', en: 'Paid' },
  failed: { ar: 'فشل الدفع', en: 'Failed' },
  refunded: { ar: 'مسترد', en: 'Refunded' },
  partially_refunded: { ar: 'مسترد جزئياً', en: 'Partially Refunded' },
};

export const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'processing', 'cancelled'],
  awaiting_payment: ['payment_confirmed', 'confirmed', 'cancelled'],
  payment_confirmed: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'preparing', 'cancelled'],
  processing: ['preparing', 'shipped', 'cancelled'],
  preparing: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery', 'delivered', 'returned'],
  out_for_delivery: ['delivered', 'returned'],
  delivered: ['returned'],
  cancelled: [],
  returned: [],
};
