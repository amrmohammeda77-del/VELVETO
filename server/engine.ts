import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  isValidEgyptPhone,
  normalizeEgyptPhone,
  VALID_ORDER_TRANSITIONS,
} from '../src/lib/egypt';
import { getDefaultCentersForZone } from '../src/lib/egyptGovernorates';
import {
  INITIAL_BRANDS,
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
  INITIAL_SHIPPING_ZONES,
  INITIAL_VARIANTS,
} from '../src/lib/seedData';
import type {
  AdminRole,
  AdminUser,
  AppNotification,
  Brand,
  CartItem,
  Category,
  CheckoutCalculation,
  Coupon,
  CustomerAddress,
  FragranceProfileData,
  HomepageSection,
  InventoryLog,
  InventoryReservation,
  LoyaltyAccount,
  LoyaltyTransaction,
  Order,
  OrderEvent,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentTransaction,
  Product,
  ProductVariant,
  RegisteredCustomer,
  Review,
  ShippingCity,
  ShippingZone,
  StoreSettings,
} from '../src/types/commerce';
import { verifyPaymobHmac } from './paymob';

export interface EngineState {
  dataSchemaVersion?: number;
  settings: StoreSettings;
  homepageSections: HomepageSection[];
  categories: Category[];
  brands: Brand[];
  products: Product[];
  variants: ProductVariant[];
  coupons: Coupon[];
  shippingZones: ShippingZone[];
  reviews: Review[];
  orders: Order[];
  orderEvents: OrderEvent[];
  inventoryLogs: InventoryLog[];
  reservations: InventoryReservation[];
  paymentTransactions: PaymentTransaction[];
  notifications: AppNotification[];
  registeredCustomers: RegisteredCustomer[];
  admins: AdminUser[];
  loyaltyAccounts: LoyaltyAccount[];
  loyaltyTransactions: LoyaltyTransaction[];
  newsletterSubscribers: { email: string; createdAt: string }[];
  idempotencyOrderMap: Record<string, string>;
  processedPaymobTxIds: Record<string, string>;
  adminPasscodeHash?: string;
  adminSessionSecret?: string;
  customerCredentials?: CustomerCredential[];
  customerSessionSecret?: string;
}

export interface CustomerCredential {
  uid: string;
  email: string;
  fullName: string;
  passwordHash: string;
  phone: string;
  preferredLang: 'ar' | 'en';
  preferredTheme: 'light' | 'dark' | 'system';
  addresses: CustomerAddress[];
  wishlist: string[];
  cart: CartItem[];
  createdAt: string;
  updatedAt: string;
}

export class EngineError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export interface SubmitCheckoutInput {
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  fulfillmentMethod?: 'pickup' | 'delivery';
  governorate: string;
  city: string;
  area: string;
  street: string;
  buildingNumber: string;
  floor?: string;
  apartment?: string;
  instructions?: string;
  items: CartItem[];
  couponCode?: string;
  redeemLoyaltyPoints?: number;
  paymentMethod?: PaymentMethod;
  idempotencyKey?: string;
  reservationTtlMs?: number;
}

export interface ActorIdentity {
  uid: string;
  email: string;
  emailVerified?: boolean;
  viaPasscode?: boolean;
}

const BOOTSTRAP_ADMIN_EMAIL = (
  process.env.ADMIN_BOOTSTRAP_EMAIL || 'amrmohameda77@gmail.com'
).toLowerCase();

const DEFAULT_ADMIN_SCRYPT_HASH =
  'scrypt$7c9a3c01bc3e69bf6192bd7150503ccf$efccb7552e41353c39016ee77d29709313ee97ad8aed2ae81ba551c3c1544c945f38d979fa702143ac67f298a26c4ded1fb20eaeead21cb87145773edfed5b9b';

export function normalizeAdminPasscodeInput(raw: string): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, '')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
    .replace(/\uFF03/g, '#')
    .trim();
}

export function hashAdminPasscode(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyAdminPasscodeHash(password: string, storedHash: string): boolean {
  const parts = String(storedHash || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexDigest] = parts;
  if (!salt || !hexDigest) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(hexDigest, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

function createSeedState(): EngineState {
  return {
    dataSchemaVersion: 4,
    settings: deepClone(INITIAL_SETTINGS),
    homepageSections: deepClone(INITIAL_HOMEPAGE_SECTIONS),
    categories: deepClone(INITIAL_CATEGORIES),
    brands: deepClone(INITIAL_BRANDS),
    products: deepClone(INITIAL_PRODUCTS),
    variants: deepClone(INITIAL_VARIANTS),
    coupons: deepClone(INITIAL_COUPONS),
    shippingZones: deepClone(INITIAL_SHIPPING_ZONES),
    reviews: deepClone(INITIAL_REVIEWS),
    orders: [],
    orderEvents: [],
    inventoryLogs: [],
    reservations: [],
    paymentTransactions: [],
    notifications: [],
    registeredCustomers: [],
    admins: [
      {
        uid: 'bootstrap-owner',
        email: BOOTSTRAP_ADMIN_EMAIL,
        displayName: 'Store Owner',
        role: 'super_admin',
        active: true,
        createdAt: new Date().toISOString(),
      },
    ],
    loyaltyAccounts: [],
    loyaltyTransactions: [],
    newsletterSubscribers: [],
    idempotencyOrderMap: {},
    processedPaymobTxIds: {},
    adminPasscodeHash: DEFAULT_ADMIN_SCRYPT_HASH,
    adminSessionSecret: crypto.randomBytes(32).toString('hex'),
    customerCredentials: [],
    customerSessionSecret: crypto.randomBytes(32).toString('hex'),
  };
}

function mergeOfficialCentersIntoZone(zone: ShippingZone): ShippingZone {
  const defaults = getDefaultCentersForZone(zone.governorateAr, zone.governorateEn);
  if (defaults.length === 0) return zone;
  const existing = Array.isArray(zone.cities) ? zone.cities : [];
  const merged: ShippingCity[] = [
    ...existing.map((city) => ({ ...city, active: city.active !== false })),
  ];
  const seenKeys = new Set(
    merged.flatMap((city) => [city.nameEn.toLowerCase(), city.nameAr.trim()]),
  );
  for (const def of defaults) {
    if (!seenKeys.has(def.nameEn.toLowerCase()) && !seenKeys.has(def.nameAr.trim())) {
      merged.push({ ...def, active: def.active !== false });
    }
  }
  return { ...zone, cities: merged };
}

export class CommerceEngine {
  private state: EngineState;
  private persistPath: string | null;
  private lockChain: Promise<void> = Promise.resolve();

  constructor(
    persistPath: string | null = path.resolve(process.cwd(), '.data/commerce-state.json'),
    initialOverride?: Partial<EngineState>,
  ) {
    this.persistPath = persistPath;
    this.state = { ...createSeedState(), ...(initialOverride ? deepClone(initialOverride) : {}) };
    if (this.persistPath) {
      this.loadFromDisk();
    }
  }

  private loadFromDisk(): void {
    if (!this.persistPath) return;
    try {
      if (fs.existsSync(this.persistPath)) {
        const raw = fs.readFileSync(this.persistPath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<EngineState>;
        const seed = createSeedState();
        this.state = {
          ...seed,
          ...parsed,
          settings: { ...seed.settings, ...(parsed.settings || {}) },
          registeredCustomers: Array.isArray(parsed.registeredCustomers)
            ? parsed.registeredCustomers
            : [],
          loyaltyAccounts: Array.isArray(parsed.loyaltyAccounts) ? parsed.loyaltyAccounts : [],
          loyaltyTransactions: Array.isArray(parsed.loyaltyTransactions)
            ? parsed.loyaltyTransactions
            : [],
          customerCredentials: Array.isArray(parsed.customerCredentials)
            ? parsed.customerCredentials
            : [],
        };
        let dirty = false;
        if (!this.state.adminSessionSecret || typeof this.state.adminSessionSecret !== 'string') {
          this.state.adminSessionSecret = crypto.randomBytes(32).toString('hex');
          dirty = true;
        }
        if (!this.state.customerSessionSecret || typeof this.state.customerSessionSecret !== 'string') {
          this.state.customerSessionSecret = crypto.randomBytes(32).toString('hex');
          dirty = true;
        }
        if ((parsed.dataSchemaVersion || 1) < 3) {
          if (
            (!this.state.categories || this.state.categories.length === 0) &&
            (!this.state.products || this.state.products.length === 0) &&
            (!this.state.variants || this.state.variants.length === 0)
          ) {
            this.state.categories = deepClone(seed.categories);
            this.state.brands = deepClone(seed.brands);
            this.state.products = deepClone(seed.products);
            this.state.variants = deepClone(seed.variants);
            if (
              this.state.homepageSections.length === 1 &&
              !this.state.homepageSections[0]?.imageUrl
            ) {
              this.state.homepageSections = deepClone(seed.homepageSections);
            }
          }
          this.state.dataSchemaVersion = 3;
          dirty = true;
        }
        if ((parsed.dataSchemaVersion || 1) < 4) {
          this.state.adminPasscodeHash = DEFAULT_ADMIN_SCRYPT_HASH;
          this.state.adminSessionSecret = crypto.randomBytes(32).toString('hex');

          if (this.state.settings.storeNameAr === 'Nothing' || !this.state.settings.storeNameAr) {
            this.state.settings.storeNameAr = seed.settings.storeNameAr;
          }
          if (this.state.settings.storeNameEn === 'Nothing' || !this.state.settings.storeNameEn) {
            this.state.settings.storeNameEn = seed.settings.storeNameEn;
          }
          if (
            !this.state.settings.taglineAr ||
            this.state.settings.taglineAr === 'عطور فاخرة'
          ) {
            this.state.settings.taglineAr = seed.settings.taglineAr;
          }
          if (
            !this.state.settings.taglineEn ||
            this.state.settings.taglineEn === 'Haute Parfumerie'
          ) {
            this.state.settings.taglineEn = seed.settings.taglineEn;
          }
          if (
            !this.state.settings.accentGold ||
            this.state.settings.accentGold.toUpperCase() === '#C6A15B'
          ) {
            this.state.settings.accentGold = seed.settings.accentGold;
          }

          this.state.brands = (this.state.brands || []).map((b) =>
            b.nameEn === 'Nothing' || b.nameAr === 'Nothing'
              ? { ...b, nameAr: 'VELVETO', nameEn: 'VELVETO' }
              : b,
          );
          this.state.products = (this.state.products || []).map((p) =>
            p.brand === 'Nothing' ? { ...p, brand: 'VELVETO' } : p,
          );

          const heroIdx = this.state.homepageSections.findIndex(
            (s) => s.id === 'sec-hero' || s.type === 'hero',
          );
          const seedHero = seed.homepageSections[0];
          if (heroIdx >= 0 && seedHero) {
            const updatedHero: HomepageSection = {
              ...this.state.homepageSections[heroIdx],
              titleAr: seedHero.titleAr,
              titleEn: seedHero.titleEn,
              subtitleAr: seedHero.subtitleAr,
              subtitleEn: seedHero.subtitleEn,
              ctaTextAr: seedHero.ctaTextAr,
              ctaTextEn: seedHero.ctaTextEn,
              videoUrl: seedHero.videoUrl,
            };
            delete updatedHero.imageUrl;
            this.state.homepageSections[heroIdx] = updatedHero;
          } else if (seedHero) {
            this.state.homepageSections.unshift(deepClone(seedHero));
          }

          this.state.dataSchemaVersion = 4;
          dirty = true;
        }
        if (dirty) {
          this.saveToDisk();
        }
      } else {
        this.saveToDisk();
      }
    } catch {
      this.state = createSeedState();
    }
  }

  private saveToDisk(): void {
    if (!this.persistPath) return;
    try {
      const dir = path.dirname(this.persistPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmp = `${this.persistPath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), 'utf8');
      fs.renameSync(tmp, this.persistPath);
    } catch (err) {
      console.warn('Unable to persist state to disk (continuing in memory):', err);
    }
  }

  private async withLock<T>(fn: () => Promise<T> | T): Promise<T> {
    let release!: () => void;
    const prev = this.lockChain;
    this.lockChain = new Promise<void>((resolve) => {
      release = resolve;
    });
    await prev;
    try {
      const result = await fn();
      this.saveToDisk();
      return result;
    } finally {
      release();
    }
  }

  public verifyAdminUsername(username: string): boolean {
    const normalizedInput = normalizeAdminPasscodeInput(username);
    if (!normalizedInput) return false;
    const a = crypto.createHash('sha256').update(normalizedInput).digest();
    const b = crypto.createHash('sha256').update('amr').digest();
    return crypto.timingSafeEqual(a, b);
  }

  public verifyAdminPasscode(password: string): boolean {
    const normalizedInput = normalizeAdminPasscodeInput(password);
    if (!normalizedInput) return false;
    const envPasscode = normalizeAdminPasscodeInput(process.env.ADMIN_PASSCODE || '');
    if (envPasscode.length > 0) {
      const a = crypto.createHash('sha256').update(normalizedInput).digest();
      const b = crypto.createHash('sha256').update(envPasscode).digest();
      return crypto.timingSafeEqual(a, b);
    }
    const stored = this.state.adminPasscodeHash;
    const targetHash =
      typeof stored === 'string' && stored.startsWith('scrypt$')
        ? stored
        : DEFAULT_ADMIN_SCRYPT_HASH;
    return verifyAdminPasscodeHash(normalizedInput, targetHash);
  }

  public verifyAdminCredentials(username: string, password: string): boolean {
    return this.verifyAdminUsername(username) && this.verifyAdminPasscode(password);
  }

  public getAdminSessionSecret(): string {
    if (!this.state.adminSessionSecret) {
      this.state.adminSessionSecret = crypto.randomBytes(32).toString('hex');
      this.saveToDisk();
    }
    return this.state.adminSessionSecret;
  }

  public getCustomerSessionSecret(): string {
    if (!this.state.customerSessionSecret) {
      this.state.customerSessionSecret = crypto.randomBytes(32).toString('hex');
      this.saveToDisk();
    }
    return this.state.customerSessionSecret;
  }

  public async changeAdminPasscode(
    currentPassword: string,
    newPassword: string,
    admin: ActorIdentity,
  ): Promise<void> {
    if (!this.isAdmin(admin)) {
      throw new EngineError(403, 'FORBIDDEN', 'Admin privileges required.');
    }
    if (!this.verifyAdminPasscode(currentPassword)) {
      throw new EngineError(401, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect.');
    }
    const normalizedNew = normalizeAdminPasscodeInput(newPassword);
    if (normalizedNew.length < 8 || normalizedNew.length > 128) {
      throw new EngineError(
        400,
        'INVALID_NEW_PASSWORD',
        'New password must be between 8 and 128 characters.',
      );
    }
    await this.withLock(() => {
      this.state.adminPasscodeHash = hashAdminPasscode(normalizedNew);
      this.state.adminSessionSecret = crypto.randomBytes(32).toString('hex');
    });
  }

  public isAdmin(actor?: ActorIdentity | null): boolean {
    if (!actor || !actor.email) return false;
    if (actor.viaPasscode) return true;
    const normalized = actor.email.toLowerCase();
    if (actor.emailVerified !== false && normalized === BOOTSTRAP_ADMIN_EMAIL) {
      return true;
    }
    return this.state.admins.some(
      (a) =>
        a.active &&
        (a.uid === actor.uid || a.email.toLowerCase() === normalized) &&
        actor.emailVerified !== false,
    );
  }

  public getAdminRole(actor?: ActorIdentity | null): AdminRole | null {
    if (!actor || !actor.email || actor.emailVerified === false) return null;
    if (actor.viaPasscode) return 'super_admin';
    const normalized = actor.email.toLowerCase();
    if (normalized === BOOTSTRAP_ADMIN_EMAIL) return 'super_admin';
    const found = this.state.admins.find(
      (a) => a.active && (a.uid === actor.uid || a.email.toLowerCase() === normalized),
    );
    return found ? found.role : null;
  }

  public getPublicStorefront() {
    return {
      settings: deepClone(this.state.settings),
      homepageSections: deepClone(
        this.state.homepageSections.filter((s) => s.active).sort((a, b) => a.sortOrder - b.sortOrder),
      ),
      categories: deepClone(
        this.state.categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
      ),
      brands: deepClone(this.state.brands.filter((b) => b.active)),
      products: deepClone(this.state.products.filter((p) => p.active)),
      variants: deepClone(this.state.variants.filter((v) => v.active)),
      shippingZones: deepClone(this.state.shippingZones.filter((z) => z.active)),
      reviews: deepClone(this.state.reviews.filter((r) => r.approved)),
    };
  }

  public getVariant(variantId: string): ProductVariant | undefined {
    const v = this.state.variants.find((item) => item.id === variantId);
    return v ? deepClone(v) : undefined;
  }

  public getOrderById(orderId: string): Order | undefined {
    const o = this.state.orders.find((item) => item.id === orderId);
    return o ? deepClone(o) : undefined;
  }

  public getOrderByNumber(orderNumber: string): Order | undefined {
    const o = this.state.orders.find(
      (item) => item.orderNumber.toUpperCase() === orderNumber.trim().toUpperCase(),
    );
    return o ? deepClone(o) : undefined;
  }

  public getOrderEvents(orderId: string): OrderEvent[] {
    return deepClone(this.state.orderEvents.filter((e) => e.orderId === orderId));
  }

  public getInventoryLogs(variantId?: string): InventoryLog[] {
    const logs = variantId
      ? this.state.inventoryLogs.filter((l) => l.variantId === variantId)
      : this.state.inventoryLogs;
    return deepClone(logs);
  }

  public getReservationsForOrder(orderId: string): InventoryReservation[] {
    return deepClone(this.state.reservations.filter((r) => r.orderId === orderId));
  }

  public getCustomerOrders(userId: string): Order[] {
    return deepClone(
      this.state.orders
        .filter((o) => o.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    );
  }

  private getLoyaltyConfig() {
    const s = this.state.settings;
    return {
      loyaltyEnabled: s.loyaltyEnabled !== false,
      pointsPer100Egp: Math.max(0, Math.round(Number(s.loyaltyPointsPer100Egp ?? 10))),
      pointValuePiasters: Math.max(1, Math.round(Number(s.loyaltyPointValuePiasters ?? 100))),
      minRedeemPoints: Math.max(1, Math.round(Number(s.loyaltyMinRedeemPoints ?? 50))),
      maxRedeemPercent: Math.min(90, Math.max(0, Math.round(Number(s.loyaltyMaxRedeemPercent ?? 30)))),
      welcomeOfferEnabled: s.welcomeOfferEnabled !== false,
      welcomeCouponCode: String(s.welcomeCouponCode || 'WELCOME10').trim().toUpperCase(),
      welcomeCouponPercent: Math.min(80, Math.max(1, Math.round(Number(s.welcomeCouponPercent ?? 10)))),
      welcomeMinOrderPiasters: Math.max(0, Math.round(Number(s.welcomeMinOrderPiasters ?? 50000))),
    };
  }

  public isEligibleForFirstOrderWelcome(identity?: {
    userId?: string;
    customerEmail?: string;
    customerPhone?: string;
  }): boolean {
    const cleanUid =
      identity?.userId && identity.userId !== 'guest' ? identity.userId.trim() : '';
    const cleanEmail = identity?.customerEmail ? identity.customerEmail.trim().toLowerCase() : '';
    const cleanPhone = identity?.customerPhone ? normalizeEgyptPhone(identity.customerPhone) : null;

    if (!cleanUid && !cleanEmail && !cleanPhone) {
      return true;
    }

    const hasPriorOrder = this.state.orders.some((o) => {
      if (o.orderStatus === 'cancelled') return false;
      if (cleanUid && o.userId === cleanUid) return true;
      if (cleanEmail && o.customerEmail.toLowerCase() === cleanEmail) return true;
      if (cleanPhone && o.customerPhone === cleanPhone) return true;
      return false;
    });

    return !hasPriorOrder;
  }

  private getOrCreateLoyaltyAccountInternal(userId: string, email: string = ''): LoyaltyAccount {
    const cleanEmail = email.trim().toLowerCase();
    let acc = this.state.loyaltyAccounts.find(
      (a) => a.userId === userId || (cleanEmail && a.email.toLowerCase() === cleanEmail),
    );
    if (!acc) {
      acc = {
        userId,
        email: cleanEmail,
        pointsBalance: 0,
        lifetimeEarned: 0,
        lifetimeRedeemed: 0,
        updatedAt: new Date().toISOString(),
      };
      this.state.loyaltyAccounts.unshift(acc);
    } else if (cleanEmail && !acc.email) {
      acc.email = cleanEmail;
    }
    return acc;
  }

  private findLoyaltyAccountReadOnly(userId?: string, email?: string): LoyaltyAccount | undefined {
    const cleanUid = userId && userId !== 'guest' ? userId.trim() : '';
    const cleanEmail = email ? email.trim().toLowerCase() : '';
    if (!cleanUid && !cleanEmail) return undefined;
    return this.state.loyaltyAccounts.find(
      (a) =>
        (cleanUid && a.userId === cleanUid) ||
        (cleanEmail && a.email.toLowerCase() === cleanEmail),
    );
  }

  public getCustomerLoyaltySummary(userId: string, email?: string, phone?: string) {
    const cfg = this.getLoyaltyConfig();
    const existing = this.findLoyaltyAccountReadOnly(userId, email);
    const account: LoyaltyAccount = existing
      ? deepClone(existing)
      : {
          userId,
          email: (email || '').trim().toLowerCase(),
          pointsBalance: 0,
          lifetimeEarned: 0,
          lifetimeRedeemed: 0,
          updatedAt: new Date().toISOString(),
        };
    const cleanEmail = (email || '').trim().toLowerCase();
    const transactions = deepClone(
      this.state.loyaltyTransactions
        .filter(
          (tx) =>
            tx.userId === userId ||
            (cleanEmail && tx.userEmail.toLowerCase() === cleanEmail),
        )
        .slice(0, 60),
    );
    const welcomeEligible =
      cfg.welcomeOfferEnabled &&
      this.isEligibleForFirstOrderWelcome({
        userId,
        customerEmail: email,
        customerPhone: phone,
      });

    return {
      account,
      transactions,
      welcomeEligible,
      config: cfg,
    };
  }

  private awardOrderLoyaltyPointsInternal(order: Order, actorUid: string, nowIso: string): void {
    const cfg = this.getLoyaltyConfig();
    if (!cfg.loyaltyEnabled) return;
    if (order.loyaltyPointsAwarded) return;
    if (!order.userId || order.userId === 'guest') return;
    const pointsToAward = Math.max(0, Math.round(order.loyaltyPointsEarned || 0));
    if (pointsToAward <= 0) return;

    const account = this.getOrCreateLoyaltyAccountInternal(order.userId, order.customerEmail);
    account.pointsBalance += pointsToAward;
    account.lifetimeEarned += pointsToAward;
    account.updatedAt = nowIso;
    order.loyaltyPointsAwarded = true;

    this.state.loyaltyTransactions.unshift({
      id: `ltx-${crypto.randomUUID().slice(0, 8)}`,
      userId: order.userId,
      userEmail: order.customerEmail,
      orderId: order.id,
      orderNumber: order.orderNumber,
      type: 'earn',
      points: pointsToAward,
      balanceAfter: account.pointsBalance,
      noteAr: `مكافأة نقاط الطلب ${order.orderNumber}`,
      noteEn: `Points earned for order ${order.orderNumber}`,
      actorUid,
      createdAt: nowIso,
    });
  }

  private reverseOrderLoyaltyOnCancelOrReturnInternal(
    order: Order,
    actorUid: string,
    nowIso: string,
    reasonLabel: string,
  ): void {
    if (!order.userId || order.userId === 'guest') return;

    const redeemed = Math.max(0, Math.round(order.loyaltyPointsRedeemed || 0));
    const alreadyRefunded = this.state.loyaltyTransactions.some(
      (tx) => tx.orderId === order.id && tx.type === 'refund',
    );
    if (redeemed > 0 && !alreadyRefunded) {
      const account = this.getOrCreateLoyaltyAccountInternal(order.userId, order.customerEmail);
      account.pointsBalance += redeemed;
      account.lifetimeRedeemed = Math.max(0, account.lifetimeRedeemed - redeemed);
      account.updatedAt = nowIso;
      this.state.loyaltyTransactions.unshift({
        id: `ltx-${crypto.randomUUID().slice(0, 8)}`,
        userId: order.userId,
        userEmail: order.customerEmail,
        orderId: order.id,
        orderNumber: order.orderNumber,
        type: 'refund',
        points: redeemed,
        balanceAfter: account.pointsBalance,
        noteAr: `استرداد نقاط مستخدمة للطلب ${order.orderNumber} (${reasonLabel})`,
        noteEn: `Refunded redeemed points for order ${order.orderNumber} (${reasonLabel})`,
        actorUid,
        createdAt: nowIso,
      });
    }

    const earned = Math.max(0, Math.round(order.loyaltyPointsEarned || 0));
    if (order.loyaltyPointsAwarded && earned > 0) {
      const account = this.getOrCreateLoyaltyAccountInternal(order.userId, order.customerEmail);
      const deduct = Math.min(account.pointsBalance, earned);
      account.pointsBalance = Math.max(0, account.pointsBalance - deduct);
      account.updatedAt = nowIso;
      order.loyaltyPointsAwarded = false;
      this.state.loyaltyTransactions.unshift({
        id: `ltx-${crypto.randomUUID().slice(0, 8)}`,
        userId: order.userId,
        userEmail: order.customerEmail,
        orderId: order.id,
        orderNumber: order.orderNumber,
        type: 'reverse',
        points: -deduct,
        balanceAfter: account.pointsBalance,
        noteAr: `عكس نقاط مكتسبة للطلب ${order.orderNumber} (${reasonLabel})`,
        noteEn: `Reversed earned points for order ${order.orderNumber} (${reasonLabel})`,
        actorUid,
        createdAt: nowIso,
      });
    }
  }

  public async adjustLoyaltyPoints(params: {
    userId: string;
    email?: string;
    delta: number;
    reason: string;
    admin: ActorIdentity;
  }): Promise<{ account: LoyaltyAccount; transaction: LoyaltyTransaction }> {
    if (!this.isAdmin(params.admin)) {
      throw new EngineError(403, 'FORBIDDEN', 'Admin privileges required.');
    }
    const delta = Math.trunc(Number(params.delta));
    if (!Number.isFinite(delta) || delta === 0) {
      throw new EngineError(400, 'INVALID_POINTS_DELTA', 'Points delta must be a non-zero integer.');
    }
    if (!params.userId || !params.userId.trim()) {
      throw new EngineError(400, 'INVALID_USER_ID', 'Customer user ID is required.');
    }

    return this.withLock(() => {
      const nowIso = new Date().toISOString();
      const account = this.getOrCreateLoyaltyAccountInternal(
        params.userId.trim(),
        params.email || '',
      );
      const nextBalance = Math.max(0, account.pointsBalance + delta);
      const actualDelta = nextBalance - account.pointsBalance;
      account.pointsBalance = nextBalance;
      if (actualDelta > 0) {
        account.lifetimeEarned += actualDelta;
      }
      account.updatedAt = nowIso;

      const noteText = (params.reason || '').trim().slice(0, 200);
      const tx: LoyaltyTransaction = {
        id: `ltx-${crypto.randomUUID().slice(0, 8)}`,
        userId: account.userId,
        userEmail: account.email,
        type: 'adjust',
        points: actualDelta,
        balanceAfter: account.pointsBalance,
        noteAr: noteText || 'تعديل إداري لنقاط الولاء',
        noteEn: noteText || 'Manual admin loyalty adjustment',
        actorUid: params.admin.uid,
        createdAt: nowIso,
      };
      this.state.loyaltyTransactions.unshift(tx);
      return { account: deepClone(account), transaction: deepClone(tx) };
    });
  }

  public calculateCheckout(params: {
    items: CartItem[];
    governorate?: string;
    city?: string;
    couponCode?: string;
    userId?: string;
    customerEmail?: string;
    customerPhone?: string;
    redeemLoyaltyPoints?: number;
  }): CheckoutCalculation {
    if (!Array.isArray(params.items) || params.items.length === 0) {
      throw new EngineError(400, 'EMPTY_CART', 'Shopping cart is empty.');
    }

    // Consolidate duplicate variant lines cleanly
    const consolidated = new Map<string, number>();
    for (const item of params.items) {
      if (!item || typeof item.variantId !== 'string') {
        throw new EngineError(400, 'INVALID_ITEM', 'Invalid cart item.');
      }
      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty <= 0 || qty > 50) {
        throw new EngineError(400, 'INVALID_QUANTITY', 'Quantity must be a positive integer between 1 and 50.');
      }
      consolidated.set(item.variantId, (consolidated.get(item.variantId) || 0) + qty);
    }

    const orderItems: OrderItem[] = [];
    let subtotalPiasters = 0;
    let itemDiscountPiasters = 0;

    for (const [variantId, quantity] of consolidated.entries()) {
      const variant = this.state.variants.find((v) => v.id === variantId && v.active);
      if (!variant) {
        throw new EngineError(404, 'VARIANT_NOT_FOUND', `Variant ${variantId} not found.`);
      }
      const product = this.state.products.find((p) => p.id === variant.productId && p.active);
      if (!product) {
        throw new EngineError(404, 'PRODUCT_NOT_FOUND', `Product for ${variant.sku} not found.`);
      }
      const effectiveUnitPiasters = Math.max(0, variant.pricePiasters - variant.discountPiasters);
      const lineTotal = effectiveUnitPiasters * quantity;
      subtotalPiasters += variant.pricePiasters * quantity;
      itemDiscountPiasters += variant.discountPiasters * quantity;

      orderItems.push({
        productId: product.id,
        variantId: variant.id,
        sku: variant.sku,
        productNameAr: product.nameAr,
        productNameEn: product.nameEn,
        sizeLabel: variant.label,
        imageUrl: product.images[0] || '',
        quantity,
        unitPricePiasters: variant.pricePiasters,
        unitDiscountPiasters: variant.discountPiasters,
        lineTotalPiasters: lineTotal,
      });
    }

    const loyaltyCfg = this.getLoyaltyConfig();
    const netAfterProductDiscount = Math.max(0, subtotalPiasters - itemDiscountPiasters);
    let couponDiscountPiasters = 0;
    let appliedCouponCode: string | undefined;
    let couponError: string | undefined;
    let welcomeCouponApplied = false;

    if (params.couponCode && params.couponCode.trim()) {
      const normalizedCode = params.couponCode.trim().toUpperCase();
      const coupon = this.state.coupons.find((c) => c.code.toUpperCase() === normalizedCode);
      if (coupon) {
        if (!coupon.active) {
          couponError = 'COUPON_INVALID';
        } else if (new Date(coupon.expiresAt).getTime() <= Date.now()) {
          couponError = 'COUPON_EXPIRED';
        } else if (coupon.usedCount >= coupon.maxUses) {
          couponError = 'COUPON_USAGE_LIMIT_REACHED';
        } else if (netAfterProductDiscount < coupon.minOrderPiasters) {
          couponError = 'COUPON_MIN_ORDER_NOT_MET';
        } else {
          if (coupon.type === 'percent') {
            const pct = Math.min(100, Math.max(0, coupon.value));
            couponDiscountPiasters = Math.floor((netAfterProductDiscount * pct) / 100);
          } else {
            couponDiscountPiasters = Math.min(netAfterProductDiscount, Math.max(0, coupon.value));
          }
          appliedCouponCode = coupon.code;
        }
      } else {
        couponError = 'COUPON_INVALID';
      }
    }

    const netAfterCoupon = Math.max(0, netAfterProductDiscount - couponDiscountPiasters);

    // Loyalty Points Redemption
    const requestedPoints = Math.max(0, Math.floor(Number(params.redeemLoyaltyPoints || 0)));
    let loyaltyPointsUsed = 0;
    let loyaltyDiscountPiasters = 0;
    let loyaltyError: string | undefined;

    if (requestedPoints > 0) {
      if (!loyaltyCfg.loyaltyEnabled) {
        loyaltyError = 'LOYALTY_DISABLED';
      } else if (!params.userId || params.userId === 'guest') {
        loyaltyError = 'LOYALTY_AUTH_REQUIRED';
      } else {
        const acc = this.findLoyaltyAccountReadOnly(params.userId, params.customerEmail);
        const balance = acc?.pointsBalance ?? 0;
        if (balance < loyaltyCfg.minRedeemPoints || requestedPoints < loyaltyCfg.minRedeemPoints) {
          loyaltyError = 'LOYALTY_MIN_POINTS_NOT_MET';
        } else if (requestedPoints > balance) {
          loyaltyError = 'LOYALTY_INSUFFICIENT_POINTS';
        } else {
          const maxAllowedPiasters = Math.floor(
            (netAfterCoupon * loyaltyCfg.maxRedeemPercent) / 100,
          );
          const maxPointsByCap = Math.floor(maxAllowedPiasters / loyaltyCfg.pointValuePiasters);
          loyaltyPointsUsed = Math.min(requestedPoints, balance, maxPointsByCap);
          loyaltyDiscountPiasters = loyaltyPointsUsed * loyaltyCfg.pointValuePiasters;
        }
      }
    }

    const discountedMerchandise = Math.max(0, netAfterCoupon - loyaltyDiscountPiasters);

    let shippingZone: ShippingZone | undefined;
    let selectedCity: ShippingCity | undefined;
    let shippingPiasters = 0;
    let freeShippingApplied = false;

    if (params.governorate && params.governorate.trim()) {
      const govInput = params.governorate.trim().toLowerCase();
      shippingZone = this.state.shippingZones.find(
        (z) =>
          z.active &&
          (z.id.toLowerCase() === govInput ||
            z.governorateEn.toLowerCase() === govInput ||
            z.governorateAr.toLowerCase() === govInput),
      );
      if (shippingZone) {
        if (params.city && params.city.trim()) {
          const cityInput = params.city.trim().toLowerCase();
          selectedCity = shippingZone.cities.find(
            (c) =>
              c.nameEn.toLowerCase() === cityInput ||
              c.nameAr.trim().toLowerCase() === cityInput,
          );
        }
        const baseFeePiasters =
          selectedCity &&
          typeof selectedCity.feeOverridePiasters === 'number' &&
          Number.isFinite(selectedCity.feeOverridePiasters) &&
          selectedCity.feeOverridePiasters >= 0
            ? selectedCity.feeOverridePiasters
            : shippingZone.feePiasters;

        if (
          shippingZone.freeThresholdPiasters > 0 &&
          discountedMerchandise >= shippingZone.freeThresholdPiasters
        ) {
          shippingPiasters = 0;
          freeShippingApplied = true;
        } else {
          shippingPiasters = baseFeePiasters;
        }
      }
    }

    const totalDiscountPiasters =
      itemDiscountPiasters + couponDiscountPiasters + loyaltyDiscountPiasters;
    const totalPiasters = discountedMerchandise + shippingPiasters;
    const loyaltyPointsToEarn = loyaltyCfg.loyaltyEnabled
      ? Math.floor((discountedMerchandise / 10000) * loyaltyCfg.pointsPer100Egp)
      : 0;

    return {
      items: orderItems,
      subtotalPiasters,
      discountPiasters: totalDiscountPiasters,
      couponDiscountPiasters,
      shippingPiasters,
      freeShippingApplied,
      totalPiasters,
      appliedCouponCode,
      couponError,
      welcomeCouponApplied,
      loyaltyPointsRequested: requestedPoints,
      loyaltyPointsUsed,
      loyaltyDiscountPiasters,
      loyaltyPointsToEarn,
      loyaltyError,
      shippingZone: shippingZone ? deepClone(shippingZone) : undefined,
      selectedCity: selectedCity ? deepClone(selectedCity) : undefined,
    };
  }

  public async expireReservations(nowMs: number = Date.now()): Promise<number> {
    return this.withLock(() => this.expireReservationsInternal(nowMs));
  }

  private expireReservationsInternal(nowMs: number): number {
    let releasedCount = 0;
    for (const res of this.state.reservations) {
      if (res.status === 'active' && new Date(res.expiresAt).getTime() <= nowMs) {
        const variant = this.state.variants.find((v) => v.id === res.variantId);
        if (variant) {
          variant.reservedStock = Math.max(0, variant.reservedStock - res.quantity);
          variant.availableStock += res.quantity;
          variant.updatedAt = new Date(nowMs).toISOString();
          this.state.inventoryLogs.unshift({
            id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
            variantId: variant.id,
            sku: variant.sku,
            delta: res.quantity,
            balanceAvailable: variant.availableStock,
            balanceReserved: variant.reservedStock,
            balanceCommitted: variant.committedStock,
            reason: `RESERVATION_EXPIRED:${res.orderId}`,
            actorUid: 'system',
            createdAt: new Date(nowMs).toISOString(),
          });
        }
        res.status = 'expired';
        releasedCount++;

        const order = this.state.orders.find((o) => o.id === res.orderId);
        if (order && order.orderStatus === 'awaiting_payment' && order.paymentStatus === 'pending') {
          order.orderStatus = 'cancelled';
          order.paymentStatus = 'failed';
          order.updatedAt = new Date(nowMs).toISOString();
          this.reverseOrderLoyaltyOnCancelOrReturnInternal(
            order,
            'system',
            new Date(nowMs).toISOString(),
            'Payment Expired',
          );
          this.state.orderEvents.push({
            id: `evt-${crypto.randomUUID().slice(0, 8)}`,
            orderId: order.id,
            actorUid: 'system',
            action: 'RESERVATION_EXPIRED',
            note: 'Payment window expired; reserved stock released.',
            createdAt: new Date(nowMs).toISOString(),
          });
        }
      }
    }
    return releasedCount;
  }

  public async submitCheckout(input: SubmitCheckoutInput): Promise<{
    order: Order;
    transaction: PaymentTransaction;
    deduplicated: boolean;
  }> {
    return this.withLock(() => {
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      this.expireReservationsInternal(nowMs);

      // Idempotency protection against duplicate checkout submissions
      if (input.idempotencyKey && this.state.idempotencyOrderMap[input.idempotencyKey]) {
        const existingId = this.state.idempotencyOrderMap[input.idempotencyKey];
        const existingOrder = this.state.orders.find((o) => o.id === existingId);
        const existingTx = this.state.paymentTransactions.find((t) => t.orderId === existingId);
        if (existingOrder && existingTx) {
          return {
            order: deepClone(existingOrder),
            transaction: deepClone(existingTx),
            deduplicated: true,
          };
        }
      }

      // Validate Egyptian customer fields
      if (!input.customerName || input.customerName.trim().length < 2) {
        throw new EngineError(400, 'INVALID_NAME', 'Customer full name is required.');
      }
      if (!input.customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.customerEmail.trim())) {
        throw new EngineError(400, 'INVALID_EMAIL', 'Valid email address is required.');
      }
      const normalizedPhone = normalizeEgyptPhone(input.customerPhone);
      if (!normalizedPhone) {
        throw new EngineError(
          400,
          'INVALID_EGYPT_PHONE',
          'Valid Egyptian mobile number (010/011/012/015) is required.',
        );
      }
      const fulfillmentMethod = input.fulfillmentMethod === 'pickup' ? 'pickup' : 'delivery';
      if (fulfillmentMethod === 'delivery' && (!input.governorate?.trim() || !input.city?.trim())) {
        throw new EngineError(
          400,
          'INCOMPLETE_DELIVERY_LOCATION',
          'Governorate and city are required for delivery.',
        );
      }

      const calc = this.calculateCheckout({
        items: input.items,
        governorate: fulfillmentMethod === 'delivery' && input.governorate?.trim() ? input.governorate : undefined,
        city: fulfillmentMethod === 'delivery' && input.city?.trim() ? input.city : undefined,
        couponCode: input.couponCode,
        userId: input.userId,
        customerEmail: input.customerEmail,
        customerPhone: normalizedPhone,
        redeemLoyaltyPoints: input.redeemLoyaltyPoints,
      });

      if (calc.selectedCity && calc.selectedCity.active === false) {
        throw new EngineError(
          400,
          'CENTER_UNAVAILABLE',
          'Delivery to the selected district/center is currently paused.',
        );
      }
      const paymentMethod: PaymentMethod = input.paymentMethod || 'cod';
      if (input.couponCode && calc.couponError) {
        throw new EngineError(400, calc.couponError, `Coupon error: ${calc.couponError}`);
      }
      if (input.redeemLoyaltyPoints && input.redeemLoyaltyPoints > 0 && calc.loyaltyError) {
        throw new EngineError(400, calc.loyaltyError, `Loyalty error: ${calc.loyaltyError}`);
      }

      // Atomic stock availability check BEFORE mutating any variant
      for (const item of calc.items) {
        const variant = this.state.variants.find((v) => v.id === item.variantId);
        if (!variant || variant.availableStock < item.quantity) {
          throw new EngineError(
            409,
            'INSUFFICIENT_STOCK',
            `Insufficient stock for ${item.sku}. Available: ${variant?.availableStock ?? 0}.`,
          );
        }
      }

      const orderId = `ord-${crypto.randomUUID().slice(0, 10)}`;
      const orderNumber = `DM-${new Date().getFullYear()}-${String(this.state.orders.length + 1001)}`;
      const ttlMs =
        input.reservationTtlMs ??
        (paymentMethod === 'cod' ? 48 * 60 * 60 * 1000 : 15 * 60 * 1000);
      const expiresAt = new Date(nowMs + ttlMs).toISOString();

      // Reserve inventory atomically per variant
      for (const item of calc.items) {
        const variant = this.state.variants.find((v) => v.id === item.variantId)!;
        variant.availableStock -= item.quantity;
        variant.reservedStock += item.quantity;
        variant.updatedAt = nowIso;

        this.state.reservations.push({
          id: `res-${crypto.randomUUID().slice(0, 8)}`,
          orderId,
          variantId: variant.id,
          quantity: item.quantity,
          status: 'active',
          expiresAt,
          createdAt: nowIso,
        });

        this.state.inventoryLogs.unshift({
          id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
          variantId: variant.id,
          sku: variant.sku,
          delta: -item.quantity,
          balanceAvailable: variant.availableStock,
          balanceReserved: variant.reservedStock,
          balanceCommitted: variant.committedStock,
          reason: `RESERVE_ORDER:${orderNumber}`,
          actorUid: input.userId || 'guest',
          createdAt: nowIso,
        });
      }

      // Increment coupon usage
      if (calc.appliedCouponCode) {
        const coupon = this.state.coupons.find(
          (c) => c.code.toUpperCase() === calc.appliedCouponCode!.toUpperCase(),
        );
        if (coupon) coupon.usedCount += 1;
      }

      // Deduct redeemed loyalty points atomically before storing order
      const pointsUsed = calc.loyaltyPointsUsed || 0;
      const loyaltyDiscountPiasters = calc.loyaltyDiscountPiasters || 0;
      const cleanUserId = input.userId || 'guest';
      const cleanCustomerEmail = input.customerEmail.trim().toLowerCase();
      if (pointsUsed > 0 && cleanUserId !== 'guest') {
        const account = this.getOrCreateLoyaltyAccountInternal(cleanUserId, cleanCustomerEmail);
        account.pointsBalance = Math.max(0, account.pointsBalance - pointsUsed);
        account.lifetimeRedeemed += pointsUsed;
        account.updatedAt = nowIso;
        this.state.loyaltyTransactions.unshift({
          id: `ltx-${crypto.randomUUID().slice(0, 8)}`,
          userId: cleanUserId,
          userEmail: cleanCustomerEmail,
          orderId,
          orderNumber,
          type: 'redeem',
          points: -pointsUsed,
          balanceAfter: account.pointsBalance,
          noteAr: `استبدال نقاط في الطلب ${orderNumber}`,
          noteEn: `Redeemed points on order ${orderNumber}`,
          actorUid: cleanUserId,
          createdAt: nowIso,
        });
      }

      const order: Order = {
        id: orderId,
        orderNumber,
        fulfillmentMethod,
        userId: cleanUserId,
        customerName: input.customerName.trim(),
        customerEmail: cleanCustomerEmail,
        customerPhone: normalizedPhone,
        governorate: fulfillmentMethod === 'delivery' ? (calc.shippingZone?.governorateEn || input.governorate?.trim() || '') : '',
        city: fulfillmentMethod === 'delivery' ? input.city?.trim() || '' : '',
        area: fulfillmentMethod === 'delivery' ? input.area?.trim() || '' : '',
        street: fulfillmentMethod === 'delivery' ? input.street?.trim() || '' : '',
        buildingNumber: fulfillmentMethod === 'delivery' ? input.buildingNumber?.trim() || '' : '',
        floor: fulfillmentMethod === 'delivery' ? input.floor?.trim() || '' : '',
        apartment: fulfillmentMethod === 'delivery' ? input.apartment?.trim() || '' : '',
        instructions: fulfillmentMethod === 'delivery' ? input.instructions?.trim() || '' : '',
        items: calc.items,
        subtotalPiasters: calc.subtotalPiasters,
        discountPiasters: calc.discountPiasters,
        shippingPiasters: calc.shippingPiasters,
        totalPiasters: calc.totalPiasters,
        couponCode: calc.appliedCouponCode,
        paymentMethod,
        // COD NEVER starts as paid!
        paymentStatus: paymentMethod === 'cod' ? 'unpaid' : 'pending',
        orderStatus: paymentMethod === 'cod' ? 'pending' : 'awaiting_payment',
        idempotencyKey: input.idempotencyKey,
        loyaltyPointsRedeemed: pointsUsed,
        loyaltyDiscountPiasters,
        loyaltyPointsEarned: cleanUserId !== 'guest' ? calc.loyaltyPointsToEarn || 0 : 0,
        loyaltyPointsAwarded: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      this.state.orders.unshift(order);
      if (input.idempotencyKey) {
        this.state.idempotencyOrderMap[input.idempotencyKey] = orderId;
      }

      const tx: PaymentTransaction = {
        id: `tx-${crypto.randomUUID().slice(0, 8)}`,
        orderId,
        provider: paymentMethod === 'cod' ? 'cod' : 'paymob',
        method: paymentMethod,
        amountPiasters: order.totalPiasters,
        status: 'pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      this.state.paymentTransactions.unshift(tx);

      this.state.orderEvents.push({
        id: `evt-${crypto.randomUUID().slice(0, 8)}`,
        orderId,
        actorUid: input.userId || 'guest',
        action: 'ORDER_CREATED',
        note: `Order ${orderNumber} placed.`,
        createdAt: nowIso,
      });

      this.state.notifications.unshift({
        id: `notif-${crypto.randomUUID().slice(0, 8)}`,
        userId: input.userId || 'guest',
        titleAr: `تم استلام طلبك ${orderNumber}`,
        titleEn: `Order ${orderNumber} Received`,
        bodyAr: `الإجمالي: ${(order.totalPiasters / 100).toFixed(2)} ج.م.`,
        bodyEn: `Total: ${(order.totalPiasters / 100).toFixed(2)} EGP`,
        read: false,
        createdAt: nowIso,
      });

      return {
        order: deepClone(order),
        transaction: deepClone(tx),
        deduplicated: false,
      };
    });
  }

  public async attachPaymobOrderReference(orderId: string, paymobOrderId: string): Promise<void> {
    await this.withLock(() => {
      const order = this.state.orders.find((o) => o.id === orderId);
      if (order) {
        order.paymobOrderId = paymobOrderId;
        order.updatedAt = new Date().toISOString();
      }
    });
  }

  public async processPaymobWebhook(
    payloadObj: Record<string, any>,
    receivedHmac: string,
    hmacSecretOverride?: string,
  ): Promise<{
    accepted: boolean;
    duplicate: boolean;
    orderId: string;
    paymentStatus: Order['paymentStatus'];
    orderStatus: Order['orderStatus'];
  }> {
    return this.withLock(() => {
      if (!verifyPaymobHmac(payloadObj, receivedHmac, hmacSecretOverride)) {
        throw new EngineError(401, 'INVALID_HMAC', 'Invalid Paymob webhook HMAC signature.');
      }

      const merchantOrderId =
        payloadObj.order?.merchant_order_id || payloadObj.merchant_order_id || '';
      const providerTxId = String(payloadObj.id || '');
      const amountCents = Number(payloadObj.amount_cents);
      const isSuccess = payloadObj.success === true || payloadObj.success === 'true';
      const isPending = payloadObj.pending === true || payloadObj.pending === 'true';

      const order = this.state.orders.find(
        (o) => o.id === merchantOrderId || o.orderNumber === merchantOrderId,
      );
      if (!order) {
        throw new EngineError(404, 'ORDER_NOT_FOUND', 'Order referenced by webhook not found.');
      }

      if (!Number.isInteger(amountCents) || amountCents !== order.totalPiasters) {
        throw new EngineError(
          400,
          'AMOUNT_MISMATCH',
          `Webhook amount_cents (${amountCents}) does not match order total (${order.totalPiasters}).`,
        );
      }

      // Duplicate transaction protection
      const txKey = `${providerTxId}:${isSuccess}:${isPending}`;
      if (providerTxId && this.state.processedPaymobTxIds[txKey]) {
        return {
          accepted: true,
          duplicate: true,
          orderId: order.id,
          paymentStatus: order.paymentStatus,
          orderStatus: order.orderStatus,
        };
      }

      const nowIso = new Date().toISOString();
      const tx = this.state.paymentTransactions.find((t) => t.orderId === order.id);

      if (isPending) {
        if (order.paymentStatus === 'paid') {
          return {
            accepted: true,
            duplicate: true,
            orderId: order.id,
            paymentStatus: order.paymentStatus,
            orderStatus: order.orderStatus,
          };
        }
        order.paymentStatus = 'pending';
        order.paymobTxId = providerTxId;
        order.updatedAt = nowIso;
        if (tx) {
          tx.providerTxId = providerTxId;
          tx.status = 'pending';
          tx.updatedAt = nowIso;
        }
        if (providerTxId) this.state.processedPaymobTxIds[txKey] = order.id;
        return {
          accepted: true,
          duplicate: false,
          orderId: order.id,
          paymentStatus: order.paymentStatus,
          orderStatus: order.orderStatus,
        };
      }

      if (isSuccess) {
        if (order.paymentStatus === 'paid') {
          return {
            accepted: true,
            duplicate: true,
            orderId: order.id,
            paymentStatus: order.paymentStatus,
            orderStatus: order.orderStatus,
          };
        }
        order.paymentStatus = 'paid';
        order.orderStatus = 'payment_confirmed';
        order.paymobTxId = providerTxId;
        order.updatedAt = nowIso;

        // Commit reserved stock exactly once
        for (const res of this.state.reservations) {
          if (res.orderId === order.id && res.status === 'active') {
            const variant = this.state.variants.find((v) => v.id === res.variantId);
            if (variant) {
              variant.reservedStock = Math.max(0, variant.reservedStock - res.quantity);
              variant.committedStock += res.quantity;
              variant.updatedAt = nowIso;
              this.state.inventoryLogs.unshift({
                id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
                variantId: variant.id,
                sku: variant.sku,
                delta: 0,
                balanceAvailable: variant.availableStock,
                balanceReserved: variant.reservedStock,
                balanceCommitted: variant.committedStock,
                reason: `COMMIT_PAID_ORDER:${order.orderNumber}`,
                actorUid: 'paymob_webhook',
                createdAt: nowIso,
              });
            }
            res.status = 'committed';
          }
        }

        if (tx) {
          tx.providerTxId = providerTxId;
          tx.status = 'paid';
          tx.updatedAt = nowIso;
        }
        this.awardOrderLoyaltyPointsInternal(order, 'paymob_webhook', nowIso);
        this.state.orderEvents.push({
          id: `evt-${crypto.randomUUID().slice(0, 8)}`,
          orderId: order.id,
          actorUid: 'paymob_webhook',
          action: 'PAYMENT_CONFIRMED',
          note: `Paymob transaction ${providerTxId} verified and paid.`,
          createdAt: nowIso,
        });
      } else {
        // Payment Failed: never mark paid, release active reservations
        if (order.paymentStatus !== 'paid') {
          order.paymentStatus = 'failed';
          order.orderStatus = 'cancelled';
          order.paymobTxId = providerTxId;
          order.updatedAt = nowIso;

          for (const res of this.state.reservations) {
            if (res.orderId === order.id && res.status === 'active') {
              const variant = this.state.variants.find((v) => v.id === res.variantId);
              if (variant) {
                variant.reservedStock = Math.max(0, variant.reservedStock - res.quantity);
                variant.availableStock += res.quantity;
                variant.updatedAt = nowIso;
                this.state.inventoryLogs.unshift({
                  id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
                  variantId: variant.id,
                  sku: variant.sku,
                  delta: res.quantity,
                  balanceAvailable: variant.availableStock,
                  balanceReserved: variant.reservedStock,
                  balanceCommitted: variant.committedStock,
                  reason: `PAYMENT_FAILED_RELEASE:${order.orderNumber}`,
                  actorUid: 'paymob_webhook',
                  createdAt: nowIso,
                });
              }
              res.status = 'released';
            }
          }

          if (tx) {
            tx.providerTxId = providerTxId;
            tx.status = 'failed';
            tx.updatedAt = nowIso;
          }
          this.reverseOrderLoyaltyOnCancelOrReturnInternal(
            order,
            'paymob_webhook',
            nowIso,
            'Payment Failed',
          );
          this.state.orderEvents.push({
            id: `evt-${crypto.randomUUID().slice(0, 8)}`,
            orderId: order.id,
            actorUid: 'paymob_webhook',
            action: 'PAYMENT_FAILED',
            note: `Paymob transaction ${providerTxId} failed; stock released.`,
            createdAt: nowIso,
          });
        }
      }

      if (providerTxId) this.state.processedPaymobTxIds[txKey] = order.id;

      return {
        accepted: true,
        duplicate: false,
        orderId: order.id,
        paymentStatus: order.paymentStatus,
        orderStatus: order.orderStatus,
      };
    });
  }

  public async confirmCodCollection(orderId: string, admin: ActorIdentity): Promise<Order> {
    if (!this.isAdmin(admin)) {
      throw new EngineError(403, 'FORBIDDEN', 'Only an authorized administrator can confirm COD collection.');
    }
    return this.withLock(() => {
      const order = this.state.orders.find((o) => o.id === orderId);
      if (!order) throw new EngineError(404, 'ORDER_NOT_FOUND', 'Order not found.');
      if (order.paymentMethod !== 'cod') {
        throw new EngineError(400, 'NOT_COD_ORDER', 'Order is not Cash on Delivery.');
      }
      if (order.orderStatus === 'cancelled' || order.orderStatus === 'returned') {
        throw new EngineError(400, 'ORDER_TERMINAL', 'Cannot confirm collection on cancelled/returned order.');
      }
      if (order.paymentStatus === 'paid') {
        return deepClone(order);
      }

      const nowIso = new Date().toISOString();
      order.paymentStatus = 'paid';
      order.codCollectedBy = admin.email;
      order.codCollectedAt = nowIso;
      if (order.orderStatus === 'pending') {
        order.orderStatus = 'delivered';
      }
      order.updatedAt = nowIso;

      // Commit reservation exactly once (never double-deducting availableStock)
      for (const res of this.state.reservations) {
        if (res.orderId === order.id && res.status === 'active') {
          const variant = this.state.variants.find((v) => v.id === res.variantId);
          if (variant) {
            variant.reservedStock = Math.max(0, variant.reservedStock - res.quantity);
            variant.committedStock += res.quantity;
            variant.updatedAt = nowIso;
            this.state.inventoryLogs.unshift({
              id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
              variantId: variant.id,
              sku: variant.sku,
              delta: 0,
              balanceAvailable: variant.availableStock,
              balanceReserved: variant.reservedStock,
              balanceCommitted: variant.committedStock,
              reason: `COMMIT_COD_COLLECTION:${order.orderNumber}`,
              actorUid: admin.uid,
              createdAt: nowIso,
            });
          }
          res.status = 'committed';
        }
      }

      const tx = this.state.paymentTransactions.find((t) => t.orderId === order.id);
      if (tx) {
        tx.status = 'paid';
        tx.updatedAt = nowIso;
      }

      this.awardOrderLoyaltyPointsInternal(order, admin.uid, nowIso);

      this.state.orderEvents.push({
        id: `evt-${crypto.randomUUID().slice(0, 8)}`,
        orderId: order.id,
        actorUid: admin.uid,
        action: 'COD_COLLECTION_CONFIRMED',
        note: `Cash collection confirmed by ${admin.email}.`,
        createdAt: nowIso,
      });

      return deepClone(order);
    });
  }

  public async transitionOrderStatus(
    orderId: string,
    nextStatus: OrderStatus,
    admin: ActorIdentity,
    note?: string,
  ): Promise<Order> {
    if (!this.isAdmin(admin)) {
      throw new EngineError(403, 'FORBIDDEN', 'Unauthorized order status modification.');
    }
    if (nextStatus === 'cancelled') {
      const res = await this.cancelOrder(orderId, admin, note || 'Cancelled by administrator');
      return res.order;
    }

    return this.withLock(() => {
      const order = this.state.orders.find((o) => o.id === orderId);
      if (!order) throw new EngineError(404, 'ORDER_NOT_FOUND', 'Order not found.');
      if (order.orderStatus === nextStatus) return deepClone(order);

      const allowed = VALID_ORDER_TRANSITIONS[order.orderStatus] || [];
      if (!allowed.includes(nextStatus)) {
        throw new EngineError(
          400,
          'INVALID_STATUS_TRANSITION',
          `Cannot transition order from ${order.orderStatus} to ${nextStatus}.`,
        );
      }

      const nowIso = new Date().toISOString();
      const prev = order.orderStatus;
      order.orderStatus = nextStatus;
      order.updatedAt = nowIso;
      if (note) order.trackingNote = note;

      // Commit stock when shipping/confirming a COD order
      if (['confirmed', 'processing', 'preparing', 'shipped', 'delivered'].includes(nextStatus)) {
        for (const res of this.state.reservations) {
          if (res.orderId === order.id && res.status === 'active') {
            const variant = this.state.variants.find((v) => v.id === res.variantId);
            if (variant) {
              variant.reservedStock = Math.max(0, variant.reservedStock - res.quantity);
              variant.committedStock += res.quantity;
              variant.updatedAt = nowIso;
              this.state.inventoryLogs.unshift({
                id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
                variantId: variant.id,
                sku: variant.sku,
                delta: 0,
                balanceAvailable: variant.availableStock,
                balanceReserved: variant.reservedStock,
                balanceCommitted: variant.committedStock,
                reason: `COMMIT_ON_STATUS_${nextStatus.toUpperCase()}:${order.orderNumber}`,
                actorUid: admin.uid,
                createdAt: nowIso,
              });
            }
            res.status = 'committed';
          }
        }
      }

      if (nextStatus === 'delivered' && (order.paymentStatus === 'paid' || order.paymentMethod === 'cod')) {
        this.awardOrderLoyaltyPointsInternal(order, admin.uid, nowIso);
      }

      // If returned after commitment, restore inventory once
      if (nextStatus === 'returned') {
        for (const res of this.state.reservations) {
          if (res.orderId === order.id && res.status === 'committed') {
            const variant = this.state.variants.find((v) => v.id === res.variantId);
            if (variant) {
              variant.committedStock = Math.max(0, variant.committedStock - res.quantity);
              variant.availableStock += res.quantity;
              variant.updatedAt = nowIso;
              this.state.inventoryLogs.unshift({
                id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
                variantId: variant.id,
                sku: variant.sku,
                delta: res.quantity,
                balanceAvailable: variant.availableStock,
                balanceReserved: variant.reservedStock,
                balanceCommitted: variant.committedStock,
                reason: `RETURN_RESTORE:${order.orderNumber}`,
                actorUid: admin.uid,
                createdAt: nowIso,
              });
            }
            res.status = 'released';
          }
        }
        if (order.paymentStatus === 'paid') {
          order.paymentStatus = 'refunded';
        }
        this.reverseOrderLoyaltyOnCancelOrReturnInternal(order, admin.uid, nowIso, 'Returned');
      }

      this.state.orderEvents.push({
        id: `evt-${crypto.randomUUID().slice(0, 8)}`,
        orderId: order.id,
        actorUid: admin.uid,
        action: `STATUS_${prev.toUpperCase()}_TO_${nextStatus.toUpperCase()}`,
        note: note || `Status updated from ${prev} to ${nextStatus}.`,
        createdAt: nowIso,
      });

      return deepClone(order);
    });
  }

  public async cancelOrder(
    orderId: string,
    admin: ActorIdentity,
    reason: string = 'Cancelled by administrator',
  ): Promise<{ order: Order; alreadyCancelled: boolean }> {
    if (!this.isAdmin(admin)) {
      throw new EngineError(403, 'FORBIDDEN', 'Only an authorized administrator can cancel orders.');
    }

    return this.withLock(() => {
      const order = this.state.orders.find((o) => o.id === orderId);
      if (!order) throw new EngineError(404, 'ORDER_NOT_FOUND', 'Order not found.');

      // Idempotent duplicate cancellation guard
      if (order.orderStatus === 'cancelled') {
        return { order: deepClone(order), alreadyCancelled: true };
      }

      const nowIso = new Date().toISOString();
      order.orderStatus = 'cancelled';
      order.updatedAt = nowIso;

      if (order.paymentStatus === 'paid') {
        order.paymentStatus = 'refunded';
        const tx = this.state.paymentTransactions.find((t) => t.orderId === order.id);
        if (tx) {
          tx.status = 'refunded';
          tx.updatedAt = nowIso;
        }
      }

      for (const res of this.state.reservations) {
        if (res.orderId === order.id && (res.status === 'active' || res.status === 'committed')) {
          const variant = this.state.variants.find((v) => v.id === res.variantId);
          if (variant) {
            if (res.status === 'active') {
              variant.reservedStock = Math.max(0, variant.reservedStock - res.quantity);
            } else {
              variant.committedStock = Math.max(0, variant.committedStock - res.quantity);
            }
            variant.availableStock += res.quantity;
            variant.updatedAt = nowIso;

            this.state.inventoryLogs.unshift({
              id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
              variantId: variant.id,
              sku: variant.sku,
              delta: res.quantity,
              balanceAvailable: variant.availableStock,
              balanceReserved: variant.reservedStock,
              balanceCommitted: variant.committedStock,
              reason: `CANCEL_RESTORE:${order.orderNumber}:${reason}`,
              actorUid: admin.uid,
              createdAt: nowIso,
            });
          }
          res.status = 'released';
        }
      }

      this.reverseOrderLoyaltyOnCancelOrReturnInternal(order, admin.uid, nowIso, 'Cancelled');

      this.state.orderEvents.push({
        id: `evt-${crypto.randomUUID().slice(0, 8)}`,
        orderId: order.id,
        actorUid: admin.uid,
        action: 'ORDER_CANCELLED',
        note: reason,
        createdAt: nowIso,
      });

      return { order: deepClone(order), alreadyCancelled: false };
    });
  }

  public async adjustInventory(
    variantId: string,
    delta: number,
    reason: string,
    admin: ActorIdentity,
  ): Promise<ProductVariant> {
    if (!this.isAdmin(admin)) {
      throw new EngineError(403, 'FORBIDDEN', 'Unauthorized inventory adjustment.');
    }
    if (!Number.isInteger(delta) || delta === 0) {
      throw new EngineError(400, 'INVALID_DELTA', 'Stock delta must be a non-zero integer.');
    }

    return this.withLock(() => {
      const variant = this.state.variants.find((v) => v.id === variantId);
      if (!variant) throw new EngineError(404, 'VARIANT_NOT_FOUND', 'Variant not found.');
      const next = variant.availableStock + delta;
      if (next < 0) {
        throw new EngineError(409, 'NEGATIVE_STOCK', 'Stock cannot become negative.');
      }
      const nowIso = new Date().toISOString();
      variant.availableStock = next;
      variant.updatedAt = nowIso;

      this.state.inventoryLogs.unshift({
        id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
        variantId: variant.id,
        sku: variant.sku,
        delta,
        balanceAvailable: variant.availableStock,
        balanceReserved: variant.reservedStock,
        balanceCommitted: variant.committedStock,
        reason: reason || 'MANUAL_ADMIN_ADJUSTMENT',
        actorUid: admin.uid,
        createdAt: nowIso,
      });
      return deepClone(variant);
    });
  }

  public async setInventoryQuantity(
    variantId: string,
    nextAvailableStock: number,
    reason: string,
    admin: ActorIdentity,
  ): Promise<ProductVariant> {
    if (!this.isAdmin(admin)) {
      throw new EngineError(403, 'FORBIDDEN', 'Unauthorized inventory modification.');
    }
    const target = Math.floor(Number(nextAvailableStock));
    if (!Number.isFinite(target) || target < 0) {
      throw new EngineError(400, 'INVALID_STOCK', 'Stock quantity must be zero or positive integer.');
    }
    return this.withLock(() => {
      const variant = this.state.variants.find((v) => v.id === variantId);
      if (!variant) throw new EngineError(404, 'VARIANT_NOT_FOUND', 'Variant not found.');
      const delta = target - variant.availableStock;
      const nowIso = new Date().toISOString();
      variant.availableStock = target;
      variant.updatedAt = nowIso;
      if (delta !== 0) {
        this.state.inventoryLogs.unshift({
          id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
          variantId: variant.id,
          sku: variant.sku,
          delta,
          balanceAvailable: variant.availableStock,
          balanceReserved: variant.reservedStock,
          balanceCommitted: variant.committedStock,
          reason: reason || 'ADMIN_STOCK_SET',
          actorUid: admin.uid,
          createdAt: nowIso,
        });
      }
      return deepClone(variant);
    });
  }

  public async recordCustomerSession(
    actor: ActorIdentity,
    meta?: { displayName?: string; provider?: string; phone?: string },
  ): Promise<{ customer: RegisteredCustomer; isNew: boolean }> {
    if (!actor || !actor.uid) {
      throw new EngineError(401, 'UNAUTHORIZED', 'Customer identity is required.');
    }
    const cleanEmail = String(actor.email || '').trim().toLowerCase();
    return this.withLock(() => {
      const nowIso = new Date().toISOString();
      const existing = this.state.registeredCustomers.find(
        (c) => c.uid === actor.uid || (cleanEmail && c.email.toLowerCase() === cleanEmail),
      );
      if (existing) {
        existing.lastLoginAt = nowIso;
        existing.loginCount = (existing.loginCount || 1) + 1;
        if (meta?.displayName?.trim()) existing.displayName = meta.displayName.trim().slice(0, 120);
        if (meta?.provider?.trim()) existing.provider = meta.provider.trim().slice(0, 40);
        if (meta?.phone?.trim()) existing.phone = meta.phone.trim().slice(0, 24);
        return { customer: deepClone(existing), isNew: false };
      }

      const fallbackName = cleanEmail ? cleanEmail.split('@')[0] : 'Customer';
      const created: RegisteredCustomer = {
        uid: actor.uid,
        email: cleanEmail || `${actor.uid}@customer.local`,
        displayName: (meta?.displayName || fallbackName).trim().slice(0, 120),
        provider: meta?.provider?.trim().slice(0, 40) || 'firebase',
        phone: meta?.phone?.trim().slice(0, 24) || '',
        firstLoginAt: nowIso,
        lastLoginAt: nowIso,
        loginCount: 1,
        seenByAdmin: false,
      };
      this.state.registeredCustomers.unshift(created);
      return { customer: deepClone(created), isNew: true };
    });
  }

  public async registerCustomerWithPassword(input: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
  }): Promise<{
    user: {
      uid: string;
      email: string;
      displayName: string;
      phone: string;
      preferredLang: 'ar' | 'en';
      preferredTheme: 'light' | 'dark' | 'system';
    };
  }> {
    const cleanName = String(input.fullName || '').trim().slice(0, 120);
    const cleanEmail = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');
    const phone = normalizeEgyptPhone(String(input.phone || ''));

    if (cleanName.length < 2) {
      throw new EngineError(400, 'INVALID_NAME', 'Full name must be at least 2 characters.');
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      throw new EngineError(400, 'INVALID_EMAIL', 'Please enter a valid email address.');
    }
    if (password.length < 6 || password.length > 128) {
      throw new EngineError(
        400,
        'WEAK_PASSWORD',
        'Password must be between 6 and 128 characters.',
      );
    }
    if (!phone || !isValidEgyptPhone(phone)) {
      throw new EngineError(400, 'INVALID_PHONE', 'Please enter a valid Egyptian phone number.');
    }

    return this.withLock(() => {
      if (!Array.isArray(this.state.customerCredentials)) {
        this.state.customerCredentials = [];
      }
      const exists = this.state.customerCredentials.some(
        (c) => c.email.toLowerCase() === cleanEmail,
      );
      if (exists) {
        throw new EngineError(409, 'EMAIL_ALREADY_IN_USE', 'This email is already registered.');
      }

      const nowIso = new Date().toISOString();
      const uid = `cust-${crypto.randomUUID().slice(0, 12)}`;
      const cred: CustomerCredential = {
        uid,
        email: cleanEmail,
        fullName: cleanName,
        passwordHash: hashAdminPasscode(password),
        phone,
        preferredLang: 'ar',
        preferredTheme: 'light',
        addresses: [],
        wishlist: [],
        cart: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      this.state.customerCredentials.push(cred);

      const existingReg = this.state.registeredCustomers.find(
        (c) => c.email.toLowerCase() === cleanEmail,
      );
      if (existingReg) {
        existingReg.lastLoginAt = nowIso;
        existingReg.loginCount = (existingReg.loginCount || 1) + 1;
        existingReg.displayName = cleanName;
        existingReg.provider = 'password';
      } else {
        this.state.registeredCustomers.unshift({
          uid,
          email: cleanEmail,
          displayName: cleanName,
          provider: 'password',
          phone,
          firstLoginAt: nowIso,
          lastLoginAt: nowIso,
          loginCount: 1,
          seenByAdmin: false,
        });
      }

      return {
        user: {
          uid: cred.uid,
          email: cred.email,
          displayName: cred.fullName,
          phone: cred.phone,
          preferredLang: cred.preferredLang,
          preferredTheme: cred.preferredTheme,
        },
      };
    });
  }

  public async authenticateCustomerWithPassword(input: {
    email: string;
    password: string;
  }): Promise<{
    user: {
      uid: string;
      email: string;
      displayName: string;
      phone: string;
      preferredLang: 'ar' | 'en';
      preferredTheme: 'light' | 'dark' | 'system';
    };
    addresses: CustomerAddress[];
    wishlist: string[];
    cart: CartItem[];
  }> {
    const cleanEmail = String(input.email || '').trim().toLowerCase();
    const password = String(input.password || '');
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !password) {
      throw new EngineError(401, 'INVALID_CREDENTIAL', 'Incorrect email or password.');
    }

    return this.withLock(() => {
      const creds = Array.isArray(this.state.customerCredentials)
        ? this.state.customerCredentials
        : [];
      const cred = creds.find((c) => c.email.toLowerCase() === cleanEmail);
      if (!cred || !verifyAdminPasscodeHash(password, cred.passwordHash)) {
        throw new EngineError(401, 'INVALID_CREDENTIAL', 'Incorrect email or password.');
      }

      const nowIso = new Date().toISOString();
      const existingReg = this.state.registeredCustomers.find(
        (c) => c.uid === cred.uid || c.email.toLowerCase() === cleanEmail,
      );
      if (existingReg) {
        existingReg.lastLoginAt = nowIso;
        existingReg.loginCount = (existingReg.loginCount || 1) + 1;
      } else {
        this.state.registeredCustomers.unshift({
          uid: cred.uid,
          email: cred.email,
          displayName: cred.fullName,
          provider: 'password',
          phone: cred.phone || '',
          firstLoginAt: cred.createdAt,
          lastLoginAt: nowIso,
          loginCount: 1,
          seenByAdmin: false,
        });
      }

      return {
        user: {
          uid: cred.uid,
          email: cred.email,
          displayName: cred.fullName,
          phone: cred.phone || '',
          preferredLang: cred.preferredLang || 'ar',
          preferredTheme: cred.preferredTheme || 'light',
        },
        addresses: deepClone(cred.addresses || []),
        wishlist: deepClone(cred.wishlist || []),
        cart: deepClone(cred.cart || []),
      };
    });
  }

  public getCustomerAccountByUid(uid: string) {
    const cred = (this.state.customerCredentials || []).find((c) => c.uid === uid);
    if (!cred) return null;
    return {
      user: {
        uid: cred.uid,
        email: cred.email,
        displayName: cred.fullName,
        phone: cred.phone || '',
        preferredLang: cred.preferredLang || 'ar',
        preferredTheme: cred.preferredTheme || 'light',
      },
      addresses: deepClone(cred.addresses || []),
      wishlist: deepClone(cred.wishlist || []),
      cart: deepClone(cred.cart || []),
    };
  }

  public async updateCustomerProfileByUid(
    uid: string,
    patch: {
      fullName?: string;
      phone?: string;
      preferredLang?: 'ar' | 'en';
      preferredTheme?: 'light' | 'dark' | 'system';
    },
  ) {
    return this.withLock(() => {
      const cred = (this.state.customerCredentials || []).find((c) => c.uid === uid);
      if (!cred) {
        throw new EngineError(404, 'CUSTOMER_NOT_FOUND', 'Customer account not found.');
      }
      if (typeof patch.fullName === 'string' && patch.fullName.trim().length >= 2) {
        cred.fullName = patch.fullName.trim().slice(0, 120);
      }
      if (typeof patch.phone === 'string') {
        const trimmed = patch.phone.trim();
        if (trimmed === '') {
          cred.phone = '';
        } else {
          const norm = normalizeEgyptPhone(trimmed);
          if (!norm) {
            throw new EngineError(400, 'INVALID_EGYPT_PHONE', 'Invalid Egyptian mobile number.');
          }
          cred.phone = norm;
        }
      }
      if (patch.preferredLang === 'ar' || patch.preferredLang === 'en') {
        cred.preferredLang = patch.preferredLang;
      }
      if (
        patch.preferredTheme === 'light' ||
        patch.preferredTheme === 'dark' ||
        patch.preferredTheme === 'system'
      ) {
        cred.preferredTheme = patch.preferredTheme;
      }
      cred.updatedAt = new Date().toISOString();

      const reg = this.state.registeredCustomers.find((c) => c.uid === uid);
      if (reg) {
        reg.displayName = cred.fullName;
        reg.phone = cred.phone;
      }

      return {
        uid: cred.uid,
        email: cred.email,
        displayName: cred.fullName,
        phone: cred.phone,
        preferredLang: cred.preferredLang,
        preferredTheme: cred.preferredTheme,
      };
    });
  }

  public async saveCustomerAddressByUid(uid: string, addr: CustomerAddress): Promise<CustomerAddress> {
    return this.withLock(() => {
      const cred = (this.state.customerCredentials || []).find((c) => c.uid === uid);
      if (!cred) {
        throw new EngineError(404, 'CUSTOMER_NOT_FOUND', 'Customer account not found.');
      }
      const normPhone = normalizeEgyptPhone(addr.phone);
      if (!normPhone) {
        throw new EngineError(400, 'INVALID_EGYPT_PHONE', 'Invalid Egyptian mobile number.');
      }
      const saved: CustomerAddress = {
        ...addr,
        id: addr.id?.trim() || `addr-${crypto.randomUUID().slice(0, 8)}`,
        userId: uid,
        phone: normPhone,
        createdAt: addr.createdAt || new Date().toISOString(),
      };
      if (!Array.isArray(cred.addresses)) cred.addresses = [];
      const idx = cred.addresses.findIndex((a) => a.id === saved.id);
      if (idx >= 0) cred.addresses[idx] = saved;
      else cred.addresses.push(saved);
      cred.updatedAt = new Date().toISOString();
      return deepClone(saved);
    });
  }

  public async deleteCustomerAddressByUid(uid: string, addressId: string): Promise<void> {
    await this.withLock(() => {
      const cred = (this.state.customerCredentials || []).find((c) => c.uid === uid);
      if (!cred) return;
      cred.addresses = (cred.addresses || []).filter((a) => a.id !== addressId);
      cred.updatedAt = new Date().toISOString();
    });
  }

  public async saveCustomerWishlistByUid(uid: string, productIds: string[]): Promise<void> {
    await this.withLock(() => {
      const cred = (this.state.customerCredentials || []).find((c) => c.uid === uid);
      if (!cred) return;
      cred.wishlist = Array.isArray(productIds)
        ? Array.from(new Set(productIds.filter((id) => typeof id === 'string' && id))).slice(0, 100)
        : [];
      cred.updatedAt = new Date().toISOString();
    });
  }

  public async saveCustomerCartByUid(uid: string, items: CartItem[]): Promise<void> {
    await this.withLock(() => {
      const cred = (this.state.customerCredentials || []).find((c) => c.uid === uid);
      if (!cred) return;
      cred.cart = Array.isArray(items)
        ? items
            .filter(
              (i) =>
                i &&
                typeof i.productId === 'string' &&
                typeof i.variantId === 'string' &&
                Number.isFinite(Number(i.quantity)) &&
                Number(i.quantity) >= 1,
            )
            .slice(0, 50)
        : [];
      cred.updatedAt = new Date().toISOString();
    });
  }

  public async markCustomersSeen(admin: ActorIdentity, uid?: string): Promise<number> {
    if (!this.isAdmin(admin)) {
      throw new EngineError(403, 'FORBIDDEN', 'Admin privileges required.');
    }
    return this.withLock(() => {
      let updated = 0;
      for (const customer of this.state.registeredCustomers) {
        if (!customer.seenByAdmin && (!uid || customer.uid === uid)) {
          customer.seenByAdmin = true;
          updated += 1;
        }
      }
      return updated;
    });
  }

  public async submitReview(params: {
    productId: string;
    userId: string;
    authorName: string;
    rating: number;
    comment: string;
  }): Promise<Review> {
    return this.withLock(() => {
      const product = this.state.products.find((p) => p.id === params.productId);
      if (!product) throw new EngineError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
      if (!Number.isInteger(params.rating) || params.rating < 1 || params.rating > 5) {
        throw new EngineError(400, 'INVALID_RATING', 'Rating must be between 1 and 5.');
      }
      if (!params.comment || params.comment.trim().length < 3) {
        throw new EngineError(400, 'INVALID_COMMENT', 'Review comment is too short.');
      }
      const existingReview = this.state.reviews.find(
        (r) => r.userId === params.userId && r.productId === params.productId,
      );
      if (existingReview) {
        throw new EngineError(409, 'REVIEW_ALREADY_EXISTS', 'You have already submitted a review for this product.');
      }

      const hasVerifiedPurchase = this.state.orders.some(
        (o) =>
          o.userId === params.userId &&
          o.orderStatus === 'delivered' &&
          o.items.some((item) => item.productId === params.productId),
      );

      const review: Review = {
        id: `rev-${crypto.randomUUID().slice(0, 8)}`,
        productId: params.productId,
        userId: params.userId,
        authorName: params.authorName.trim().slice(0, 80),
        rating: params.rating,
        comment: params.comment.trim().slice(0, 1000),
        verifiedPurchase: hasVerifiedPurchase,
        approved: false,
        createdAt: new Date().toISOString(),
      };
      this.state.reviews.unshift(review);
      return deepClone(review);
    });
  }

  public async moderateReview(reviewId: string, approved: boolean, admin: ActorIdentity): Promise<Review> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    return this.withLock(() => {
      const rev = this.state.reviews.find((r) => r.id === reviewId);
      if (!rev) throw new EngineError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
      rev.approved = approved;
      const productReviews = this.state.reviews.filter(
        (r) => r.productId === rev.productId && r.approved,
      );
      const product = this.state.products.find((p) => p.id === rev.productId);
      if (product) {
        product.reviewCount = productReviews.length;
        product.ratingAvg =
          productReviews.length > 0
            ? Number(
                (
                  productReviews.reduce((acc, item) => acc + item.rating, 0) /
                  productReviews.length
                ).toFixed(1),
              )
            : 5.0;
      }
      return deepClone(rev);
    });
  }

  public async addOrderNote(orderId: string, note: string, admin: ActorIdentity): Promise<OrderEvent> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    return this.withLock(() => {
      const order = this.state.orders.find((o) => o.id === orderId);
      if (!order) throw new EngineError(404, 'ORDER_NOT_FOUND', 'Order not found.');
      const evt: OrderEvent = {
        id: `evt-${crypto.randomUUID().slice(0, 8)}`,
        orderId,
        actorUid: admin.uid,
        action: 'INTERNAL_NOTE',
        note: note.trim().slice(0, 500),
        createdAt: new Date().toISOString(),
      };
      this.state.orderEvents.push(evt);
      return deepClone(evt);
    });
  }

  public async subscribeNewsletter(email: string): Promise<{ ok: boolean }> {
    const clean = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      throw new EngineError(400, 'INVALID_EMAIL', 'Please enter a valid email address.');
    }
    return this.withLock(() => {
      if (!this.state.newsletterSubscribers.some((s) => s.email === clean)) {
        this.state.newsletterSubscribers.push({
          email: clean,
          createdAt: new Date().toISOString(),
        });
      }
      return { ok: true };
    });
  }

  // --- ADMIN CRUD & OVERVIEW ---

  public getAdminOverview(admin: ActorIdentity) {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin access denied.');
    const activeOrders = this.state.orders.filter((o) => o.orderStatus !== 'cancelled');
    const totalRevenuePiasters = activeOrders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + o.totalPiasters, 0);
    const inventoryValuePiasters = this.state.variants.reduce(
      (sum, v) => sum + Math.max(0, v.pricePiasters - v.discountPiasters) * v.availableStock,
      0,
    );
    const lowStockVariants = this.state.variants.filter(
      (v) => v.availableStock <= v.lowStockThreshold,
    );
    const uniqueCustomers = new Set([
      ...this.state.orders.map((o) => o.customerEmail.toLowerCase()),
      ...this.state.registeredCustomers.map((c) => c.email.toLowerCase()),
    ]);
    const sortedRegistered = [...this.state.registeredCustomers].sort((a, b) =>
      b.lastLoginAt.localeCompare(a.lastLoginAt),
    );
    const unseenNewCustomers = sortedRegistered.filter((c) => !c.seenByAdmin).length;

    return deepClone({
      metrics: {
        totalRevenuePiasters,
        totalOrders: this.state.orders.length,
        pendingOrders: this.state.orders.filter((o) =>
          ['pending', 'awaiting_payment', 'confirmed', 'processing', 'preparing'].includes(
            o.orderStatus,
          ),
        ).length,
        deliveredOrders: this.state.orders.filter((o) => o.orderStatus === 'delivered').length,
        cancelledOrders: this.state.orders.filter((o) => o.orderStatus === 'cancelled').length,
        totalCustomers: uniqueCustomers.size,
        totalRegisteredAccounts: sortedRegistered.length,
        unseenNewCustomers,
        totalProducts: this.state.products.length,
        inventoryValuePiasters,
      },
      registeredCustomers: sortedRegistered,
      lowStockVariants,
      orders: this.state.orders,
      orderEvents: this.state.orderEvents,
      inventoryLogs: this.state.inventoryLogs.slice(0, 150),
      paymentTransactions: this.state.paymentTransactions,
      coupons: this.state.coupons,
      reviews: this.state.reviews,
      admins: this.state.admins,
      loyaltyAccounts: [...this.state.loyaltyAccounts].sort(
        (a, b) => b.pointsBalance - a.pointsBalance,
      ),
      loyaltyTransactions: this.state.loyaltyTransactions.slice(0, 150),
      products: this.state.products,
      variants: this.state.variants,
      categories: this.state.categories,
      shippingZones: this.state.shippingZones,
      settings: this.state.settings,
      homepageSections: this.state.homepageSections,
    });
  }

  public async upsertProduct(product: Product, admin: ActorIdentity): Promise<Product> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    return this.withLock(() => {
      const nowIso = new Date().toISOString();
      const idx = this.state.products.findIndex((p) => p.id === product.id);
      const cleanImages = Array.isArray(product.images)
        ? product.images.map((s) => String(s || '').trim()).filter(Boolean)
        : idx >= 0
          ? this.state.products[idx].images
          : [];
      const rawVideos = Array.isArray(product.videos)
        ? product.videos.map((s) => String(s || '').trim()).filter(Boolean)
        : [];
      const fallbackVideo = typeof product.videoUrl === 'string' ? product.videoUrl.trim() : '';
      if (fallbackVideo && !rawVideos.includes(fallbackVideo)) {
        rawVideos.unshift(fallbackVideo);
      }
      const saved: Product = {
        ...product,
        id: product.id || `prod-${crypto.randomUUID().slice(0, 8)}`,
        images: cleanImages,
        videos: rawVideos,
        videoUrl: rawVideos[0] || '',
        updatedAt: nowIso,
        createdAt: idx >= 0 ? this.state.products[idx].createdAt : nowIso,
      };
      if (idx >= 0) this.state.products[idx] = saved;
      else this.state.products.unshift(saved);
      return deepClone(saved);
    });
  }

  public async importProductsBulk(
    items: Array<{
      id?: string;
      slug?: string;
      nameAr?: string;
      nameEn?: string;
      descriptionAr?: string;
      descriptionEn?: string;
      brand?: string;
      category?: string;
      categoryId?: string;
      gender?: 'men' | 'women' | 'unisex';
      tag?: string;
      fragranceFamily?: string;
      imageUrl?: string;
      images?: string[];
      videoUrl?: string;
      videos?: string[];
      sku?: string;
      sizeLabel?: string;
      sizeMl?: number;
      priceEgp?: number;
      pricePiasters?: number;
      discountEgp?: number;
      discountPiasters?: number;
      stock?: number;
      availableStock?: number;
      featured?: boolean;
      newArrival?: boolean;
      bestSeller?: boolean;
      active?: boolean;
      topNotesAr?: string[];
      topNotesEn?: string[];
      middleNotesAr?: string[];
      middleNotesEn?: string[];
      baseNotesAr?: string[];
      baseNotesEn?: string[];
      fragranceProfile?: FragranceProfileData;
    }>,
    admin: ActorIdentity,
  ): Promise<{
    importedProducts: number;
    importedVariants: number;
    createdCategories: number;
    errors: { row: number; message: string }[];
  }> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    if (!Array.isArray(items) || items.length === 0) {
      throw new EngineError(400, 'EMPTY_IMPORT', 'Provide at least one product item to import.');
    }
    if (items.length > 500) {
      throw new EngineError(400, 'IMPORT_TOO_LARGE', 'Maximum 500 products per import batch.');
    }

    return this.withLock(() => {
      const nowIso = new Date().toISOString();
      let importedProducts = 0;
      let importedVariants = 0;
      let createdCategories = 0;
      const errors: { row: number; message: string }[] = [];

      items.forEach((raw, idx) => {
        const rowNum = idx + 1;
        const nameAr = String(raw.nameAr || raw.nameEn || '').trim();
        const nameEn = String(raw.nameEn || raw.nameAr || '').trim();
        if (!nameAr && !nameEn) {
          errors.push({ row: rowNum, message: 'Missing product name.' });
          return;
        }

        const pricePiasters =
          raw.pricePiasters !== undefined
            ? Math.round(Number(raw.pricePiasters))
            : raw.priceEgp !== undefined
              ? Math.round(Number(raw.priceEgp) * 100)
              : NaN;
        if (!Number.isFinite(pricePiasters) || pricePiasters < 0) {
          errors.push({ row: rowNum, message: `Invalid price for "${nameEn || nameAr}".` });
          return;
        }

        const discountPiasters =
          raw.discountPiasters !== undefined
            ? Math.max(0, Math.round(Number(raw.discountPiasters)))
            : raw.discountEgp !== undefined
              ? Math.max(0, Math.round(Number(raw.discountEgp) * 100))
              : 0;
        if (!Number.isFinite(discountPiasters) || discountPiasters < 0) {
          errors.push({ row: rowNum, message: `Invalid discount for "${nameEn || nameAr}".` });
          return;
        }

        const stockRaw = raw.availableStock ?? raw.stock ?? 0;
        const availableStock = Math.floor(Number(stockRaw));
        if (!Number.isFinite(availableStock) || availableStock < 0) {
          errors.push({ row: rowNum, message: `Invalid stock quantity for "${nameEn || nameAr}".` });
          return;
        }

        // Resolve or auto-create category if provided
        let resolvedCategoryId = '';
        const catInput = String(raw.categoryId || raw.category || '').trim();
        if (catInput) {
          const catLower = catInput.toLowerCase();
          const existingCat = this.state.categories.find(
            (c) =>
              c.id.toLowerCase() === catLower ||
              c.slug.toLowerCase() === catLower ||
              c.nameAr.trim().toLowerCase() === catLower ||
              c.nameEn.trim().toLowerCase() === catLower,
          );
          if (existingCat) {
            resolvedCategoryId = existingCat.id;
          } else {
            const catSlug =
              catLower
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '') || `cat-${crypto.randomUUID().slice(0, 6)}`;
            const newCat: Category = {
              id: `cat-${crypto.randomUUID().slice(0, 8)}`,
              slug: catSlug,
              nameAr: catInput,
              nameEn: catInput,
              sortOrder: this.state.categories.length + 1,
              active: true,
            };
            this.state.categories.push(newCat);
            resolvedCategoryId = newCat.id;
            createdCategories++;
          }
        }

        const imgs = Array.isArray(raw.images)
          ? raw.images.map((s) => String(s || '').trim()).filter(Boolean)
          : [];
        if (raw.imageUrl && String(raw.imageUrl).trim() && !imgs.includes(String(raw.imageUrl).trim())) {
          imgs.unshift(String(raw.imageUrl).trim());
        }

        const baseSlug =
          (raw.slug || nameEn || nameAr)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || `prod-${crypto.randomUUID().slice(0, 8)}`;

        const sku = String(
          raw.sku || `SKU-${crypto.randomUUID().slice(0, 6)}`,
        )
          .trim()
          .toUpperCase();

        // Match existing product by explicit id, slug, or matching SKU variant
        const existingBySkuVar = this.state.variants.find(
          (v) => v.sku.toUpperCase() === sku,
        );
        const existingProductIdx = this.state.products.findIndex(
          (p) =>
            (raw.id && p.id === raw.id) ||
            p.slug === baseSlug ||
            (existingBySkuVar && p.id === existingBySkuVar.productId),
        );

        const existingProduct =
          existingProductIdx >= 0 ? this.state.products[existingProductIdx] : undefined;
        const productId = existingProduct?.id || raw.id || `prod-${crypto.randomUUID().slice(0, 8)}`;

        // Ensure unique slug for new products
        let finalSlug = baseSlug;
        if (!existingProduct && this.state.products.some((p) => p.slug === finalSlug)) {
          finalSlug = `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`;
        }

        const productObj: Product = {
          id: productId,
          slug: existingProduct?.slug || finalSlug,
          nameAr,
          nameEn,
          descriptionAr: String(raw.descriptionAr || existingProduct?.descriptionAr || nameAr).trim(),
          descriptionEn: String(raw.descriptionEn || existingProduct?.descriptionEn || nameEn).trim(),
          brand: String(raw.brand ?? existingProduct?.brand ?? '').trim(),
          categoryId: resolvedCategoryId || existingProduct?.categoryId || '',
          gender: raw.gender || existingProduct?.gender || 'unisex',
          fragranceFamily: String(
            raw.tag || raw.fragranceFamily || existingProduct?.fragranceFamily || '',
          ).trim(),
          images: imgs.length > 0 ? imgs : existingProduct?.images || [],
          videos: Array.isArray(raw.videos)
            ? raw.videos.map((v) => String(v || '').trim()).filter(Boolean)
            : raw.videoUrl
              ? [String(raw.videoUrl).trim()]
              : existingProduct?.videos || (existingProduct?.videoUrl ? [existingProduct.videoUrl] : []),
          videoUrl:
            String(raw.videoUrl || (Array.isArray(raw.videos) ? raw.videos[0] : '') || existingProduct?.videoUrl || '').trim(),
          topNotesAr:
            Array.isArray(raw.topNotesAr) && raw.topNotesAr.length > 0
              ? raw.topNotesAr
              : existingProduct?.topNotesAr || [],
          topNotesEn:
            Array.isArray(raw.topNotesEn) && raw.topNotesEn.length > 0
              ? raw.topNotesEn
              : existingProduct?.topNotesEn || [],
          middleNotesAr:
            Array.isArray(raw.middleNotesAr) && raw.middleNotesAr.length > 0
              ? raw.middleNotesAr
              : existingProduct?.middleNotesAr || [],
          middleNotesEn:
            Array.isArray(raw.middleNotesEn) && raw.middleNotesEn.length > 0
              ? raw.middleNotesEn
              : existingProduct?.middleNotesEn || [],
          baseNotesAr:
            Array.isArray(raw.baseNotesAr) && raw.baseNotesAr.length > 0
              ? raw.baseNotesAr
              : existingProduct?.baseNotesAr || [],
          baseNotesEn:
            Array.isArray(raw.baseNotesEn) && raw.baseNotesEn.length > 0
              ? raw.baseNotesEn
              : existingProduct?.baseNotesEn || [],
          fragranceProfile: raw.fragranceProfile || existingProduct?.fragranceProfile,
          ratingAvg: existingProduct?.ratingAvg ?? 5,
          reviewCount: existingProduct?.reviewCount ?? 0,
          featured: raw.featured ?? existingProduct?.featured ?? false,
          newArrival: raw.newArrival ?? existingProduct?.newArrival ?? true,
          bestSeller: raw.bestSeller ?? existingProduct?.bestSeller ?? false,
          active: raw.active ?? existingProduct?.active ?? true,
          createdAt: existingProduct?.createdAt || nowIso,
          updatedAt: nowIso,
        };

        if (existingProductIdx >= 0) {
          this.state.products[existingProductIdx] = productObj;
        } else {
          this.state.products.unshift(productObj);
        }
        importedProducts++;

        const sizeMl = Math.max(1, Math.floor(Number(raw.sizeMl || 1)));
        const label = String(raw.sizeLabel || (sizeMl > 1 ? `${sizeMl}` : 'Standard')).trim();
        const existingVariantIdx = this.state.variants.findIndex(
          (v) => v.productId === productId && v.sku.toUpperCase() === sku,
        );
        const prevStock =
          existingVariantIdx >= 0 ? this.state.variants[existingVariantIdx].availableStock : 0;

        const variantObj: ProductVariant = {
          id:
            existingVariantIdx >= 0
              ? this.state.variants[existingVariantIdx].id
              : `var-${crypto.randomUUID().slice(0, 8)}`,
          productId,
          sku,
          sizeMl,
          label,
          pricePiasters,
          discountPiasters,
          availableStock,
          reservedStock:
            existingVariantIdx >= 0
              ? this.state.variants[existingVariantIdx].reservedStock
              : 0,
          committedStock:
            existingVariantIdx >= 0
              ? this.state.variants[existingVariantIdx].committedStock
              : 0,
          lowStockThreshold:
            existingVariantIdx >= 0
              ? this.state.variants[existingVariantIdx].lowStockThreshold
              : 4,
          active: raw.active ?? true,
          updatedAt: nowIso,
        };

        if (existingVariantIdx >= 0) {
          this.state.variants[existingVariantIdx] = variantObj;
        } else {
          this.state.variants.push(variantObj);
        }
        importedVariants++;

        const delta = availableStock - prevStock;
        if (delta !== 0) {
          this.state.inventoryLogs.unshift({
            id: `ilog-${crypto.randomUUID().slice(0, 8)}`,
            variantId: variantObj.id,
            sku: variantObj.sku,
            delta,
            balanceAvailable: variantObj.availableStock,
            balanceReserved: variantObj.reservedStock,
            balanceCommitted: variantObj.committedStock,
            reason: 'BULK_IMPORT',
            actorUid: admin.uid,
            createdAt: nowIso,
          });
        }
      });

      return {
        importedProducts,
        importedVariants,
        createdCategories,
        errors,
      };
    });
  }

  public async deleteProduct(productId: string, admin: ActorIdentity): Promise<void> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    await this.withLock(() => {
      this.state.products = this.state.products.filter((p) => p.id !== productId);
      this.state.variants = this.state.variants.filter((v) => v.productId !== productId);
    });
  }

  public async upsertVariant(variant: ProductVariant, admin: ActorIdentity): Promise<ProductVariant> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    if (variant.pricePiasters < 0 || variant.discountPiasters < 0 || variant.availableStock < 0) {
      throw new EngineError(400, 'INVALID_VARIANT', 'Negative prices or stock are prohibited.');
    }
    return this.withLock(() => {
      const nowIso = new Date().toISOString();
      const idx = this.state.variants.findIndex((v) => v.id === variant.id);
      const saved: ProductVariant = {
        ...variant,
        id: variant.id || `var-${crypto.randomUUID().slice(0, 8)}`,
        updatedAt: nowIso,
      };
      if (idx >= 0) this.state.variants[idx] = saved;
      else this.state.variants.push(saved);
      return deepClone(saved);
    });
  }

  public async deleteVariant(variantId: string, admin: ActorIdentity): Promise<void> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    await this.withLock(() => {
      this.state.variants = this.state.variants.filter((v) => v.id !== variantId);
    });
  }

  public async upsertCategory(category: Category, admin: ActorIdentity): Promise<Category> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    return this.withLock(() => {
      const idx = this.state.categories.findIndex((c) => c.id === category.id);
      const saved: Category = {
        ...category,
        id: category.id || `cat-${crypto.randomUUID().slice(0, 8)}`,
      };
      if (idx >= 0) this.state.categories[idx] = saved;
      else this.state.categories.push(saved);
      return deepClone(saved);
    });
  }

  public async deleteCategory(categoryId: string, admin: ActorIdentity): Promise<void> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    await this.withLock(() => {
      this.state.categories = this.state.categories.filter((c) => c.id !== categoryId);
    });
  }

  public async upsertCoupon(coupon: Coupon, admin: ActorIdentity): Promise<Coupon> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    return this.withLock(() => {
      const idx = this.state.coupons.findIndex((c) => c.id === coupon.id);
      const saved: Coupon = {
        ...coupon,
        id: coupon.id || `coup-${crypto.randomUUID().slice(0, 8)}`,
        code: coupon.code.trim().toUpperCase(),
      };
      if (idx >= 0) this.state.coupons[idx] = saved;
      else this.state.coupons.unshift(saved);
      return deepClone(saved);
    });
  }

  public async deleteCoupon(couponId: string, admin: ActorIdentity): Promise<void> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    await this.withLock(() => {
      this.state.coupons = this.state.coupons.filter((c) => c.id !== couponId);
    });
  }

  public async updateShippingZone(zone: ShippingZone, admin: ActorIdentity): Promise<ShippingZone> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    if (!String(zone.governorateAr || '').trim() && !String(zone.governorateEn || '').trim()) {
      throw new EngineError(400, 'INVALID_GOVERNORATE', 'Governorate name is required.');
    }
    return this.withLock(() => {
      const govAr = String(zone.governorateAr || zone.governorateEn).trim();
      const govEn = String(zone.governorateEn || zone.governorateAr).trim();
      const suppliedCities = Array.isArray(zone.cities)
        ? zone.cities
            .filter((c) => c && (c.nameAr?.trim() || c.nameEn?.trim()))
            .map((c) => ({
              nameAr: String(c.nameAr || c.nameEn).trim(),
              nameEn: String(c.nameEn || c.nameAr).trim(),
              areas: Array.isArray(c.areas) ? c.areas : [],
              feeOverridePiasters:
                typeof c.feeOverridePiasters === 'number' &&
                Number.isFinite(c.feeOverridePiasters) &&
                c.feeOverridePiasters >= 0
                  ? Math.round(c.feeOverridePiasters)
                  : undefined,
              active: c.active !== false,
            }))
        : [];
      const autoCenters = suppliedCities;

      const cleanId =
        zone.id?.trim() ||
        `zone-${govEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || crypto.randomUUID().slice(0, 6)}`;

      const saved: ShippingZone = {
        ...zone,
        id: cleanId,
        governorateAr: govAr,
        governorateEn: govEn,
        cities: autoCenters,
        feePiasters: Math.max(0, Math.round(Number(zone.feePiasters || 0))),
        freeThresholdPiasters: Math.max(0, Math.round(Number(zone.freeThresholdPiasters || 0))),
        estimatedDaysAr: String(zone.estimatedDaysAr || '٢–٤ أيام عمل'),
        estimatedDaysEn: String(zone.estimatedDaysEn || '2–4 Business Days'),
        codAvailable: zone.codAvailable !== false,
        active: zone.active !== false,
      };

      const idx = this.state.shippingZones.findIndex((z) => z.id === saved.id);
      if (idx >= 0) this.state.shippingZones[idx] = saved;
      else this.state.shippingZones.push(saved);
      return deepClone(saved);
    });
  }

  public async deleteShippingZone(zoneId: string, admin: ActorIdentity): Promise<void> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    await this.withLock(() => {
      this.state.shippingZones = this.state.shippingZones.filter((z) => z.id !== zoneId);
    });
  }

  public async updateSettings(settings: Partial<StoreSettings>, admin: ActorIdentity): Promise<StoreSettings> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    const rejectUnsafeUrl = (val: unknown) => {
      if (typeof val !== 'string') return;
      const lower = val.trim().toLowerCase();
      if (/^(javascript|data|vbscript):/i.test(lower)) {
        throw new EngineError(400, 'INVALID_URL', 'Unsafe URL protocol rejected.');
      }
    };
    rejectUnsafeUrl(settings.instagramHandle);
    rejectUnsafeUrl(settings.tiktokUrl);
    rejectUnsafeUrl(settings.facebookUrl);
    rejectUnsafeUrl(settings.whatsappNumber);

    return this.withLock(() => {
      this.state.settings = {
        ...this.state.settings,
        ...settings,
        id: 'default',
        updatedAt: new Date().toISOString(),
      };
      return deepClone(this.state.settings);
    });
  }

  public async upsertHomepageSection(
    section: HomepageSection,
    admin: ActorIdentity,
  ): Promise<HomepageSection> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    return this.withLock(() => {
      const saved: HomepageSection = {
        ...section,
        id: section.id?.trim() || `sec-${crypto.randomUUID().slice(0, 8)}`,
      };
      const idx = this.state.homepageSections.findIndex((s) => s.id === saved.id);
      if (idx >= 0) this.state.homepageSections[idx] = saved;
      else this.state.homepageSections.push(saved);
      return deepClone(saved);
    });
  }

  public async deleteHomepageSection(sectionId: string, admin: ActorIdentity): Promise<void> {
    if (!this.isAdmin(admin)) throw new EngineError(403, 'FORBIDDEN', 'Admin required.');
    if (sectionId === 'hero') {
      throw new EngineError(400, 'CANNOT_DELETE_HERO', 'Main hero section cannot be deleted.');
    }
    await this.withLock(() => {
      this.state.homepageSections = this.state.homepageSections.filter((s) => s.id !== sectionId);
    });
  }

  public async upsertAdminUser(user: AdminUser, admin: ActorIdentity): Promise<AdminUser> {
    if (this.getAdminRole(admin) !== 'super_admin') {
      throw new EngineError(403, 'FORBIDDEN', 'Super Admin privileges required.');
    }
    return this.withLock(() => {
      const cleanEmail = user.email.trim().toLowerCase();
      const idx = this.state.admins.findIndex(
        (a) => a.uid === user.uid || a.email.toLowerCase() === cleanEmail,
      );
      const saved: AdminUser = {
        ...user,
        email: cleanEmail,
        uid: user.uid || `adm-${crypto.randomUUID().slice(0, 8)}`,
        createdAt: idx >= 0 ? this.state.admins[idx].createdAt : new Date().toISOString(),
      };
      if (idx >= 0) this.state.admins[idx] = saved;
      else this.state.admins.push(saved);
      return deepClone(saved);
    });
  }
}
