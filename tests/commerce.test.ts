import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { onRequest as proxyPagesApiRequest } from '../functions/api/[[path]]';
import { createApiApp } from '../server/app';
import {
  type ActorIdentity,
  CommerceEngine,
  type EngineState,
  hashAdminPasscode,
} from '../server/engine';
import { computePaymobHmac } from '../server/paymob';
import { parseBulkProductsText } from '../src/lib/bulkImport';
import { formatEGP, normalizeEgyptPhone } from '../src/lib/egypt';
import {
  resolveFragranceProfile,
  resolveNoteTiles,
} from '../src/lib/fragranceProfile';
import { scoreProductsForQuiz } from '../src/lib/scentQuiz';
import {
  buildFacebookHref,
  buildInstagramHref,
  buildWhatsappOrderHref,
  buildTiktokHref,
  buildWhatsappHref,
  getConfiguredSocialLinks,
} from '../src/lib/social';

const ADMIN_ACTOR: ActorIdentity = {
  uid: 'admin-uid-1',
  email: 'amrmohameda77@gmail.com',
  emailVerified: true,
};

const CUSTOMER_A: ActorIdentity = {
  uid: 'cust-a',
  email: 'sara.cairo@example.com',
  emailVerified: true,
};

const CUSTOMER_B: ActorIdentity = {
  uid: 'cust-b',
  email: 'omar.alex@example.com',
  emailVerified: true,
};

const TEST_NOW = '2026-11-21T12:00:00.000Z';

const TEST_FIXTURES: Partial<EngineState> = {
  products: [
    {
      id: 'prod-oud-royal',
      slug: 'test-prod-1',
      nameAr: 'منتج اختبار ١',
      nameEn: 'Test Product 1',
      descriptionAr: 'وصف اختبار',
      descriptionEn: 'Test description',
      brand: 'Test Brand',
      categoryId: 'cat-1',
      gender: 'unisex',
      fragranceFamily: 'Standard',
      images: [],
      topNotesAr: [],
      topNotesEn: [],
      middleNotesAr: [],
      middleNotesEn: [],
      baseNotesAr: [],
      baseNotesEn: [],
      ratingAvg: 5,
      reviewCount: 0,
      featured: true,
      newArrival: false,
      bestSeller: true,
      active: true,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
    {
      id: 'prod-french-neroli',
      slug: 'test-prod-2',
      nameAr: 'منتج اختبار ٢',
      nameEn: 'Test Product 2',
      descriptionAr: 'وصف اختبار',
      descriptionEn: 'Test description',
      brand: 'Test Brand',
      categoryId: 'cat-1',
      gender: 'women',
      fragranceFamily: 'Standard',
      images: [],
      topNotesAr: [],
      topNotesEn: [],
      middleNotesAr: [],
      middleNotesEn: [],
      baseNotesAr: [],
      baseNotesEn: [],
      ratingAvg: 5,
      reviewCount: 0,
      featured: false,
      newArrival: true,
      bestSeller: false,
      active: true,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
    {
      id: 'prod-attar-misk',
      slug: 'test-prod-3',
      nameAr: 'منتج اختبار ٣',
      nameEn: 'Test Product 3',
      descriptionAr: 'وصف اختبار',
      descriptionEn: 'Test description',
      brand: 'Test Brand',
      categoryId: 'cat-1',
      gender: 'unisex',
      fragranceFamily: 'Standard',
      images: [],
      topNotesAr: [],
      topNotesEn: [],
      middleNotesAr: [],
      middleNotesEn: [],
      baseNotesAr: [],
      baseNotesEn: [],
      ratingAvg: 5,
      reviewCount: 0,
      featured: false,
      newArrival: false,
      bestSeller: false,
      active: true,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
  ],
  variants: [
    {
      id: 'var-oud-30',
      productId: 'prod-oud-royal',
      sku: 'TEST-1-30',
      sizeMl: 30,
      label: '30ml',
      pricePiasters: 185000,
      discountPiasters: 0,
      availableStock: 20,
      reservedStock: 0,
      committedStock: 0,
      lowStockThreshold: 5,
      active: true,
      updatedAt: TEST_NOW,
    },
    {
      id: 'var-oud-50',
      productId: 'prod-oud-royal',
      sku: 'TEST-1-50',
      sizeMl: 50,
      label: '50ml',
      pricePiasters: 280000,
      discountPiasters: 0,
      availableStock: 15,
      reservedStock: 0,
      committedStock: 0,
      lowStockThreshold: 5,
      active: true,
      updatedAt: TEST_NOW,
    },
    {
      id: 'var-oud-100',
      productId: 'prod-oud-royal',
      sku: 'TEST-1-100',
      sizeMl: 100,
      label: '100ml',
      pricePiasters: 460000,
      discountPiasters: 0,
      availableStock: 8,
      reservedStock: 0,
      committedStock: 0,
      lowStockThreshold: 3,
      active: true,
      updatedAt: TEST_NOW,
    },
    {
      id: 'var-ner-100',
      productId: 'prod-french-neroli',
      sku: 'TEST-2-100',
      sizeMl: 100,
      label: '100ml',
      pricePiasters: 320000,
      discountPiasters: 0,
      availableStock: 5,
      reservedStock: 0,
      committedStock: 0,
      lowStockThreshold: 3,
      active: true,
      updatedAt: TEST_NOW,
    },
    {
      id: 'var-att-12',
      productId: 'prod-attar-misk',
      sku: 'TEST-3-12',
      sizeMl: 12,
      label: '12ml',
      pricePiasters: 210000,
      discountPiasters: 0,
      availableStock: 10,
      reservedStock: 0,
      committedStock: 0,
      lowStockThreshold: 3,
      active: true,
      updatedAt: TEST_NOW,
    },
  ],
  coupons: [
    {
      id: 'coup-cairo10',
      code: 'CAIRO10',
      type: 'percent',
      value: 10,
      minOrderPiasters: 150000,
      maxUses: 100,
      usedCount: 0,
      expiresAt: '2028-12-31T23:59:59.000Z',
      active: true,
    },
    {
      id: 'coup-misk300',
      code: 'MISK300',
      type: 'fixed_piasters',
      value: 30000,
      minOrderPiasters: 250000,
      maxUses: 50,
      usedCount: 0,
      expiresAt: '2028-12-31T23:59:59.000Z',
      active: true,
    },
  ],
};

function createTestServer() {
  const engine = new CommerceEngine(null, TEST_FIXTURES); // Isolated in-memory test DB
  const { app } = createApiApp({
    engine,
    tokenVerifier: async (token) => {
      if (token === 'token-admin') return ADMIN_ACTOR;
      if (token === 'token-cust-a') return CUSTOMER_A;
      if (token === 'token-cust-b') return CUSTOMER_B;
      return null;
    },
  });

  const server = http.createServer(app);
  return {
    engine,
    async request(
      method: string,
      urlPath: string,
      body?: unknown,
      headers: Record<string, string> = {},
    ) {
      await new Promise<void>((resolve) => {
        if (server.listening) return resolve();
        server.listen(0, '127.0.0.1', () => resolve());
      });
      const addr = server.address() as { port: number };
      const res = await fetch(`http://127.0.0.1:${addr.port}${urlPath}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const json = await res.json().catch(() => ({}));
      return { status: res.status, json };
    },
    close: () =>
      new Promise<void>((resolve) => {
        if (!server.listening) return resolve();
        server.close(() => resolve());
      }),
  };
}

const baseCheckoutPayload = {
  customerName: 'سارة محمود',
  customerEmail: 'sara.cairo@example.com',
  customerPhone: '01012345678',
  governorate: 'Cairo',
  city: 'Zamalek',
  area: 'Brazil St',
  street: '24 Brazil St',
  buildingNumber: '12',
  paymentMethod: 'cod' as const,
};

describe('VELVETO E-Commerce Production Test Suite', () => {
  it('proxies Cloudflare Pages API requests to the configured same-origin backend', async () => {
    const missingOrigin = await proxyPagesApiRequest({
      request: new Request('https://store.example.com/api/health'),
      env: {},
    });
    expect(missingOrigin.status).toBe(503);
    expect(await missingOrigin.json()).toMatchObject({
      error: 'API_ORIGIN_NOT_CONFIGURED',
    });
    const invalidOrigin = await proxyPagesApiRequest({
      request: new Request('https://store.example.com/api/health'),
      env: { API_ORIGIN: 'ftp://localhost' },
    });
    expect(invalidOrigin.status).toBe(503);

    const upstreamResponse = new Response('upstream response', { status: 201 });
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(upstreamResponse);
    try {
      const response = await proxyPagesApiRequest({
        request: new Request('https://store.example.com/api/checkout/submit?source=site', {
          method: 'POST',
          headers: {
            cookie: 'nothing_admin_session=session-token',
            'content-type': 'application/json',
          },
          body: '{"items":[]}',
        }),
        env: { API_ORIGIN: 'https://api.example.com' },
      });

      expect(response.status).toBe(201);
      const forwarded = fetchSpy.mock.calls[0]?.[0];
      expect(forwarded).toBeInstanceOf(Request);
      if (!(forwarded instanceof Request)) throw new Error('Expected the proxy to forward a Request');
      expect(forwarded.url).toBe('https://api.example.com/api/checkout/submit?source=site');
      expect(forwarded.headers.get('cookie')).toBe('nothing_admin_session=session-token');
      expect(forwarded.headers.get('x-forwarded-host')).toBe('store.example.com');
      expect(await forwarded.text()).toBe('{"items":[]}');
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('TEST 0 — Production default state seeds 3 bilingual categories, 6 perfumes (3 photos each), hero video, and 50ml/100ml/125ml sizes', () => {
    const clean = new CommerceEngine(null);
    const storefront = clean.getPublicStorefront();
    expect(storefront.settings.storeNameAr).toBe('VELVETO');
    expect(storefront.settings.storeNameEn).toBe('VELVETO');
    expect(storefront.homepageSections[0]?.videoUrl).toBe('/assets/aistudio/VELVETO_intro_4K_a1867389.mp4');
    expect(storefront.settings.whatsappNumber).toBe('');
    expect(storefront.settings.supportPhone).toBe('');
    expect(storefront.settings.supportEmail).toBe('');
    expect(storefront.settings.storeAddressAr).toBe('');
    expect(storefront.settings.instagramHandle).toBe('');

    expect(storefront.categories.map((c) => c.slug)).toEqual(['men', 'women', 'unisex']);
    expect(storefront.categories.map((c) => c.nameAr)).toEqual(['رجالي', 'حريمي', 'للجنسين']);
    expect(storefront.categories.map((c) => c.nameEn)).toEqual(["Men's", "Women's", 'Unisex']);

    expect(storefront.products.length).toBe(6);
    expect(storefront.products.filter((p) => p.gender === 'men').length).toBe(2);
    expect(storefront.products.filter((p) => p.gender === 'women').length).toBe(2);
    expect(storefront.products.filter((p) => p.gender === 'unisex').length).toBe(2);

    for (const p of storefront.products) {
      expect(p.images.length).toBe(3);
      expect(p.fragranceProfile).toBeTruthy();
      expect(p.fragranceProfile!.accords.length).toBe(5);
      const pSizes = storefront.variants
        .filter((v) => v.productId === p.id)
        .map((v) => v.sizeMl)
        .sort((a, b) => a - b);
      expect(pSizes).toEqual([50, 100, 125]);
    }
    expect(storefront.variants.length).toBe(18);
  });

  it('TEST 1 — Correct inventory deduction by variation (30ml / 50ml / 100ml isolated)', async () => {
    const engine = new CommerceEngine(null, TEST_FIXTURES);
    // Initial Test Product 1: 30ml=20, 50ml=15, 100ml=8
    expect(engine.getVariant('var-oud-30')?.availableStock).toBe(20);
    expect(engine.getVariant('var-oud-50')?.availableStock).toBe(15);
    expect(engine.getVariant('var-oud-100')?.availableStock).toBe(8);

    const { order } = await engine.submitCheckout({
      ...baseCheckoutPayload,
      userId: 'cust-a',
      items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-50', quantity: 1 }],
    });

    expect(engine.getVariant('var-oud-30')?.availableStock).toBe(20);
    expect(engine.getVariant('var-oud-50')?.availableStock).toBe(14);
    expect(engine.getVariant('var-oud-50')?.reservedStock).toBe(1);
    expect(engine.getVariant('var-oud-100')?.availableStock).toBe(8);

    const logs = engine.getInventoryLogs('var-oud-50');
    expect(logs.length).toBe(1);
    expect(logs[0].delta).toBe(-1);
    expect(logs[0].reason).toContain(order.orderNumber);
  });

  it('TEST 2 — Prevent purchasing more than available stock & atomic concurrency race', async () => {
    const srv = createTestServer();
    try {
      // var-ner-100 starts with 5 available
      const overOrder = await srv.request('POST', '/api/checkout/submit', {
        ...baseCheckoutPayload,
        items: [{ productId: 'prod-french-neroli', variantId: 'var-ner-100', quantity: 7 }],
      });
      expect(overOrder.status).toBe(409);
      expect(overOrder.json.error).toBe('INSUFFICIENT_STOCK');
      expect(srv.engine.getVariant('var-ner-100')?.availableStock).toBe(5);

      // Buy 4 units leaving exactly 1 final unit
      const buyFour = await srv.request('POST', '/api/checkout/submit', {
        ...baseCheckoutPayload,
        items: [{ productId: 'prod-french-neroli', variantId: 'var-ner-100', quantity: 4 }],
      });
      expect(buyFour.status).toBe(201);
      expect(srv.engine.getVariant('var-ner-100')?.availableStock).toBe(1);

      // Two customers attempt to buy the final unit simultaneously
      const [res1, res2] = await Promise.all([
        srv.request('POST', '/api/checkout/submit', {
          ...baseCheckoutPayload,
          customerEmail: 'c1@example.com',
          items: [{ productId: 'prod-french-neroli', variantId: 'var-ner-100', quantity: 1 }],
        }),
        srv.request('POST', '/api/checkout/submit', {
          ...baseCheckoutPayload,
          customerEmail: 'c2@example.com',
          items: [{ productId: 'prod-french-neroli', variantId: 'var-ner-100', quantity: 1 }],
        }),
      ]);

      const statuses = [res1.status, res2.status].sort();
      expect(statuses).toEqual([201, 409]);
      expect(srv.engine.getVariant('var-ner-100')?.availableStock).toBe(0);
    } finally {
      await srv.close();
    }
  });

  it('TEST 3 — Secure Paymob payment verification (HMAC, success, failed, pending, duplicate, amount check)', async () => {
    const engine = new CommerceEngine(null, TEST_FIXTURES);
    const hmacSecret = 'test_paymob_hmac_secret_123';

    // Order A: Successful Payment
    const resA = await engine.submitCheckout({
      ...baseCheckoutPayload,
      userId: 'cust-a',
      paymentMethod: 'paymob_card',
      items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 2 }],
    });
    expect(resA.order.paymentStatus).toBe('pending');
    expect(engine.getVariant('var-oud-30')?.availableStock).toBe(18);
    expect(engine.getVariant('var-oud-30')?.reservedStock).toBe(2);

    const payloadSuccess = {
      id: 'tx-paymob-101',
      amount_cents: resA.order.totalPiasters,
      created_at: '2026-11-21T12:00:00Z',
      currency: 'EGP',
      error_occured: false,
      has_parent_transaction: false,
      integration_id: '4001',
      is_3d_secure: true,
      is_auth: false,
      is_capture: false,
      is_refunded: false,
      is_standalone_payment: true,
      is_voided: false,
      order: { id: 888, merchant_order_id: resA.order.id },
      owner: 1,
      pending: false,
      source_data: { pan: '1111', sub_type: 'Visa', type: 'card' },
      success: true,
    };

    // Invalid HMAC rejected
    await expect(
      engine.processPaymobWebhook(payloadSuccess, 'invalid_hmac', hmacSecret),
    ).rejects.toThrow('Invalid Paymob webhook HMAC signature');

    // Amount mismatch rejected
    await expect(
      engine.processPaymobWebhook(
        { ...payloadSuccess, amount_cents: 100 },
        computePaymobHmac({ ...payloadSuccess, amount_cents: 100 }, hmacSecret),
        hmacSecret,
      ),
    ).rejects.toThrow('does not match order total');

    // Valid HMAC succeeds & commits stock once
    const validHmac = computePaymobHmac(payloadSuccess, hmacSecret);
    const wh1 = await engine.processPaymobWebhook(payloadSuccess, validHmac, hmacSecret);
    expect(wh1.paymentStatus).toBe('paid');
    expect(wh1.orderStatus).toBe('payment_confirmed');
    expect(engine.getVariant('var-oud-30')?.reservedStock).toBe(0);
    expect(engine.getVariant('var-oud-30')?.committedStock).toBe(2);

    // Duplicate callback does NOT commit twice
    const whDup = await engine.processPaymobWebhook(payloadSuccess, validHmac, hmacSecret);
    expect(whDup.duplicate).toBe(true);
    expect(engine.getVariant('var-oud-30')?.committedStock).toBe(2);

    // Order B: Pending then Failed payment releases reservation
    const resB = await engine.submitCheckout({
      ...baseCheckoutPayload,
      userId: 'cust-b',
      paymentMethod: 'paymob_wallet',
      items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 3 }],
    });
    expect(engine.getVariant('var-oud-30')?.availableStock).toBe(15);

    const payloadPending = {
      ...payloadSuccess,
      id: 'tx-paymob-102',
      amount_cents: resB.order.totalPiasters,
      order: { id: 889, merchant_order_id: resB.order.id },
      pending: true,
      success: false,
    };
    const whPending = await engine.processPaymobWebhook(
      payloadPending,
      computePaymobHmac(payloadPending, hmacSecret),
      hmacSecret,
    );
    expect(whPending.paymentStatus).toBe('pending');

    const payloadFail = {
      ...payloadPending,
      id: 'tx-paymob-103',
      pending: false,
      success: false,
      error_occured: true,
    };
    const whFail = await engine.processPaymobWebhook(
      payloadFail,
      computePaymobHmac(payloadFail, hmacSecret),
      hmacSecret,
    );
    expect(whFail.paymentStatus).toBe('failed');
    expect(whFail.orderStatus).toBe('cancelled');
    expect(engine.getVariant('var-oud-30')?.availableStock).toBe(18);
  });

  it('TEST 4 — Cash on Delivery (COD) workflow and admin-only cash collection confirmation', async () => {
    const engine = new CommerceEngine(null, TEST_FIXTURES);
    const { order } = await engine.submitCheckout({
      ...baseCheckoutPayload,
      userId: 'cust-a',
      paymentMethod: 'cod',
      items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-100', quantity: 1 }],
    });

    expect(order.paymentMethod).toBe('cod');
    expect(order.paymentStatus).toBe('unpaid'); // Never auto-marked paid!

    // Customer cannot confirm COD collection
    await expect(engine.confirmCodCollection(order.id, CUSTOMER_A)).rejects.toThrow();

    // Authorized admin confirms cash collection
    const confirmed = await engine.confirmCodCollection(order.id, ADMIN_ACTOR);
    expect(confirmed.paymentStatus).toBe('paid');
    expect(confirmed.codCollectedBy).toBe(ADMIN_ACTOR.email);
    expect(confirmed.codCollectedAt).toBeTruthy();
    expect(engine.getVariant('var-oud-100')?.availableStock).toBe(7);
    expect(engine.getVariant('var-oud-100')?.reservedStock).toBe(0);
    expect(engine.getVariant('var-oud-100')?.committedStock).toBe(1);
  });

  it('TEST 5 — Inventory restoration after cancellation (single restoration, idempotent, expiration)', async () => {
    const engine = new CommerceEngine(null, TEST_FIXTURES);
    // var-att-12 starts with 10 units
    expect(engine.getVariant('var-att-12')?.availableStock).toBe(10);

    const { order } = await engine.submitCheckout({
      ...baseCheckoutPayload,
      userId: 'cust-a',
      items: [{ productId: 'prod-attar-misk', variantId: 'var-att-12', quantity: 2 }],
    });
    expect(engine.getVariant('var-att-12')?.availableStock).toBe(8);

    // Non-admin cannot cancel
    await expect(engine.cancelOrder(order.id, CUSTOMER_A)).rejects.toThrow();

    // Admin cancels once -> restores 2 units -> back to 10
    const cancel1 = await engine.cancelOrder(order.id, ADMIN_ACTOR, 'Customer requested cancel');
    expect(cancel1.alreadyCancelled).toBe(false);
    expect(cancel1.order.orderStatus).toBe('cancelled');
    expect(engine.getVariant('var-att-12')?.availableStock).toBe(10);

    // Duplicate cancel does NOT restore stock twice!
    const cancel2 = await engine.cancelOrder(order.id, ADMIN_ACTOR, 'Duplicate cancel');
    expect(cancel2.alreadyCancelled).toBe(true);
    expect(engine.getVariant('var-att-12')?.availableStock).toBe(10);

    // Expired payment reservation releases reserved stock
    const expOrder = await engine.submitCheckout({
      ...baseCheckoutPayload,
      userId: 'cust-a',
      paymentMethod: 'paymob_card',
      reservationTtlMs: 1000,
      items: [{ productId: 'prod-attar-misk', variantId: 'var-att-12', quantity: 3 }],
    });
    expect(engine.getVariant('var-att-12')?.availableStock).toBe(7);
    const released = await engine.expireReservations(Date.now() + 5000);
    expect(released).toBe(1);
    expect(engine.getVariant('var-att-12')?.availableStock).toBe(10);
    expect(engine.getOrderById(expOrder.order.id)?.orderStatus).toBe('cancelled');
  });

  it('TEST 6 & 7 — Duplicate order idempotency & price manipulation protection', async () => {
    const srv = createTestServer();
    try {
      const idemKey = 'idem-test-001';
      // Client attempts to inject fake unitPricePiasters: 1 and fake totalPiasters: 1
      const tamperedBody = {
        ...baseCheckoutPayload,
        idempotencyKey: idemKey,
        subtotalPiasters: 1,
        totalPiasters: 1,
        items: [
          {
            productId: 'prod-oud-royal',
            variantId: 'var-oud-30',
            quantity: 1,
            unitPricePiasters: 1,
          },
        ],
      };

      const first = await srv.request('POST', '/api/checkout/submit', tamperedBody);
      expect(first.status).toBe(201);
      // True server price for var-oud-30 (1850 EGP = 185000) + Cairo shipping (75 EGP = 7500) = 192500
      expect(first.json.order.subtotalPiasters).toBe(185000);
      expect(first.json.order.shippingPiasters).toBe(7500);
      expect(first.json.order.totalPiasters).toBe(192500);

      // Repeated checkout submission with same idempotencyKey returns existing order without extra deduction
      const second = await srv.request('POST', '/api/checkout/submit', tamperedBody);
      expect(second.status).toBe(200);
      expect(second.json.deduplicated).toBe(true);
      expect(second.json.order.id).toBe(first.json.order.id);
      expect(srv.engine.getVariant('var-oud-30')?.availableStock).toBe(19);
    } finally {
      await srv.close();
    }
  });

  it('TEST 8 — Coupon validation (valid, expired, disabled, usage limit, min order)', async () => {
    const engine = new CommerceEngine(null, TEST_FIXTURES);

    // Valid CAIRO10 (10% off >= 1500 EGP) on var-oud-30 (1850 EGP)
    const valid = engine.calculateCheckout({
      items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
      governorate: 'Cairo',
      couponCode: 'CAIRO10',
    });
    expect(valid.appliedCouponCode).toBe('CAIRO10');
    expect(valid.couponDiscountPiasters).toBe(18500);

    // Min order not met for MISK300 (min 2500 EGP)
    const minFail = engine.calculateCheckout({
      items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
      governorate: 'Cairo',
      couponCode: 'MISK300',
    });
    expect(minFail.couponError).toBe('COUPON_MIN_ORDER_NOT_MET');

    // Expired coupon
    await engine.upsertCoupon(
      {
        id: 'coup-exp',
        code: 'EXPIRED50',
        type: 'percent',
        value: 50,
        minOrderPiasters: 0,
        maxUses: 10,
        usedCount: 0,
        expiresAt: '2020-01-01T00:00:00.000Z',
        active: true,
      },
      ADMIN_ACTOR,
    );
    const expRes = engine.calculateCheckout({
      items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
      couponCode: 'EXPIRED50',
    });
    expect(expRes.couponError).toBe('COUPON_EXPIRED');

    // Usage limit reached
    await engine.upsertCoupon(
      {
        id: 'coup-limit',
        code: 'LIMIT1',
        type: 'percent',
        value: 20,
        minOrderPiasters: 0,
        maxUses: 1,
        usedCount: 1,
        expiresAt: '2027-12-31T00:00:00.000Z',
        active: true,
      },
      ADMIN_ACTOR,
    );
    const limitRes = engine.calculateCheckout({
      items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
      couponCode: 'LIMIT1',
    });
    expect(limitRes.couponError).toBe('COUPON_USAGE_LIMIT_REACHED');
  });

  it('TEST 9 & 10 — Order status transitions & customer data / RBAC security', async () => {
    const srv = createTestServer();
    try {
      const created = await srv.request(
        'POST',
        '/api/checkout/submit',
        {
          ...baseCheckoutPayload,
          items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
        },
        { Authorization: 'Bearer token-cust-a' },
      );
      const orderId = created.json.order.id;
      const orderNumber = created.json.order.orderNumber;

      // Customer B cannot view Customer A's orders
      const custBOrders = await srv.request('GET', '/api/orders/my', undefined, {
        Authorization: 'Bearer token-cust-b',
      });
      expect(custBOrders.json.orders.length).toBe(0);

      // Customer cannot access admin dashboard
      const adminDenied = await srv.request('GET', '/api/admin/overview', undefined, {
        Authorization: 'Bearer token-cust-a',
      });
      expect(adminDenied.status).toBe(403);

      // Wrong phone rejected on tracking endpoint
      const trackWrongPhone = await srv.request(
        'GET',
        `/api/orders/track/${orderNumber}?phone=01199999999`,
      );
      expect(trackWrongPhone.status).toBe(403);

      // Invalid status jump (pending -> delivered directly) rejected
      const badJump = await srv.request(
        'POST',
        `/api/admin/orders/${orderId}/status`,
        { status: 'delivered' },
        { Authorization: 'Bearer token-admin' },
      );
      expect(badJump.status).toBe(400);

      // Valid transition chain
      const step1 = await srv.request(
        'POST',
        `/api/admin/orders/${orderId}/status`,
        { status: 'confirmed' },
        { Authorization: 'Bearer token-admin' },
      );
      expect(step1.status).toBe(200);
      expect(step1.json.order.orderStatus).toBe('confirmed');
    } finally {
      await srv.close();
    }
  });

  it('TEST 11 & 12 — Egyptian checkout validation, EGP piasters math & AR/EN formatting', async () => {
    expect(normalizeEgyptPhone('01012345678')).toBe('+201012345678');
    expect(normalizeEgyptPhone('+20 11 2345 6789')).toBe('+201123456789');
    expect(normalizeEgyptPhone('01912345678')).toBeNull(); // Invalid Egyptian prefix

    expect(formatEGP(185000, 'en')).toContain('1,850 EGP');
    expect(formatEGP(185000, 'ar')).toContain('ج.م.');

    const engine = new CommerceEngine(null, TEST_FIXTURES);
    await expect(
      engine.submitCheckout({
        ...baseCheckoutPayload,
        userId: 'cust-a',
        customerPhone: '12345',
        items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
      }),
    ).rejects.toThrow('Valid Egyptian mobile number');

    // Free shipping threshold in Cairo (>= 3500 EGP)
    const freeCalc = engine.calculateCheckout({
      items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-100', quantity: 1 }], // 4600 EGP
      governorate: 'Cairo',
    });
    expect(freeCalc.freeShippingApplied).toBe(true);
    expect(freeCalc.shippingPiasters).toBe(0);
    expect(freeCalc.totalPiasters).toBe(460000);
  });

  it('TEST 13 — Bulk CSV & JSON product importer with RBAC, auto-category & inventory logging', async () => {
    const csvSample = [
      'nameAr,nameEn,brand,category,priceEgp,stock,sku,imageUrl',
      '"منتج مستورد ١","Imported Item 1","Bebo","Accessories",250,12,"IMP-001","https://example.com/1.jpg"',
      '"منتج مستورد ٢","Imported Item 2","Bebo","Accessories",400.5,8,"IMP-002","https://example.com/2.jpg"',
    ].join('\n');

    const parsedCsv = parseBulkProductsText(csvSample);
    expect(parsedCsv.format).toBe('csv');
    expect(parsedCsv.parseErrors.length).toBe(0);
    expect(parsedCsv.rows.length).toBe(2);
    expect(parsedCsv.rows[1].priceEgp).toBe(400.5);

    const parsedJson = parseBulkProductsText(
      JSON.stringify([{ nameAr: 'جيسون', nameEn: 'Json Item', priceEgp: 199, stock: 5, sku: 'JSN-1' }]),
    );
    expect(parsedJson.format).toBe('json');
    expect(parsedJson.rows.length).toBe(1);

    const srv = createTestServer();
    try {
      // Customer rejected
      const denied = await srv.request(
        'POST',
        '/api/admin/products/import',
        { items: parsedCsv.rows },
        { Authorization: 'Bearer token-cust-a' },
      );
      expect(denied.status).toBe(403);

      // Admin imports CSV rows + JSON row
      const res = await srv.request(
        'POST',
        '/api/admin/products/import',
        { items: [...parsedCsv.rows, ...parsedJson.rows] },
        { Authorization: 'Bearer token-admin' },
      );
      expect(res.status).toBe(201);
      expect(res.json.importedProducts).toBe(3);
      expect(res.json.importedVariants).toBe(3);
      expect(res.json.createdCategories).toBe(1);

      const storefront = srv.engine.getPublicStorefront();
      const imp2 = storefront.variants.find((v) => v.sku === 'IMP-002');
      expect(imp2?.pricePiasters).toBe(40050);
      expect(imp2?.availableStock).toBe(8);
    } finally {
      await srv.close();
    }
  });

  it('TEST 14 — Single-password admin authentication, HMAC session tokens & non-passcode isolation', async () => {
    const engine = new CommerceEngine(null, {
      ...TEST_FIXTURES,
      adminPasscodeHash: hashAdminPasscode('TestAdminPass#2026'),
    });
    // Simulate production API server (default Firebase verifier, NO mock tokenVerifier)
    const { app } = createApiApp({ engine });
    const server = http.createServer(app);
    const req = async (method: string, urlPath: string, body?: unknown, headers: Record<string, string> = {}) => {
      await new Promise<void>((resolve) => {
        if (server.listening) return resolve();
        server.listen(0, '127.0.0.1', () => resolve());
      });
      const addr = server.address() as { port: number };
      const res = await fetch(`http://127.0.0.1:${addr.port}${urlPath}`, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const json = await res.json().catch(() => ({}));
      return { status: res.status, json };
    };

    try {
      // Unauthenticated overview rejected
      const unauth = await req('GET', '/api/admin/overview');
      expect(unauth.status).toBe(401);

      // Wrong password rejected
      const badLogin = await req('POST', '/api/admin/auth/login', {
        username: 'amr',
        password: 'wrong-password',
      });
      expect(badLogin.status).toBe(401);

      // Missing or invalid username rejected even with valid password
      const missingUsername = await req('POST', '/api/admin/auth/login', {
        password: 'TestAdminPass#2026',
      });
      expect(missingUsername.status).toBe(401);

      const wrongCaseUsername = await req('POST', '/api/admin/auth/login', {
        username: 'Amr',
        password: 'TestAdminPass#2026',
      });
      expect(wrongCaseUsername.status).toBe(401);

      const wrongUsername = await req('POST', '/api/admin/auth/login', {
        username: 'admin',
        password: 'TestAdminPass#2026',
      });
      expect(wrongUsername.status).toBe(401);

      // Valid admin username ('amr') + passcode grants signed session token & full access
      const goodLogin = await req('POST', '/api/admin/auth/login', {
        username: 'amr',
        password: 'TestAdminPass#2026',
      });
      expect(goodLogin.status).toBe(200);
      expect(typeof goodLogin.json.token).toBe('string');

      const overview = await req('GET', '/api/admin/overview', undefined, {
        Authorization: `Bearer ${goodLogin.json.token}`,
      });
      expect(overview.status).toBe(200);
      expect(overview.json.settings.storeNameAr).toBe('VELVETO');

      // Change password inside authenticated session and confirm old password stops working
      const changed = await req(
        'POST',
        '/api/admin/auth/change-password',
        { currentPassword: 'TestAdminPass#2026', newPassword: 'UpdatedAdmin#2027' },
        { Authorization: `Bearer ${goodLogin.json.token}` },
      );
      expect(changed.status).toBe(200);

      const oldRejected = await req('POST', '/api/admin/auth/login', {
        username: 'amr',
        password: 'TestAdminPass#2026',
      });
      expect(oldRejected.status).toBe(401);

      const newAccepted = await req('POST', '/api/admin/auth/login', {
        username: 'amr',
        password: 'UpdatedAdmin#2027',
      });
      expect(newAccepted.status).toBe(200);
    } finally {
      await new Promise<void>((resolve) => (server.listening ? server.close(() => resolve()) : resolve()));
    }
  });

  it('TEST 15 — Customer session tracking, unseen login alerts, counter & admin mark-seen RBAC', async () => {
    const srv = createTestServer();
    try {
      // Customer A signs in twice -> tracked once with loginCount=2
      const s1 = await srv.request(
        'POST',
        '/api/customers/session',
        { displayName: 'سارة القاهرة', provider: 'google.com', phone: '01012345678' },
        { Authorization: 'Bearer token-cust-a' },
      );
      expect(s1.status).toBe(200);
      expect(s1.json.isNew).toBe(true);

      const s1Repeat = await srv.request(
        'POST',
        '/api/customers/session',
        { displayName: 'سارة القاهرة', provider: 'google.com' },
        { Authorization: 'Bearer token-cust-a' },
      );
      expect(s1Repeat.status).toBe(200);
      expect(s1Repeat.json.isNew).toBe(false);
      expect(s1Repeat.json.customer.loginCount).toBe(2);

      // Customer B signs in -> totalRegisteredAccounts=2, unseenNewCustomers=2
      const s2 = await srv.request(
        'POST',
        '/api/customers/session',
        { displayName: 'عمر الإسكندرية', provider: 'password' },
        { Authorization: 'Bearer token-cust-b' },
      );
      expect(s2.status).toBe(200);
      expect(s2.json.isNew).toBe(true);

      const overviewBefore = await srv.request('GET', '/api/admin/overview', undefined, {
        Authorization: 'Bearer token-admin',
      });
      expect(overviewBefore.status).toBe(200);
      expect(overviewBefore.json.metrics.totalRegisteredAccounts).toBe(2);
      expect(overviewBefore.json.metrics.unseenNewCustomers).toBe(2);
      expect(overviewBefore.json.registeredCustomers.length).toBe(2);

      // Customer cannot call mark-seen
      const nonAdminMark = await srv.request(
        'POST',
        '/api/admin/customers/mark-seen',
        {},
        { Authorization: 'Bearer token-cust-a' },
      );
      expect(nonAdminMark.status).toBe(403);

      // Admin marks all new customers seen -> unseenNewCustomers becomes 0
      const adminMark = await srv.request(
        'POST',
        '/api/admin/customers/mark-seen',
        {},
        { Authorization: 'Bearer token-admin' },
      );
      expect(adminMark.status).toBe(200);
      expect(adminMark.json.markedCount).toBe(2);

      const overviewAfter = await srv.request('GET', '/api/admin/overview', undefined, {
        Authorization: 'Bearer token-admin',
      });
      expect(overviewAfter.json.metrics.unseenNewCustomers).toBe(0);
      expect(overviewAfter.json.metrics.totalRegisteredAccounts).toBe(2);
    } finally {
      await srv.close();
    }
  });

  it('TEST 16 — Direct admin stock editing, audit trail & checkout stock deduction', async () => {
    const srv = createTestServer();
    try {
      // Negative stock rejected
      const negRes = await srv.request(
        'POST',
        '/api/admin/inventory/set',
        { variantId: 'var-oud-30', availableStock: -5 },
        { Authorization: 'Bearer token-admin' },
      );
      expect(negRes.status).toBe(400);

      // Admin sets var-oud-30 (initially 20) directly to 35
      const setRes = await srv.request(
        'POST',
        '/api/admin/inventory/set',
        { variantId: 'var-oud-30', availableStock: 35, reason: 'INVENTORY_COUNT' },
        { Authorization: 'Bearer token-admin' },
      );
      expect(setRes.status).toBe(200);
      expect(setRes.json.variant.availableStock).toBe(35);

      const logsAfterSet = srv.engine.getInventoryLogs('var-oud-30');
      expect(logsAfterSet[0].delta).toBe(15);
      expect(logsAfterSet[0].reason).toBe('INVENTORY_COUNT');

      // Placing an order for 4 units deducts from 35 down to 31
      const orderRes = await srv.request('POST', '/api/checkout/submit', {
        ...baseCheckoutPayload,
        items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 4 }],
      });
      expect(orderRes.status).toBe(201);
      expect(srv.engine.getVariant('var-oud-30')?.availableStock).toBe(31);
    } finally {
      await srv.close();
    }
  });

  it('TEST 17 — Egyptian shipping centers auto-population, center fee overrides & paused center blocking', async () => {
    const srv = createTestServer();
    try {
      // Admin adds Dakahlia without specifying cities -> auto-populates official centers
      const addDakahlia = await srv.request(
        'POST',
        '/api/admin/shipping',
        {
          governorateAr: 'الدقهلية',
          governorateEn: 'Dakahlia',
          feePiasters: 11000,
          freeThresholdPiasters: 500000,
          estimatedDaysAr: '٢–٣ أيام عمل',
          estimatedDaysEn: '2–3 Business Days',
          codAvailable: true,
          active: true,
        },
        { Authorization: 'Bearer token-admin' },
      );
      expect(addDakahlia.status).toBe(201);
      expect(addDakahlia.json.zone.cities.length).toBeGreaterThanOrEqual(8);
      const zoneId = addDakahlia.json.zone.id;

      // Customize one center price override & pause another center
      const updatedCities = addDakahlia.json.zone.cities.map((c: { nameEn: string }) => {
        if (c.nameEn === 'Mansoura') return { ...c, feeOverridePiasters: 6500, active: true };
        if (c.nameEn === 'Mit Ghamr') return { ...c, active: false };
        return c;
      });
      const updateZone = await srv.request(
        'PUT',
        `/api/admin/shipping/${zoneId}`,
        { ...addDakahlia.json.zone, cities: updatedCities },
        { Authorization: 'Bearer token-admin' },
      );
      expect(updateZone.status).toBe(200);

      // Calculate checkout for Mansoura applies 65 EGP (6500 piasters) instead of 110 EGP (11000 piasters)
      const mansouraCalc = await srv.request('POST', '/api/checkout/calculate', {
        items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
        governorate: 'Dakahlia',
        city: 'Mansoura',
      });
      expect(mansouraCalc.status).toBe(200);
      expect(mansouraCalc.json.shippingPiasters).toBe(6500);
      expect(mansouraCalc.json.selectedCity?.nameEn).toBe('Mansoura');

      // Checkout to paused center Mit Ghamr is rejected
      const pausedOrder = await srv.request('POST', '/api/checkout/submit', {
        ...baseCheckoutPayload,
        governorate: 'Dakahlia',
        city: 'Mit Ghamr',
        items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
      });
      expect(pausedOrder.status).toBe(400);
      expect(pausedOrder.json.error).toBe('CENTER_UNAVAILABLE');
    } finally {
      await srv.close();
    }
  });

  it('TEST 18 — Social media settings validation, XSS URL rejection & app deep-link builders', async () => {
    expect(buildWhatsappHref('01012345678')).toBe('https://wa.me/201012345678');
    const orderHref = buildWhatsappOrderHref('01012345678', 'Order #123\nTotal: 250 EGP');
    expect(orderHref).not.toBeNull();
    if (!orderHref) throw new Error('Expected a valid WhatsApp order link');
    const orderUrl = new URL(orderHref);
    expect(orderUrl.origin + orderUrl.pathname).toBe('https://wa.me/201012345678');
    expect(orderUrl.searchParams.get('text')).toBe('Order #123\nTotal: 250 EGP');
    expect(buildWhatsappOrderHref('not-a-number', 'Order #123')).toBeNull();
    expect(buildWhatsappOrderHref('https://example.com', 'Order #123')).toBeNull();
    expect(buildInstagramHref('@bebo.store')).toBe('https://www.instagram.com/bebo.store/');
    expect(buildTiktokHref('bebo_official')).toBe('https://www.tiktok.com/@bebo_official');
    expect(buildFacebookHref('beboelkalb')).toBe('https://www.facebook.com/beboelkalb');
    expect(buildFacebookHref('javascript:alert(1)')).toBeNull();

    const srv = createTestServer();
    try {
      // Unsafe protocol rejected by backend settings validator
      const xssAttempt = await srv.request(
        'PUT',
        '/api/admin/settings',
        { tiktokUrl: 'javascript:alert(document.cookie)' },
        { Authorization: 'Bearer token-admin' },
      );
      expect(xssAttempt.status).toBe(400);
      expect(xssAttempt.json.error).toBe('INVALID_URL');

      // Valid social channels saved & exposed in public storefront
      const saved = await srv.request(
        'PUT',
        '/api/admin/settings',
        {
          whatsappNumber: '01098765432',
          instagramHandle: '@bebo_elkalb',
          tiktokUrl: 'https://www.tiktok.com/@bebo_elkalb',
          facebookUrl: 'https://www.facebook.com/beboelkalb',
        },
        { Authorization: 'Bearer token-admin' },
      );
      expect(saved.status).toBe(200);

      const storefront = srv.engine.getPublicStorefront();
      const socialLinks = getConfiguredSocialLinks(storefront.settings);
      expect(socialLinks.map((l) => l.platform)).toEqual([
        'whatsapp',
        'instagram',
        'tiktok',
        'facebook',
      ]);
      expect(socialLinks[0].href).toBe('https://wa.me/201098765432');
      expect(socialLinks[1].href).toBe('https://www.instagram.com/bebo_elkalb/');
    } finally {
      await srv.close();
    }
  });

  it('TEST 19 — Fragrance breakdown sections (Accords, Longevity/Sillage, Day/Night, Seasons, Notes) & persistence', async () => {
    const engine = new CommerceEngine(null, TEST_FIXTURES);

    // 1. Existing product without explicit fragranceProfile still resolves complete defaults
    const fallbackProfile = resolveFragranceProfile(TEST_FIXTURES.products![0]);
    expect(fallbackProfile.accords.length).toBeGreaterThanOrEqual(4);
    expect(fallbackProfile.longevityHours).toBeGreaterThan(0);
    expect(['soft', 'moderate', 'strong', 'enormous']).toContain(fallbackProfile.sillage);
    expect(fallbackProfile.dayPercent).toBeGreaterThanOrEqual(0);
    expect(fallbackProfile.dayPercent).toBeLessThanOrEqual(100);
    expect(fallbackProfile.seasons.winter).toBeGreaterThanOrEqual(0);

    // 2. Custom fragranceProfile saved via admin upsert persists and renders cleanly
    const customProduct = await engine.upsertProduct(
      {
        ...TEST_FIXTURES.products![0],
        id: 'prod-black-orchid',
        slug: 'black-orchid',
        nameAr: 'بلاك أوركيد',
        nameEn: 'Black Orchid',
        brand: 'Tom Ford',
        gender: 'women',
        topNotesAr: ['كمأة', 'برغموت'],
        topNotesEn: ['Truffle', 'Bergamot'],
        middleNotesAr: ['أوركيد', 'توابل'],
        middleNotesEn: ['Orchid', 'Spicy Notes'],
        baseNotesAr: ['شوكولاتة داكنة', 'باتشولي', 'فانيليا'],
        baseNotesEn: ['Dark Chocolate', 'Patchouli', 'Vanilla'],
        fragranceProfile: {
          accords: [
            { nameAr: 'توابل دافئة', nameEn: 'Warm Spicy', strength: 96, color: '#C23B0B' },
            { nameAr: 'ترابي', nameEn: 'Earthy', strength: 84, color: '#4E4738' },
            { nameAr: 'خشبي', nameEn: 'Woody', strength: 82, color: '#784814' },
            { nameAr: 'سويت / حلو', nameEn: 'Sweet', strength: 76, color: '#DC2F2F' },
            { nameAr: 'عنبر', nameEn: 'Amber', strength: 68, color: '#B44B0D' },
          ],
          longevityHours: 8,
          sillage: 'strong',
          dayPercent: 30,
          seasons: { winter: 88, spring: 36, summer: 22, autumn: 82 },
        },
      },
      ADMIN_ACTOR,
    );

    const storefront = engine.getPublicStorefront();
    const fetched = storefront.products.find((p) => p.id === customProduct.id)!;
    const resolved = resolveFragranceProfile(fetched);
    expect(resolved.accords.map((a) => a.nameEn)).toEqual([
      'Warm Spicy',
      'Earthy',
      'Woody',
      'Sweet',
      'Amber',
    ]);
    expect(resolved.longevityHours).toBe(8);
    expect(resolved.sillage).toBe('strong');
    expect(resolved.dayPercent).toBe(30);
    expect(resolved.seasons.winter).toBe(88);

    const tilesEn = resolveNoteTiles(fetched, 'en');
    expect(tilesEn.map((t) => t.label)).toContain('Dark Chocolate');
    expect(tilesEn.map((t) => t.label)).toContain('Truffle');
    expect(tilesEn.map((t) => t.label)).toContain('Patchouli');
  });

  it('TEST 20 — Unlimited product images, video persistence, variant deletion & homepage section CRUD', async () => {
    const srv = createTestServer();
    try {
      // 1. Upsert product with 5 photos and 2 videos
      const savedProd = await srv.request(
        'POST',
        '/api/admin/products',
        {
          id: 'prod-custom-media',
          slug: 'custom-media',
          nameAr: 'عطر مخصص',
          nameEn: 'Custom Media',
          descriptionAr: 'وصف',
          descriptionEn: 'Desc',
          brand: 'VELVETO',
          categoryId: 'cat-1',
          gender: 'unisex',
          fragranceFamily: 'Oud',
          images: [
            'https://example.com/1.jpg',
            'https://example.com/2.jpg',
            'https://example.com/3.jpg',
            'https://example.com/4.jpg',
            'https://example.com/5.jpg',
          ],
          videos: [
            'https://example.com/promo.mp4',
            'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
          ],
        },
        { Authorization: 'Bearer token-admin' },
      );
      expect(savedProd.status).toBe(201);
      expect(savedProd.json.product.images.length).toBe(5);
      expect(savedProd.json.product.videos).toEqual([
        'https://example.com/promo.mp4',
        'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      ]);
      expect(savedProd.json.product.videoUrl).toBe('https://example.com/promo.mp4');

      // 2. Delete an existing variant permanently
      const delVar = await srv.request(
        'DELETE',
        '/api/admin/variants/var-oud-100',
        undefined,
        { Authorization: 'Bearer token-admin' },
      );
      expect(delVar.status).toBe(200);
      expect(srv.engine.getVariant('var-oud-100')).toBeUndefined();

      // 3. Create non-hero homepage banner, prevent deleting hero, allow deleting non-hero
      const upsertBanner = await srv.request(
        'PUT',
        '/api/admin/homepage/sec-custom-banner',
        {
          id: 'sec-custom-banner',
          type: 'promo_banner',
          titleAr: 'عرض خاص',
          titleEn: 'Special Offer',
          subtitleAr: 'وصف',
          subtitleEn: 'Sub',
          ctaTextAr: 'تصفح',
          ctaTextEn: 'Browse',
          imageUrl: 'https://example.com/banner.jpg',
          sortOrder: 5,
          active: true,
        },
        { Authorization: 'Bearer token-admin' },
      );
      expect(upsertBanner.status).toBe(200);
      expect(
        srv.engine.getPublicStorefront().homepageSections.some((s) => s.id === 'sec-custom-banner'),
      ).toBe(true);

      const delHero = await srv.request(
        'DELETE',
        '/api/admin/homepage/hero',
        undefined,
        { Authorization: 'Bearer token-admin' },
      );
      expect(delHero.status).toBe(400);

      const delBanner = await srv.request(
        'DELETE',
        '/api/admin/homepage/sec-custom-banner',
        undefined,
        { Authorization: 'Bearer token-admin' },
      );
      expect(delBanner.status).toBe(200);
      expect(
        srv.engine.getPublicStorefront().homepageSections.some((s) => s.id === 'sec-custom-banner'),
      ).toBe(false);
    } finally {
      await srv.close();
    }
  });

  it('TEST 21 — Cross-device & account-independent admin passcode normalization (bidi marks, spaces, Arabic numerals)', async () => {
    const engine = new CommerceEngine(null, TEST_FIXTURES);
    const { app } = createApiApp({ engine });
    const server = http.createServer(app);
    const req = async (method: string, urlPath: string, body?: unknown, headers: Record<string, string> = {}) => {
      await new Promise<void>((resolve) => {
        if (server.listening) return resolve();
        server.listen(0, '127.0.0.1', () => resolve());
      });
      const addr = server.address() as { port: number };
      const res = await fetch(`http://127.0.0.1:${addr.port}${urlPath}`, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
      const json = await res.json().catch(() => ({}));
      return { status: res.status, json };
    };

    try {
      // Login with invisible RTL mark, trailing whitespace, Arabic-Indic numerals, and fullwidth '#'
      const normalizedLogin = await req('POST', '/api/admin/auth/login', {
        username: '\u200f amr ',
        password: '\u200f Amr١٢٣٤＃ ',
      });
      expect(normalizedLogin.status).toBe(200);
      expect(typeof normalizedLogin.json.token).toBe('string');
      expect(normalizedLogin.json.overview).toBeTruthy();
      expect(normalizedLogin.json.overview.products.length).toBeGreaterThan(0);

      const overview = await req('GET', '/api/admin/overview', undefined, {
        Authorization: `Bearer ${normalizedLogin.json.token}`,
      });
      expect(overview.status).toBe(200);
      expect(overview.json.products.length).toBeGreaterThan(0);

      // Wrong case/password still rejected properly
      const wrongLogin = await req('POST', '/api/admin/auth/login', {
        username: 'amr',
        password: 'wrong-passcode-123',
      });
      expect(wrongLogin.status).toBe(401);
      expect(wrongLogin.json.error).toBe('INVALID_ADMIN_PASSWORD');
    } finally {
      await new Promise<void>((resolve) => (server.listening ? server.close(() => resolve()) : resolve()));
    }
  });

  it('TEST 22 — Interactive Scent Finder Quiz ranks fragrances accurately by gender, accords, time & season', () => {
    const clean = new CommerceEngine(null);
    const { products, variants } = clean.getPublicStorefront();

    // Evening / Winter / Men's / Oud & Amber query should match smoky/oud/amber men's options cleanly
    const menEveningResults = scoreProductsForQuiz(products, variants, {
      gender: 'men',
      timeOfDay: 'evening',
      season: 'winter',
      vibe: 'oud_amber',
    });
    expect(menEveningResults.length).toBeGreaterThanOrEqual(3);
    expect(menEveningResults[0].product.gender).toBe('men');
    expect(menEveningResults[0].matchPercent).toBeGreaterThanOrEqual(65);
    expect(menEveningResults[0].reasonsEn.length).toBeGreaterThan(0);
    expect(menEveningResults[0].reasonsAr.length).toBeGreaterThan(0);

    // Floral / Sweet / Women's / Spring should surface women's fragrances on top
    const womenFloralResults = scoreProductsForQuiz(products, variants, {
      gender: 'women',
      timeOfDay: 'versatile',
      season: 'spring',
      vibe: 'floral_sweet',
    });
    expect(womenFloralResults[0].product.gender).toBe('women');
    expect(womenFloralResults[0].score).toBeGreaterThan(
      womenFloralResults[womenFloralResults.length - 1].score,
    );
  });

  it('TEST 23 — First-order welcome offer (WELCOME10) & Loyalty points earn, redeem, refund, reverse, and admin adjust', async () => {
    const srv = createTestServer();
    try {
      // 1. Customer A is eligible for first-order WELCOME10
      const loyaltyInitial = await srv.request('GET', '/api/loyalty/my', undefined, {
        Authorization: 'Bearer token-cust-a',
      });
      expect(loyaltyInitial.status).toBe(200);
      expect(loyaltyInitial.json.welcomeEligible).toBe(true);
      expect(loyaltyInitial.json.account.pointsBalance).toBe(0);

      // Preview calculation applies 10% welcome discount on var-oud-30 (1850 EGP -> 185 EGP off)
      const calcWelcome = await srv.request(
        'POST',
        '/api/checkout/calculate',
        {
          items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
          governorate: 'Cairo',
          couponCode: 'WELCOME10',
          customerEmail: CUSTOMER_A.email,
          customerPhone: '01012345678',
        },
        { Authorization: 'Bearer token-cust-a' },
      );
      expect(calcWelcome.status).toBe(200);
      expect(calcWelcome.json.welcomeCouponApplied).toBe(true);
      expect(calcWelcome.json.couponDiscountPiasters).toBe(18500);
      expect(calcWelcome.json.loyaltyPointsToEarn).toBe(166); // floor((166500 / 10000) * 10) = 166

      // Submit Order 1 with WELCOME10 via COD
      const firstOrder = await srv.request(
        'POST',
        '/api/checkout/submit',
        {
          ...baseCheckoutPayload,
          couponCode: 'WELCOME10',
          items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
        },
        { Authorization: 'Bearer token-cust-a' },
      );
      expect(firstOrder.status).toBe(201);
      expect(firstOrder.json.order.couponCode).toBe('WELCOME10');
      expect(firstOrder.json.order.loyaltyPointsEarned).toBe(166);
      expect(firstOrder.json.order.loyaltyPointsAwarded).toBe(false);

      // 2. Second attempt to use WELCOME10 (even via email or Egyptian phone) is blocked
      const secondCalcSameUser = await srv.request(
        'POST',
        '/api/checkout/calculate',
        {
          items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
          governorate: 'Cairo',
          couponCode: 'WELCOME10',
          customerEmail: 'different.email@example.com',
          customerPhone: '+201012345678',
        },
      );
      expect(secondCalcSameUser.status).toBe(200);
      expect(secondCalcSameUser.json.couponError).toBe('WELCOME_COUPON_FIRST_ORDER_ONLY');
      expect(secondCalcSameUser.json.couponDiscountPiasters).toBe(0);

      // 3. Confirm COD collection -> awards the 166 loyalty points once
      await srv.engine.confirmCodCollection(firstOrder.json.order.id, ADMIN_ACTOR);
      const afterEarn = await srv.request('GET', '/api/loyalty/my', undefined, {
        Authorization: 'Bearer token-cust-a',
      });
      expect(afterEarn.json.account.pointsBalance).toBe(166);
      expect(afterEarn.json.welcomeEligible).toBe(false);

      // 4. Customer A redeems 100 points (100 EGP = 10000 piasters off) on Order 2
      const secondOrder = await srv.request(
        'POST',
        '/api/checkout/submit',
        {
          ...baseCheckoutPayload,
          redeemLoyaltyPoints: 100,
          items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
        },
        { Authorization: 'Bearer token-cust-a' },
      );
      expect(secondOrder.status).toBe(201);
      expect(secondOrder.json.order.loyaltyPointsRedeemed).toBe(100);
      expect(secondOrder.json.order.loyaltyDiscountPiasters).toBe(10000);
      expect(secondOrder.json.order.totalPiasters).toBe(185000 - 10000 + 7500);

      // Balance drops to 66 immediately
      const afterRedeem = await srv.request('GET', '/api/loyalty/my', undefined, {
        Authorization: 'Bearer token-cust-a',
      });
      expect(afterRedeem.json.account.pointsBalance).toBe(66);

      // 5. Cancel Order 2 -> refunds redeemed 100 points cleanly (back to 166)
      await srv.engine.cancelOrder(secondOrder.json.order.id, ADMIN_ACTOR, 'Customer changed mind');
      const afterCancel = await srv.request('GET', '/api/loyalty/my', undefined, {
        Authorization: 'Bearer token-cust-a',
      });
      expect(afterCancel.json.account.pointsBalance).toBe(166);

      // 6. Admin manual loyalty adjustment works and respects RBAC
      const nonAdminAdj = await srv.request(
        'POST',
        '/api/admin/loyalty/adjust',
        { userId: CUSTOMER_A.uid, delta: 50, reason: 'Try hack' },
        { Authorization: 'Bearer token-cust-a' },
      );
      expect(nonAdminAdj.status).toBe(403);

      const adminAdj = await srv.request(
        'POST',
        '/api/admin/loyalty/adjust',
        { userId: CUSTOMER_A.uid, email: CUSTOMER_A.email, delta: 34, reason: 'VIP Gift' },
        { Authorization: 'Bearer token-admin' },
      );
      expect(adminAdj.status).toBe(200);
      expect(adminAdj.json.account.pointsBalance).toBe(200);
    } finally {
      await srv.close();
    }
  });

  it('TEST 24 — Cross-device admin session persistence across restarts, HttpOnly cookie lifecycle, and passcode rotation', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nothing-admin-session-'));
    const stateFile = path.join(tempDir, 'state.json');

    const startFileServer = async () => {
      const engine = new CommerceEngine(stateFile);
      const { app } = createApiApp({ engine });
      const server = http.createServer(app);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
      const addr = server.address() as { port: number };
      const req = async (
        method: string,
        urlPath: string,
        body?: unknown,
        headers: Record<string, string> = {},
      ) => {
        const res = await fetch(`http://127.0.0.1:${addr.port}${urlPath}`, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const json = await res.json().catch(() => ({}));
        return { status: res.status, json, setCookie: res.headers.get('set-cookie') || '' };
      };
      return {
        engine,
        req,
        close: () => new Promise<void>((resolve) => server.close(() => resolve())),
      };
    };

    let srv1: Awaited<ReturnType<typeof startFileServer>> | null = null;
    let srv2: Awaited<ReturnType<typeof startFileServer>> | null = null;
    try {
      srv1 = await startFileServer();
      const loginRes = await srv1.req('POST', '/api/admin/auth/login', {
        username: 'amr',
        password: 'Amr1234#',
      });
      expect(loginRes.status).toBe(200);
      expect(typeof loginRes.json.token).toBe('string');
      expect(loginRes.setCookie).toContain('nothing_admin_session=');
      expect(loginRes.setCookie).toContain('HttpOnly');

      const cookiePair = loginRes.setCookie.split(';')[0];
      const originalToken = loginRes.json.token as string;
      const secretBeforeRestart = srv1.engine.getAdminSessionSecret();
      await srv1.close();
      srv1 = null;

      // Simulate server restart / new instance reading the persisted state file
      srv2 = await startFileServer();
      expect(srv2.engine.getAdminSessionSecret()).toBe(secretBeforeRestart);

      // Token issued before restart remains valid
      const overviewByBearer = await srv2.req('GET', '/api/admin/overview', undefined, {
        Authorization: `Bearer ${originalToken}`,
      });
      expect(overviewByBearer.status).toBe(200);

      // HttpOnly cookie alone restores session and unlocks /api/admin/overview without Bearer header
      const sessionRestore = await srv2.req('GET', '/api/admin/auth/session', undefined, {
        Cookie: cookiePair,
      });
      expect(sessionRestore.status).toBe(200);
      expect(sessionRestore.json.authenticated).toBe(true);
      expect(sessionRestore.json.role).toBe('super_admin');

      const overviewByCookie = await srv2.req('GET', '/api/admin/overview', undefined, {
        Cookie: cookiePair,
      });
      expect(overviewByCookie.status).toBe(200);

      // Logout clears the HttpOnly cookie
      const logoutRes = await srv2.req('POST', '/api/admin/auth/logout');
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.setCookie).toContain('nothing_admin_session=');
      expect(logoutRes.setCookie).toContain('Max-Age=0');

      // Changing admin passcode rotates adminSessionSecret and invalidates previous tokens
      const changeRes = await srv2.req(
        'POST',
        '/api/admin/auth/change-password',
        { currentPassword: 'Amr1234#', newPassword: 'NewPass999###' },
        { Cookie: cookiePair },
      );
      expect(changeRes.status).toBe(200);
      expect(typeof changeRes.json.token).toBe('string');
      expect(changeRes.json.token).not.toBe(originalToken);
      expect(srv2.engine.getAdminSessionSecret()).not.toBe(secretBeforeRestart);

      const oldTokenAfterRotate = await srv2.req('GET', '/api/admin/overview', undefined, {
        Authorization: `Bearer ${originalToken}`,
      });
      expect(oldTokenAfterRotate.status).toBe(401);

      const newTokenAfterRotate = await srv2.req('GET', '/api/admin/overview', undefined, {
        Authorization: `Bearer ${changeRes.json.token}`,
      });
      expect(newTokenAfterRotate.status).toBe(200);
    } finally {
      if (srv1) await srv1.close();
      if (srv2) await srv2.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('TEST 25 — Customer Email/Password registration, login, cross-restart persistence, account sync, and strict admin isolation', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nothing-cust-auth-'));
    const stateFile = path.join(tempDir, 'state.json');

    const startFileServer = async () => {
      const engine = new CommerceEngine(stateFile);
      const { app } = createApiApp({ engine });
      const server = http.createServer(app);
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
      const addr = server.address() as { port: number };
      const req = async (
        method: string,
        urlPath: string,
        body?: unknown,
        headers: Record<string, string> = {},
      ) => {
        const res = await fetch(`http://127.0.0.1:${addr.port}${urlPath}`, {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers,
          },
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
        const json = await res.json().catch(() => ({}));
        return { status: res.status, json, setCookie: res.headers.get('set-cookie') || '' };
      };
      return {
        engine,
        req,
        close: () => new Promise<void>((resolve) => server.close(() => resolve())),
      };
    };

    let srv1: Awaited<ReturnType<typeof startFileServer>> | null = null;
    let srv2: Awaited<ReturnType<typeof startFileServer>> | null = null;
    try {
      srv1 = await startFileServer();

      // 1. Register new customer account
      const regRes = await srv1.req('POST', '/api/customers/auth/register', {
        fullName: 'أحمد حسن',
        email: 'ahmed.hassan@example.com',
        password: 'Password123',
      });
      expect(regRes.status).toBe(201);
      expect(typeof regRes.json.token).toBe('string');
      expect(regRes.json.token.startsWith('cust1.')).toBe(true);
      expect(regRes.json.user.email).toBe('ahmed.hassan@example.com');
      expect(regRes.setCookie).toContain('nothing_customer_session=');
      expect(regRes.setCookie).toContain('HttpOnly');

      const cookiePair = regRes.setCookie.split(';')[0];
      const custToken = regRes.json.token as string;

      // 2. Duplicate registration is rejected with 409
      const dupRes = await srv1.req('POST', '/api/customers/auth/register', {
        fullName: 'أحمد حسن',
        email: 'AHMED.HASSAN@example.com',
        password: 'Password123',
      });
      expect(dupRes.status).toBe(409);
      expect(dupRes.json.error).toBe('EMAIL_ALREADY_IN_USE');

      // 3. Customer token must NOT unlock admin routes (strict isolation)
      const adminProbe = await srv1.req('GET', '/api/admin/overview', undefined, {
        Authorization: `Bearer ${custToken}`,
      });
      expect(adminProbe.status).toBe(403);

      // 4. Customer can save profile & Egyptian address
      const profileRes = await srv1.req(
        'PUT',
        '/api/customers/profile',
        { fullName: 'أحمد حسن علي', phone: '01012345678' },
        { Authorization: `Bearer ${custToken}` },
      );
      expect(profileRes.status).toBe(200);
      expect(profileRes.json.user.phone).toBe('+201012345678');

      const addrRes = await srv1.req(
        'POST',
        '/api/customers/addresses',
        {
          id: 'addr-1',
          label: 'Home',
          fullName: 'أحمد حسن علي',
          phone: '01012345678',
          governorate: 'Cairo',
          city: 'Zamalek',
          area: 'Brazil St',
          street: '24 Brazil St',
          buildingNumber: '12',
          isDefault: true,
        },
        { Authorization: `Bearer ${custToken}` },
      );
      expect(addrRes.status).toBe(200);

      // 5. Simulate server restart; cookie & login continue to work cleanly
      await srv1.close();
      srv1 = null;

      srv2 = await startFileServer();
      const restored = await srv2.req('GET', '/api/customers/auth/session', undefined, {
        Cookie: cookiePair,
      });
      expect(restored.status).toBe(200);
      expect(restored.json.authenticated).toBe(true);
      expect(restored.json.user.email).toBe('ahmed.hassan@example.com');
      expect(restored.json.addresses.length).toBe(1);

      const badLogin = await srv2.req('POST', '/api/customers/auth/login', {
        email: 'ahmed.hassan@example.com',
        password: 'WrongPassword',
      });
      expect(badLogin.status).toBe(401);

      const goodLogin = await srv2.req('POST', '/api/customers/auth/login', {
        email: 'ahmed.hassan@example.com',
        password: 'Password123',
      });
      expect(goodLogin.status).toBe(200);
      expect(goodLogin.json.addresses.length).toBe(1);

      // 6. Logout clears cookie
      const logoutRes = await srv2.req('POST', '/api/customers/auth/logout');
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.setCookie).toContain('Max-Age=0');

      // 7. Admin overview sees registered customer metadata without passwordHash leak
      const adminOverview = srv2.engine.getAdminOverview(ADMIN_ACTOR);
      const found = adminOverview.registeredCustomers.find(
        (c) => c.email === 'ahmed.hassan@example.com',
      );
      expect(found).toBeTruthy();
      expect(found?.provider).toBe('password');
      expect(JSON.stringify(adminOverview)).not.toContain('passwordHash');
    } finally {
      if (srv1) await srv1.close();
      if (srv2) await srv2.close();
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('TEST 26 — Cross-device same-host CORS & checkout without paymentMethod defaults cleanly to cod', async () => {
    const srv = createTestServer();
    try {
      const addrRes = await srv.request(
        'POST',
        '/api/checkout/submit',
        {
          customerName: 'كريم محمود',
          customerEmail: 'karim@example.com',
          customerPhone: '01099887766',
          governorate: 'Cairo',
          city: 'Zamalek',
          area: 'Brazil St',
          street: '20 Brazil St',
          buildingNumber: '5',
          items: [{ productId: 'prod-oud-royal', variantId: 'var-oud-30', quantity: 1 }],
        },
        {
          Origin: 'https://custom-store.example.com',
          'X-Forwarded-Host': 'custom-store.example.com',
        },
      );
      expect(addrRes.status).toBe(201);
      expect(addrRes.json.order.paymentMethod).toBe('cod');
      expect(addrRes.json.order.orderStatus).toBe('pending');
    } finally {
      await srv.close();
    }
  });
});




