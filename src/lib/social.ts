import type { StoreSettings } from '../types/commerce';

export type SocialPlatform = 'whatsapp' | 'instagram' | 'tiktok' | 'facebook';

export interface SocialLinkItem {
  platform: SocialPlatform;
  labelAr: string;
  labelEn: string;
  href: string;
  displayValue: string;
}

const UNSAFE_SCHEME_RE = /^(javascript|data|vbscript|file):/i;

/**
 * Validates external URLs safely and blocks javascript:, data:, vbscript:, etc.
 */
export function sanitizeExternalUrl(raw: string | undefined | null): string | null {
  const trimmed = String(raw || '').trim();
  if (!trimmed || UNSAFE_SCHEME_RE.test(trimmed)) return null;
  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const url = new URL(candidate);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function buildWhatsappHref(rawNumber: string | undefined | null): string | null {
  const raw = String(rawNumber || '').trim();
  if (!raw || UNSAFE_SCHEME_RE.test(raw)) return null;
  if (/^https?:\/\//i.test(raw)) {
    return sanitizeExternalUrl(raw);
  }
  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) return null;
  // Normalize Egyptian local numbers 01XXXXXXXXX -> 201XXXXXXXXX
  if (digits.startsWith('01') && digits.length === 11) {
    digits = `2${digits}`;
  } else if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  return `https://wa.me/${digits}`;
}

export function buildWhatsappOrderHref(
  rawNumber: string | undefined | null,
  message: string,
): string | null {
  const href = buildWhatsappHref(rawNumber);
  if (!href) return null;

  const url = new URL(href);
  if (url.hostname !== 'wa.me') return null;
  url.searchParams.set('text', message);
  return url.toString();
}

export function buildInstagramHref(rawHandleOrUrl: string | undefined | null): string | null {
  const raw = String(rawHandleOrUrl || '').trim();
  if (!raw || UNSAFE_SCHEME_RE.test(raw)) return null;
  if (/^https?:\/\//i.test(raw) || raw.toLowerCase().includes('instagram.com')) {
    return sanitizeExternalUrl(raw);
  }
  const cleanHandle = raw.replace(/^@+/, '').replace(/[^\w.]/g, '');
  if (!cleanHandle) return null;
  return `https://www.instagram.com/${cleanHandle}/`;
}

export function buildTiktokHref(rawHandleOrUrl: string | undefined | null): string | null {
  const raw = String(rawHandleOrUrl || '').trim();
  if (!raw || UNSAFE_SCHEME_RE.test(raw)) return null;
  if (/^https?:\/\//i.test(raw) || raw.toLowerCase().includes('tiktok.com')) {
    return sanitizeExternalUrl(raw);
  }
  const cleanHandle = raw.replace(/^@+/, '').replace(/[^\w.]/g, '');
  if (!cleanHandle) return null;
  return `https://www.tiktok.com/@${cleanHandle}`;
}

export function buildFacebookHref(rawHandleOrUrl: string | undefined | null): string | null {
  const raw = String(rawHandleOrUrl || '').trim();
  if (!raw || UNSAFE_SCHEME_RE.test(raw)) return null;
  if (
    /^https?:\/\//i.test(raw) ||
    raw.toLowerCase().includes('facebook.com') ||
    raw.toLowerCase().includes('fb.com')
  ) {
    return sanitizeExternalUrl(raw);
  }
  const cleanPage = raw.replace(/^[@/]+/, '').replace(/[^a-zA-Z0-9._-]/g, '');
  if (!cleanPage) return null;
  return `https://www.facebook.com/${cleanPage}`;
}

export function getConfiguredSocialLinks(
  settings: Pick<StoreSettings, 'whatsappNumber' | 'instagramHandle' | 'tiktokUrl' | 'facebookUrl'>,
): SocialLinkItem[] {
  const items: SocialLinkItem[] = [];

  const waHref = buildWhatsappHref(settings.whatsappNumber);
  if (waHref) {
    items.push({
      platform: 'whatsapp',
      labelAr: 'واتساب',
      labelEn: 'WhatsApp',
      href: waHref,
      displayValue: settings.whatsappNumber.trim(),
    });
  }

  const igHref = buildInstagramHref(settings.instagramHandle);
  if (igHref) {
    items.push({
      platform: 'instagram',
      labelAr: 'إنستجرام',
      labelEn: 'Instagram',
      href: igHref,
      displayValue: (settings.instagramHandle || '').trim(),
    });
  }

  const ttHref = buildTiktokHref(settings.tiktokUrl);
  if (ttHref) {
    items.push({
      platform: 'tiktok',
      labelAr: 'تيك توك',
      labelEn: 'TikTok',
      href: ttHref,
      displayValue: (settings.tiktokUrl || '').trim(),
    });
  }

  const fbHref = buildFacebookHref(settings.facebookUrl);
  if (fbHref) {
    items.push({
      platform: 'facebook',
      labelAr: 'فيسبوك',
      labelEn: 'Facebook',
      href: fbHref,
      displayValue: (settings.facebookUrl || '').trim(),
    });
  }

  return items;
}
