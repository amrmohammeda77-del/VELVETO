export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark' | 'system';

export type OrderStatus =
  | 'pending'
  | 'awaiting_payment'
  | 'payment_confirmed'
  | 'confirmed'
  | 'processing'
  | 'preparing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type PaymentStatus =
  | 'unpaid'
  | 'pending'
  | 'paid'
  | 'failed'
  | 'refunded'
  | 'partially_refunded';

export type PaymentMethod = 'cod' | 'paymob_card' | 'paymob_wallet';

export type AdminRole =
  | 'super_admin'
  | 'catalog_manager'
  | 'order_manager'
  | 'inventory_manager';

export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone?: string;
  photoUrl?: string;
  preferredLang?: Language;
  preferredTheme?: ThemeMode;
  role: 'customer';
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAddress {
  id: string;
  userId: string;
  label: string;
  fullName: string;
  phone: string;
  governorate: string;
  city: string;
  area: string;
  street: string;
  buildingNumber: string;
  floor?: string;
  apartment?: string;
  instructions?: string;
  isDefault: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  imageUrl?: string;
  sortOrder: number;
  active: boolean;
}

export interface Brand {
  id: string;
  nameAr: string;
  nameEn: string;
  origin?: string;
  active: boolean;
}

export type SillageLevel = 'soft' | 'moderate' | 'strong' | 'enormous';

export interface FragranceAccord {
  nameAr: string;
  nameEn: string;
  strength: number;
  color: string;
}

export interface FragranceSeasons {
  winter: number;
  spring: number;
  summer: number;
  autumn: number;
}

export interface FragranceProfileData {
  accords: FragranceAccord[];
  longevityHours: number;
  sillage: SillageLevel;
  dayPercent: number;
  seasons: FragranceSeasons;
}

export interface Product {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  brand: string;
  categoryId: string;
  gender: 'men' | 'women' | 'unisex';
  fragranceFamily: string;
  images: string[];
  videoUrl?: string;
  videos?: string[];
  topNotesAr: string[];
  topNotesEn: string[];
  middleNotesAr: string[];
  middleNotesEn: string[];
  baseNotesAr: string[];
  baseNotesEn: string[];
  fragranceProfile?: FragranceProfileData;
  ratingAvg: number;
  reviewCount: number;
  featured: boolean;
  newArrival: boolean;
  bestSeller: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  sizeMl: number;
  label: string;
  pricePiasters: number;
  discountPiasters: number;
  availableStock: number;
  reservedStock: number;
  committedStock: number;
  lowStockThreshold: number;
  active: boolean;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  variantId: string;
  sku: string;
  productNameAr: string;
  productNameEn: string;
  sizeLabel: string;
  imageUrl: string;
  quantity: number;
  unitPricePiasters: number;
  unitDiscountPiasters: number;
  lineTotalPiasters: number;
}

export interface OrderEvent {
  id: string;
  orderId: string;
  actorUid: string;
  action: string;
  note: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  fulfillmentMethod?: 'pickup' | 'delivery';
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  governorate: string;
  city: string;
  area: string;
  street: string;
  buildingNumber: string;
  floor?: string;
  apartment?: string;
  instructions?: string;
  items: OrderItem[];
  subtotalPiasters: number;
  discountPiasters: number;
  shippingPiasters: number;
  totalPiasters: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  trackingNote?: string;
  codCollectedBy?: string;
  codCollectedAt?: string;
  paymobOrderId?: string;
  paymobTxId?: string;
  idempotencyKey?: string;
  loyaltyPointsRedeemed?: number;
  loyaltyDiscountPiasters?: number;
  loyaltyPointsEarned?: number;
  loyaltyPointsAwarded?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed_piasters';
  value: number;
  minOrderPiasters: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  authorName: string;
  rating: number;
  comment: string;
  imageUrl?: string;
  verifiedPurchase: boolean;
  approved: boolean;
  createdAt: string;
}

export interface ShippingCity {
  nameAr: string;
  nameEn: string;
  areas: string[];
  feeOverridePiasters?: number;
  active?: boolean;
}

export interface ShippingZone {
  id: string;
  governorateAr: string;
  governorateEn: string;
  cities: ShippingCity[];
  feePiasters: number;
  freeThresholdPiasters: number;
  estimatedDaysAr: string;
  estimatedDaysEn: string;
  codAvailable: boolean;
  active: boolean;
}

export interface StoreSettings {
  id: string;
  storeNameAr: string;
  storeNameEn: string;
  taglineAr: string;
  taglineEn: string;
  descriptionAr: string;
  descriptionEn: string;
  whatsappNumber: string;
  supportPhone: string;
  supportEmail: string;
  storeAddressAr: string;
  storeAddressEn: string;
  accentGold: string;
  instagramHandle: string;
  tiktokUrl?: string;
  facebookUrl?: string;
  loyaltyEnabled?: boolean;
  loyaltyPointsPer100Egp?: number;
  loyaltyPointValuePiasters?: number;
  loyaltyMinRedeemPoints?: number;
  loyaltyMaxRedeemPercent?: number;
  welcomeOfferEnabled?: boolean;
  welcomeCouponCode?: string;
  welcomeCouponPercent?: number;
  welcomeMinOrderPiasters?: number;
  updatedAt: string;
}

export type LoyaltyTxType = 'earn' | 'redeem' | 'adjust' | 'refund' | 'reverse';

export interface LoyaltyTransaction {
  id: string;
  userId: string;
  userEmail: string;
  orderId?: string;
  orderNumber?: string;
  type: LoyaltyTxType;
  points: number;
  balanceAfter: number;
  noteAr: string;
  noteEn: string;
  actorUid: string;
  createdAt: string;
}

export interface LoyaltyAccount {
  userId: string;
  email: string;
  pointsBalance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  updatedAt: string;
}

export interface RegisteredCustomer {
  uid: string;
  email: string;
  displayName: string;
  provider?: string;
  phone?: string;
  firstLoginAt: string;
  lastLoginAt: string;
  loginCount: number;
  seenByAdmin: boolean;
}

export interface HomepageSection {
  id: string;
  type: 'announcement' | 'hero' | 'promo_banner' | 'story';
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  ctaTextAr?: string;
  ctaTextEn?: string;
  imageUrl?: string;
  videoUrl?: string;
  active: boolean;
  sortOrder: number;
}

export interface InventoryLog {
  id: string;
  variantId: string;
  sku: string;
  delta: number;
  balanceAvailable: number;
  balanceReserved: number;
  balanceCommitted: number;
  reason: string;
  actorUid: string;
  createdAt: string;
}

export interface InventoryReservation {
  id: string;
  orderId: string;
  variantId: string;
  quantity: number;
  status: 'active' | 'committed' | 'released' | 'expired';
  expiresAt: string;
  createdAt: string;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  provider: 'paymob' | 'cod';
  providerTxId?: string;
  method: PaymentMethod;
  amountPiasters: number;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  rawSummary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  read: boolean;
  createdAt: string;
}

export interface CheckoutCalculation {
  items: OrderItem[];
  subtotalPiasters: number;
  discountPiasters: number;
  couponDiscountPiasters: number;
  shippingPiasters: number;
  freeShippingApplied: boolean;
  totalPiasters: number;
  appliedCouponCode?: string;
  couponError?: string;
  welcomeCouponApplied?: boolean;
  loyaltyPointsRequested?: number;
  loyaltyPointsUsed?: number;
  loyaltyDiscountPiasters?: number;
  loyaltyPointsToEarn?: number;
  loyaltyError?: string;
  shippingZone?: ShippingZone;
  selectedCity?: ShippingCity;
}
