import crypto from 'node:crypto';
import type { PaymentMethod } from '../src/types/commerce';

export interface PaymobConfig {
  apiKey: string;
  integrationIdCard: string;
  integrationIdWallet: string;
  iframeId: string;
  hmacSecret: string;
  env: 'sandbox' | 'live';
}

export function getPaymobConfig(): PaymobConfig {
  return {
    apiKey: process.env.PAYMOB_API_KEY || '',
    integrationIdCard: process.env.PAYMOB_INTEGRATION_ID_CARD || '',
    integrationIdWallet: process.env.PAYMOB_INTEGRATION_ID_WALLET || '',
    iframeId: process.env.PAYMOB_IFRAME_ID || '',
    hmacSecret: process.env.PAYMOB_HMAC_SECRET || '',
    env: process.env.PAYMOB_ENV === 'live' ? 'live' : 'sandbox',
  };
}

export function isPaymobConfigured(method?: PaymentMethod): boolean {
  const cfg = getPaymobConfig();
  if (!cfg.apiKey || !cfg.hmacSecret) return false;
  if (method === 'paymob_wallet') return Boolean(cfg.integrationIdWallet);
  if (method === 'paymob_card') return Boolean(cfg.integrationIdCard && cfg.iframeId);
  return Boolean((cfg.integrationIdCard && cfg.iframeId) || cfg.integrationIdWallet);
}

/**
 * Compute Paymob's official HMAC-SHA512 concatenated string for transaction callbacks.
 * Field order per Paymob Egypt documentation:
 * amount_cents, created_at, currency, error_occured, has_parent_transaction, id,
 * integration_id, is_3d_secure, is_auth, is_capture, is_refunded, is_standalone_payment,
 * is_voided, order.id, owner, pending, source_data.pan, source_data.sub_type,
 * source_data.type, success
 */
export function buildPaymobHmacPayload(obj: Record<string, any>): string {
  const orderObj = typeof obj.order === 'object' && obj.order !== null ? obj.order : {};
  const sourceData =
    typeof obj.source_data === 'object' && obj.source_data !== null ? obj.source_data : {};

  const parts = [
    obj.amount_cents ?? '',
    obj.created_at ?? '',
    obj.currency ?? '',
    obj.error_occured ?? false,
    obj.has_parent_transaction ?? false,
    obj.id ?? '',
    obj.integration_id ?? '',
    obj.is_3d_secure ?? false,
    obj.is_auth ?? false,
    obj.is_capture ?? false,
    obj.is_refunded ?? false,
    obj.is_standalone_payment ?? false,
    obj.is_voided ?? false,
    orderObj.id ?? obj['order.id'] ?? '',
    obj.owner ?? '',
    obj.pending ?? false,
    sourceData.pan ?? obj['source_data.pan'] ?? '',
    sourceData.sub_type ?? obj['source_data.sub_type'] ?? '',
    sourceData.type ?? obj['source_data.type'] ?? '',
    obj.success ?? false,
  ];

  return parts.map((v) => String(v)).join('');
}

export function computePaymobHmac(obj: Record<string, any>, secret: string): string {
  const concatenated = buildPaymobHmacPayload(obj);
  return crypto.createHmac('sha512', secret).update(concatenated).digest('hex');
}

export function verifyPaymobHmac(
  obj: Record<string, any>,
  receivedHmac: string,
  secretOverride?: string,
): boolean {
  const secret = secretOverride ?? getPaymobConfig().hmacSecret;
  if (!secret || !receivedHmac || typeof receivedHmac !== 'string') return false;
  const expected = computePaymobHmac(obj, secret);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(receivedHmac.toLowerCase(), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface PaymobInitiationResult {
  configured: boolean;
  env: 'sandbox' | 'live';
  paymobOrderId?: string;
  paymentToken?: string;
  iframeUrl?: string;
  redirectUrl?: string;
  error?: string;
}

export async function initiatePaymobPayment(params: {
  merchantOrderId: string;
  amountPiasters: number;
  method: 'paymob_card' | 'paymob_wallet';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  governorate: string;
  city: string;
  street: string;
  buildingNumber: string;
  walletMsisdn?: string;
}): Promise<PaymobInitiationResult> {
  const cfg = getPaymobConfig();
  if (!isPaymobConfigured(params.method)) {
    return {
      configured: false,
      env: cfg.env,
      error: 'PAYMOB_CREDENTIALS_MISSING',
    };
  }

  const integrationId =
    params.method === 'paymob_wallet' ? cfg.integrationIdWallet : cfg.integrationIdCard;

  try {
    // Step 1: Authenticate with Paymob API
    const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: cfg.apiKey }),
    });
    if (!authRes.ok) {
      throw new Error(`Paymob auth failed: ${authRes.status}`);
    }
    const authJson = (await authRes.json()) as { token: string };

    // Step 2: Register Order
    const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authJson.token,
        delivery_needed: false,
        amount_cents: String(params.amountPiasters),
        currency: 'EGP',
        merchant_order_id: params.merchantOrderId,
        items: [],
      }),
    });
    if (!orderRes.ok) {
      throw new Error(`Paymob order registration failed: ${orderRes.status}`);
    }
    const orderJson = (await orderRes.json()) as { id: number };

    const nameParts = params.customerName.trim().split(/\s+/);
    const firstName = nameParts[0] || 'Customer';
    const lastName = nameParts.slice(1).join(' ') || 'Egypt';

    // Step 3: Payment Key Request
    const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authJson.token,
        amount_cents: String(params.amountPiasters),
        expiration: 900,
        order_id: String(orderJson.id),
        currency: 'EGP',
        integration_id: Number(integrationId),
        lock_order_when_paid: true,
        billing_data: {
          apartment: 'NA',
          email: params.customerEmail,
          floor: 'NA',
          first_name: firstName,
          street: params.street,
          building: params.buildingNumber,
          phone_number: params.customerPhone,
          shipping_method: 'PKG',
          postal_code: '00000',
          city: params.city,
          country: 'EG',
          last_name: lastName,
          state: params.governorate,
        },
      }),
    });
    if (!keyRes.ok) {
      throw new Error(`Paymob payment key failed: ${keyRes.status}`);
    }
    const keyJson = (await keyRes.json()) as { token: string };

    if (params.method === 'paymob_wallet') {
      const walletRes = await fetch('https://accept.paymob.com/api/acceptance/payments/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: {
            identifier: params.walletMsisdn || params.customerPhone.replace('+2', ''),
            subtype: 'WALLET',
          },
          payment_token: keyJson.token,
        }),
      });
      if (!walletRes.ok) {
        throw new Error(`Paymob wallet initiation failed: ${walletRes.status}`);
      }
      const walletJson = (await walletRes.json()) as { redirect_url?: string };
      return {
        configured: true,
        env: cfg.env,
        paymobOrderId: String(orderJson.id),
        paymentToken: keyJson.token,
        redirectUrl: walletJson.redirect_url,
      };
    }

    return {
      configured: true,
      env: cfg.env,
      paymobOrderId: String(orderJson.id),
      paymentToken: keyJson.token,
      iframeUrl: `https://accept.paymob.com/api/acceptance/iframes/${cfg.iframeId}?payment_token=${keyJson.token}`,
    };
  } catch (err) {
    return {
      configured: true,
      env: cfg.env,
      error: err instanceof Error ? err.message : 'Paymob initiation error',
    };
  }
}
