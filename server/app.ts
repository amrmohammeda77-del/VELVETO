import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { normalizeEgyptPhone } from '../src/lib/egypt';
import { type ActorIdentity, CommerceEngine, EngineError } from './engine';
import { computePaymobHmac, getPaymobConfig, initiatePaymobPayment, isPaymobConfigured } from './paymob';

function getFirebaseProjectId(): string | undefined {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
      if (cfg.projectId && cfg.projectId !== 'remixed-project-id') {
        return cfg.projectId;
      }
    }
  } catch {
    // Ignore read failure
  }
  return undefined;
}

function verifyFirebaseToken(token: string): Promise<ActorIdentity | null> {
  const projectId = getFirebaseProjectId();
  if (!projectId) return Promise.resolve(null);
  try {
    const app = getApps().length ? getApp() : initializeApp({ projectId });
    return getAuth(app)
      .verifyIdToken(token)
      .then((decoded) => ({
        uid: decoded.uid,
        email: decoded.email || '',
        emailVerified: Boolean(decoded.email_verified),
      }))
      .catch(() => null);
  } catch {
    return Promise.resolve(null);
  }
}

export interface CreateAppOptions {
  engine?: CommerceEngine;
  tokenVerifier?: (token: string) => Promise<ActorIdentity | null>;
}

export function createApiApp(options: CreateAppOptions = {}) {
  const app = express();
  const engine = options.engine ?? new CommerceEngine();
  const verifier = options.tokenVerifier ?? verifyFirebaseToken;
  const allowCustomVerifierAdmin = Boolean(options.tokenVerifier);
  const ADMIN_TOKEN_PREFIX = 'adm1.';
  const ADMIN_COOKIE_NAME = 'nothing_admin_session';
  const CUSTOMER_TOKEN_PREFIX = 'cust1.';
  const CUSTOMER_COOKIE_NAME = 'nothing_customer_session';

  function getSessionSecret(): string {
    return process.env.ADMIN_SESSION_SECRET || engine.getAdminSessionSecret();
  }

  function getCustomerSecret(): string {
    return process.env.CUSTOMER_SESSION_SECRET || engine.getCustomerSessionSecret();
  }

  function createAdminSessionToken(ttlSeconds: number = 12 * 60 * 60): string {
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload = Buffer.from(
      JSON.stringify({ sub: 'admin-passcode-owner', exp, jti: crypto.randomUUID().slice(0, 8) }),
      'utf8',
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
    return `${ADMIN_TOKEN_PREFIX}${payload}.${sig}`;
  }

  function verifyAdminSessionToken(token: string): ActorIdentity | null {
    if (!token.startsWith(ADMIN_TOKEN_PREFIX)) return null;
    const rest = token.slice(ADMIN_TOKEN_PREFIX.length);
    const dotIdx = rest.indexOf('.');
    if (dotIdx <= 0) return null;
    const payload = rest.slice(0, dotIdx);
    const sig = rest.slice(dotIdx + 1);
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(payload)
      .digest('base64url');
    try {
      const a = Buffer.from(sig, 'utf8');
      const b = Buffer.from(expectedSig, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        sub?: string;
        exp?: number;
      };
      if (!decoded || decoded.sub !== 'admin-passcode-owner') return null;
      if (!decoded.exp || decoded.exp <= Math.floor(Date.now() / 1000)) return null;
      return {
        uid: 'admin-passcode-owner',
        email: process.env.ADMIN_BOOTSTRAP_EMAIL || 'amrmohameda77@gmail.com',
        emailVerified: true,
        viaPasscode: true,
      };
    } catch {
      return null;
    }
  }

  function createCustomerSessionToken(
    user: { uid: string; email: string; displayName: string },
    ttlSeconds: number = 7 * 24 * 60 * 60,
  ): string {
    const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload = Buffer.from(
      JSON.stringify({
        sub: user.uid,
        email: user.email,
        name: user.displayName,
        exp,
        jti: crypto.randomUUID().slice(0, 8),
      }),
      'utf8',
    ).toString('base64url');
    const sig = crypto
      .createHmac('sha256', getCustomerSecret())
      .update(payload)
      .digest('base64url');
    return `${CUSTOMER_TOKEN_PREFIX}${payload}.${sig}`;
  }

  function verifyCustomerSessionToken(token: string): ActorIdentity | null {
    if (!token.startsWith(CUSTOMER_TOKEN_PREFIX)) return null;
    const rest = token.slice(CUSTOMER_TOKEN_PREFIX.length);
    const dotIdx = rest.indexOf('.');
    if (dotIdx <= 0) return null;
    const payload = rest.slice(0, dotIdx);
    const sig = rest.slice(dotIdx + 1);
    const expectedSig = crypto
      .createHmac('sha256', getCustomerSecret())
      .update(payload)
      .digest('base64url');
    try {
      const a = Buffer.from(sig, 'utf8');
      const b = Buffer.from(expectedSig, 'utf8');
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
        sub?: string;
        email?: string;
        exp?: number;
      };
      if (!decoded?.sub || !decoded?.email) return null;
      if (!decoded.exp || decoded.exp <= Math.floor(Date.now() / 1000)) return null;
      return {
        uid: decoded.sub,
        email: decoded.email,
        emailVerified: true,
      };
    } catch {
      return null;
    }
  }

  function readCookie(req: Request, cookieName: string): string | null {
    const raw = req.headers.cookie;
    if (!raw) return null;
    for (const part of raw.split(';')) {
      const eqIdx = part.indexOf('=');
      if (eqIdx <= 0) continue;
      const k = part.slice(0, eqIdx).trim();
      if (k === cookieName) {
        try {
          return decodeURIComponent(part.slice(eqIdx + 1).trim());
        } catch {
          return part.slice(eqIdx + 1).trim();
        }
      }
    }
    return null;
  }

  function isHttpsRequest(req: Request): boolean {
    const xfProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
    return Boolean(req.secure || xfProto.includes('https'));
  }

  function setAdminSessionCookie(req: Request, res: Response, token: string, ttlSeconds: number = 12 * 60 * 60) {
    const https = isHttpsRequest(req);
    const attrs = [
      `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/api/admin',
      `Max-Age=${ttlSeconds}`,
      'HttpOnly',
      https ? 'SameSite=None' : 'SameSite=Lax',
      ...(https ? ['Secure', 'Partitioned'] : []),
    ];
    res.setHeader('Set-Cookie', attrs.join('; '));
  }

  function clearAdminSessionCookie(req: Request, res: Response) {
    const https = isHttpsRequest(req);
    const attrs = [
      `${ADMIN_COOKIE_NAME}=`,
      'Path=/api/admin',
      'Max-Age=0',
      'HttpOnly',
      https ? 'SameSite=None' : 'SameSite=Lax',
      ...(https ? ['Secure', 'Partitioned'] : []),
    ];
    res.setHeader('Set-Cookie', attrs.join('; '));
  }

  function setCustomerSessionCookie(
    req: Request,
    res: Response,
    token: string,
    ttlSeconds: number = 7 * 24 * 60 * 60,
  ) {
    const https = isHttpsRequest(req);
    const attrs = [
      `${CUSTOMER_COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/api',
      `Max-Age=${ttlSeconds}`,
      'HttpOnly',
      https ? 'SameSite=None' : 'SameSite=Lax',
      ...(https ? ['Secure', 'Partitioned'] : []),
    ];
    res.setHeader('Set-Cookie', attrs.join('; '));
  }

  function clearCustomerSessionCookie(req: Request, res: Response) {
    const https = isHttpsRequest(req);
    const attrs = [
      `${CUSTOMER_COOKIE_NAME}=`,
      'Path=/api',
      'Max-Age=0',
      'HttpOnly',
      https ? 'SameSite=None' : 'SameSite=Lax',
      ...(https ? ['Secure', 'Partitioned'] : []),
    ];
    res.setHeader('Set-Cookie', attrs.join('; '));
  }

  function hasValidSameOriginForCookieMutation(req: Request): boolean {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return true;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) return true;
    const origin = req.headers.origin;
    if (!origin) return true;
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (!hostHeader) return true;
    try {
      const originHost = new URL(String(origin)).host.toLowerCase();
      return originHost === hostHeader;
    } catch {
      return false;
    }
  }

  app.set('trust proxy', 1);

  // CORS configuration (explicit allowlist + same-host support for any device/domain)
  app.use((req, res, next) => {
    const primaryOrigin = process.env.APP_URL || 'http://localhost:3000';
    const allowedOrigins = new Set<string>([primaryOrigin, 'http://localhost:3000']);
    if (process.env.SHARED_APP_URL) {
      allowedOrigins.add(process.env.SHARED_APP_URL);
    }
    if (primaryOrigin.includes('://ais-dev-')) {
      allowedOrigins.add(primaryOrigin.replace('://ais-dev-', '://ais-pre-'));
    }
    const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const origin = req.headers.origin;
    let isSameHostOrigin = false;
    if (origin && requestHost) {
      try {
        isSameHostOrigin = new URL(origin).host.toLowerCase() === requestHost;
      } catch {
        isSameHostOrigin = false;
      }
    }
    if (!origin) {
      res.setHeader('Access-Control-Allow-Origin', primaryOrigin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Idempotency-Key');
    } else if (allowedOrigins.has(origin) || isSameHostOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, Idempotency-Key');
    }
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    return next();
  });

  app.use(express.json({ limit: '1mb' }));

  // Baseline security headers (preview-iframe and Google OAuth compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' data: blob: https:; connect-src 'self' https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://accounts.google.com https://apis.google.com https://*.firebaseio.com wss://*.firebaseio.com; frame-src 'self' https://*.firebaseapp.com https://accounts.google.com; frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com https://*.usercontent.goog;"
    );
    next();
  });

  // Simple in-memory rate limiter for checkout & auth-sensitive endpoints
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  function rateLimit(maxPerMinute: number) {
    return (req: Request, res: Response, next: NextFunction) => {
      const key = `${req.ip}:${req.path}`;
      const now = Date.now();
      const bucket = rateBuckets.get(key);
      if (!bucket || bucket.resetAt <= now) {
        rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
        return next();
      }
      if (bucket.count >= maxPerMinute) {
        return res.status(429).json({ error: 'RATE_LIMIT_EXCEEDED', message: 'Too many requests.' });
      }
      bucket.count += 1;
      return next();
    };
  }

  async function extractActor(req: Request): Promise<ActorIdentity | null> {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      if (token) {
        const passcodeActor = verifyAdminSessionToken(token);
        if (passcodeActor) return passcodeActor;
        const customerActor = verifyCustomerSessionToken(token);
        if (customerActor) return customerActor;
        return verifier(token);
      }
    }
    const adminCookieToken = readCookie(req, ADMIN_COOKIE_NAME);
    if (adminCookieToken) {
      const cookieActor = verifyAdminSessionToken(adminCookieToken);
      if (cookieActor) return cookieActor;
    }
    const customerCookieToken = readCookie(req, CUSTOMER_COOKIE_NAME);
    if (customerCookieToken) {
      const custActor = verifyCustomerSessionToken(customerCookieToken);
      if (custActor) return custActor;
    }
    return null;
  }

  async function requireAuth(req: Request, res: Response, next: NextFunction) {
    if (!hasValidSameOriginForCookieMutation(req)) {
      return res.status(403).json({ error: 'ORIGIN_MISMATCH', message: 'Cross-origin request rejected.' });
    }
    const actor = await extractActor(req);
    if (!actor) {
      return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Authentication required.' });
    }
    (req as Request & { actor: ActorIdentity }).actor = actor;
    return next();
  }

  async function requireAdmin(req: Request, res: Response, next: NextFunction) {
    if (!hasValidSameOriginForCookieMutation(req)) {
      return res.status(403).json({ error: 'ORIGIN_MISMATCH', message: 'Cross-origin request rejected.' });
    }
    const actor = await extractActor(req);
    if (!actor) {
      return res.status(401).json({ error: 'UNAUTHORIZED', message: 'Admin authentication required.' });
    }
    const authorizedViaAdminAuth = Boolean(actor.viaPasscode || allowCustomVerifierAdmin);
    if (!authorizedViaAdminAuth || !engine.isAdmin(actor)) {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Administrator privileges required.' });
    }
    (req as Request & { actor: ActorIdentity }).actor = actor;
    return next();
  }

  // --- SEO FILES ---
  app.get('/robots.txt', (_req, res) => {
    const base = process.env.APP_URL || 'http://localhost:3000';
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${base}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (_req, res) => {
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');
    const storefront = engine.getPublicStorefront();
    const urls = [
      `${base}/`,
      `${base}/products`,
      `${base}/scent-finder`,
      `${base}/compare`,
      `${base}/offers`,
      `${base}/track`,
      `${base}/about`,
      `${base}/contact`,
      `${base}/faq`,
      ...storefront.products.map((p) => `${base}/product/${p.slug}`),
      ...storefront.categories.map((c) => `${base}/category/${c.slug}`),
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  });

  // --- HEALTH & STOREFRONT ---
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, currency: 'EGP', country: 'EG', paymobConfigured: isPaymobConfigured() });
  });

  app.get('/api/storefront', (_req, res) => {
    res.json(engine.getPublicStorefront());
  });

  app.get('/api/auth/role', async (req, res) => {
    const actor = await extractActor(req);
    if (!actor) return res.json({ authenticated: false, isAdmin: false, role: null });
    const canAdmin = Boolean((actor.viaPasscode || allowCustomVerifierAdmin) && engine.isAdmin(actor));
    return res.json({
      authenticated: true,
      isAdmin: canAdmin,
      role: canAdmin ? engine.getAdminRole(actor) : null,
    });
  });

  const failedLoginBuckets = new Map<string, { count: number; resetAt: number }>();

  app.post('/api/admin/auth/login', (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const uaKey = String(req.headers['user-agent'] || '').slice(0, 48);
    const bucketKey = `${clientIp}:${uaKey}`;
    const now = Date.now();
    const bucket = failedLoginBuckets.get(bucketKey);
    if (bucket && bucket.resetAt > now && bucket.count >= 5) {
      return res.status(429).json({
        error: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many failed password attempts. Please wait a minute and try again.',
      });
    }

    const username = typeof req.body?.username === 'string' ? req.body.username : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!engine.verifyAdminCredentials(username, password)) {
      if (!bucket || bucket.resetAt <= now) {
        failedLoginBuckets.set(bucketKey, { count: 1, resetAt: now + 60_000 });
      } else {
        bucket.count += 1;
      }
      return res.status(401).json({
        error: 'INVALID_ADMIN_PASSWORD',
        message: 'Incorrect admin username or password.',
      });
    }

    failedLoginBuckets.delete(bucketKey);
    const token = createAdminSessionToken();
    setAdminSessionCookie(req, res, token);
    const adminActor: ActorIdentity = {
      uid: 'admin-passcode-owner',
      email: process.env.ADMIN_BOOTSTRAP_EMAIL || 'amrmohameda77@gmail.com',
      emailVerified: true,
      viaPasscode: true,
    };
    const overview = engine.getAdminOverview(adminActor);
    const cfg = getPaymobConfig();
    return res.json({
      token,
      expiresInSeconds: 43200,
      role: 'super_admin',
      overview: {
        ...overview,
        paymobStatus: {
          configured: isPaymobConfigured(),
          cardConfigured: isPaymobConfigured('paymob_card'),
          walletConfigured: isPaymobConfigured('paymob_wallet'),
          env: cfg.env,
        },
      },
    });
  });

  app.get('/api/admin/auth/session', (req, res) => {
    const cookieToken = readCookie(req, ADMIN_COOKIE_NAME);
    const authHeader = req.headers.authorization;
    const headerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const rawToken = headerToken || cookieToken;
    const actor = rawToken ? verifyAdminSessionToken(rawToken) : null;
    if (!actor || !rawToken) {
      return res.json({ authenticated: false });
    }
    const overview = engine.getAdminOverview(actor);
    const cfg = getPaymobConfig();
    return res.json({
      authenticated: true,
      token: rawToken,
      role: 'super_admin',
      overview: {
        ...overview,
        paymobStatus: {
          configured: isPaymobConfigured(),
          cardConfigured: isPaymobConfigured('paymob_card'),
          walletConfigured: isPaymobConfigured('paymob_wallet'),
          env: cfg.env,
        },
      },
    });
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    clearAdminSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/admin/auth/change-password', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
      await engine.changeAdminPasscode(currentPassword, newPassword, actor);
      const token = createAdminSessionToken();
      setAdminSessionCookie(req, res, token);
      return res.json({ ok: true, token });
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'PASSWORD_UPDATE_FAILED', message: 'Failed to update password.' });
    }
  });

  // --- SERVER-AUTHORITATIVE CHECKOUT ---
  app.post('/api/checkout/calculate', rateLimit(60), async (req, res) => {
    try {
      const actor = await extractActor(req);
      const { items, governorate, city, couponCode, customerEmail, customerPhone, redeemLoyaltyPoints } =
        req.body || {};
      const calculation = engine.calculateCheckout({
        items,
        governorate,
        city,
        couponCode,
        userId: actor?.uid,
        customerEmail: typeof customerEmail === 'string' ? customerEmail : actor?.email,
        customerPhone: typeof customerPhone === 'string' ? customerPhone : undefined,
        redeemLoyaltyPoints:
          redeemLoyaltyPoints !== undefined ? Number(redeemLoyaltyPoints) : undefined,
      });
      res.json(calculation);
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'CALCULATION_ERROR', message: 'Failed to calculate checkout.' });
    }
  });

  app.post('/api/checkout/submit', rateLimit(20), async (req, res) => {
    try {
      const actor = await extractActor(req);
      const body = req.body || {};
      const headerIdempotency = req.headers['idempotency-key'];
      const idempotencyKey =
        typeof headerIdempotency === 'string' && headerIdempotency.trim()
          ? headerIdempotency.trim()
          : typeof body.idempotencyKey === 'string'
            ? body.idempotencyKey
            : undefined;

      const userId = actor?.uid || (typeof body.guestSessionId === 'string' ? body.guestSessionId : 'guest');

      const result = await engine.submitCheckout({
        userId,
        customerName: body.customerName,
        customerEmail: body.customerEmail,
        customerPhone: body.customerPhone,
        fulfillmentMethod: body.fulfillmentMethod === 'pickup' ? 'pickup' : 'delivery',
        governorate: body.governorate,
        city: body.city,
        area: body.area,
        street: body.street,
        buildingNumber: body.buildingNumber,
        floor: body.floor,
        apartment: body.apartment,
        instructions: body.instructions,
        items: body.items,
        couponCode: body.couponCode,
        redeemLoyaltyPoints:
          body.redeemLoyaltyPoints !== undefined ? Number(body.redeemLoyaltyPoints) : undefined,
        paymentMethod: body.paymentMethod || 'cod',
        idempotencyKey,
      });

      let paymob: Awaited<ReturnType<typeof initiatePaymobPayment>> | null = null;
      if (result.order.paymentMethod !== 'cod' && result.order.paymentStatus !== 'paid') {
        paymob = await initiatePaymobPayment({
          merchantOrderId: result.order.id,
          amountPiasters: result.order.totalPiasters,
          method: result.order.paymentMethod,
          customerName: result.order.customerName,
          customerEmail: result.order.customerEmail,
          customerPhone: result.order.customerPhone,
          governorate: result.order.governorate,
          city: result.order.city,
          street: result.order.street,
          buildingNumber: result.order.buildingNumber,
          walletMsisdn: body.walletMsisdn,
        });
        if (paymob.paymobOrderId) {
          await engine.attachPaymobOrderReference(result.order.id, paymob.paymobOrderId);
        }
      }

      return res.status(result.deduplicated ? 200 : 201).json({
        order: result.order,
        transaction: result.transaction,
        deduplicated: result.deduplicated,
        paymob,
      });
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'CHECKOUT_FAILED', message: 'Unable to submit order.' });
    }
  });

  // --- CUSTOMER AUTH (EMAIL + PASSWORD) & SESSION SYNC ---
  app.post('/api/customers/auth/register', rateLimit(15), async (req, res) => {
    try {
      const { fullName, email, password, rememberMe, phone } = req.body || {};
      const result = await engine.registerCustomerWithPassword({ fullName, email, password, phone });
      const token = createCustomerSessionToken(result.user);
      setCustomerSessionCookie(req, res, token, rememberMe === false ? undefined : 30 * 24 * 60 * 60);
      return res.status(201).json({
        token,
        user: result.user,
        addresses: [],
        wishlist: [],
        cart: [],
      });
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'REGISTER_FAILED', message: 'Unable to create account.' });
    }
  });

  app.post('/api/customers/auth/login', rateLimit(30), async (req, res) => {
    try {
      const { email, password, rememberMe } = req.body || {};
      const result = await engine.authenticateCustomerWithPassword({ email, password });
      const token = createCustomerSessionToken(result.user);
      setCustomerSessionCookie(req, res, token, rememberMe === false ? undefined : 30 * 24 * 60 * 60);
      return res.json({
        token,
        user: result.user,
        addresses: result.addresses,
        wishlist: result.wishlist,
        cart: result.cart,
      });
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'LOGIN_FAILED', message: 'Unable to sign in.' });
    }
  });

  app.get('/api/customers/auth/session', (req, res) => {
    const authHeader = req.headers.authorization;
    const headerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const cookieToken = readCookie(req, CUSTOMER_COOKIE_NAME);
    const rawToken =
      headerToken && headerToken.startsWith(CUSTOMER_TOKEN_PREFIX) ? headerToken : cookieToken;
    const actor = rawToken ? verifyCustomerSessionToken(rawToken) : null;
    if (!actor || !rawToken) {
      return res.json({ authenticated: false });
    }
    const account = engine.getCustomerAccountByUid(actor.uid);
    if (!account) {
      return res.json({ authenticated: false });
    }
    return res.json({
      authenticated: true,
      token: rawToken,
      user: account.user,
      addresses: account.addresses,
      wishlist: account.wishlist,
      cart: account.cart,
    });
  });

  app.post('/api/customers/auth/logout', (req, res) => {
    clearCustomerSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.put('/api/customers/profile', requireAuth, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const updated = await engine.updateCustomerProfileByUid(actor.uid, req.body || {});
      return res.json({ user: updated });
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'PROFILE_SAVE_FAILED', message: 'Failed to save profile.' });
    }
  });

  app.post('/api/customers/addresses', requireAuth, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const address = await engine.saveCustomerAddressByUid(actor.uid, req.body || {});
      return res.json({ address });
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'ADDRESS_SAVE_FAILED', message: 'Failed to save address.' });
    }
  });

  app.delete('/api/customers/addresses/:id', requireAuth, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      await engine.deleteCustomerAddressByUid(actor.uid, String(req.params.id));
      return res.json({ ok: true });
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'ADDRESS_DELETE_FAILED', message: 'Failed to delete address.' });
    }
  });

  app.put('/api/customers/wishlist', requireAuth, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      await engine.saveCustomerWishlistByUid(actor.uid, req.body?.productIds);
      return res.json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'WISHLIST_SYNC_FAILED', message: 'Failed to sync wishlist.' });
    }
  });

  app.put('/api/customers/cart', requireAuth, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      await engine.saveCustomerCartByUid(actor.uid, req.body?.items);
      return res.json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'CART_SYNC_FAILED', message: 'Failed to sync cart.' });
    }
  });

  app.post('/api/customers/session', requireAuth, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      if (actor.viaPasscode) {
        return res.json({ ignored: true });
      }
      const { displayName, provider, phone } = req.body || {};
      const result = await engine.recordCustomerSession(actor, { displayName, provider, phone });
      return res.json(result);
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'SESSION_SYNC_FAILED', message: 'Failed to sync customer session.' });
    }
  });

  app.get('/api/orders/my', requireAuth, (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    res.json({ orders: engine.getCustomerOrders(actor.uid) });
  });

  app.get('/api/loyalty/my', requireAuth, (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    const phone = typeof req.query.phone === 'string' ? req.query.phone : undefined;
    res.json(engine.getCustomerLoyaltySummary(actor.uid, actor.email, phone));
  });

  app.get('/api/orders/track/:orderNumber', (req, res) => {
    const { orderNumber } = req.params;
    const phone = String(req.query.phone || '');
    const order = engine.getOrderByNumber(orderNumber);
    if (!order) {
      return res.status(404).json({ error: 'ORDER_NOT_FOUND', message: 'Order not found.' });
    }
    const normalized = normalizeEgyptPhone(phone);
    if (!normalized || normalized !== order.customerPhone) {
      return res.status(403).json({
        error: 'PHONE_VERIFICATION_REQUIRED',
        message: 'Provide the matching Egyptian mobile number to view order details.',
      });
    }
    return res.json({
      order,
      events: engine.getOrderEvents(order.id),
    });
  });

  // --- REVIEWS & NEWSLETTER ---
  app.post('/api/reviews', requireAuth, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const { productId, authorName, rating, comment } = req.body || {};
      const review = await engine.submitReview({
        productId,
        userId: actor.uid,
        authorName: authorName || actor.email.split('@')[0] || 'Customer',
        rating: Number(rating),
        comment,
      });
      res.status(201).json({ review });
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'REVIEW_FAILED', message: 'Failed to submit review.' });
    }
  });

  app.post('/api/newsletter', rateLimit(10), async (req, res) => {
    try {
      const result = await engine.subscribeNewsletter(req.body?.email);
      res.json(result);
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'NEWSLETTER_ERROR', message: 'Failed to subscribe.' });
    }
  });

  // --- PAYMOB WEBHOOK & SANDBOX VERIFICATION ---
  app.post('/api/payments/paymob/webhook', async (req, res) => {
    try {
      const hmac = String(req.query.hmac || req.headers['x-paymob-hmac'] || req.body?.hmac || '');
      const obj = req.body?.obj || req.body || {};
      const result = await engine.processPaymobWebhook(obj, hmac);
      res.json(result);
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'WEBHOOK_ERROR', message: 'Webhook processing failed.' });
    }
  });

  app.post('/api/payments/paymob/sandbox-simulate', requireAdmin, async (req, res) => {
    const cfg = getPaymobConfig();
    if (cfg.env !== 'sandbox') {
      return res.status(403).json({ error: 'SANDBOX_DISABLED', message: 'Sandbox simulator disabled in live mode.' });
    }
    const secret = cfg.hmacSecret || 'sandbox_local_hmac_secret';
    const { orderId, outcome } = req.body || {};
    const order = engine.getOrderById(orderId);
    if (!order) return res.status(404).json({ error: 'ORDER_NOT_FOUND', message: 'Order not found.' });

    const obj = {
      id: `sbx-tx-${crypto.randomUUID().slice(0, 8)}`,
      amount_cents: order.totalPiasters,
      created_at: new Date().toISOString(),
      currency: 'EGP',
      error_occured: outcome === 'failed',
      has_parent_transaction: false,
      integration_id: cfg.integrationIdCard || '1001',
      is_3d_secure: true,
      is_auth: false,
      is_capture: false,
      is_refunded: false,
      is_standalone_payment: true,
      is_voided: false,
      order: { id: order.paymobOrderId || '9001', merchant_order_id: order.id },
      owner: 1,
      pending: outcome === 'pending',
      source_data: { pan: '512345xxxxxx0008', sub_type: 'MasterCard', type: 'card' },
      success: outcome === 'success',
    };
    const hmac = computePaymobHmac(obj, secret);
    const result = await engine.processPaymobWebhook(obj, hmac, secret);
    return res.json(result);
  });

  // --- ADMIN ROUTES ---
  app.get('/api/admin/overview', requireAdmin, (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    const overview = engine.getAdminOverview(actor);
    const cfg = getPaymobConfig();
    res.json({
      ...overview,
      paymobStatus: {
        configured: isPaymobConfigured(),
        cardConfigured: isPaymobConfigured('paymob_card'),
        walletConfigured: isPaymobConfigured('paymob_wallet'),
        env: cfg.env,
      },
    });
  });

  app.post('/api/admin/products', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const saved = await engine.upsertProduct(req.body, actor);
      res.status(201).json({ product: saved });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'SAVE_FAILED', message: 'Failed to save product.' });
    }
  });

  app.post('/api/admin/products/import', requireAdmin, express.json({ limit: '25mb' }), async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const items = Array.isArray(req.body) ? req.body : req.body?.items;
      const result = await engine.importProductsBulk(items, actor);
      res.status(201).json(result);
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'IMPORT_FAILED', message: 'Failed to import products.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAdmin, async (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    await engine.deleteProduct(req.params.id, actor);
    res.json({ ok: true });
  });

  app.post('/api/admin/variants', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const saved = await engine.upsertVariant(req.body, actor);
      res.status(201).json({ variant: saved });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'SAVE_FAILED', message: 'Failed to save variant.' });
    }
  });

  app.delete('/api/admin/variants/:id', requireAdmin, async (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    await engine.deleteVariant(req.params.id, actor);
    res.json({ ok: true });
  });

  app.post('/api/admin/inventory/adjust', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const { variantId, delta, reason } = req.body || {};
      const variant = await engine.adjustInventory(variantId, Number(delta), reason, actor);
      res.json({ variant });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'ADJUST_FAILED', message: 'Failed to adjust stock.' });
    }
  });

  app.post('/api/admin/inventory/set', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const { variantId, availableStock, reason } = req.body || {};
      const variant = await engine.setInventoryQuantity(
        variantId,
        Number(availableStock),
        reason,
        actor,
      );
      res.json({ variant });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'STOCK_SET_FAILED', message: 'Failed to set stock.' });
    }
  });

  app.post('/api/admin/customers/mark-seen', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const markedCount = await engine.markCustomersSeen(actor, req.body?.uid);
      res.json({ ok: true, markedCount });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'MARK_SEEN_FAILED', message: 'Failed to mark customers seen.' });
    }
  });

  app.post('/api/admin/categories', requireAdmin, async (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    const category = await engine.upsertCategory(req.body, actor);
    res.status(201).json({ category });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, async (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    await engine.deleteCategory(req.params.id, actor);
    res.json({ ok: true });
  });

  app.post('/api/admin/orders/:id/status', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const order = await engine.transitionOrderStatus(req.params.id, req.body?.status, actor, req.body?.note);
      res.json({ order });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'ORDER_UPDATE_FAILED', message: 'Failed to update order.' });
    }
  });

  app.post('/api/admin/orders/:id/cod-confirm', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const order = await engine.confirmCodCollection(req.params.id, actor);
      res.json({ order });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'COD_CONFIRM_FAILED', message: 'Failed to confirm COD.' });
    }
  });

  app.post('/api/admin/orders/:id/cancel', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const result = await engine.cancelOrder(req.params.id, actor, req.body?.reason);
      res.json(result);
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'CANCEL_FAILED', message: 'Failed to cancel order.' });
    }
  });

  app.post('/api/admin/orders/:id/note', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const event = await engine.addOrderNote(req.params.id, req.body?.note || '', actor);
      res.status(201).json({ event });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'NOTE_FAILED', message: 'Failed to add note.' });
    }
  });

  app.post('/api/admin/coupons', requireAdmin, async (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    const coupon = await engine.upsertCoupon(req.body, actor);
    res.status(201).json({ coupon });
  });

  app.delete('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    await engine.deleteCoupon(req.params.id, actor);
    res.json({ ok: true });
  });

  app.post('/api/admin/loyalty/adjust', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const { userId, email, delta, reason } = req.body || {};
      const result = await engine.adjustLoyaltyPoints({
        userId: String(userId || ''),
        email: typeof email === 'string' ? email : undefined,
        delta: Number(delta),
        reason: String(reason || ''),
        admin: actor,
      });
      res.json(result);
    } catch (err) {
      if (err instanceof EngineError) {
        return res.status(err.status).json({ error: err.code, message: err.message });
      }
      return res.status(500).json({ error: 'LOYALTY_ADJUST_FAILED', message: 'Failed to adjust loyalty points.' });
    }
  });

  app.post('/api/admin/shipping', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const zone = await engine.updateShippingZone(req.body, actor);
      res.status(201).json({ zone });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'SHIPPING_CREATE_FAILED', message: 'Failed to create shipping zone.' });
    }
  });

  app.put('/api/admin/shipping/:id', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const zone = await engine.updateShippingZone({ ...req.body, id: req.params.id }, actor);
      res.json({ zone });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'SHIPPING_UPDATE_FAILED', message: 'Failed to update shipping zone.' });
    }
  });

  app.delete('/api/admin/shipping/:id', requireAdmin, async (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    await engine.deleteShippingZone(req.params.id, actor);
    res.json({ ok: true });
  });

  app.put('/api/admin/settings', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const settings = await engine.updateSettings(req.body, actor);
      res.json({ settings });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'SETTINGS_UPDATE_FAILED', message: 'Failed to update settings.' });
    }
  });

  app.put('/api/admin/homepage/:id', requireAdmin, async (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    const section = await engine.upsertHomepageSection({ ...req.body, id: req.params.id }, actor);
    res.json({ section });
  });

  app.delete('/api/admin/homepage/:id', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      await engine.deleteHomepageSection(req.params.id, actor);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'DELETE_FAILED', message: 'Failed to delete section.' });
    }
  });

  app.post('/api/admin/reviews/:id/moderate', requireAdmin, async (req, res) => {
    const actor = (req as Request & { actor: ActorIdentity }).actor;
    const review = await engine.moderateReview(req.params.id, Boolean(req.body?.approved), actor);
    res.json({ review });
  });

  app.post('/api/admin/users', requireAdmin, async (req, res) => {
    try {
      const actor = (req as Request & { actor: ActorIdentity }).actor;
      const adminUser = await engine.upsertAdminUser(req.body, actor);
      res.status(201).json({ adminUser });
    } catch (err) {
      if (err instanceof EngineError) return res.status(err.status).json({ error: err.code, message: err.message });
      return res.status(500).json({ error: 'ADMIN_USER_FAILED', message: 'Failed to save admin user.' });
    }
  });

  return { app, engine };
}
