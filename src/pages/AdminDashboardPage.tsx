import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  BarChart3,
  BellRing,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Film,
  Gift,
  ImagePlus,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  MapPin,
  MessageSquare,
  Minus,
  Package,
  Pencil,
  Plus,
  Printer,
  Save,
  Settings,
  Share2,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  Upload,
  Users,
  Video,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SocialPlatformIcon } from '../components/SocialIcons';
import { useStore } from '../context/StoreContext';
import {
  CSV_TEMPLATE_CONTENT,
  JSON_TEMPLATE_CONTENT,
  parseBulkProductsText,
} from '../lib/bulkImport';
import {
  egpToPiasters,
  formatEGP,
  ORDER_STATUS_LABELS,
  piastersToEgpNumber,
  VALID_ORDER_TRANSITIONS,
} from '../lib/egypt';
import {
  EGYPT_GOVERNORATES,
  getDefaultCentersForZone,
} from '../lib/egyptGovernorates';
import {
  ACCORD_PRESETS,
  FRAGRANCE_PRESETS,
  resolveFragranceProfile,
  SILLAGE_OPTIONS,
} from '../lib/fragranceProfile';
import {
  buildFacebookHref,
  buildInstagramHref,
  buildTiktokHref,
  buildWhatsappHref,
} from '../lib/social';
import { FIREBASE_PROJECT_ID } from '../lib/firebase';
import type {
  AdminUser,
  Category,
  Coupon,
  FragranceProfileData,
  HomepageSection,
  InventoryLog,
  LoyaltyAccount,
  LoyaltyTransaction,
  Order,
  OrderEvent,
  OrderStatus,
  PaymentTransaction,
  Product,
  ProductVariant,
  RegisteredCustomer,
  Review,
  ShippingCity,
  ShippingZone,
  SillageLevel,
  StoreSettings,
} from '../types/commerce';

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'inventory'
  | 'customers'
  | 'marketing'
  | 'shipping'
  | 'social'
  | 'reviews'
  | 'settings';

interface OverviewPayload {
  metrics: {
    totalRevenuePiasters: number;
    totalOrders: number;
    pendingOrders: number;
    deliveredOrders: number;
    cancelledOrders: number;
    totalCustomers: number;
    totalRegisteredAccounts: number;
    unseenNewCustomers: number;
    totalProducts: number;
    inventoryValuePiasters: number;
  };
  registeredCustomers: RegisteredCustomer[];
  lowStockVariants: ProductVariant[];
  orders: Order[];
  orderEvents: OrderEvent[];
  inventoryLogs: InventoryLog[];
  paymentTransactions: PaymentTransaction[];
  coupons: Coupon[];
  reviews: Review[];
  admins: AdminUser[];
  products: Product[];
  variants: ProductVariant[];
  categories: Category[];
  shippingZones: ShippingZone[];
  settings: StoreSettings;
  homepageSections: HomepageSection[];
  loyaltyAccounts: LoyaltyAccount[];
  loyaltyTransactions: LoyaltyTransaction[];
  paymobStatus: {
    configured: boolean;
    cardConfigured: boolean;
    walletConfigured: boolean;
    env: string;
  };
}

export function AdminDashboardPage() {
  const {
    lang,
    isAdmin,
    adminToken,
    initialAdminOverview,
    clearInitialAdminOverview,
    adminSessionNotice,
    setAdminSessionNotice,
    loginAdminWithPassword,
    logoutAdmin,
    setAdminSessionToken,
    refreshStorefront,
    navigate,
    notify,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(false);

  // Two-Field Admin Gate (Username + Password)
  const [adminUsernameInput, setAdminUsernameInput] = useState('');
  const [adminPasswordInput, setAdminPasswordInput] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockError, setUnlockError] = useState('');
  const [overviewError, setOverviewError] = useState('');

  // Change Password Form (Settings)
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  // Orders filter
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [noteOrderId, setNoteOrderId] = useState('');
  const [internalNote, setInternalNote] = useState('');

  // Full Product Form (Create or Edit)
  type SizeVariantDraft = {
    id?: string;
    sizeMl: number;
    label: string;
    priceEgp: number;
    discountEgp: number;
    stock: number;
    sku: string;
    reservedStock: number;
    committedStock: number;
    lowStockThreshold: number;
    active: boolean;
  };
  const makeDefaultSizeRows = (): SizeVariantDraft[] => [
    {
      sizeMl: 50,
      label: '50ml',
      priceEgp: 1450,
      discountEgp: 0,
      stock: 15,
      sku: '',
      reservedStock: 0,
      committedStock: 0,
      lowStockThreshold: 4,
      active: true,
    },
    {
      sizeMl: 100,
      label: '100ml',
      priceEgp: 2250,
      discountEgp: 0,
      stock: 12,
      sku: '',
      reservedStock: 0,
      committedStock: 0,
      lowStockThreshold: 4,
      active: true,
    },
    {
      sizeMl: 125,
      label: '125ml',
      priceEgp: 2750,
      discountEgp: 0,
      stock: 10,
      sku: '',
      reservedStock: 0,
      committedStock: 0,
      lowStockThreshold: 3,
      active: true,
    },
  ];
  const [showProductForm, setShowProductForm] = useState(false);
  const [showFragranceEditor, setShowFragranceEditor] = useState(true);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pNameAr, setPNameAr] = useState('');
  const [pNameEn, setPNameEn] = useState('');
  const [pSlug, setPSlug] = useState('');
  const [pSizeRows, setPSizeRows] = useState<SizeVariantDraft[]>(makeDefaultSizeRows);
  const [deletedVariantIds, setDeletedVariantIds] = useState<string[]>([]);
  const [pCategoryId, setPCategoryId] = useState('');
  const [pQuickNewCat, setPQuickNewCat] = useState('');
  const [pImages, setPImages] = useState<string[]>(['']);
  const [pVideos, setPVideos] = useState<string[]>([]);
  const [pDescAr, setPDescAr] = useState('');
  const [pDescEn, setPDescEn] = useState('');
  const [pBrand, setPBrand] = useState('VELVETO');
  const [pGender, setPGender] = useState<'men' | 'women' | 'unisex'>('unisex');
  const [pFragranceFamily, setPFragranceFamily] = useState('Extrait de Parfum');
  const [pActive, setPActive] = useState(true);
  const [pFeatured, setPFeatured] = useState(true);
  const [pBestSeller, setPBestSeller] = useState(false);
  const [pNewArrival, setPNewArrival] = useState(true);
  const [pRatingAvg, setPRatingAvg] = useState(4.9);
  const [pFragranceProfile, setPFragranceProfile] = useState<FragranceProfileData>(
    () => JSON.parse(JSON.stringify(FRAGRANCE_PRESETS[0].profile)) as FragranceProfileData,
  );
  const [pTopNotesArText, setPTopNotesArText] = useState(() =>
    FRAGRANCE_PRESETS[0].topNotesAr.join('، '),
  );
  const [pTopNotesEnText, setPTopNotesEnText] = useState(() =>
    FRAGRANCE_PRESETS[0].topNotesEn.join(', '),
  );
  const [pMiddleNotesArText, setPMiddleNotesArText] = useState(() =>
    FRAGRANCE_PRESETS[0].middleNotesAr.join('، '),
  );
  const [pMiddleNotesEnText, setPMiddleNotesEnText] = useState(() =>
    FRAGRANCE_PRESETS[0].middleNotesEn.join(', '),
  );
  const [pBaseNotesArText, setPBaseNotesArText] = useState(() =>
    FRAGRANCE_PRESETS[0].baseNotesAr.join('، '),
  );
  const [pBaseNotesEnText, setPBaseNotesEnText] = useState(() =>
    FRAGRANCE_PRESETS[0].baseNotesEn.join(', '),
  );
  const [accordPresetPick, setAccordPresetPick] = useState(ACCORD_PRESETS[0].key);
  const [customAccordNameAr, setCustomAccordNameAr] = useState('');
  const [customAccordNameEn, setCustomAccordNameEn] = useState('');
  const [customAccordColor, setCustomAccordColor] = useState('#C23B0B');

  // Bulk CSV / JSON Importer
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkSummary, setBulkSummary] = useState<{
    importedProducts: number;
    importedVariants: number;
    createdCategories: number;
    errors: { row: number; message: string }[];
  } | null>(null);

  const parsedBulk = useMemo(
    () => (bulkRawText.trim() ? parseBulkProductsText(bulkRawText) : null),
    [bulkRawText],
  );

  // Categories Create & Inline Edit State
  const [catNameAr, setCatNameAr] = useState('');
  const [catNameEn, setCatNameEn] = useState('');
  const [catImageUrl, setCatImageUrl] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCatDraft, setEditCatDraft] = useState<Category | null>(null);

  // New Homepage Section Creator
  const [showNewSectionForm, setShowNewSectionForm] = useState(false);
  const [newSecType, setNewSecType] = useState<'promo_banner' | 'announcement' | 'story'>('promo_banner');
  const [newSecTitleAr, setNewSecTitleAr] = useState('');
  const [newSecTitleEn, setNewSecTitleEn] = useState('');
  const [newSecSubAr, setNewSecSubAr] = useState('');
  const [newSecSubEn, setNewSecSubEn] = useState('');
  const [newSecCtaAr, setNewSecCtaAr] = useState('');
  const [newSecCtaEn, setNewSecCtaEn] = useState('');
  const [newSecImageUrl, setNewSecImageUrl] = useState('');

  // Product-centric Inventory drafts
  const [inventorySearch, setInventorySearch] = useState('');
  const [stockDrafts, setStockDrafts] = useState<Record<string, number>>({});
  const [savingVariantId, setSavingVariantId] = useState<string | null>(null);

  // Shipping & Centers management
  const [expandedZoneId, setExpandedZoneId] = useState<string | null>(null);
  const [selectedEgyptTemplateId, setSelectedEgyptTemplateId] = useState<string>('');
  const [newGovAr, setNewGovAr] = useState('');
  const [newGovEn, setNewGovEn] = useState('');
  const [newGovFeeEgp, setNewGovFeeEgp] = useState<number>(100);
  const [newGovThresholdEgp, setNewGovThresholdEgp] = useState<number>(4000);
  const [newGovDaysAr, setNewGovDaysAr] = useState('٢–٤ أيام عمل');
  const [newGovDaysEn, setNewGovDaysEn] = useState('2–4 Business Days');
  const [newCenterNameAr, setNewCenterNameAr] = useState('');
  const [newCenterNameEn, setNewCenterNameEn] = useState('');
  const [newCenterFeeEgp, setNewCenterFeeEgp] = useState('');

  // New Coupon
  const [cCode, setCCode] = useState('');
  const [cType, setCType] = useState<'percent' | 'fixed_piasters'>('percent');
  const [cValue, setCValue] = useState(15);
  const [cMinEgp, setCMinEgp] = useState(1500);
  const [cMaxUses, setCMaxUses] = useState(100);

  // Store Settings & Social Media Draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings | null>(null);

  // Explicit Drafts for Shipping Zones, Centers & Homepage Sections (no silent onBlur loss)
  const [shippingDrafts, setShippingDrafts] = useState<
    Record<
      string,
      {
        feeEgp: number;
        freeOverEgp: number;
        estimatedDaysAr: string;
        estimatedDaysEn: string;
        codAvailable: boolean;
        active: boolean;
      }
    >
  >({});
  const [centerFeeDrafts, setCenterFeeDrafts] = useState<Record<string, string>>({});
  const [sectionDrafts, setSectionDrafts] = useState<Record<string, HomepageSection>>({});
  const [savingZoneId, setSavingZoneId] = useState<string | null>(null);
  const [savingCenterKey, setSavingCenterKey] = useState<string | null>(null);
  const [savingSectionId, setSavingSectionId] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);

  // Loyalty & Welcome Offer Admin Controls
  const [loyaltyTargetUid, setLoyaltyTargetUid] = useState('');
  const [loyaltyDelta, setLoyaltyDelta] = useState<number>(50);
  const [loyaltyReason, setLoyaltyReason] = useState('');
  const [savingLoyaltyConfig, setSavingLoyaltyConfig] = useState(false);

  const hydrateOverview = useCallback((payload: OverviewPayload) => {
    setData(payload);
    setSettingsDraft(payload.settings);
    const nextStockDrafts: Record<string, number> = {};
    for (const v of payload.variants) {
      nextStockDrafts[v.id] = v.availableStock;
    }
    setStockDrafts(nextStockDrafts);

    const nextShippingDrafts: typeof shippingDrafts = {};
    const nextCenterDrafts: Record<string, string> = {};
    for (const z of payload.shippingZones) {
      nextShippingDrafts[z.id] = {
        feeEgp: piastersToEgpNumber(z.feePiasters),
        freeOverEgp: piastersToEgpNumber(z.freeThresholdPiasters),
        estimatedDaysAr: z.estimatedDaysAr,
        estimatedDaysEn: z.estimatedDaysEn,
        codAvailable: z.codAvailable,
        active: z.active,
      };
      z.cities.forEach((c, idx) => {
        nextCenterDrafts[`${z.id}::${idx}`] =
          typeof c.feeOverridePiasters === 'number'
            ? String(piastersToEgpNumber(c.feeOverridePiasters))
            : '';
      });
    }
    setShippingDrafts(nextShippingDrafts);
    setCenterFeeDrafts(nextCenterDrafts);

    const nextSectionDrafts: Record<string, HomepageSection> = {};
    for (const sec of payload.homepageSections) {
      nextSectionDrafts[sec.id] = { ...sec };
    }
    setSectionDrafts(nextSectionDrafts);

    if (payload.orders[0]) {
      setNoteOrderId((prev) => prev || payload.orders[0].id);
    }
  }, []);

  const fetchOverview = useCallback(async () => {
    if (!adminToken || !isAdmin) return;
    setLoading(true);
    setOverviewError('');
    try {
      const res = await fetch('/api/admin/overview', {
        credentials: 'same-origin',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401 || res.status === 403) {
        const expiredMsg =
          lang === 'ar'
            ? 'انتهت جلسة الإدارة أو أُعيد تشغيل الخادم — أدخل كلمة المرور للمتابعة'
            : 'Admin session expired or server restarted — please re-enter your password';
        logoutAdmin(expiredMsg);
        throw new Error('Unauthorized');
      }
      if (!res.ok) throw new Error(`HTTP_${res.status}`);
      const payload = (await res.json()) as OverviewPayload;
      hydrateOverview(payload);
    } catch (err) {
      const msg =
        err instanceof Error && err.message === 'Unauthorized'
          ? lang === 'ar'
            ? 'انتهت جلسة الإدارة، أعد إدخال كلمة المرور'
            : 'Admin session expired, please sign in again'
          : lang === 'ar'
            ? 'تعذر تحميل بيانات الإدارة'
            : 'Failed to load admin overview';
      setOverviewError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [adminToken, isAdmin, logoutAdmin, hydrateOverview, lang, notify]);

  useEffect(() => {
    if (isAdmin && adminToken) {
      if (initialAdminOverview) {
        hydrateOverview(initialAdminOverview as OverviewPayload);
        clearInitialAdminOverview();
        setOverviewError('');
        setLoading(false);
      } else {
        fetchOverview();
      }
    } else {
      setData(null);
      setOverviewError('');
      setLoading(false);
    }
  }, [isAdmin, adminToken, initialAdminOverview, clearInitialAdminOverview, hydrateOverview, fetchOverview]);

  const adminApiRequest = async (url: string, method: string, body?: unknown) => {
    if (!adminToken) throw new Error('Admin session expired');
    const res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const contentType = res.headers.get('content-type') || '';
    const json = contentType.includes('application/json')
      ? ((await res.json().catch(() => ({}))) as { message?: string; error?: string })
      : {};
    if (res.status === 401 || res.status === 403) {
      const expiredMsg =
        lang === 'ar'
          ? 'انتهت جلسة الإدارة — أدخل كلمة المرور للمتابعة'
          : 'Admin session expired — please re-enter your password';
      logoutAdmin(expiredMsg);
    }
    if (!res.ok) throw new Error(json.message || json.error || 'Operation failed');
    return json;
  };

  const adminFetch = async (url: string, method: string, body?: unknown) => {
    const json = await adminApiRequest(url, method, body);
    await fetchOverview();
    await refreshStorefront();
    return json;
  };

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    const q = orderSearch.trim().toLowerCase();
    return data.orders.filter((o) => {
      if (orderFilter !== 'all' && o.orderStatus !== orderFilter) return false;
      if (
        q &&
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.customerName.toLowerCase().includes(q) &&
        !o.customerPhone.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [data, orderSearch, orderFilter]);

  // Unified customer rows: merges registered accounts + placed orders + loyalty balances
  const unifiedCustomers = useMemo(() => {
    if (!data) return [];
    const loyaltyByUid = new Map<string, number>();
    for (const acc of data.loyaltyAccounts || []) {
      loyaltyByUid.set(acc.userId, acc.pointsBalance);
    }

    const map = new Map<
      string,
      {
        uid?: string;
        email: string;
        name: string;
        phone: string;
        gov: string;
        orders: number;
        spentPiasters: number;
        loyaltyPoints: number;
        loginCount: number;
        firstLoginAt?: string;
        lastLoginAt?: string;
        provider?: string;
        isRegistered: boolean;
        isNewUnseen: boolean;
      }
    >();

    for (const rc of data.registeredCustomers || []) {
      const key = rc.email.toLowerCase();
      map.set(key, {
        uid: rc.uid,
        email: rc.email,
        name: rc.displayName || rc.email.split('@')[0],
        phone: rc.phone || '',
        gov: '',
        orders: 0,
        spentPiasters: 0,
        loyaltyPoints: loyaltyByUid.get(rc.uid) ?? 0,
        loginCount: rc.loginCount || 1,
        firstLoginAt: rc.firstLoginAt,
        lastLoginAt: rc.lastLoginAt,
        provider: rc.provider,
        isRegistered: true,
        isNewUnseen: !rc.seenByAdmin,
      });
    }

    for (const o of data.orders) {
      const key = o.customerEmail.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.orders += 1;
        if (!existing.phone) existing.phone = o.customerPhone;
        if (!existing.gov) existing.gov = o.governorate;
        if (o.orderStatus !== 'cancelled') existing.spentPiasters += o.totalPiasters;
        if (o.userId && existing.loyaltyPoints === 0) {
          existing.loyaltyPoints = loyaltyByUid.get(o.userId) ?? 0;
        }
      } else {
        map.set(key, {
          uid: o.userId,
          email: o.customerEmail,
          name: o.customerName,
          phone: o.customerPhone,
          gov: o.governorate,
          orders: 1,
          spentPiasters: o.orderStatus !== 'cancelled' ? o.totalPiasters : 0,
          loyaltyPoints: o.userId ? loyaltyByUid.get(o.userId) ?? 0 : 0,
          loginCount: 0,
          isRegistered: false,
          isNewUnseen: false,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a.isNewUnseen !== b.isNewUnseen) return a.isNewUnseen ? -1 : 1;
      return (b.lastLoginAt || '').localeCompare(a.lastLoginAt || '');
    });
  }, [data]);

  const unseenCustomerList = useMemo(
    () => (data?.registeredCustomers || []).filter((c) => !c.seenByAdmin),
    [data],
  );

  // Inventory product rows (each product shown clearly with its variants)
  const inventoryRows = useMemo(() => {
    if (!data) return [];
    const q = inventorySearch.trim().toLowerCase();
    return data.products
      .map((product) => {
        const productVariants = data.variants.filter((v) => v.productId === product.id);
        return { product, variants: productVariants };
      })
      .filter(({ product, variants: pVars }) => {
        if (!q) return true;
        return (
          product.nameAr.toLowerCase().includes(q) ||
          product.nameEn.toLowerCase().includes(q) ||
          pVars.some((v) => v.sku.toLowerCase().includes(q))
        );
      });
  }, [data, inventorySearch]);

  const previewAutoCentersCount = useMemo(
    () => getDefaultCentersForZone(newGovAr, newGovEn).length,
    [newGovAr, newGovEn],
  );

  const unusedGovernorateTemplates = useMemo(() => {
    const existingNames = new Set(
      (data?.shippingZones || []).flatMap((z) => [
        z.governorateAr.trim(),
        z.governorateEn.toLowerCase(),
      ]),
    );
    return EGYPT_GOVERNORATES.filter(
      (g) =>
        !existingNames.has(g.governorateAr) && !existingNames.has(g.governorateEn.toLowerCase()),
    );
  }, [data]);

  const exportOrdersCsv = () => {
    if (!data) return;
    const headers = [
      'OrderNumber',
      'Customer',
      'Phone',
      'Governorate',
      'OrderStatus',
      'TotalEGP',
      'CreatedAt',
    ];
    const rows = data.orders.map((o) =>
      [
        o.orderNumber,
        `"${o.customerName.replace(/"/g, '""')}"`,
        o.customerPhone,
        `"${o.governorate}"`,
        o.orderStatus,
        (o.totalPiasters / 100).toFixed(2),
        o.createdAt,
      ].join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nothing-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadBulkTemplate = (format: 'csv' | 'json') => {
    const content = format === 'csv' ? `\uFEFF${CSV_TEMPLATE_CONTENT}` : JSON_TEMPLATE_CONTENT;
    const mime =
      format === 'csv' ? 'text/csv;charset=utf-8;' : 'application/json;charset=utf-8;';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nothing-products-template.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setBulkRawText(text);
    setBulkSummary(null);
    e.target.value = '';
  };

  const handleBulkImportSubmit = async () => {
    if (!parsedBulk || parsedBulk.rows.length === 0) return;
    setBulkImporting(true);
    setBulkSummary(null);
    try {
      const res = (await adminFetch('/api/admin/products/import', 'POST', {
        items: parsedBulk.rows,
      })) as {
        importedProducts: number;
        importedVariants: number;
        createdCategories: number;
        errors: { row: number; message: string }[];
      };
      setBulkSummary(res);
      setBulkRawText('');
      notify(
        lang === 'ar'
          ? `تم استيراد ${res.importedProducts} منتج (${res.importedVariants} خيار) بنجاح`
          : `Imported ${res.importedProducts} products (${res.importedVariants} variants)`,
        'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Bulk import failed', 'error');
    } finally {
      setBulkImporting(false);
    }
  };

  const compressImageToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        reject(new Error(lang === 'ar' ? 'اختر ملف صورة صحيح' : 'Choose a valid image file'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 1000;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/webp', 0.85));
          } else {
            resolve(String(reader.result || ''));
          }
        };
        img.onerror = () => reject(new Error('Invalid image'));
        img.src = String(reader.result || '');
      };
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(file);
    });

  const handleProductImageUpload = async (slotIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setPImages((prev) => prev.map((item, i) => (i === slotIdx ? dataUrl : item)));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed', 'error');
    }
  };

  const handleAddMultiProductImagesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    try {
      const uploaded = await Promise.all(files.map((f) => compressImageToDataUrl(f)));
      setPImages((prev) => [...prev.filter((u) => u.trim() !== ''), ...uploaded]);
      notify(
        lang === 'ar' ? `تمت إضافة ${uploaded.length} صورة` : `Added ${uploaded.length} photo(s)`,
        'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Image upload failed', 'error');
    }
  };

  const handleProductVideoUpload = (e: React.ChangeEvent<HTMLInputElement>, slotIdx?: number) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('video/')) {
      notify(lang === 'ar' ? 'اختر ملف فيديو صحيح (MP4 / WebM)' : 'Choose a valid video file', 'error');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      notify(
        lang === 'ar'
          ? 'حجم الفيديو كبير جداً (الحد الأقصى 15 ميجابايت للرفع المباشر، أو أضف رابط فيديو خارجي)'
          : 'Video exceeds 15MB direct upload limit; use a video URL instead',
        'error',
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!dataUrl) return;
      if (typeof slotIdx === 'number') {
        setPVideos((prev) => prev.map((v, i) => (i === slotIdx ? dataUrl : v)));
      } else {
        setPVideos((prev) => [...prev.filter((v) => v.trim() !== ''), dataUrl]);
      }
      notify(lang === 'ar' ? 'تم إرفاق الفيديو بنجاح' : 'Video attached successfully', 'success');
    };
    reader.readAsDataURL(file);
  };

  const handleSingleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onDone: (dataUrl: string) => void,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onDone(dataUrl);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleUnlockAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUsernameInput.trim() || !adminPasswordInput.trim()) return;
    setUnlocking(true);
    setUnlockError('');
    setAdminSessionNotice('');
    try {
      await loginAdminWithPassword(adminUsernameInput, adminPasswordInput);
      setAdminUsernameInput('');
      setAdminPasswordInput('');
      notify(lang === 'ar' ? 'تم فتح الإدارة' : 'Administration unlocked', 'success');
    } catch (err) {
      const code = (err as { code?: string; status?: number } | null)?.code;
      const status = (err as { status?: number } | null)?.status;
      if (code === 'RATE_LIMIT_EXCEEDED' || status === 429) {
        setUnlockError(
          lang === 'ar'
            ? 'محاولات خاطئة كثيرة متتالية، انتظر دقيقة ثم أعد المحاولة'
            : 'Too many failed attempts. Please wait a minute and try again.',
        );
      } else if (code === 'INVALID_ADMIN_PASSWORD' || status === 401) {
        setUnlockError(
          lang === 'ar'
            ? 'اسم المستخدم أو كلمة المرور غير صحيحة — تأكد من الأحرف الإنجليزية عبر أيقونة العين'
            : 'Incorrect username or password — verify capitalization using the eye toggle',
        );
      } else if (code === 'PROXY_HTML_RESPONSE') {
        setUnlockError(
          lang === 'ar'
            ? 'رابط التطوير الخاص محجوب على هذا الحساب. افتح رابط التطبيق المنشور (Shared App URL) لتسجيل الدخول من أي جهاز أو حساب.'
            : 'This private preview URL requires the owner Google session. Open the published Shared App URL to log in from any device.',
        );
      } else {
        setUnlockError(
          lang === 'ar'
            ? 'تعذر الاتصال بخادم المتجر، تأكد من الإنترنت أو افتح رابط التطبيق المنشور'
            : err instanceof Error
              ? err.message
              : 'Unable to reach store server',
        );
      }
    } finally {
      setUnlocking(false);
    }
  };

  if (!isAdmin || !adminToken) {
    return (
      <div className="max-w-md mx-auto px-4 py-10 sm:py-20">
        <form
          onSubmit={handleUnlockAdmin}
          autoComplete="off"
          className="panel-drop-enter p-5 sm:p-8 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] text-center space-y-5 shadow-xs"
        >
          <div className="w-12 h-12 rounded-full bg-[#2E5278]/15 dark:bg-[#C8DCF0]/15 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-[#2E5278] dark:text-[#C8DCF0]" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold">
              {lang === 'ar' ? 'دخول الإدارة' : 'Administration'}
            </h1>
            <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
              {lang === 'ar'
                ? 'أدخل اسم المستخدم وكلمة مرور الإدارة للتحكم الكامل في المتجر من أي جهاز وبأي حساب أو بدون حساب.'
                : 'Enter the administrator username and password to manage the store from any device, with any account or no account.'}
            </p>
          </div>

          <div className="space-y-3 text-start">
            <div className="space-y-1">
              <label
                htmlFor="velveto-admin-username"
                className="block text-xs font-medium text-[#4D5E75] dark:text-[#CBD6E4]"
              >
                {lang === 'ar' ? 'اسم المستخدم (Username)' : 'Username'}
              </label>
              <input
                id="velveto-admin-username"
                type="text"
                name="velveto-admin-username"
                required
                autoFocus
                dir="ltr"
                inputMode="text"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={adminUsernameInput}
                onChange={(e) => {
                  setAdminUsernameInput(e.target.value);
                  if (unlockError) setUnlockError('');
                  if (adminSessionNotice) setAdminSessionNotice('');
                }}
                placeholder={lang === 'ar' ? 'اسم المستخدم' : 'Username'}
                className="w-full h-11 px-4 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm font-mono focus:outline-none focus:border-[#2E5278] dark:focus:border-[#C8DCF0]"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="velveto-admin-passcode"
                className="block text-xs font-medium text-[#4D5E75] dark:text-[#CBD6E4]"
              >
                {lang === 'ar' ? 'كلمة المرور' : 'Password'}
              </label>
              <div className="relative">
                <input
                  id="velveto-admin-passcode"
                  type={showAdminPass ? 'text' : 'password'}
                  name="velveto-admin-passcode"
                  required
                  dir="ltr"
                  inputMode="text"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={adminPasswordInput}
                  onChange={(e) => {
                    setAdminPasswordInput(e.target.value);
                    if (unlockError) setUnlockError('');
                    if (adminSessionNotice) setAdminSessionNotice('');
                  }}
                  placeholder={lang === 'ar' ? 'كلمة مرور الإدارة' : 'Admin Password'}
                  className="w-full h-11 px-4 pe-11 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm font-mono focus:outline-none focus:border-[#2E5278] dark:focus:border-[#C8DCF0]"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPass((v) => !v)}
                  aria-label={showAdminPass ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 end-2 flex items-center px-2 text-[#4D5E75] dark:text-[#8FA0B8] hover:text-[#0B1220] dark:hover:text-[#EFF4FA]"
                >
                  {showAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-[#64748B] dark:text-[#8FA0B8] leading-snug">
              {lang === 'ar'
                ? 'تنبيه: اسم المستخدم وكلمة المرور حساسان لحالة الأحرف. اضغط أيقونة العين للمعاينة قبل الدخول.'
                : 'Case-sensitive credentials: use the eye icon to verify uppercase/lowercase characters.'}
            </p>
          </div>

          {(unlockError || adminSessionNotice) && (
            <p className="text-xs text-red-600 dark:text-red-400 font-medium leading-relaxed">
              {unlockError || adminSessionNotice}
            </p>
          )}

          <button
            type="submit"
            disabled={unlocking}
            className="w-full h-11 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {unlocking
              ? lang === 'ar'
                ? 'جاري التحقق...'
                : 'Verifying...'
              : lang === 'ar'
                ? 'دخول الإدارة'
                : 'Enter Administration'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] hover:underline"
          >
            {lang === 'ar' ? 'العودة إلى المتجر' : 'Return to Store'}
          </button>
        </form>
      </div>
    );
  }

  if (overviewError && !data) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-red-600 font-medium">{overviewError}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => fetchOverview()}
            className="h-10 px-5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold"
          >
            {lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}
          </button>
          <button
            type="button"
            onClick={() => logoutAdmin()}
            className="h-10 px-5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-xs font-semibold"
          >
            {lang === 'ar' ? 'تسجيل الدخول مجدداً' : 'Back to Login'}
          </button>
        </div>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
        {lang === 'ar' ? 'جاري تحميل الإدارة...' : 'Loading administration...'}
      </div>
    );
  }

  const navItems: {
    id: AdminTab;
    labelAr: string;
    labelEn: string;
    icon: typeof BarChart3;
    badge?: number;
  }[] = [
    { id: 'overview', labelAr: 'نظرة عامة', labelEn: 'Overview', icon: BarChart3 },
    { id: 'products', labelAr: 'المنتجات والفئات', labelEn: 'Products & Categories', icon: Package },
    { id: 'orders', labelAr: 'الطلبات', labelEn: 'Orders', icon: FileText },
    { id: 'inventory', labelAr: 'المخزون', labelEn: 'Inventory', icon: Box },
    {
      id: 'customers',
      labelAr: 'العملاء',
      labelEn: 'Customers',
      icon: Users,
      badge: data.metrics.unseenNewCustomers,
    },
    { id: 'shipping', labelAr: 'الشحن والمحافظات', labelEn: 'Egypt Shipping', icon: Truck },
    { id: 'social', labelAr: 'وسائل التواصل', labelEn: 'Social Media', icon: Share2 },
    { id: 'marketing', labelAr: 'الكوبونات والبانرات', labelEn: 'Coupons & Banners', icon: Tag },
    { id: 'reviews', labelAr: 'المراجعات', labelEn: 'Reviews', icon: MessageSquare },
    { id: 'settings', labelAr: 'الإعدادات والأمان', labelEn: 'Settings & Security', icon: Settings },
  ];

  const splitNoteList = (raw: string): string[] =>
    raw
      .split(/[،,|;]/)
      .map((item) => item.trim())
      .filter(Boolean);

  const applyFragrancePreset = (presetId: string) => {
    const preset = FRAGRANCE_PRESETS.find((item) => item.id === presetId);
    if (!preset) return;
    setPFragranceProfile(JSON.parse(JSON.stringify(preset.profile)) as FragranceProfileData);
    setPTopNotesArText(preset.topNotesAr.join('، '));
    setPTopNotesEnText(preset.topNotesEn.join(', '));
    setPMiddleNotesArText(preset.middleNotesAr.join('، '));
    setPMiddleNotesEnText(preset.middleNotesEn.join(', '));
    setPBaseNotesArText(preset.baseNotesAr.join('، '));
    setPBaseNotesEnText(preset.baseNotesEn.join(', '));
  };

  const resetProductForm = () => {
    setShowProductForm(false);
    setShowFragranceEditor(true);
    setEditingProductId(null);
    setPNameAr('');
    setPNameEn('');
    setPSlug('');
    setPSizeRows(makeDefaultSizeRows());
    setDeletedVariantIds([]);
    setPCategoryId(data.categories[0]?.id || '');
    setPQuickNewCat('');
    setPImages(['']);
    setPVideos([]);
    setPDescAr('');
    setPDescEn('');
    setPBrand('VELVETO');
    setPGender('unisex');
    setPFragranceFamily('Extrait de Parfum');
    setPActive(true);
    setPFeatured(true);
    setPBestSeller(false);
    setPNewArrival(true);
    setPRatingAvg(4.9);
    applyFragrancePreset(FRAGRANCE_PRESETS[0].id);
  };

  const handleSaveSimpleProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNameAr = pNameAr.trim() || pNameEn.trim();
    const cleanNameEn = pNameEn.trim() || pNameAr.trim();
    if (!cleanNameAr) return;

    const validSizes = pSizeRows.filter((row) => row.sizeMl > 0 || row.label.trim());
    if (validSizes.length === 0) return;

    try {
      let resolvedCategoryId = pCategoryId;
      if (pQuickNewCat.trim()) {
        const catRes = (await adminApiRequest('/api/admin/categories', 'POST', {
          id: `cat-${Date.now()}`,
          slug:
            pQuickNewCat
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '') || `cat-${Date.now()}`,
          nameAr: pQuickNewCat.trim(),
          nameEn: pQuickNewCat.trim(),
          sortOrder: data.categories.length + 1,
          active: true,
        })) as { category: Category };
        resolvedCategoryId = catRes.category.id;
      }

      const existing = editingProductId
        ? data.products.find((item) => item.id === editingProductId)
        : undefined;
      const prodId = existing?.id || `prod-${Date.now()}`;
      const slug =
        pSlug.trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, '-')
          .replace(/^-|-$/g, '') ||
        existing?.slug ||
        cleanNameEn
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') ||
        prodId;

      const topAr = splitNoteList(pTopNotesArText);
      const topEn = splitNoteList(pTopNotesEnText);
      const midAr = splitNoteList(pMiddleNotesArText);
      const midEn = splitNoteList(pMiddleNotesEnText);
      const baseAr = splitNoteList(pBaseNotesArText);
      const baseEn = splitNoteList(pBaseNotesEnText);
      const cleanedImages = pImages.map((u) => u.trim()).filter(Boolean);
      const cleanedVideos = pVideos.map((u) => u.trim()).filter(Boolean);

      await adminApiRequest('/api/admin/products', 'POST', {
        id: prodId,
        slug,
        nameAr: cleanNameAr,
        nameEn: cleanNameEn,
        descriptionAr: pDescAr.trim() || cleanNameAr,
        descriptionEn: pDescEn.trim() || cleanNameEn,
        brand: pBrand.trim() || 'VELVETO',
        categoryId: resolvedCategoryId,
        gender: pGender,
        fragranceFamily: pFragranceFamily.trim() || 'Extrait de Parfum',
        images: cleanedImages,
        videos: cleanedVideos,
        videoUrl: cleanedVideos[0] || '',
        topNotesAr: topAr.length > 0 ? topAr : topEn,
        topNotesEn: topEn.length > 0 ? topEn : topAr,
        middleNotesAr: midAr.length > 0 ? midAr : midEn,
        middleNotesEn: midEn.length > 0 ? midEn : midAr,
        baseNotesAr: baseAr.length > 0 ? baseAr : baseEn,
        baseNotesEn: baseEn.length > 0 ? baseEn : baseAr,
        fragranceProfile: pFragranceProfile,
        ratingAvg: Math.min(5, Math.max(0, Number(pRatingAvg) || 5)),
        reviewCount: existing?.reviewCount ?? 0,
        featured: pFeatured,
        newArrival: pNewArrival,
        bestSeller: pBestSeller,
        active: pActive,
      });

      for (const removedId of deletedVariantIds) {
        await adminApiRequest(`/api/admin/variants/${removedId}`, 'DELETE');
      }

      const stamp = Date.now();
      for (let i = 0; i < validSizes.length; i += 1) {
        const row = validSizes[i];
        const sizeVal = Math.max(1, Math.round(Number(row.sizeMl) || 100));
        const label = row.label.trim() || `${sizeVal}ml`;
        const varId = row.id || `var-${prodId}-${sizeVal}-${stamp + i}`;
        const sku =
          row.sku.trim().toUpperCase() ||
          `NTH-${prodId.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase()}-${sizeVal}-${i + 1}`;

        await adminApiRequest('/api/admin/variants', 'POST', {
          id: varId,
          productId: prodId,
          sku,
          sizeMl: sizeVal,
          label,
          pricePiasters: egpToPiasters(Math.max(0, Number(row.priceEgp))),
          discountPiasters: egpToPiasters(Math.max(0, Number(row.discountEgp || 0))),
          availableStock: Math.max(0, Math.floor(Number(row.stock))),
          reservedStock: row.reservedStock || 0,
          committedStock: row.committedStock || 0,
          lowStockThreshold: Math.max(0, Math.floor(Number(row.lowStockThreshold ?? 4))),
          active: row.active !== false,
        });
      }

      await fetchOverview();
      await refreshStorefront();
      resetProductForm();
      notify(
        existing
          ? lang === 'ar'
            ? 'تم حفظ تعديلات العطر بالكامل بشكل دائم'
            : 'Product changes saved permanently'
          : lang === 'ar'
            ? 'تم نشر العطر الجديد في المتجر بنجاح'
            : 'Product published to store',
        'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const startEditProduct = (p: Product) => {
    const pVars = data.variants
      .filter((v) => v.productId === p.id)
      .sort((a, b) => a.sizeMl - b.sizeMl);
    setEditingProductId(p.id);
    setPNameAr(p.nameAr);
    setPNameEn(p.nameEn);
    setPSlug(p.slug || '');
    setPSizeRows(
      pVars.length > 0
        ? pVars.map((v) => ({
            id: v.id,
            sizeMl: v.sizeMl,
            label: v.label,
            priceEgp: piastersToEgpNumber(v.pricePiasters),
            discountEgp: piastersToEgpNumber(v.discountPiasters),
            stock: v.availableStock,
            sku: v.sku,
            reservedStock: v.reservedStock,
            committedStock: v.committedStock,
            lowStockThreshold: v.lowStockThreshold,
            active: v.active !== false,
          }))
        : makeDefaultSizeRows(),
    );
    setDeletedVariantIds([]);
    setPCategoryId(p.categoryId || '');
    setPQuickNewCat('');
    setPImages(p.images.length > 0 ? [...p.images] : ['']);
    const existingVids = Array.from(
      new Set([
        ...(Array.isArray(p.videos) ? p.videos : []),
        ...(p.videoUrl ? [p.videoUrl] : []),
      ].filter(Boolean)),
    );
    setPVideos(existingVids);
    setPDescAr(p.descriptionAr || '');
    setPDescEn(p.descriptionEn || '');
    setPBrand(p.brand || 'VELVETO');
    setPGender(p.gender || 'unisex');
    setPFragranceFamily(p.fragranceFamily || 'Extrait de Parfum');
    setPActive(p.active !== false);
    setPFeatured(Boolean(p.featured));
    setPBestSeller(Boolean(p.bestSeller));
    setPNewArrival(Boolean(p.newArrival));
    setPRatingAvg(p.ratingAvg ?? 4.9);
    setPFragranceProfile(resolveFragranceProfile(p));
    setPTopNotesArText((p.topNotesAr || []).join('، '));
    setPTopNotesEnText((p.topNotesEn || []).join(', '));
    setPMiddleNotesArText((p.middleNotesAr || []).join('، '));
    setPMiddleNotesEnText((p.middleNotesEn || []).join(', '));
    setPBaseNotesArText((p.baseNotesAr || []).join('، '));
    setPBaseNotesEnText((p.baseNotesEn || []).join(', '));
    setShowFragranceEditor(true);
    setShowBulkImport(false);
    setShowProductForm(true);
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const ar = catNameAr.trim() || catNameEn.trim();
    const en = catNameEn.trim() || catNameAr.trim();
    if (!ar) return;
    try {
      const cleanSlug =
        en
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || `cat-${Date.now()}`;
      await adminFetch('/api/admin/categories', 'POST', {
        id: `cat-${Date.now()}`,
        slug: cleanSlug,
        nameAr: ar,
        nameEn: en,
        imageUrl: catImageUrl.trim() || undefined,
        sortOrder: data.categories.length + 1,
        active: true,
      });
      setCatNameAr('');
      setCatNameEn('');
      setCatImageUrl('');
      notify(lang === 'ar' ? 'تم إضافة الفئة بنجاح' : 'Category added', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const handleSaveCategoryEdit = async () => {
    if (!editCatDraft) return;
    const ar = editCatDraft.nameAr.trim() || editCatDraft.nameEn.trim();
    const en = editCatDraft.nameEn.trim() || editCatDraft.nameAr.trim();
    if (!ar) return;
    try {
      await adminFetch('/api/admin/categories', 'POST', {
        ...editCatDraft,
        nameAr: ar,
        nameEn: en,
        slug:
          editCatDraft.slug
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-|-$/g, '') || editCatDraft.id,
        sortOrder: Number(editCatDraft.sortOrder) || 1,
      });
      setEditingCategoryId(null);
      setEditCatDraft(null);
      notify(lang === 'ar' ? 'تم حفظ تعديلات القسم بنجاح' : 'Category updated permanently', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error updating category', 'error');
    }
  };

  const handleSetVariantStock = async (variantId: string, targetQty: number, reason: string) => {
    const cleanQty = Math.max(0, Math.floor(Number(targetQty)));
    setSavingVariantId(variantId);
    try {
      await adminFetch('/api/admin/inventory/set', 'POST', {
        variantId,
        availableStock: cleanQty,
        reason,
      });
      notify(lang === 'ar' ? 'تم تحديث الكمية بنجاح' : 'Quantity updated', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update stock', 'error');
    } finally {
      setSavingVariantId(null);
    }
  };

  const handleAddGovernorate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGovAr.trim() && !newGovEn.trim()) return;
    const ar = (newGovAr || newGovEn).trim();
    const en = (newGovEn || newGovAr).trim();
    const autoCenters = getDefaultCentersForZone(ar, en);
    try {
      const res = (await adminFetch('/api/admin/shipping', 'POST', {
        governorateAr: ar,
        governorateEn: en,
        cities: autoCenters,
        feePiasters: egpToPiasters(Math.max(0, Number(newGovFeeEgp))),
        freeThresholdPiasters: egpToPiasters(Math.max(0, Number(newGovThresholdEgp))),
        estimatedDaysAr: newGovDaysAr.trim() || '٢–٤ أيام عمل',
        estimatedDaysEn: newGovDaysEn.trim() || '2–4 Business Days',
        codAvailable: true,
        active: true,
      })) as { zone: ShippingZone };
      setSelectedEgyptTemplateId('');
      setNewGovAr('');
      setNewGovEn('');
      setExpandedZoneId(res.zone.id);
      notify(
        lang === 'ar'
          ? `تمت إضافة ${res.zone.governorateAr} وتعبئة ${res.zone.cities.length} مركز تلقائياً`
          : `Added ${res.zone.governorateEn} with ${res.zone.cities.length} centers`,
        'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error adding governorate', 'error');
    }
  };

  const updateZoneCities = async (zone: ShippingZone, nextCities: ShippingCity[], msgAr: string, msgEn: string) => {
    try {
      await adminFetch(`/api/admin/shipping/${zone.id}`, 'PUT', {
        ...zone,
        cities: nextCities,
      });
      notify(lang === 'ar' ? msgAr : msgEn, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error updating centers', 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminFetch('/api/admin/coupons', 'POST', {
        id: `coup-${Date.now()}`,
        code: cCode.trim().toUpperCase(),
        type: cType,
        value: cType === 'percent' ? Number(cValue) : egpToPiasters(Number(cValue)),
        minOrderPiasters: egpToPiasters(Number(cMinEgp)),
        maxUses: Number(cMaxUses),
        usedCount: 0,
        expiresAt: '2027-12-31T23:59:59.000Z',
        active: true,
      });
      setCCode('');
      notify(lang === 'ar' ? 'تم إنشاء الكوبون' : 'Coupon created', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  const settingsDirty = Boolean(
    settingsDraft && JSON.stringify(settingsDraft) !== JSON.stringify(data.settings),
  );
  const dirtyStockVariants = data.variants.filter(
    (v) => stockDrafts[v.id] !== undefined && stockDrafts[v.id] !== v.availableStock,
  );
  const dirtyZones = data.shippingZones.filter((z) => {
    const d = shippingDrafts[z.id];
    if (!d) return false;
    const centerDirty = z.cities.some((c, idx) => {
      const key = `${z.id}::${idx}`;
      const currentStr =
        typeof c.feeOverridePiasters === 'number'
          ? String(piastersToEgpNumber(c.feeOverridePiasters))
          : '';
      return centerFeeDrafts[key] !== undefined && centerFeeDrafts[key] !== currentStr;
    });
    return (
      centerDirty ||
      d.feeEgp !== piastersToEgpNumber(z.feePiasters) ||
      d.freeOverEgp !== piastersToEgpNumber(z.freeThresholdPiasters) ||
      d.estimatedDaysAr !== z.estimatedDaysAr ||
      d.estimatedDaysEn !== z.estimatedDaysEn ||
      d.codAvailable !== z.codAvailable ||
      d.active !== z.active
    );
  });
  const dirtySections = data.homepageSections.filter((sec) => {
    const d = sectionDrafts[sec.id];
    if (!d) return false;
    return (
      d.titleAr !== sec.titleAr ||
      d.titleEn !== sec.titleEn ||
      d.subtitleAr !== sec.subtitleAr ||
      d.subtitleEn !== sec.subtitleEn ||
      d.ctaTextAr !== sec.ctaTextAr ||
      d.ctaTextEn !== sec.ctaTextEn ||
      d.imageUrl !== sec.imageUrl ||
      d.active !== sec.active
    );
  });

  const totalUnsavedCount =
    (settingsDirty ? 1 : 0) +
    dirtyStockVariants.length +
    dirtyZones.length +
    dirtySections.length;

  const handleSaveZoneDraft = async (zone: ShippingZone) => {
    const d = shippingDrafts[zone.id];
    if (!d) return;
    setSavingZoneId(zone.id);
    try {
      const updatedCities = zone.cities.map((c, idx) => {
        const key = `${zone.id}::${idx}`;
        const rawFee = centerFeeDrafts[key];
        if (rawFee === undefined) return c;
        const valStr = rawFee.trim();
        return {
          ...c,
          feeOverridePiasters:
            valStr === '' ? undefined : egpToPiasters(Math.max(0, Number(valStr))),
        };
      });
      await adminFetch(`/api/admin/shipping/${zone.id}`, 'PUT', {
        ...zone,
        feePiasters: egpToPiasters(Math.max(0, Number(d.feeEgp))),
        freeThresholdPiasters: egpToPiasters(Math.max(0, Number(d.freeOverEgp))),
        estimatedDaysAr: d.estimatedDaysAr,
        estimatedDaysEn: d.estimatedDaysEn,
        codAvailable: d.codAvailable,
        active: d.active,
        cities: updatedCities,
      });
      notify(
        lang === 'ar' ? 'تم حفظ تعديلات المحافظة والمراكز بشكل دائم' : 'Shipping zone saved permanently',
        'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error saving shipping zone', 'error');
    } finally {
      setSavingZoneId(null);
    }
  };

  const handleSaveCenterFee = async (zone: ShippingZone, idx: number) => {
    const key = `${zone.id}::${idx}`;
    const rawFee = (centerFeeDrafts[key] ?? '').trim();
    const nextFee = rawFee === '' ? undefined : egpToPiasters(Math.max(0, Number(rawFee)));
    setSavingCenterKey(key);
    try {
      const nextCities = zone.cities.map((c, i) =>
        i === idx ? { ...c, feeOverridePiasters: nextFee } : c,
      );
      await adminFetch(`/api/admin/shipping/${zone.id}`, 'PUT', {
        ...zone,
        cities: nextCities,
      });
      notify(
        lang === 'ar' ? 'تم حفظ سعر المركز بشكل دائم' : 'Center rate saved permanently',
        'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error saving center rate', 'error');
    } finally {
      setSavingCenterKey(null);
    }
  };

  const handleSaveSectionDraft = async (sec: HomepageSection) => {
    const d = sectionDrafts[sec.id] || sec;
    setSavingSectionId(sec.id);
    try {
      await adminFetch(`/api/admin/homepage/${sec.id}`, 'PUT', d);
      notify(
        lang === 'ar' ? 'تم حفظ تعديلات القسم في الموقع بشكل دائم' : 'Section saved permanently',
        'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error saving section', 'error');
    } finally {
      setSavingSectionId(null);
    }
  };

  const handleSaveAllPendingChanges = async () => {
    if (totalUnsavedCount === 0) return;
    setSavingAll(true);
    try {
      if (settingsDirty && settingsDraft) {
        await adminApiRequest('/api/admin/settings', 'PUT', settingsDraft);
      }
      for (const v of dirtyStockVariants) {
        const targetQty = Math.max(0, Math.floor(Number(stockDrafts[v.id])));
        await adminApiRequest('/api/admin/inventory/set', 'POST', {
          variantId: v.id,
          availableStock: targetQty,
          reason: 'Admin batch save',
        });
      }
      for (const zone of dirtyZones) {
        const d = shippingDrafts[zone.id];
        if (!d) continue;
        const updatedCities = zone.cities.map((c, idx) => {
          const key = `${zone.id}::${idx}`;
          const rawFee = centerFeeDrafts[key];
          if (rawFee === undefined) return c;
          const valStr = rawFee.trim();
          return {
            ...c,
            feeOverridePiasters:
              valStr === '' ? undefined : egpToPiasters(Math.max(0, Number(valStr))),
          };
        });
        await adminApiRequest(`/api/admin/shipping/${zone.id}`, 'PUT', {
          ...zone,
          feePiasters: egpToPiasters(Math.max(0, Number(d.feeEgp) || 0)),
          freeThresholdPiasters: egpToPiasters(Math.max(0, Number(d.freeOverEgp) || 0)),
          estimatedDaysAr: d.estimatedDaysAr,
          estimatedDaysEn: d.estimatedDaysEn,
          codAvailable: d.codAvailable,
          active: d.active,
          cities: updatedCities,
        });
      }
      for (const sec of dirtySections) {
        const d = sectionDrafts[sec.id];
        if (d) {
          await adminApiRequest(`/api/admin/homepage/${sec.id}`, 'PUT', d);
        }
      }
      await fetchOverview();
      await refreshStorefront();
      notify(
        lang === 'ar'
          ? 'تم حفظ جميع التعديلات بشكل دائم في الموقع'
          : 'All changes saved permanently to your store',
        'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save all changes', 'error');
    } finally {
      setSavingAll(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Sidebar (Horizontal scrollable tabs on mobile, sidebar on desktop) */}
        <aside className="lg:col-span-3 min-w-0 p-3 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-2 no-print">
          <div className="px-2 sm:px-3 py-2 border-b border-[#E5EDF7] dark:border-[#1D273B] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-base sm:text-lg font-semibold truncate">
                {lang === 'ar' ? 'الإدارة' : 'Administration'}
              </p>
              <p className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                {lang === 'ar' ? 'جلسة محمية بكلمة المرور' : 'Password-Protected Session'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                logoutAdmin();
                notify(lang === 'ar' ? 'تم قفل الإدارة' : 'Administration locked', 'info');
              }}
              title={lang === 'ar' ? 'قفل الإدارة' : 'Lock Administration'}
              className="p-2 rounded-lg text-[#4D5E75] dark:text-[#8FA0B8] hover:text-red-600 hover:bg-[#F3F6FA] dark:hover:bg-[#162033] shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`shrink-0 whitespace-nowrap lg:w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D]'
                      : 'text-[#4D5E75] dark:text-[#CBD6E4] hover:bg-[#F3F6FA] dark:hover:bg-[#162033]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="lg:truncate">{lang === 'ar' ? item.labelAr : item.labelEn}</span>
                  </span>
                  {item.badge && item.badge > 0 ? (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-amber-500 text-black shrink-0">
                      +{item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Viewport */}
        <main className="lg:col-span-9 min-w-0 space-y-6">
          {totalUnsavedCount > 0 && (
            <div className="panel-drop-enter p-3.5 sm:p-4 rounded-xl bg-[#0B1220] dark:bg-[#162033] text-[#F3F6FA] border border-[#2E5278]/60 dark:border-[#C8DCF0]/50 flex flex-wrap items-center justify-between gap-3 no-print">
              <div className="flex items-center gap-2.5 text-xs">
                <Save className="w-4 h-4 text-[#C8DCF0] shrink-0" />
                <span>
                  {lang === 'ar'
                    ? `يوجد ${totalUnsavedCount} تعديل غير محفوظ — اضغط لحفظ جميع التعديلات بشكل دائم في الموقع`
                    : `${totalUnsavedCount} unsaved change(s) pending — save to persist permanently`}
                </span>
              </div>
              <button
                type="button"
                disabled={savingAll}
                onClick={handleSaveAllPendingChanges}
                className="h-9 px-4 rounded-lg bg-[#DCE8F5] text-[#06080D] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {savingAll
                    ? lang === 'ar'
                      ? 'جاري الحفظ...'
                      : 'Saving...'
                    : lang === 'ar'
                      ? 'حفظ كل التعديلات في الموقع'
                      : 'Save All Changes Permanently'}
                </span>
              </button>
            </div>
          )}

          <div key={tab} className="tab-panel-enter space-y-6">
          {/* A. OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              {data.metrics.unseenNewCustomers > 0 && (
                <div className="p-4 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200 font-semibold">
                    <BellRing className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `تم تسجيل دخول ${data.metrics.unseenNewCustomers} حساب عميل جديد على الموقع!`
                        : `${data.metrics.unseenNewCustomers} new customer account sign-in(s) recorded!`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('customers')}
                    className="h-8 px-3 rounded-lg bg-amber-600 text-white font-semibold"
                  >
                    {lang === 'ar' ? 'عرض العملاء' : 'View Customers'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  {
                    label: lang === 'ar' ? 'إجمالي الإيرادات' : 'Paid Revenue',
                    val: formatEGP(data.metrics.totalRevenuePiasters, lang),
                  },
                  {
                    label: lang === 'ar' ? 'إجمالي الطلبات' : 'Total Orders',
                    val: String(data.metrics.totalOrders),
                  },
                  {
                    label: lang === 'ar' ? 'الحسابات المسجلة' : 'Registered Accounts',
                    val: String(data.metrics.totalRegisteredAccounts),
                  },
                  {
                    label: lang === 'ar' ? 'قيمة المخزون المتاح' : 'Inventory Value',
                    val: formatEGP(data.metrics.inventoryValuePiasters, lang),
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-1"
                  >
                    <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">{kpi.label}</p>
                    <p className="text-lg font-semibold tabular-nums">{kpi.val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: lang === 'ar' ? 'قيد التنفيذ' : 'Pending', val: data.metrics.pendingOrders },
                  { label: lang === 'ar' ? 'تم التوصيل' : 'Delivered', val: data.metrics.deliveredOrders },
                  { label: lang === 'ar' ? 'إجمالي العملاء' : 'Total Customers', val: data.metrics.totalCustomers },
                  { label: lang === 'ar' ? 'المنتجات' : 'Products', val: data.metrics.totalProducts },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-1"
                  >
                    <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">{kpi.label}</p>
                    <p className="text-lg font-semibold tabular-nums">{kpi.val}</p>
                  </div>
                ))}
              </div>

              {data.lowStockVariants.length > 0 && (
                <div className="p-5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300/60 dark:border-amber-800/60 space-y-3">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 text-sm font-semibold">
                    <AlertTriangle className="w-4 h-4" />
                    <span>
                      {lang === 'ar' ? 'تنبيهات انخفاض المخزون' : 'Low-Stock Alerts'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    {data.lowStockVariants.map((v) => {
                      const prod = data.products.find((p) => p.id === v.productId);
                      return (
                        <div
                          key={v.id}
                          className="p-3 rounded-lg bg-white dark:bg-[#0C111B] border border-amber-200 dark:border-amber-900 flex justify-between gap-2"
                        >
                          <span className="font-semibold truncate">
                            {prod ? (lang === 'ar' ? prod.nameAr : prod.nameEn) : v.sku}
                          </span>
                          <span className="tabular-nums text-amber-700 dark:text-amber-400 shrink-0">
                            {v.availableStock} {lang === 'ar' ? 'متبقي' : 'left'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3">
                <h2 className="font-display text-xl font-semibold">
                  {lang === 'ar' ? 'أحدث الطلبات' : 'Recent Orders'}
                </h2>
                {data.orders.length === 0 ? (
                  <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar' ? 'لا توجد طلبات مسجلة بعد.' : 'No orders recorded yet.'}
                  </p>
                ) : (
                  <div className="divide-y divide-[#E5EDF7] dark:divide-[#1D273B] text-xs">
                    {data.orders.slice(0, 5).map((o) => (
                      <div key={o.id} className="py-2.5 flex items-center justify-between gap-4">
                        <span className="font-mono font-semibold">{o.orderNumber}</span>
                        <span className="truncate">{o.customerName}</span>
                        <span>{ORDER_STATUS_LABELS[o.orderStatus][lang]}</span>
                        <span className="tabular-nums font-semibold">
                          {formatEGP(o.totalPiasters, lang)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* B. SIMPLIFIED PRODUCTS & CATEGORIES */}
          {tab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold">
                    {lang === 'ar' ? 'المنتجات والفئات' : 'Products & Categories'}
                  </h2>
                  <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar'
                      ? 'أضف أي منتج بسهولة من خلال الاسم والسعر والكمية والصورة مباشرة.'
                      : 'Add or edit products quickly with name, EGP price, quantity, and photo.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowBulkImport((v) => !v);
                      setShowProductForm(false);
                    }}
                    className="h-10 px-4 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
                  >
                    <Upload className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                    <span>{lang === 'ar' ? 'استيراد CSV / JSON' : 'Bulk Import'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBulkImport(false);
                      if (showProductForm && !editingProductId) {
                        resetProductForm();
                      } else {
                        resetProductForm();
                        setShowProductForm(true);
                      }
                    }}
                    className="h-10 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'إضافة منتج جديد' : 'Add New Product'}</span>
                  </button>
                </div>
              </div>

              {showBulkImport && (
                <div className="p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#2E5278]/50 dark:border-[#C8DCF0]/50 space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-semibold">
                        {lang === 'ar'
                          ? 'الاستيراد الجماعي للمنتجات (CSV أو JSON)'
                          : 'Bulk Product Importer (CSV or JSON)'}
                      </h3>
                      <p className="text-[#4D5E75] dark:text-[#8FA0B8]">
                        {lang === 'ar'
                          ? 'ارفع ملف CSV / JSON أو الصق البيانات مباشرة لاستيراد عدة منتجات دفعة واحدة.'
                          : 'Upload a .csv / .json file or paste data directly to import multiple products.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => downloadBulkTemplate('csv')}
                        className="h-8 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] inline-flex items-center gap-1.5 hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'نموذج CSV' : 'CSV Template'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadBulkTemplate('json')}
                        className="h-8 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] inline-flex items-center gap-1.5 hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'نموذج JSON' : 'JSON Template'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="h-9 px-4 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-dashed border-[#2E5278] dark:border-[#C8DCF0] inline-flex items-center gap-2 cursor-pointer font-medium">
                      <Upload className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                      <span>
                        {lang === 'ar' ? 'اختر ملف CSV أو JSON' : 'Choose .csv or .json file'}
                      </span>
                      <input
                        type="file"
                        accept=".csv,.json,.txt"
                        onChange={handleBulkFileChange}
                        className="hidden"
                      />
                    </label>
                    {bulkRawText && (
                      <button
                        type="button"
                        onClick={() => {
                          setBulkRawText('');
                          setBulkSummary(null);
                        }}
                        className="text-[#64748B] dark:text-[#8FA0B8] hover:text-red-600 underline"
                      >
                        {lang === 'ar' ? 'مسح' : 'Clear'}
                      </button>
                    )}
                  </div>

                  <textarea
                    rows={5}
                    dir="ltr"
                    value={bulkRawText}
                    onChange={(e) => {
                      setBulkRawText(e.target.value);
                      setBulkSummary(null);
                    }}
                    placeholder={
                      'nameAr,nameEn,category,priceEgp,stock,imageUrl\n"منتج ١","Product 1","عام",450,20,"https://..."'
                    }
                    className="w-full p-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono text-[11px]"
                  />

                  {parsedBulk && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold">
                          {lang === 'ar'
                            ? `${parsedBulk.rows.length} منتج جاهز للاستيراد`
                            : `${parsedBulk.rows.length} ready to import`}
                        </span>
                        {parsedBulk.parseErrors.length > 0 && (
                          <span className="text-red-600 font-medium">
                            {parsedBulk.parseErrors.length} {lang === 'ar' ? 'تنبيه' : 'warnings'}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={bulkImporting || parsedBulk.rows.length === 0}
                        onClick={handleBulkImportSubmit}
                        className="h-10 px-6 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold disabled:opacity-40"
                      >
                        {bulkImporting
                          ? lang === 'ar'
                            ? 'جاري الاستيراد...'
                            : 'Importing...'
                          : lang === 'ar'
                            ? `استيراد ${parsedBulk.rows.length} منتج الآن`
                            : `Import ${parsedBulk.rows.length} Products`}
                      </button>
                    </div>
                  )}

                  {bulkSummary && (
                    <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300">
                      {lang === 'ar'
                        ? `تم استيراد ${bulkSummary.importedProducts} منتج بنجاح.`
                        : `Successfully imported ${bulkSummary.importedProducts} products.`}
                    </div>
                  )}
                </div>
              )}

              {/* Comprehensive Perfume Form (Full Control) */}
              {showProductForm && (
                <form
                  onSubmit={handleSaveSimpleProduct}
                  className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#2E5278]/60 dark:border-[#C8DCF0]/60 space-y-6 text-xs"
                >
                  <div className="flex items-center justify-between border-b border-[#E5EDF7] dark:border-[#1D273B] pb-3">
                    <h3 className="font-display text-xl font-semibold">
                      {editingProductId
                        ? lang === 'ar'
                          ? 'تعديل كامل تفاصيل العطر'
                          : 'Edit Full Perfume Details'
                        : lang === 'ar'
                          ? 'إضافة عطر جديد بكامل التفاصيل'
                          : 'Add New Perfume'}
                    </h3>
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="text-[#4D5E75] dark:text-[#8FA0B8] hover:underline"
                    >
                      {lang === 'ar' ? 'إغلاق' : 'Cancel'}
                    </button>
                  </div>

                  {/* 1. Identity, Bilingual Names, Description & Visibility */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'اسم العطر بالعربية *' : 'Perfume Name (AR) *'}
                      </label>
                      <input
                        required
                        value={pNameAr}
                        onChange={(e) => setPNameAr(e.target.value)}
                        placeholder={lang === 'ar' ? 'مثال: عود إمبيريال...' : 'Arabic name'}
                        className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'اسم العطر بالإنجليزية' : 'Perfume Name (EN)'}
                      </label>
                      <input
                        dir="ltr"
                        value={pNameEn}
                        onChange={(e) => setPNameEn(e.target.value)}
                        placeholder="e.g. Oud Imperial Extrait"
                        className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'القسم / الفئة' : 'Category'}
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          value={pCategoryId}
                          onChange={(e) => setPCategoryId(e.target.value)}
                          className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                        >
                          <option value="">
                            {lang === 'ar' ? 'بدون فئة / عام' : 'Uncategorized'}
                          </option>
                          {data.categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {lang === 'ar' ? c.nameAr : c.nameEn}
                            </option>
                          ))}
                        </select>
                        <input
                          value={pQuickNewCat}
                          onChange={(e) => setPQuickNewCat(e.target.value)}
                          placeholder={lang === 'ar' ? 'أو اسم قسم جديد...' : 'Or new category...'}
                          className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'التصنيف (رجالي/حريمي/جنسين)' : 'Gender'}
                      </label>
                      <select
                        value={pGender}
                        onChange={(e) => setPGender(e.target.value as 'men' | 'women' | 'unisex')}
                        className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      >
                        <option value="unisex">{lang === 'ar' ? 'للجنسين (Unisex)' : 'Unisex'}</option>
                        <option value="women">{lang === 'ar' ? 'حريمي (Women)' : 'For Women'}</option>
                        <option value="men">{lang === 'ar' ? 'رجالي (Men)' : 'For Men'}</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'الرابط المختصر (Slug)' : 'URL Slug'}
                      </label>
                      <input
                        dir="ltr"
                        value={pSlug}
                        onChange={(e) => setPSlug(e.target.value)}
                        placeholder="oud-imperial"
                        className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'الماركة / الدار' : 'Brand / House'}
                      </label>
                      <input
                        value={pBrand}
                        onChange={(e) => setPBrand(e.target.value)}
                        placeholder="VELVETO"
                        className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'العائلة العطرية' : 'Fragrance Family'}
                      </label>
                      <input
                        value={pFragranceFamily}
                        onChange={(e) => setPFragranceFamily(e.target.value)}
                        placeholder={lang === 'ar' ? 'مثال: شرقي خشبي · عود' : 'e.g. Oriental Woody'}
                        className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'التقييم الظاهر (1 – 5)' : 'Rating (1 – 5)'}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        step="0.1"
                        value={pRatingAvg}
                        onChange={(e) => setPRatingAvg(Number(e.target.value))}
                        className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] tabular-nums"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'الوصف بالعربية' : 'Arabic Description'}
                      </label>
                      <textarea
                        rows={2}
                        value={pDescAr}
                        onChange={(e) => setPDescAr(e.target.value)}
                        placeholder={lang === 'ar' ? 'اكتب وصفاً تفصيلياً للعطر...' : 'Arabic description'}
                        className="w-full p-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                    </div>

                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="block font-semibold">
                        {lang === 'ar' ? 'الوصف بالإنجليزية' : 'English Description'}
                      </label>
                      <textarea
                        rows={2}
                        dir="ltr"
                        value={pDescEn}
                        onChange={(e) => setPDescEn(e.target.value)}
                        placeholder="English description..."
                        className="w-full p-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                    </div>

                    <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap gap-4 pt-1">
                      <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                        <input type="checkbox" checked={pActive} onChange={(e) => setPActive(e.target.checked)} className="accent-[#2E5278] dark:accent-[#C8DCF0]" />
                        <span>{lang === 'ar' ? 'ظاهر ومفعّل في المتجر' : 'Active in Store'}</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                        <input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} className="accent-[#2E5278] dark:accent-[#C8DCF0]" />
                        <span>{lang === 'ar' ? 'مميز (Featured)' : 'Featured'}</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                        <input type="checkbox" checked={pBestSeller} onChange={(e) => setPBestSeller(e.target.checked)} className="accent-[#2E5278] dark:accent-[#C8DCF0]" />
                        <span>{lang === 'ar' ? 'الأكثر مبيعاً' : 'Best Seller'}</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                        <input type="checkbox" checked={pNewArrival} onChange={(e) => setPNewArrival(e.target.checked)} className="accent-[#2E5278] dark:accent-[#C8DCF0]" />
                        <span>{lang === 'ar' ? 'وصل حديثاً' : 'New Arrival'}</span>
                      </label>
                    </div>
                  </div>

                  {/* 2. Multi-size Bottle Variants, Discounts & Stock Quantities */}
                  <div className="space-y-2.5 pt-4 border-t border-[#E5EDF7] dark:border-[#1D273B]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="block font-semibold">
                        {lang === 'ar'
                          ? 'الأحجام، الأسعار، الخصومات والكميات (كل زجاجة)'
                          : 'Bottle Sizes, Prices, Discounts & Stock Quantities'}
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setPSizeRows((prev) => [
                            ...prev,
                            {
                              sizeMl: 150,
                              label: '150ml',
                              priceEgp: 3200,
                              discountEgp: 0,
                              stock: 10,
                              sku: '',
                              reservedStock: 0,
                              committedStock: 0,
                              lowStockThreshold: 3,
                              active: true,
                            },
                          ])
                        }
                        className="h-8 px-3 rounded-lg border border-[#2E5278] dark:border-[#C8DCF0] text-[#2E5278] dark:text-[#C8DCF0] font-semibold inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'إضافة حجم' : 'Add Size'}</span>
                      </button>
                    </div>
                    <div className="space-y-2">
                      {pSizeRows.map((row, idx) => {
                        const netEgp = Math.max(0, Number(row.priceEgp || 0) - Number(row.discountEgp || 0));
                        return (
                          <div
                            key={`${row.id || 'new'}-${idx}`}
                            className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end p-3 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B]"
                          >
                            <div className="sm:col-span-2">
                              <span className="block text-[10px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'الحجم (مل)' : 'Size (ml)'}
                              </span>
                              <input
                                type="number"
                                min={1}
                                value={row.sizeMl}
                                onChange={(e) => {
                                  const ml = Math.max(1, Number(e.target.value) || 1);
                                  setPSizeRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, sizeMl: ml, label: `${ml}ml` } : item,
                                    ),
                                  );
                                }}
                                className="w-full h-9 px-2 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums font-semibold"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <span className="block text-[10px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'المسمى' : 'Label'}
                              </span>
                              <input
                                value={row.label}
                                onChange={(e) =>
                                  setPSizeRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, label: e.target.value } : item,
                                    ),
                                  )
                                }
                                placeholder="100ml"
                                className="w-full h-9 px-2 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <span className="block text-[10px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'السعر (ج.م.)' : 'Price (EGP)'}
                              </span>
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                value={row.priceEgp}
                                onChange={(e) =>
                                  setPSizeRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, priceEgp: Number(e.target.value) } : item,
                                    ),
                                  )
                                }
                                className="w-full h-9 px-2 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums font-semibold"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <span className="block text-[10px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? `الخصم (صافي ${netEgp})` : `Discount (Net ${netEgp})`}
                              </span>
                              <input
                                type="number"
                                min={0}
                                step="0.5"
                                value={row.discountEgp}
                                onChange={(e) =>
                                  setPSizeRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, discountEgp: Number(e.target.value) } : item,
                                    ),
                                  )
                                }
                                className="w-full h-9 px-2 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums font-semibold"
                              />
                            </div>
                            <div className="sm:col-span-1">
                              <span className="block text-[10px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'الكمية' : 'Stock'}
                              </span>
                              <input
                                type="number"
                                min={0}
                                value={row.stock}
                                onChange={(e) =>
                                  setPSizeRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, stock: Number(e.target.value) } : item,
                                    ),
                                  )
                                }
                                className="w-full h-9 px-2 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums font-semibold"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <span className="block text-[10px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                SKU
                              </span>
                              <input
                                value={row.sku}
                                onChange={(e) =>
                                  setPSizeRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, sku: e.target.value } : item,
                                    ),
                                  )
                                }
                                placeholder={`NTH-${row.sizeMl}`}
                                className="w-full h-9 px-2 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] font-mono uppercase"
                              />
                            </div>
                            <div className="sm:col-span-1 flex items-center justify-end gap-1 h-9">
                              <input
                                type="checkbox"
                                checked={row.active !== false}
                                title={lang === 'ar' ? 'تفعيل الحجم' : 'Active'}
                                onChange={(e) =>
                                  setPSizeRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, active: e.target.checked } : item,
                                    ),
                                  )
                                }
                                className="accent-[#2E5278] dark:accent-[#C8DCF0]"
                              />
                              {pSizeRows.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (row.id) {
                                      setDeletedVariantIds((prev) => [...prev, row.id!]);
                                    }
                                    setPSizeRows((prev) => prev.filter((_, i) => i !== idx));
                                  }}
                                  className="text-red-600 p-1 hover:underline"
                                  aria-label="Remove size"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3. Unlimited Perfume Photos Manager */}
                  <div className="space-y-3 pt-4 border-t border-[#E5EDF7] dark:border-[#1D273B]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="block font-semibold">
                          {lang === 'ar'
                            ? `صور العطر (${pImages.filter((u) => u.trim()).length} صورة — أضف أي عدد بدون حد أقصى)`
                            : `Perfume Photos (${pImages.filter((u) => u.trim()).length} — Unlimited)`}
                        </label>
                        <p className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                          {lang === 'ar'
                            ? 'الصورة رقم ١ هي الغلاف الرئيسي. يمكنك رفع عدة صور دفعة واحدة أو إضافة روابط.'
                            : 'Image #1 is the primary cover. Upload multiple files at once or paste URLs.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="h-8 px-3 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#2E5278] dark:border-[#C8DCF0] text-[#2E5278] dark:text-[#C8DCF0] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'رفع صور من الجهاز' : 'Upload Photos'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleAddMultiProductImagesUpload}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setPImages((prev) => [...prev, ''])}
                          className="h-8 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] hover:border-[#2E5278] dark:hover:border-[#C8DCF0] font-semibold inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'إضافة خانة رابط' : 'Add Photo Slot'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {pImages.map((imgUrl, slotIdx) => (
                        <div
                          key={slotIdx}
                          className="p-2.5 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] flex items-center gap-2"
                        >
                          {imgUrl ? (
                            <img
                              src={imgUrl}
                              alt=""
                              className="w-11 h-11 rounded-lg object-cover border border-[#C5D3E3] dark:border-[#29354D] shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg border border-dashed border-[#C5D3E3] dark:border-[#29354D] flex items-center justify-center text-[#64748B] dark:text-[#8FA0B8] shrink-0">
                              <ImagePlus className="w-4 h-4" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0 space-y-1">
                            <span className="block text-[10px] font-semibold text-[#2E5278] dark:text-[#C8DCF0]">
                              {slotIdx === 0
                                ? lang === 'ar'
                                  ? 'صورة ١ (الغلاف الرئيسي)'
                                  : 'Photo 1 (Main Cover)'
                                : lang === 'ar'
                                  ? `صورة ${slotIdx + 1}`
                                  : `Photo ${slotIdx + 1}`}
                            </span>
                            <input
                              value={imgUrl}
                              onChange={(e) => {
                                const val = e.target.value;
                                setPImages((prev) => prev.map((u, i) => (i === slotIdx ? val : u)));
                              }}
                              dir="ltr"
                              placeholder="/src/assets/... or https://..."
                              className="w-full h-8 px-2.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-[11px]"
                            />
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {slotIdx > 0 && (
                              <button
                                type="button"
                                title={lang === 'ar' ? 'تقديم' : 'Move up'}
                                onClick={() =>
                                  setPImages((prev) => {
                                    const next = [...prev];
                                    [next[slotIdx - 1], next[slotIdx]] = [next[slotIdx], next[slotIdx - 1]];
                                    return next;
                                  })
                                }
                                className="p-1.5 rounded border border-[#C5D3E3] dark:border-[#29354D] hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                            )}
                            {slotIdx < pImages.length - 1 && (
                              <button
                                type="button"
                                title={lang === 'ar' ? 'تأخير' : 'Move down'}
                                onClick={() =>
                                  setPImages((prev) => {
                                    const next = [...prev];
                                    [next[slotIdx + 1], next[slotIdx]] = [next[slotIdx], next[slotIdx + 1]];
                                    return next;
                                  })
                                }
                                className="p-1.5 rounded border border-[#C5D3E3] dark:border-[#29354D] hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            )}
                            <label className="p-1.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] cursor-pointer hover:border-[#2E5278] dark:hover:border-[#C8DCF0]">
                              <Upload className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handleProductImageUpload(slotIdx, e)}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() =>
                                setPImages((prev) =>
                                  prev.length <= 1 ? [''] : prev.filter((_, i) => i !== slotIdx),
                                )
                              }
                              className="p-1.5 text-red-600 hover:underline"
                              aria-label="Remove image"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 4. Perfume Video(s) Manager */}
                  <div className="space-y-3 pt-4 border-t border-[#E5EDF7] dark:border-[#1D273B]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <label className="font-semibold inline-flex items-center gap-1.5">
                          <Film className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                          <span>
                            {lang === 'ar'
                              ? 'فيديوهات العطر (رابط MP4 / يوتيوب أو رفع فيديو من الجهاز)'
                              : 'Perfume Videos (MP4/YouTube URL or Upload Video)'}
                          </span>
                        </label>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="h-8 px-3 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#2E5278] dark:border-[#C8DCF0] text-[#2E5278] dark:text-[#C8DCF0] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                          <Video className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'رفع فيديو من الجهاز' : 'Upload Video'}</span>
                          <input
                            type="file"
                            accept="video/*"
                            onChange={(e) => handleProductVideoUpload(e)}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setPVideos((prev) => [...prev, ''])}
                          className="h-8 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] hover:border-[#2E5278] dark:hover:border-[#C8DCF0] font-semibold inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'إضافة رابط فيديو' : 'Add Video URL'}</span>
                        </button>
                      </div>
                    </div>

                    {pVideos.length > 0 && (
                      <div className="space-y-2.5">
                        {pVideos.map((vidUrl, vIdx) => (
                          <div
                            key={vIdx}
                            className="p-3 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] flex flex-wrap items-center gap-2"
                          >
                            <Film className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0] shrink-0" />
                            <input
                              value={vidUrl.startsWith('data:video/') ? '' : vidUrl}
                              onChange={(e) => {
                                const val = e.target.value;
                                setPVideos((prev) => prev.map((v, i) => (i === vIdx ? val : v)));
                              }}
                              dir="ltr"
                              placeholder={
                                vidUrl.startsWith('data:video/')
                                  ? lang === 'ar'
                                    ? 'فيديو مرفوع من الجهاز (جاهز)'
                                    : 'Uploaded local video ready'
                                  : 'https://youtube.com/... or https://.../perfume.mp4'
                              }
                              className="flex-1 min-w-[200px] h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-[11px]"
                            />
                            <label className="h-9 px-2.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] inline-flex items-center gap-1 cursor-pointer hover:border-[#2E5278] dark:hover:border-[#C8DCF0]">
                              <Upload className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                              <input
                                type="file"
                                accept="video/*"
                                onChange={(e) => handleProductVideoUpload(e, vIdx)}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => setPVideos((prev) => prev.filter((_, i) => i !== vIdx))}
                              className="p-2 text-red-600 hover:underline"
                              aria-label="Remove video"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 5. Fragrance Breakdown & Exact Percentages Editor */}
                  <div className="pt-4 border-t border-[#E5EDF7] dark:border-[#1D273B] space-y-4">
                    <button
                      type="button"
                      onClick={() => setShowFragranceEditor((v) => !v)}
                      className="w-full flex items-center justify-between text-xs font-semibold text-[#0B1220] dark:text-[#EFF4FA]"
                    >
                      <span className="inline-flex items-center gap-2 text-[#2E5278] dark:text-[#C8DCF0]">
                        <Sparkles className="w-4 h-4" />
                        <span>
                          {lang === 'ar'
                            ? 'أقسام ونسب العطر الكاملة (النسب المئوية، الثبات، الفوحان، النهار/الليل، الفصول، المكونات)'
                            : 'Fragrance Ratios & Breakdown (Accords %, Longevity, Day/Night, Seasons & Notes)'}
                        </span>
                      </span>
                      {showFragranceEditor ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {showFragranceEditor && (
                      <div className="p-4 rounded-xl bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5">
                        {/* Quick 1-click Presets */}
                        <div className="space-y-2">
                          <p className="text-[11px] font-semibold text-[#4D5E75] dark:text-[#8FA0B8]">
                            {lang === 'ar'
                              ? 'تعبئة سريعة من قالب عطر جاهز (يمكنك تعديل كل نسبة بحرية):'
                              : 'Quick Fragrance Preset (fully editable below):'}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {FRAGRANCE_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => applyFragrancePreset(preset.id)}
                                className="px-3 py-1.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] hover:border-[#2E5278] dark:hover:border-[#C8DCF0] text-[11px] font-semibold"
                              >
                                {lang === 'ar' ? preset.labelAr : preset.labelEn}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* 1. Main Accords (Bilingual + Color + Slider + Exact Number %) */}
                        <div className="space-y-2.5 pt-2 border-t border-[#D8E2EE] dark:border-[#1D273B]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="font-semibold">
                              {lang === 'ar'
                                ? 'نسب الاتفاقات الرئيسية (Main Accords %)'
                                : 'Main Accords Ratios (%)'}
                            </label>
                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value={accordPresetPick}
                                onChange={(e) => setAccordPresetPick(e.target.value)}
                                className="h-9 px-2.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              >
                                {ACCORD_PRESETS.map((ap) => (
                                  <option key={ap.key} value={ap.key}>
                                    {lang === 'ar' ? `${ap.nameAr} (${ap.nameEn})` : ap.nameEn}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => {
                                  const picked = ACCORD_PRESETS.find(
                                    (ap) => ap.key === accordPresetPick,
                                  );
                                  if (!picked) return;
                                  setPFragranceProfile((prev) => ({
                                    ...prev,
                                    accords: [
                                      ...prev.accords,
                                      {
                                        nameAr: picked.nameAr,
                                        nameEn: picked.nameEn,
                                        strength: 70,
                                        color: picked.color,
                                      },
                                    ],
                                  }));
                                }}
                                className="h-9 px-3 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold inline-flex items-center gap-1"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
                              </button>
                            </div>
                          </div>

                          <div className="space-y-2">
                            {pFragranceProfile.accords.map((acc, idx) => (
                              <div
                                key={`${acc.nameEn}-${idx}`}
                                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B]"
                              >
                                <div className="sm:col-span-5 flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={acc.color}
                                    onChange={(e) =>
                                      setPFragranceProfile((prev) => ({
                                        ...prev,
                                        accords: prev.accords.map((item, i) =>
                                          i === idx ? { ...item, color: e.target.value } : item,
                                        ),
                                      }))
                                    }
                                    className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent shrink-0"
                                  />
                                  <input
                                    value={acc.nameAr}
                                    onChange={(e) =>
                                      setPFragranceProfile((prev) => ({
                                        ...prev,
                                        accords: prev.accords.map((item, i) =>
                                          i === idx ? { ...item, nameAr: e.target.value } : item,
                                        ),
                                      }))
                                    }
                                    placeholder="عربي"
                                    className="w-1/2 h-8 px-2 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                                  />
                                  <input
                                    dir="ltr"
                                    value={acc.nameEn}
                                    onChange={(e) =>
                                      setPFragranceProfile((prev) => ({
                                        ...prev,
                                        accords: prev.accords.map((item, i) =>
                                          i === idx ? { ...item, nameEn: e.target.value } : item,
                                        ),
                                      }))
                                    }
                                    placeholder="English"
                                    className="w-1/2 h-8 px-2 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                                  />
                                </div>
                                <div className="sm:col-span-6 flex items-center gap-2">
                                  <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={acc.strength}
                                    onChange={(e) =>
                                      setPFragranceProfile((prev) => ({
                                        ...prev,
                                        accords: prev.accords.map((item, i) =>
                                          i === idx
                                            ? { ...item, strength: Number(e.target.value) }
                                            : item,
                                        ),
                                      }))
                                    }
                                    className="flex-1 accent-[#2E5278] dark:accent-[#C8DCF0]"
                                  />
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={acc.strength}
                                    onChange={(e) =>
                                      setPFragranceProfile((prev) => ({
                                        ...prev,
                                        accords: prev.accords.map((item, i) =>
                                          i === idx
                                            ? {
                                                ...item,
                                                strength: Math.min(
                                                  100,
                                                  Math.max(0, Number(e.target.value) || 0),
                                                ),
                                              }
                                            : item,
                                        ),
                                      }))
                                    }
                                    className="w-16 h-8 px-2 text-center rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono tabular-nums font-semibold"
                                  />
                                  <span className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">%</span>
                                </div>
                                <div className="sm:col-span-1 text-end">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPFragranceProfile((prev) => ({
                                        ...prev,
                                        accords: prev.accords.filter((_, i) => i !== idx),
                                      }))
                                    }
                                    className="text-red-600 p-1 hover:underline"
                                    aria-label="Remove accord"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <input
                                type="color"
                                value={customAccordColor}
                                onChange={(e) => setCustomAccordColor(e.target.value)}
                                className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent"
                              />
                              <input
                                value={customAccordNameAr}
                                onChange={(e) => setCustomAccordNameAr(e.target.value)}
                                placeholder={lang === 'ar' ? 'اسم الاتفاق بالعربية' : 'Accord (AR)'}
                                className="flex-1 min-w-[140px] h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              />
                              <input
                                dir="ltr"
                                value={customAccordNameEn}
                                onChange={(e) => setCustomAccordNameEn(e.target.value)}
                                placeholder="Accord Name (EN)"
                                className="flex-1 min-w-[140px] h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const ar = customAccordNameAr.trim() || customAccordNameEn.trim();
                                  const en = customAccordNameEn.trim() || customAccordNameAr.trim();
                                  if (!ar) return;
                                  setPFragranceProfile((prev) => ({
                                    ...prev,
                                    accords: [
                                      ...prev.accords,
                                      {
                                        nameAr: ar,
                                        nameEn: en,
                                        strength: 75,
                                        color: customAccordColor,
                                      },
                                    ],
                                  }));
                                  setCustomAccordNameAr('');
                                  setCustomAccordNameEn('');
                                }}
                                className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] hover:border-[#2E5278] dark:hover:border-[#C8DCF0] font-semibold"
                              >
                                {lang === 'ar' ? '+ إضافة اتفاق مخصص' : '+ Custom Accord'}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* 2 & 3. Longevity, Sillage & Exact Day/Night Split */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#D8E2EE] dark:border-[#1D273B]">
                          <div className="space-y-1">
                            <label className="block font-semibold">
                              {lang === 'ar' ? 'الثبات (ساعات)' : 'Longevity (hours)'}
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={48}
                              value={pFragranceProfile.longevityHours}
                              onChange={(e) =>
                                setPFragranceProfile((prev) => ({
                                  ...prev,
                                  longevityHours: Math.min(48, Math.max(1, Number(e.target.value) || 1)),
                                }))
                              }
                              className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums font-semibold"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="block font-semibold">
                              {lang === 'ar' ? 'الفوحان (Sillage)' : 'Sillage'}
                            </label>
                            <select
                              value={pFragranceProfile.sillage}
                              onChange={(e) =>
                                setPFragranceProfile((prev) => ({
                                  ...prev,
                                  sillage: e.target.value as SillageLevel,
                                }))
                              }
                              className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                            >
                              {SILLAGE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {lang === 'ar' ? opt.labelAr : opt.labelEn}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="space-y-1">
                            <label className="block font-semibold tabular-nums">
                              {lang === 'ar'
                                ? `نهاري ${pFragranceProfile.dayPercent}% · ليلي ${100 - pFragranceProfile.dayPercent}%`
                                : `Day ${pFragranceProfile.dayPercent}% · Night ${100 - pFragranceProfile.dayPercent}%`}
                            </label>
                            <div className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                value={pFragranceProfile.dayPercent}
                                onChange={(e) =>
                                  setPFragranceProfile((prev) => ({
                                    ...prev,
                                    dayPercent: Number(e.target.value),
                                  }))
                                }
                                className="flex-1 accent-[#2E5278] dark:accent-[#C8DCF0]"
                              />
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={pFragranceProfile.dayPercent}
                                onChange={(e) =>
                                  setPFragranceProfile((prev) => ({
                                    ...prev,
                                    dayPercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                                  }))
                                }
                                className="w-14 h-7 px-1.5 text-center rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono tabular-nums"
                              />
                            </div>
                          </div>
                        </div>

                        {/* 4. Seasons Percentages */}
                        <div className="space-y-2 pt-2 border-t border-[#D8E2EE] dark:border-[#1D273B]">
                          <label className="block font-semibold">
                            {lang === 'ar' ? 'نسب الفصول المناسبة (Seasons %)' : 'Seasons Suitability (%)'}
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            {(
                              [
                                { key: 'winter', labelAr: 'شتاء', labelEn: 'Winter', color: '#559CE0' },
                                { key: 'spring', labelAr: 'ربيع', labelEn: 'Spring', color: '#8AD153' },
                                { key: 'summer', labelAr: 'صيف', labelEn: 'Summer', color: '#E8B923' },
                                { key: 'autumn', labelAr: 'خريف', labelEn: 'Autumn', color: '#DA6C27' },
                              ] as const
                            ).map((s) => (
                              <div
                                key={s.key}
                                className="p-2.5 rounded-lg bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-1.5"
                              >
                                <div className="flex items-center justify-between font-semibold gap-2">
                                  <span style={{ color: s.color }}>
                                    {lang === 'ar' ? s.labelAr : s.labelEn}
                                  </span>
                                  <div className="flex items-center gap-1">
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      value={pFragranceProfile.seasons[s.key]}
                                      onChange={(e) =>
                                        setPFragranceProfile((prev) => ({
                                          ...prev,
                                          seasons: {
                                            ...prev.seasons,
                                            [s.key]: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                                          },
                                        }))
                                      }
                                      className="w-14 h-7 px-1 text-center rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono tabular-nums"
                                    />
                                    <span className="text-[11px]">%</span>
                                  </div>
                                </div>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={pFragranceProfile.seasons[s.key]}
                                  onChange={(e) =>
                                    setPFragranceProfile((prev) => ({
                                      ...prev,
                                      seasons: {
                                        ...prev.seasons,
                                        [s.key]: Number(e.target.value),
                                      },
                                    }))
                                  }
                                  className="w-full accent-[#2E5278] dark:accent-[#C8DCF0]"
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 5. Bilingual Perfume Notes (Top, Heart, Base - Both AR & EN) */}
                        <div className="space-y-3 pt-2 border-t border-[#D8E2EE] dark:border-[#1D273B]">
                          <label className="block font-semibold">
                            {lang === 'ar'
                              ? 'مكونات ونوتات العطر بالعربية والإنجليزية (افصل بينها بفاصلة ،)'
                              : 'Fragrance Notes (AR & EN, comma separated)'}
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <span className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'نوتات المقدمة — عربي' : 'Top Notes (AR)'}
                              </span>
                              <input
                                value={pTopNotesArText}
                                onChange={(e) => setPTopNotesArText(e.target.value)}
                                placeholder="كمأة، برغموت، ياسمين"
                                className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              />
                            </div>
                            <div className="space-y-1">
                              <span className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'نوتات المقدمة — إنجليزي' : 'Top Notes (EN)'}
                              </span>
                              <input
                                dir="ltr"
                                value={pTopNotesEnText}
                                onChange={(e) => setPTopNotesEnText(e.target.value)}
                                placeholder="Truffle, Bergamot, Jasmine"
                                className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              />
                            </div>

                            <div className="space-y-1">
                              <span className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'نوتات القلب — عربي' : 'Heart Notes (AR)'}
                              </span>
                              <input
                                value={pMiddleNotesArText}
                                onChange={(e) => setPMiddleNotesArText(e.target.value)}
                                placeholder="أوركيد، توابل دافئة"
                                className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              />
                            </div>
                            <div className="space-y-1">
                              <span className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'نوتات القلب — إنجليزي' : 'Heart Notes (EN)'}
                              </span>
                              <input
                                dir="ltr"
                                value={pMiddleNotesEnText}
                                onChange={(e) => setPMiddleNotesEnText(e.target.value)}
                                placeholder="Orchid, Spicy Notes"
                                className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              />
                            </div>

                            <div className="space-y-1">
                              <span className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'نوتات القاعدة — عربي' : 'Base Notes (AR)'}
                              </span>
                              <input
                                value={pBaseNotesArText}
                                onChange={(e) => setPBaseNotesArText(e.target.value)}
                                placeholder="شوكولاتة داكنة، باتشولي، فانيليا"
                                className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              />
                            </div>
                            <div className="space-y-1">
                              <span className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'نوتات القاعدة — إنجليزي' : 'Base Notes (EN)'}
                              </span>
                              <input
                                dir="ltr"
                                value={pBaseNotesEnText}
                                onChange={(e) => setPBaseNotesEnText(e.target.value)}
                                placeholder="Dark Chocolate, Patchouli, Vanilla"
                                className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      className="h-11 px-7 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold text-sm inline-flex items-center gap-2"
                    >
                      <Save className="w-4 h-4" />
                      <span>
                        {editingProductId
                          ? lang === 'ar'
                            ? 'حفظ تعديلات العطر بشكل دائم'
                            : 'Save Changes Permanently'
                          : lang === 'ar'
                            ? 'نشر العطر في المتجر'
                            : 'Publish Perfume'}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {/* Products Table */}
              <div className="rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] overflow-x-auto">
                {data.products.length === 0 ? (
                  <div className="p-8 text-center space-y-2">
                    <p className="text-sm font-semibold">
                      {lang === 'ar' ? 'لا توجد منتجات مضافة حتى الآن' : 'No products added yet'}
                    </p>
                    <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                      {lang === 'ar'
                        ? 'اضغط على "إضافة منتج جديد" لإضافة أول منتج في دقائق.'
                        : 'Click "Add New Product" to publish your first product.'}
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="border-b border-[#E5EDF7] dark:border-[#1D273B] text-[#4D5E75] dark:text-[#8FA0B8]">
                      <tr>
                        <th className="p-3 text-start">{lang === 'ar' ? 'المنتج' : 'Product'}</th>
                        <th className="p-3 text-start">{lang === 'ar' ? 'الفئة' : 'Category'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'السعر' : 'Price'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'المخزون' : 'Stock'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'إجراء' : 'Action'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EDF7] dark:divide-[#1D273B]">
                      {data.products.map((p) => {
                        const pVars = data.variants
                          .filter((v) => v.productId === p.id)
                          .sort((a, b) => a.sizeMl - b.sizeMl);
                        const minPrice = pVars.length
                          ? Math.min(...pVars.map((v) => v.pricePiasters))
                          : 0;
                        const maxPrice = pVars.length
                          ? Math.max(...pVars.map((v) => v.pricePiasters))
                          : 0;
                        const totalStock = pVars.reduce((acc, v) => acc + v.availableStock, 0);
                        const cat = data.categories.find((c) => c.id === p.categoryId);
                        return (
                          <tr key={p.id} className="hover:bg-[#F3F6FA]/70 dark:hover:bg-[#131A28]">
                            <td className="p-3">
                              <div className="flex items-center gap-3">
                                {p.images[0] ? (
                                  <img
                                    src={p.images[0]}
                                    alt=""
                                    className="w-10 h-10 rounded-lg object-cover border border-[#D8E2EE] dark:border-[#29354D] shrink-0"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded-lg bg-[#F3F6FA] dark:bg-[#162033] border border-[#D8E2EE] dark:border-[#29354D] flex items-center justify-center shrink-0">
                                    <Package className="w-4 h-4 text-[#64748B] dark:text-[#8FA0B8]" />
                                  </div>
                                )}
                                <div>
                                  <p className="font-semibold text-sm">
                                    {lang === 'ar' ? p.nameAr : p.nameEn}
                                  </p>
                                  <p className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                    {pVars.map((v) => v.label).join(' · ') || '—'}
                                    {p.images.length > 0 ? ` (${p.images.length} ${lang === 'ar' ? 'صور' : 'photos'})` : ''}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="p-3 text-[#4D5E75] dark:text-[#8FA0B8]">
                              {cat ? (lang === 'ar' ? cat.nameAr : cat.nameEn) : '—'}
                            </td>
                            <td className="p-3 text-end tabular-nums font-semibold">
                              {pVars.length === 0
                                ? '—'
                                : minPrice === maxPrice
                                  ? formatEGP(minPrice, lang)
                                  : `${formatEGP(minPrice, lang)} – ${formatEGP(maxPrice, lang)}`}
                            </td>
                            <td className="p-3 text-end tabular-nums font-semibold">
                              <span
                                className={
                                  totalStock <= 0
                                    ? 'text-red-600'
                                    : totalStock <= 4
                                      ? 'text-amber-600'
                                      : 'text-emerald-700 dark:text-emerald-400'
                                }
                              >
                                {totalStock}
                              </span>
                            </td>
                            <td className="p-3 text-end space-x-3 rtl:space-x-reverse whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => startEditProduct(p)}
                                className="text-[#2E5278] dark:text-[#C8DCF0] hover:underline inline-flex items-center gap-1"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'تعديل' : 'Edit'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => adminFetch(`/api/admin/products/${p.id}`, 'DELETE')}
                                className="text-red-600 hover:underline inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Full Categories Manager (Create & Edit Names/Slug/Image/Sort/Active) */}
              <div className="p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4 text-xs">
                <div>
                  <h3 className="font-display text-lg font-semibold">
                    {lang === 'ar' ? 'الأقسام والفئات' : 'Categories'}
                  </h3>
                  <p className="text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar'
                      ? 'أضف أقساماً جديدة أو عدّل أسماء وصور وترتيب وتفعيل الأقسام الحالية بالكامل.'
                      : 'Create categories or edit names, images, sort order, and visibility of existing ones.'}
                  </p>
                </div>
                <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input
                    required
                    value={catNameAr}
                    onChange={(e) => setCatNameAr(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم القسم بالعربية' : 'Category Name (AR)'}
                    className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                  />
                  <input
                    value={catNameEn}
                    onChange={(e) => setCatNameEn(e.target.value)}
                    placeholder={lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Name'}
                    className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      dir="ltr"
                      value={catImageUrl}
                      onChange={(e) => setCatImageUrl(e.target.value)}
                      placeholder={lang === 'ar' ? 'رابط صورة القسم (اختياري)' : 'Image URL (optional)'}
                      className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                    />
                    <label className="h-10 px-2.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] inline-flex items-center cursor-pointer hover:border-[#2E5278] dark:hover:border-[#C8DCF0] shrink-0">
                      <Upload className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleSingleImageUpload(e, (url) => setCatImageUrl(url))}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold"
                  >
                    {lang === 'ar' ? '+ إضافة قسم' : '+ Add Category'}
                  </button>
                </form>

                {data.categories.length > 0 && (
                  <div className="divide-y divide-[#E5EDF7] dark:divide-[#1D273B]">
                    {data.categories
                      .slice()
                      .sort((a, b) => a.sortOrder - b.sortOrder)
                      .map((cat) => {
                        const catProducts = data.products.filter((p) => p.categoryId === cat.id);
                        const isEditingThisCat = editingCategoryId === cat.id && editCatDraft;
                        return (
                          <div key={cat.id} className="py-3 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                {cat.imageUrl && (
                                  <img
                                    src={cat.imageUrl}
                                    alt=""
                                    className="w-8 h-8 rounded object-cover border border-[#D8E2EE] dark:border-[#29354D]"
                                  />
                                )}
                                <div>
                                  <span className="font-semibold text-sm">
                                    {cat.nameAr} / {cat.nameEn}
                                  </span>
                                  <span className="mx-2 text-[#4D5E75] dark:text-[#8FA0B8]">·</span>
                                  <span className="text-[#4D5E75] dark:text-[#8FA0B8] tabular-nums">
                                    {catProducts.length} {lang === 'ar' ? 'منتج' : 'products'}
                                  </span>
                                  {!cat.active && (
                                    <span className="ms-2 text-amber-600 font-semibold">
                                      ({lang === 'ar' ? 'مخفي' : 'Hidden'})
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingThisCat) {
                                      setEditingCategoryId(null);
                                      setEditCatDraft(null);
                                    } else {
                                      setEditingCategoryId(cat.id);
                                      setEditCatDraft({ ...cat });
                                    }
                                  }}
                                  className="text-[#2E5278] dark:text-[#C8DCF0] hover:underline inline-flex items-center gap-1 font-semibold"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'تعديل القسم' : 'Edit'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    resetProductForm();
                                    setPCategoryId(cat.id);
                                    if (cat.slug === 'men' || cat.slug === 'women' || cat.slug === 'unisex') {
                                      setPGender(cat.slug);
                                    }
                                    setShowProductForm(true);
                                  }}
                                  className="text-[#2E5278] dark:text-[#C8DCF0] hover:underline inline-flex items-center gap-1 font-semibold"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'إضافة عطر هنا' : 'Add Perfume'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => adminFetch(`/api/admin/categories/${cat.id}`, 'DELETE')}
                                  className="text-red-600 hover:underline inline-flex items-center gap-1"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                                </button>
                              </div>
                            </div>

                            {isEditingThisCat && editCatDraft && (
                              <div className="p-3 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#2E5278]/50 dark:border-[#C8DCF0]/50 grid grid-cols-1 sm:grid-cols-6 gap-2 items-center">
                                <input
                                  value={editCatDraft.nameAr}
                                  onChange={(e) =>
                                    setEditCatDraft({ ...editCatDraft, nameAr: e.target.value })
                                  }
                                  placeholder="الاسم بالعربية"
                                  className="h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                                />
                                <input
                                  dir="ltr"
                                  value={editCatDraft.nameEn}
                                  onChange={(e) =>
                                    setEditCatDraft({ ...editCatDraft, nameEn: e.target.value })
                                  }
                                  placeholder="English Name"
                                  className="h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                                />
                                <input
                                  dir="ltr"
                                  value={editCatDraft.slug}
                                  onChange={(e) =>
                                    setEditCatDraft({ ...editCatDraft, slug: e.target.value })
                                  }
                                  placeholder="slug"
                                  className="h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] font-mono"
                                />
                                <div className="flex items-center gap-1">
                                  <input
                                    dir="ltr"
                                    value={editCatDraft.imageUrl || ''}
                                    onChange={(e) =>
                                      setEditCatDraft({ ...editCatDraft, imageUrl: e.target.value })
                                    }
                                    placeholder="Image URL"
                                    className="flex-1 min-w-0 h-9 px-2 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                                  />
                                  <label className="h-9 px-2 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] inline-flex items-center cursor-pointer">
                                    <Upload className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) =>
                                        handleSingleImageUpload(e, (url) =>
                                          setEditCatDraft((prev) =>
                                            prev ? { ...prev, imageUrl: url } : prev,
                                          ),
                                        )
                                      }
                                      className="hidden"
                                    />
                                  </label>
                                </div>
                                <div className="flex items-center gap-2">
                                  <input
                                    type="number"
                                    min={1}
                                    value={editCatDraft.sortOrder}
                                    onChange={(e) =>
                                      setEditCatDraft({
                                        ...editCatDraft,
                                        sortOrder: Number(e.target.value) || 1,
                                      })
                                    }
                                    className="w-16 h-9 px-2 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums"
                                  />
                                  <label className="inline-flex items-center gap-1 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={editCatDraft.active}
                                      onChange={(e) =>
                                        setEditCatDraft({ ...editCatDraft, active: e.target.checked })
                                      }
                                    />
                                    <span>{lang === 'ar' ? 'مفعّل' : 'Active'}</span>
                                  </label>
                                </div>
                                <button
                                  type="button"
                                  onClick={handleSaveCategoryEdit}
                                  className="h-9 px-3 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold inline-flex items-center justify-center gap-1"
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'حفظ القسم' : 'Save'}</span>
                                </button>
                              </div>
                            )}

                            {catProducts.length > 0 && (
                              <div className="flex flex-wrap gap-2">
                                {catProducts.map((p) => (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => startEditProduct(p)}
                                    className="px-2.5 py-1 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] hover:border-[#2E5278] dark:hover:border-[#C8DCF0] text-[11px] font-medium inline-flex items-center gap-1.5"
                                  >
                                    {p.images[0] && (
                                      <img
                                        src={p.images[0]}
                                        alt=""
                                        className="w-4 h-4 rounded object-cover"
                                      />
                                    )}
                                    <span>{lang === 'ar' ? p.nameAr : p.nameEn}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* C. ORDERS & PAYMENTS */}
          {tab === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 no-print">
                <h2 className="font-display text-2xl font-semibold">
                  {lang === 'ar' ? 'إدارة الطلبات والمدفوعات' : 'Orders & Payments'}
                </h2>
                <div className="w-full sm:w-auto flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder={lang === 'ar' ? 'بحث برقم الطلب أو الموبايل...' : 'Search order # or phone...'}
                    className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-xs w-full sm:w-52 min-w-0"
                  />
                  <select
                    value={orderFilter}
                    onChange={(e) => setOrderFilter(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-xs"
                  >
                    <option value="all">{lang === 'ar' ? 'كل الحالات' : 'All Statuses'}</option>
                    {Object.keys(ORDER_STATUS_LABELS).map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st as OrderStatus][lang]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={exportOrdersCsv}
                    className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {filteredOrders.map((ord) => {
                  const nextStates = VALID_ORDER_TRANSITIONS[ord.orderStatus] || [];
                  return (
                    <div
                      key={ord.id}
                      className="p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="font-mono text-sm font-semibold">{ord.orderNumber}</span>
                          <span className="mx-2">·</span>
                          <span className="font-semibold">{ord.customerName}</span>
                          <span className="mx-2">·</span>
                          <span className="font-mono">{ord.customerPhone}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[#2E5278] dark:text-[#C8DCF0] font-semibold">
                            {ORDER_STATUS_LABELS[ord.orderStatus][lang]}
                          </span>
                          <span className="font-semibold tabular-nums text-sm">
                            {formatEGP(ord.totalPiasters, lang)}
                          </span>
                        </div>
                      </div>

                      <div className="text-[#4D5E75] dark:text-[#8FA0B8]">
                        {ord.items.map((i) => `${lang === 'ar' ? i.productNameAr : i.productNameEn} ×${i.quantity}`).join(' · ')} —{' '}
                        {ord.governorate}, {ord.city}, {ord.area}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E5EDF7] dark:border-[#1D273B] no-print">
                        {nextStates.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              st === 'cancelled'
                                ? adminFetch(`/api/admin/orders/${ord.id}/cancel`, 'POST', {
                                    reason: 'Cancelled by administrator',
                                  }).catch((e) => notify(e.message, 'error'))
                                : adminFetch(`/api/admin/orders/${ord.id}/status`, 'POST', {
                                    status: st,
                                  }).catch((e) => notify(e.message, 'error'))
                            }
                            className="px-3 py-1.5 rounded-md border border-[#C5D3E3] dark:border-[#29354D] hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
                          >
                            → {ORDER_STATUS_LABELS[st][lang]}
                          </button>
                        ))}

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(ord);
                            setTimeout(() => window.print(), 150);
                          }}
                          className="px-3 py-1.5 rounded-md border border-[#C5D3E3] dark:border-[#29354D] inline-flex items-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'طباعة فاتورة' : 'Print Invoice'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedOrder && (
                <div className="p-6 rounded-xl bg-white text-black border border-neutral-300 space-y-3">
                  <div className="flex justify-between border-b pb-3">
                    <div>
                      <h3 className="font-display text-xl font-bold">{data.settings.storeNameEn}</h3>
                      <p className="text-xs">{data.settings.storeAddressEn}</p>
                    </div>
                    <div className="text-end text-xs font-mono">
                      <p>Invoice: {selectedOrder.orderNumber}</p>
                      <p>{new Date(selectedOrder.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <p className="text-xs">
                    <strong>Bill To:</strong> {selectedOrder.customerName} ({selectedOrder.customerPhone}) —{' '}
                    {selectedOrder.governorate}, {selectedOrder.city}, {selectedOrder.area},{' '}
                    {selectedOrder.street} #{selectedOrder.buildingNumber}
                  </p>
                  <div className="text-xs space-y-1">
                    {selectedOrder.items.map((item) => (
                      <div key={item.variantId} className="flex justify-between">
                        <span>
                          {item.productNameEn} ({item.sizeLabel}) × {item.quantity}
                        </span>
                        <span className="tabular-nums">{formatEGP(item.lineTotalPiasters, 'en')}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t pt-2 flex justify-between font-bold text-sm">
                    <span>Total</span>
                    <span>{formatEGP(selectedOrder.totalPiasters, 'en')}</span>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-2 text-xs no-print">
                <h3 className="font-semibold">
                  {lang === 'ar' ? 'إضافة ملاحظة داخلية للطلب' : 'Add Internal Order Note'}
                </h3>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={noteOrderId}
                    onChange={(e) => setNoteOrderId(e.target.value)}
                    className="sm:w-52 h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono"
                  >
                    {data.orders.map((ord) => (
                      <option key={ord.id} value={ord.id}>
                        {ord.orderNumber} — {ord.customerName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={internalNote}
                    onChange={(e) => setInternalNote(e.target.value)}
                    placeholder={lang === 'ar' ? 'اكتب الملاحظة الداخلية...' : 'Internal note...'}
                    className="flex-1 h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                  />
                  <button
                    type="button"
                    disabled={!noteOrderId || !internalNote.trim()}
                    onClick={() =>
                      noteOrderId &&
                      adminFetch(`/api/admin/orders/${noteOrderId}/note`, 'POST', {
                        note: internalNote,
                      }).then(() => {
                        setInternalNote('');
                        notify(lang === 'ar' ? 'تم حفظ الملاحظة' : 'Note saved', 'success');
                      })
                    }
                    className="h-9 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold disabled:opacity-50"
                  >
                    {lang === 'ar' ? 'حفظ الملاحظة' : 'Save Note'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* D. PRODUCT-CENTRIC INVENTORY MANAGEMENT */}
          {tab === 'inventory' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold">
                    {lang === 'ar' ? 'إدارة المخزون والكميات' : 'Product Inventory Control'}
                  </h2>
                  <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar'
                      ? 'تظهر جميع المنتجات المعروضة هنا. يتم خصم الكمية تلقائياً عند كل طلب ويمكنك تعديل الكمية مباشرة.'
                      : 'All storefront products appear here. Orders deduct stock automatically and you can edit quantities inline.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  {dirtyStockVariants.length > 0 && (
                    <button
                      type="button"
                      disabled={savingAll}
                      onClick={handleSaveAllPendingChanges}
                      className="h-9 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'ar'
                          ? `حفظ كل الكميات (${dirtyStockVariants.length})`
                          : `Save All (${dirtyStockVariants.length})`}
                      </span>
                    </button>
                  )}
                  <input
                    type="text"
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    placeholder={lang === 'ar' ? 'بحث باسم المنتج...' : 'Search product name...'}
                    className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-xs w-full sm:w-64 min-w-0"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] overflow-x-auto">
                {inventoryRows.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar'
                      ? 'لا توجد منتجات حالياً. أضف منتجاتك من قسم "المنتجات والفئات".'
                      : 'No products in inventory yet.'}
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="border-b border-[#E5EDF7] dark:border-[#1D273B] text-[#4D5E75] dark:text-[#8FA0B8]">
                      <tr>
                        <th className="p-3 text-start">{lang === 'ar' ? 'المنتج' : 'Product'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'السعر' : 'Price'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'محجوز لطلبات' : 'Reserved'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'تم طلبه' : 'Committed'}</th>
                        <th className="p-3 text-center">{lang === 'ar' ? 'تعديل الكمية المتاحة' : 'Edit Available Qty'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EDF7] dark:divide-[#1D273B]">
                      {inventoryRows.flatMap(({ product, variants: pVars }) =>
                        pVars.map((v) => {
                          const draftVal =
                            stockDrafts[v.id] !== undefined ? stockDrafts[v.id] : v.availableStock;
                          const dirty = draftVal !== v.availableStock;
                          return (
                            <tr key={v.id} className="hover:bg-[#F3F6FA]/70 dark:hover:bg-[#131A28]">
                              <td className="p-3">
                                <div className="flex items-center gap-3">
                                  {product.images[0] ? (
                                    <img
                                      src={product.images[0]}
                                      alt=""
                                      className="w-10 h-10 rounded-lg object-cover border border-[#D8E2EE] dark:border-[#29354D] shrink-0"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-lg bg-[#F3F6FA] dark:bg-[#162033] border border-[#D8E2EE] dark:border-[#29354D] flex items-center justify-center shrink-0">
                                      <Box className="w-4 h-4 text-[#64748B] dark:text-[#8FA0B8]" />
                                    </div>
                                  )}
                                  <div>
                                    <p className="font-semibold text-sm">
                                      {lang === 'ar' ? product.nameAr : product.nameEn}
                                    </p>
                                    <p className="text-[11px] font-mono text-[#4D5E75] dark:text-[#8FA0B8]">
                                      {v.sku}
                                      {pVars.length > 1 ? ` · ${v.label}` : ''}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="p-3 text-end tabular-nums">
                                {formatEGP(v.pricePiasters, lang)}
                              </td>
                              <td className="p-3 text-end tabular-nums text-amber-600 font-semibold">
                                {v.reservedStock}
                              </td>
                              <td className="p-3 text-end tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                                {v.committedStock}
                              </td>
                              <td className="p-3">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={savingVariantId === v.id || draftVal <= 0}
                                    onClick={() => {
                                      const next = Math.max(0, draftVal - 1);
                                      setStockDrafts((prev) => ({ ...prev, [v.id]: next }));
                                      handleSetVariantStock(v.id, next, 'Quick -1 stepper');
                                    }}
                                    aria-label="Decrease quantity"
                                    className="w-8 h-8 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] flex items-center justify-center hover:border-[#2E5278] dark:hover:border-[#C8DCF0] disabled:opacity-40"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <input
                                    type="number"
                                    min={0}
                                    value={draftVal}
                                    onChange={(e) =>
                                      setStockDrafts((prev) => ({
                                        ...prev,
                                        [v.id]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                                      }))
                                    }
                                    className="w-20 h-8 px-2 text-center rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] tabular-nums font-semibold"
                                  />
                                  <button
                                    type="button"
                                    disabled={savingVariantId === v.id}
                                    onClick={() => {
                                      const next = draftVal + 1;
                                      setStockDrafts((prev) => ({ ...prev, [v.id]: next }));
                                      handleSetVariantStock(v.id, next, 'Quick +1 stepper');
                                    }}
                                    aria-label="Increase quantity"
                                    className="w-8 h-8 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] flex items-center justify-center hover:border-[#2E5278] dark:hover:border-[#C8DCF0] disabled:opacity-40"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={savingVariantId === v.id || !dirty}
                                    onClick={() =>
                                      handleSetVariantStock(v.id, draftVal, 'Admin direct quantity edit')
                                    }
                                    className="h-8 px-3 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold disabled:opacity-35"
                                  >
                                    {lang === 'ar' ? 'حفظ' : 'Save'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        }),
                      )}
                    </tbody>
                  </table>
                )}
              </div>

              <div className="p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3 text-xs">
                <h3 className="font-semibold flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                  <span>{lang === 'ar' ? 'سجل حركات المخزون (الخصم التلقائي والتعديلات)' : 'Inventory Audit Ledger'}</span>
                </h3>
                {data.inventoryLogs.length === 0 ? (
                  <p className="text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar'
                      ? 'سيظهر هنا سجل كل خصم تلقائي عند تنفيذ الطلبات أو تعديل للكمية.'
                      : 'Order deductions and manual stock edits will appear here.'}
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {data.inventoryLogs.map((log) => (
                      <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 border-b border-[#E5EDF7]/60 dark:border-[#1D273B]">
                        <span className="font-mono break-all">
                          {log.sku} ({log.delta >= 0 ? `+${log.delta}` : log.delta}) — {log.reason}
                        </span>
                        <span className="tabular-nums text-[#4D5E75] dark:text-[#8FA0B8]">
                          {lang === 'ar' ? 'المتاح:' : 'Avail:'} {log.balanceAvailable} /{' '}
                          {lang === 'ar' ? 'محجوز:' : 'Res:'} {log.balanceReserved} /{' '}
                          {lang === 'ar' ? 'مؤكد:' : 'Sold:'} {log.balanceCommitted}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* E. CUSTOMERS (COUNTER + NEW SIGN-IN ALERTS + DIRECTORY) */}
          {tab === 'customers' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-semibold">
                  {lang === 'ar' ? 'الحسابات المسجلة والعملاء' : 'Registered Accounts & Customers'}
                </h2>
                {unseenCustomerList.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      adminFetch('/api/admin/customers/mark-seen', 'POST', {}).then(() =>
                        notify(lang === 'ar' ? 'تم تحديد الحسابات الجديدة كمقروءة' : 'Marked as reviewed', 'success'),
                      )
                    }
                    className="h-9 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'تمت مراجعة الحسابات الجديدة' : 'Mark New Accounts Seen'}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-1">
                  <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar' ? 'عداد الحسابات المسجلة دخول' : 'Registered Accounts Counter'}
                  </p>
                  <p className="text-2xl font-semibold tabular-nums">
                    {data.metrics.totalRegisteredAccounts}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-1">
                  <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar' ? 'حسابات جديدة لم تُراجع' : 'New Unreviewed Accounts'}
                  </p>
                  <p className="text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                    {data.metrics.unseenNewCustomers}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-1">
                  <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar' ? 'إجمالي العملاء (الطلبات + المسجلين)' : 'Total Unique Customers'}
                  </p>
                  <p className="text-2xl font-semibold tabular-nums">
                    {data.metrics.totalCustomers}
                  </p>
                </div>
              </div>

              {unseenCustomerList.length > 0 && (
                <div className="p-5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 space-y-3 text-xs">
                  <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-semibold">
                    <BellRing className="w-4 h-4" />
                    <span>
                      {lang === 'ar'
                        ? `تنبيه: سجل دخول ${unseenCustomerList.length} حساب جديد على الموقع`
                        : `Alert: ${unseenCustomerList.length} new customer account(s) signed in`}
                    </span>
                  </div>
                  <div className="divide-y divide-amber-200/70 dark:divide-amber-800/50">
                    {unseenCustomerList.map((nc) => (
                      <div key={nc.uid} className="py-2 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold">{nc.displayName}</span>
                          <span className="mx-2">·</span>
                          <span className="font-mono">{nc.email}</span>
                        </div>
                        <span className="text-[11px] tabular-nums text-amber-800 dark:text-amber-300">
                          {new Date(nc.firstLoginAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] overflow-x-auto">
                {unifiedCustomers.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {lang === 'ar'
                      ? 'لا توجد حسابات مسجلة أو عملاء حتى الآن.'
                      : 'No signed-in customer accounts or orders recorded yet.'}
                  </div>
                ) : (
                  <table className="w-full text-xs">
                    <thead className="border-b border-[#E5EDF7] dark:border-[#1D273B] text-[#4D5E75] dark:text-[#8FA0B8]">
                      <tr>
                        <th className="p-3 text-start">{lang === 'ar' ? 'العميل' : 'Customer'}</th>
                        <th className="p-3 text-start">{lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}</th>
                        <th className="p-3 text-start">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'مرات الدخول' : 'Sign-ins'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'الطلبات' : 'Orders'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'نقاط الولاء' : 'Points'}</th>
                        <th className="p-3 text-end">{lang === 'ar' ? 'إجمالي المشتريات' : 'Spent'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EDF7] dark:divide-[#1D273B]">
                      {unifiedCustomers.map((c) => (
                        <tr key={c.email} className="hover:bg-[#F3F6FA]/70 dark:hover:bg-[#131A28]">
                          <td className="p-3 font-semibold">
                            <span>{c.name}</span>
                            {c.isNewUnseen && (
                              <span className="ms-2 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                {lang === 'ar' ? '• حساب جديد' : '• New'}
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-mono">{c.email}</td>
                          <td className="p-3 text-[#4D5E75] dark:text-[#8FA0B8]">
                            {c.isRegistered
                              ? lang === 'ar'
                                ? 'حساب مسجل'
                                : 'Registered'
                              : lang === 'ar'
                                ? 'طلب ضيف'
                                : 'Guest Order'}
                          </td>
                          <td className="p-3 text-end tabular-nums">{c.loginCount}</td>
                          <td className="p-3 text-end tabular-nums">{c.orders}</td>
                          <td className="p-3 text-end tabular-nums font-semibold text-[#2E5278] dark:text-[#C8DCF0]">
                            {c.loyaltyPoints}
                          </td>
                          <td className="p-3 text-end tabular-nums font-semibold">
                            {formatEGP(c.spentPiasters, lang)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* G. SHIPPING GOVERNORATES & AUTO-POPULATED CENTERS */}
          {tab === 'shipping' && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold">
                  {lang === 'ar' ? 'إدارة الشحن والمحافظات والمراكز' : 'Egypt Governorates & Centers Shipping'}
                </h2>
                <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar'
                    ? 'حدد السعر الافتراضي للمحافظة أو افتح قسم المراكز لتخصيص سعر التوصيل أو إيقاف مركز معين.'
                    : 'Manage default rates per governorate or expand any governorate to configure or pause individual centers.'}
                </p>
              </div>

              {/* Add Governorate Form */}
              <form
                onSubmit={handleAddGovernorate}
                className="p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#2E5278]/50 dark:border-[#C8DCF0]/50 space-y-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                    <span>{lang === 'ar' ? 'إضافة محافظة / منطقة توصيل جديدة' : 'Add Governorate'}</span>
                  </h3>
                  {previewAutoCentersCount > 0 && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                      {lang === 'ar'
                        ? `سيتم تعبئة ${previewAutoCentersCount} مركز ومنطقة تلقائياً`
                        : `Auto-fills ${previewAutoCentersCount} official centers`}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={selectedEgyptTemplateId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedEgyptTemplateId(val);
                      const tmpl = EGYPT_GOVERNORATES.find((g) => g.id === val);
                      if (tmpl) {
                        setNewGovAr(tmpl.governorateAr);
                        setNewGovEn(tmpl.governorateEn);
                        setNewGovFeeEgp(piastersToEgpNumber(tmpl.defaultFeePiasters));
                        setNewGovDaysAr(tmpl.estimatedDaysAr);
                        setNewGovDaysEn(tmpl.estimatedDaysEn);
                      }
                    }}
                    className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                  >
                    <option value="">
                      {lang === 'ar'
                        ? 'اختر محافظة مصرية للتعبئة التلقائية...'
                        : 'Select an Egyptian governorate...'}
                    </option>
                    {unusedGovernorateTemplates.map((g) => (
                      <option key={g.id} value={g.id}>
                        {lang === 'ar'
                          ? `${g.governorateAr} (${g.centers.length} مركز)`
                          : `${g.governorateEn} (${g.centers.length} centers)`}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={newGovAr}
                    onChange={(e) => setNewGovAr(e.target.value)}
                    placeholder={lang === 'ar' ? 'اسم المحافظة بالعربية' : 'Governorate (AR)'}
                    className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                  />
                  <input
                    value={newGovEn}
                    onChange={(e) => setNewGovEn(e.target.value)}
                    placeholder={lang === 'ar' ? 'الاسم بالإنجليزية (اختياري)' : 'Governorate (EN)'}
                    className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                      {lang === 'ar' ? 'سعر الشحن الافتراضي (ج.م.)' : 'Default Fee (EGP)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newGovFeeEgp}
                      onChange={(e) => setNewGovFeeEgp(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                      {lang === 'ar' ? 'حد الشحن المجاني (ج.م.)' : 'Free Shipping Over (EGP)'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={newGovThresholdEgp}
                      onChange={(e) => setNewGovThresholdEgp(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                      {lang === 'ar' ? 'مدة التوصيل' : 'Estimated Days'}
                    </label>
                    <input
                      value={lang === 'ar' ? newGovDaysAr : newGovDaysEn}
                      onChange={(e) =>
                        lang === 'ar' ? setNewGovDaysAr(e.target.value) : setNewGovDaysEn(e.target.value)
                      }
                      className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="h-10 px-5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold"
                  >
                    {lang === 'ar' ? '+ إضافة المحافظة والمراكز' : '+ Add Governorate'}
                  </button>
                </div>
              </form>

              {/* Governorate Cards with Controlled Drafts, Save Buttons & Expandable Centers */}
              <div className="space-y-3">
                {data.shippingZones.map((zone) => {
                  const isOpen = expandedZoneId === zone.id;
                  const activeCentersCount = zone.cities.filter((c) => c.active !== false).length;
                  const matchingDefaults = getDefaultCentersForZone(zone.governorateAr, zone.governorateEn);
                  const zDraft = shippingDrafts[zone.id] || {
                    feeEgp: piastersToEgpNumber(zone.feePiasters),
                    freeOverEgp: piastersToEgpNumber(zone.freeThresholdPiasters),
                    estimatedDaysAr: zone.estimatedDaysAr,
                    estimatedDaysEn: zone.estimatedDaysEn,
                    codAvailable: zone.codAvailable,
                    active: zone.active,
                  };
                  const zoneDirty =
                    zDraft.feeEgp !== piastersToEgpNumber(zone.feePiasters) ||
                    zDraft.freeOverEgp !== piastersToEgpNumber(zone.freeThresholdPiasters) ||
                    zDraft.estimatedDaysAr !== zone.estimatedDaysAr ||
                    zDraft.estimatedDaysEn !== zone.estimatedDaysEn ||
                    zDraft.codAvailable !== zone.codAvailable ||
                    zDraft.active !== zone.active;

                  return (
                    <div
                      key={zone.id}
                      className={`rounded-xl bg-white dark:bg-[#0C111B] border overflow-hidden text-xs ${
                        zoneDirty
                          ? 'border-[#2E5278] dark:border-[#C8DCF0]'
                          : 'border-[#D8E2EE] dark:border-[#1D273B]'
                      }`}
                    >
                      <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                        <div className="md:col-span-3 space-y-1">
                          <p className="font-semibold text-sm">
                            {lang === 'ar' ? zone.governorateAr : zone.governorateEn}
                          </p>
                          <p className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                            {activeCentersCount} / {zone.cities.length}{' '}
                            {lang === 'ar' ? 'مركز مفعّل' : 'active centers'}
                          </p>
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                            {lang === 'ar' ? 'السعر (ج.م.)' : 'Fee (EGP)'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={zDraft.feeEgp}
                            onChange={(e) =>
                              setShippingDrafts((prev) => ({
                                ...prev,
                                [zone.id]: { ...zDraft, feeEgp: Math.max(0, Number(e.target.value)) },
                              }))
                            }
                            className="w-full h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] tabular-nums"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                            {lang === 'ar' ? 'مجاني فوق' : 'Free Over'}
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={zDraft.freeOverEgp}
                            onChange={(e) =>
                              setShippingDrafts((prev) => ({
                                ...prev,
                                [zone.id]: {
                                  ...zDraft,
                                  freeOverEgp: Math.max(0, Number(e.target.value)),
                                },
                              }))
                            }
                            className="w-full h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] tabular-nums"
                          />
                        </div>

                        <div className="md:col-span-2 flex flex-col gap-1.5 justify-center">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={zDraft.active}
                              onChange={(e) =>
                                setShippingDrafts((prev) => ({
                                  ...prev,
                                  [zone.id]: { ...zDraft, active: e.target.checked },
                                }))
                              }
                            />
                            <span>{lang === 'ar' ? 'الشحن مفعّل' : 'Zone Active'}</span>
                          </label>
                        </div>

                        <div className="md:col-span-3 flex flex-wrap items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={savingZoneId === zone.id}
                            onClick={() => handleSaveZoneDraft(zone)}
                            className={`h-9 px-3 rounded-lg font-semibold inline-flex items-center gap-1 transition-colors ${
                              zoneDirty
                                ? 'bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D]'
                                : 'border border-[#C5D3E3] dark:border-[#29354D] text-[#4D5E75] dark:text-[#CBD6E4] hover:border-[#2E5278] dark:hover:border-[#C8DCF0]'
                            }`}
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>
                              {savingZoneId === zone.id
                                ? lang === 'ar'
                                  ? 'حفظ...'
                                  : 'Saving...'
                                : lang === 'ar'
                                  ? 'حفظ'
                                  : 'Save'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setExpandedZoneId(isOpen ? null : zone.id)}
                            className="h-9 px-3 rounded-lg border border-[#2E5278]/60 dark:border-[#C8DCF0]/60 text-[#2E5278] dark:text-[#C8DCF0] font-semibold inline-flex items-center gap-1"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'المراكز' : 'Centers'}</span>
                            {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => adminFetch(`/api/admin/shipping/${zone.id}`, 'DELETE')}
                            title={lang === 'ar' ? 'حذف المحافظة' : 'Delete governorate'}
                            className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {isOpen && (
                        <div className="border-t border-[#E5EDF7] dark:border-[#1D273B] bg-[#F3F6FA] dark:bg-[#131A28] p-4 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                              {lang === 'ar'
                                ? `مراكز وأحياء ${zone.governorateAr}`
                                : `Centers in ${zone.governorateEn}`}
                            </p>
                            {matchingDefaults.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const existingKeys = new Set(
                                    zone.cities.flatMap((c) => [c.nameEn.toLowerCase(), c.nameAr.trim()]),
                                  );
                                  const missing = matchingDefaults.filter(
                                    (d) => !existingKeys.has(d.nameEn.toLowerCase()) && !existingKeys.has(d.nameAr.trim()),
                                  );
                                  if (missing.length === 0) {
                                    notify(
                                      lang === 'ar' ? 'كل المراكز المسجلة مضافة بالفعل' : 'All known centers already listed',
                                      'info',
                                    );
                                    return;
                                  }
                                  updateZoneCities(
                                    zone,
                                    [...zone.cities, ...missing],
                                    `تمت إضافة ${missing.length} مركز تلقائياً`,
                                    `Added ${missing.length} official centers`,
                                  );
                                }}
                                className="h-8 px-3 rounded-lg border border-[#2E5278] dark:border-[#C8DCF0] text-[#2E5278] dark:text-[#C8DCF0] font-semibold inline-flex items-center gap-1.5"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>
                                  {lang === 'ar' ? 'تعبئة المراكز المصرية تلقائياً' : 'Auto-fill Egyptian Centers'}
                                </span>
                              </button>
                            )}
                          </div>

                          {/* Add custom center inside this governorate */}
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                            <input
                              value={newCenterNameAr}
                              onChange={(e) => setNewCenterNameAr(e.target.value)}
                              placeholder={lang === 'ar' ? 'اسم المركز بالعربية' : 'Center Name (AR)'}
                              className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                            />
                            <input
                              value={newCenterNameEn}
                              onChange={(e) => setNewCenterNameEn(e.target.value)}
                              placeholder={lang === 'ar' ? 'الاسم بالإنجليزية (اختياري)' : 'Center Name (EN)'}
                              className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                            />
                            <input
                              type="number"
                              min={0}
                              value={newCenterFeeEgp}
                              onChange={(e) => setNewCenterFeeEgp(e.target.value)}
                              placeholder={
                                lang === 'ar'
                                  ? `سعر خاص (اختياري / افتراضي ${piastersToEgpNumber(zone.feePiasters)})`
                                  : `Custom EGP (default ${piastersToEgpNumber(zone.feePiasters)})`
                              }
                              className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums"
                            />
                            <button
                              type="button"
                              disabled={!newCenterNameAr.trim() && !newCenterNameEn.trim()}
                              onClick={() => {
                                const cAr = (newCenterNameAr || newCenterNameEn).trim();
                                const cEn = (newCenterNameEn || newCenterNameAr).trim();
                                const duplicate = zone.cities.some(
                                  (c) =>
                                    c.nameAr.trim() === cAr ||
                                    c.nameEn.trim().toLowerCase() === cEn.toLowerCase(),
                                );
                                if (duplicate) {
                                  notify(
                                    lang === 'ar' ? 'هذا المركز موجود بالفعل' : 'This center already exists',
                                    'error',
                                  );
                                  return;
                                }
                                const nextCity: ShippingCity = {
                                  nameAr: cAr,
                                  nameEn: cEn,
                                  areas: [],
                                  active: true,
                                  ...(newCenterFeeEgp.trim() !== ''
                                    ? { feeOverridePiasters: egpToPiasters(Math.max(0, Number(newCenterFeeEgp))) }
                                    : {}),
                                };
                                updateZoneCities(
                                  zone,
                                  [...zone.cities, nextCity],
                                  'تم إضافة المركز وحفظه بنجاح',
                                  'Center added and saved',
                                ).then(() => {
                                  setNewCenterNameAr('');
                                  setNewCenterNameEn('');
                                  setNewCenterFeeEgp('');
                                });
                              }}
                              className="h-9 px-3 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold disabled:opacity-40"
                            >
                              {lang === 'ar' ? '+ إضافة وحفظ المركز' : '+ Add & Save Center'}
                            </button>
                          </div>

                          <div className="rounded-lg border border-[#D8E2EE] dark:border-[#1D273B] bg-white dark:bg-[#0C111B] divide-y divide-[#E5EDF7] dark:divide-[#1D273B] max-h-80 overflow-y-auto">
                            {zone.cities.length === 0 ? (
                              <p className="p-4 text-center text-[#4D5E75] dark:text-[#8FA0B8]">
                                {lang === 'ar' ? 'لا توجد مراكز مضافة بعد لهذه المحافظة.' : 'No centers added yet.'}
                              </p>
                            ) : (
                              zone.cities.map((center, idx) => {
                                const cKey = `${zone.id}::${idx}`;
                                const savedStr =
                                  typeof center.feeOverridePiasters === 'number'
                                    ? String(piastersToEgpNumber(center.feeOverridePiasters))
                                    : '';
                                const draftStr =
                                  centerFeeDrafts[cKey] !== undefined ? centerFeeDrafts[cKey] : savedStr;
                                const centerFeeDirty = draftStr !== savedStr;

                                return (
                                  <div
                                    key={`${center.nameEn}-${idx}`}
                                    className="p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                                  >
                                    <div className="sm:col-span-4">
                                      <span className="font-semibold">
                                        {lang === 'ar' ? center.nameAr : center.nameEn}
                                      </span>
                                      {center.nameAr !== center.nameEn && (
                                        <span className="ms-2 text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                                          ({lang === 'ar' ? center.nameEn : center.nameAr})
                                        </span>
                                      )}
                                    </div>
                                    <div className="sm:col-span-5 flex items-center gap-1.5">
                                      <span className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8] shrink-0">
                                        {lang === 'ar' ? 'سعر خاص:' : 'Fee:'}
                                      </span>
                                      <input
                                        type="number"
                                        min={0}
                                        value={draftStr}
                                        placeholder={String(piastersToEgpNumber(zone.feePiasters))}
                                        onChange={(e) =>
                                          setCenterFeeDrafts((prev) => ({
                                            ...prev,
                                            [cKey]: e.target.value,
                                          }))
                                        }
                                        className="w-20 h-8 px-2 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] tabular-nums"
                                      />
                                      <button
                                        type="button"
                                        disabled={savingCenterKey === cKey || !centerFeeDirty}
                                        onClick={() => handleSaveCenterFee(zone, idx)}
                                        className="h-8 px-2.5 rounded bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-[11px] font-semibold disabled:opacity-35"
                                      >
                                        {savingCenterKey === cKey
                                          ? '...'
                                          : lang === 'ar'
                                            ? 'حفظ'
                                            : 'Save'}
                                      </button>
                                    </div>
                                    <label className="sm:col-span-2 flex items-center gap-1.5 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={center.active !== false}
                                        onChange={(e) => {
                                          const nextCities = zone.cities.map((c, i) =>
                                            i === idx ? { ...c, active: e.target.checked } : c,
                                          );
                                          updateZoneCities(
                                            zone,
                                            nextCities,
                                            e.target.checked ? 'تم تفعيل وحفظ المركز' : 'تم إيقاف وحفظ المركز',
                                            e.target.checked ? 'Center activated' : 'Center paused',
                                          );
                                        }}
                                      />
                                      <span>{center.active !== false ? (lang === 'ar' ? 'مفعّل' : 'Active') : (lang === 'ar' ? 'متوقف' : 'Paused')}</span>
                                    </label>
                                    <div className="sm:col-span-1 text-end">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateZoneCities(
                                            zone,
                                            zone.cities.filter((_, i) => i !== idx),
                                            'تم حذف المركز',
                                            'Center removed',
                                          )
                                        }
                                        className="text-red-600 p-1 hover:underline"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* NEW TAB: SOCIAL MEDIA CHANNELS */}
          {tab === 'social' && settingsDraft && (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-2xl font-semibold">
                  {lang === 'ar' ? 'وسائل التواصل والتطبيقات' : 'Social Media & Messaging Apps'}
                </h2>
                <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar'
                    ? 'أضف حسابات المتجر في واتساب وإنستجرام وتيك توك وفيسبوك لتظهر أيقوناتها في أسفل الموقع وصفحة التواصل ويدخل العميل على التطبيق مباشرة.'
                    : 'Configure WhatsApp, Instagram, TikTok, and Facebook links to appear in the footer, contact page, and floating WhatsApp button.'}
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adminFetch('/api/admin/settings', 'PUT', settingsDraft)
                    .then(() =>
                      notify(
                        lang === 'ar'
                          ? 'تم حفظ وتفعيل روابط التواصل في الموقع'
                          : 'Social media links saved',
                        'success',
                      ),
                    )
                    .catch((err) => notify(err.message, 'error'));
                }}
                className="p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5 text-xs"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* WhatsApp */}
                  <div className="p-4 rounded-xl border border-[#D8E2EE] dark:border-[#1D273B] bg-[#F3F6FA] dark:bg-[#131A28] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm flex items-center gap-2">
                        <SocialPlatformIcon platform="whatsapp" className="w-4 h-4 text-emerald-600" />
                        <span>{lang === 'ar' ? 'واتساب (WhatsApp)' : 'WhatsApp'}</span>
                      </span>
                      {buildWhatsappHref(settingsDraft.whatsappNumber) && (
                        <a
                          href={buildWhatsappHref(settingsDraft.whatsappNumber)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#2E5278] dark:text-[#C8DCF0] inline-flex items-center gap-1 hover:underline"
                        >
                          <span>{lang === 'ar' ? 'اختبار الرابط' : 'Test'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <input
                      dir="ltr"
                      value={settingsDraft.whatsappNumber}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                      }
                      placeholder="+201012345678"
                      className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] font-mono"
                    />
                  </div>

                  {/* Instagram */}
                  <div className="p-4 rounded-xl border border-[#D8E2EE] dark:border-[#1D273B] bg-[#F3F6FA] dark:bg-[#131A28] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm flex items-center gap-2">
                        <SocialPlatformIcon platform="instagram" className="w-4 h-4 text-pink-600" />
                        <span>{lang === 'ar' ? 'إنستجرام (Instagram)' : 'Instagram'}</span>
                      </span>
                      {buildInstagramHref(settingsDraft.instagramHandle) && (
                        <a
                          href={buildInstagramHref(settingsDraft.instagramHandle)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#2E5278] dark:text-[#C8DCF0] inline-flex items-center gap-1 hover:underline"
                        >
                          <span>{lang === 'ar' ? 'اختبار الرابط' : 'Test'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <input
                      dir="ltr"
                      value={settingsDraft.instagramHandle}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, instagramHandle: e.target.value })
                      }
                      placeholder="@username أو https://instagram.com/..."
                      className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                    />
                  </div>

                  {/* TikTok */}
                  <div className="p-4 rounded-xl border border-[#D8E2EE] dark:border-[#1D273B] bg-[#F3F6FA] dark:bg-[#131A28] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm flex items-center gap-2">
                        <SocialPlatformIcon platform="tiktok" className="w-4 h-4" />
                        <span>{lang === 'ar' ? 'تيك توك (TikTok)' : 'TikTok'}</span>
                      </span>
                      {buildTiktokHref(settingsDraft.tiktokUrl) && (
                        <a
                          href={buildTiktokHref(settingsDraft.tiktokUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#2E5278] dark:text-[#C8DCF0] inline-flex items-center gap-1 hover:underline"
                        >
                          <span>{lang === 'ar' ? 'اختبار الرابط' : 'Test'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <input
                      dir="ltr"
                      value={settingsDraft.tiktokUrl || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, tiktokUrl: e.target.value })
                      }
                      placeholder="@username أو https://tiktok.com/@..."
                      className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                    />
                  </div>

                  {/* Facebook */}
                  <div className="p-4 rounded-xl border border-[#D8E2EE] dark:border-[#1D273B] bg-[#F3F6FA] dark:bg-[#131A28] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm flex items-center gap-2">
                        <SocialPlatformIcon platform="facebook" className="w-4 h-4 text-blue-600" />
                        <span>{lang === 'ar' ? 'فيسبوك (Facebook)' : 'Facebook'}</span>
                      </span>
                      {buildFacebookHref(settingsDraft.facebookUrl) && (
                        <a
                          href={buildFacebookHref(settingsDraft.facebookUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-[#2E5278] dark:text-[#C8DCF0] inline-flex items-center gap-1 hover:underline"
                        >
                          <span>{lang === 'ar' ? 'اختبار الرابط' : 'Test'}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <input
                      dir="ltr"
                      value={settingsDraft.facebookUrl || ''}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, facebookUrl: e.target.value })
                      }
                      placeholder="page-name أو https://facebook.com/..."
                      className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="h-11 px-7 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold text-sm"
                >
                  {lang === 'ar' ? 'حفظ روابط التواصل وتفعيل الأيقونات' : 'Save Social Channels'}
                </button>
              </form>
            </div>
          )}

          {/* F. COUPONS & BANNERS */}
          {tab === 'marketing' && (
            <div className="space-y-6">
              <h2 className="font-display text-2xl font-semibold">
                {lang === 'ar' ? 'أكواد الخصم والبانرات' : 'Coupons & Homepage Banners'}
              </h2>

              <form
                onSubmit={handleCreateCoupon}
                className="p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] grid grid-cols-2 sm:grid-cols-6 gap-3 text-xs"
              >
                <input
                  required
                  value={cCode}
                  onChange={(e) => setCCode(e.target.value)}
                  placeholder="CODE"
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono uppercase"
                />
                <select
                  value={cType}
                  onChange={(e) => setCType(e.target.value as typeof cType)}
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                >
                  <option value="percent">% Percent</option>
                  <option value="fixed_piasters">Fixed EGP</option>
                </select>
                <input
                  type="number"
                  value={cValue}
                  onChange={(e) => setCValue(Number(e.target.value))}
                  placeholder="Value"
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <input
                  type="number"
                  value={cMinEgp}
                  onChange={(e) => setCMinEgp(Number(e.target.value))}
                  placeholder="Min EGP"
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <input
                  type="number"
                  value={cMaxUses}
                  onChange={(e) => setCMaxUses(Number(e.target.value))}
                  placeholder="Max uses"
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold"
                >
                  {lang === 'ar' ? 'إضافة' : 'Create'}
                </button>
              </form>

              <div className="space-y-2 text-xs">
                {data.coupons.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] flex items-center justify-between"
                  >
                    <div>
                      <span className="font-mono font-semibold">{c.code}</span>
                      <span className="mx-2">·</span>
                      <span>
                        {c.type === 'percent' ? `${c.value}%` : formatEGP(c.value, lang)}
                      </span>
                      <span className="mx-2">·</span>
                      <span>
                        Used {c.usedCount}/{c.maxUses}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => adminFetch(`/api/admin/coupons/${c.id}`, 'DELETE')}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>

              {/* LOYALTY POINTS & FIRST-ORDER WELCOME OFFER */}
              {settingsDraft && (
                <div className="p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-semibold flex items-center gap-2">
                      <Award className="w-5 h-5 text-[#2E5278] dark:text-[#C8DCF0]" />
                      <span>
                        {lang === 'ar'
                          ? 'برنامج نقاط الولاء وعرض الترحيب بالطلب الأول'
                          : 'Loyalty Points & First-Order Welcome Offer'}
                      </span>
                    </h3>
                    <button
                      type="button"
                      disabled={savingLoyaltyConfig}
                      onClick={async () => {
                        setSavingLoyaltyConfig(true);
                        try {
                          await adminFetch('/api/admin/settings', 'PUT', settingsDraft);
                          notify(
                            lang === 'ar'
                              ? 'تم حفظ إعدادات الولاء وعرض الترحيب بنجاح'
                              : 'Loyalty & welcome settings saved',
                            'success',
                          );
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Save failed', 'error');
                        } finally {
                          setSavingLoyaltyConfig(false);
                        }
                      }}
                      className="h-9 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold inline-flex items-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {savingLoyaltyConfig
                          ? lang === 'ar'
                            ? 'جاري الحفظ...'
                            : 'Saving...'
                          : lang === 'ar'
                            ? 'حفظ إعدادات الولاء والترحيب'
                            : 'Save Loyalty & Welcome'}
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Loyalty Program Card */}
                    <div className="p-4 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sm flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                          {lang === 'ar' ? 'نظام نقاط الولاء' : 'Loyalty Points Program'}
                        </span>
                        <label className="inline-flex items-center gap-2 cursor-pointer font-semibold">
                          <input
                            type="checkbox"
                            checked={settingsDraft.loyaltyEnabled ?? true}
                            onChange={(e) =>
                              setSettingsDraft({ ...settingsDraft, loyaltyEnabled: e.target.checked })
                            }
                          />
                          <span>{lang === 'ar' ? 'مفعّل' : 'Enabled'}</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <label className="space-y-1 block">
                          <span className="text-[#4D5E75] dark:text-[#8FA0B8]">
                            {lang === 'ar' ? 'نقاط لكل ١٠٠ ج.م.' : 'Points per 100 EGP'}
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={settingsDraft.loyaltyPointsPer100Egp ?? 10}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                loyaltyPointsPer100Egp: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums"
                          />
                        </label>

                        <label className="space-y-1 block">
                          <span className="text-[#4D5E75] dark:text-[#8FA0B8]">
                            {lang === 'ar' ? 'قيمة النقطة (ج.م.)' : 'Point Value (EGP)'}
                          </span>
                          <input
                            type="number"
                            min={0}
                            step="0.25"
                            value={piastersToEgpNumber(settingsDraft.loyaltyPointValuePiasters ?? 100)}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                loyaltyPointValuePiasters: egpToPiasters(Math.max(0, Number(e.target.value) || 0)),
                              })
                            }
                            className="w-full h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums"
                          />
                        </label>

                        <label className="space-y-1 block">
                          <span className="text-[#4D5E75] dark:text-[#8FA0B8]">
                            {lang === 'ar' ? 'الحد الأدنى للاستبدال (نقطة)' : 'Min Redeem Points'}
                          </span>
                          <input
                            type="number"
                            min={1}
                            value={settingsDraft.loyaltyMinRedeemPoints ?? 50}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                loyaltyMinRedeemPoints: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums"
                          />
                        </label>

                        <label className="space-y-1 block">
                          <span className="text-[#4D5E75] dark:text-[#8FA0B8]">
                            {lang === 'ar' ? 'أقصى خصم من قيمة الطلب (%)' : 'Max Redeem (% of subtotal)'}
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={settingsDraft.loyaltyMaxRedeemPercent ?? 30}
                            onChange={(e) =>
                              setSettingsDraft({
                                ...settingsDraft,
                                loyaltyMaxRedeemPercent: Math.min(100, Math.max(1, Number(e.target.value) || 1)),
                              })
                            }
                            className="w-full h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums"
                          />
                        </label>
                      </div>
                    </div>

                  </div>

                  {/* Manual Customer Points Adjustment */}
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const uid = loyaltyTargetUid.trim();
                      if (!uid || !loyaltyDelta) return;
                      try {
                        await adminFetch('/api/admin/loyalty/adjust', 'POST', {
                          userId: uid,
                          delta: loyaltyDelta,
                          reason: loyaltyReason.trim() || 'Admin loyalty adjustment',
                        });
                        setLoyaltyReason('');
                        notify(
                          lang === 'ar' ? 'تم تعديل رصيد نقاط العميل' : 'Customer points updated',
                          'success',
                        );
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Adjustment failed', 'error');
                      }
                    }}
                    className="p-4 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                  >
                    <label className="space-y-1 block">
                      <span className="text-[#4D5E75] dark:text-[#8FA0B8]">
                        {lang === 'ar' ? 'العميل المسجل' : 'Registered Customer'}
                      </span>
                      <select
                        required
                        value={loyaltyTargetUid}
                        onChange={(e) => setLoyaltyTargetUid(e.target.value)}
                        className="w-full h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                      >
                        <option value="">
                          {lang === 'ar' ? 'اختر حساب عميل...' : 'Select customer...'}
                        </option>
                        {(data.registeredCustomers || []).map((rc) => {
                          const bal =
                            data.loyaltyAccounts?.find((a) => a.userId === rc.uid)?.pointsBalance ?? 0;
                          return (
                            <option key={rc.uid} value={rc.uid}>
                              {rc.displayName || rc.email} ({rc.email}) — {bal} pts
                            </option>
                          );
                        })}
                      </select>
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[#4D5E75] dark:text-[#8FA0B8]">
                        {lang === 'ar' ? 'إضافة / خصم نقاط' : 'Points Delta (+/-)'}
                      </span>
                      <input
                        type="number"
                        required
                        value={loyaltyDelta}
                        onChange={(e) => setLoyaltyDelta(Number(e.target.value))}
                        className="w-full h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] tabular-nums"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[#4D5E75] dark:text-[#8FA0B8]">
                        {lang === 'ar' ? 'السبب' : 'Reason'}
                      </span>
                      <input
                        value={loyaltyReason}
                        onChange={(e) => setLoyaltyReason(e.target.value)}
                        placeholder={lang === 'ar' ? 'مكافأة عميل مميز' : 'VIP bonus / correction'}
                        className="w-full h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B]"
                      />
                    </label>
                    <button
                      type="submit"
                      className="h-9 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold"
                    >
                      {lang === 'ar' ? 'تطبيق تعديل النقاط' : 'Adjust Points'}
                    </button>
                  </form>

                  {/* Recent Loyalty Ledger */}
                  {(data.loyaltyTransactions || []).length > 0 && (
                    <div className="space-y-2">
                      <p className="font-semibold text-[#4D5E75] dark:text-[#8FA0B8]">
                        {lang === 'ar' ? 'أحدث حركات نقاط الولاء' : 'Recent Loyalty Ledger'}
                      </p>
                      <div className="max-h-48 overflow-y-auto divide-y divide-[#E5EDF7] dark:divide-[#1D273B] rounded-lg border border-[#D8E2EE] dark:border-[#1D273B]">
                        {(data.loyaltyTransactions || []).slice(0, 12).map((tx) => (
                          <div
                            key={tx.id}
                            className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                          >
                            <div>
                              <span className="font-semibold">
                                {lang === 'ar' ? tx.noteAr || tx.noteEn : tx.noteEn || tx.noteAr}
                              </span>
                              <span className="mx-2 text-[#4D5E75] dark:text-[#8FA0B8] font-mono">
                                ({tx.userId.slice(0, 10)})
                              </span>
                            </div>
                            <span
                              className={`font-semibold tabular-nums ${
                                tx.points >= 0
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {tx.points >= 0 ? `+${tx.points}` : tx.points}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                    <span>{lang === 'ar' ? 'أقسام الصفحة الرئيسية واللافتات' : 'Homepage Sections & Banners'}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowNewSectionForm((v) => !v)}
                    className="h-9 px-3.5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إضافة بانر أو قسم جديد' : 'Add Section'}</span>
                  </button>
                </div>

                {showNewSectionForm && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const newId = `sec-${Date.now()}`;
                      try {
                        await adminFetch(`/api/admin/homepage/${newId}`, 'PUT', {
                          id: newId,
                          type: newSecType,
                          titleAr: newSecTitleAr.trim() || newSecTitleEn.trim(),
                          titleEn: newSecTitleEn.trim() || newSecTitleAr.trim(),
                          subtitleAr: newSecSubAr.trim(),
                          subtitleEn: newSecSubEn.trim(),
                          ctaTextAr: newSecCtaAr.trim(),
                          ctaTextEn: newSecCtaEn.trim(),
                          imageUrl: newSecImageUrl.trim(),
                          active: true,
                          sortOrder: data.homepageSections.length + 1,
                        });
                        setNewSecTitleAr('');
                        setNewSecTitleEn('');
                        setNewSecSubAr('');
                        setNewSecSubEn('');
                        setNewSecCtaAr('');
                        setNewSecCtaEn('');
                        setNewSecImageUrl('');
                        setShowNewSectionForm(false);
                        notify(lang === 'ar' ? 'تم إضافة القسم بنجاح' : 'Section created', 'success');
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Error', 'error');
                      }
                    }}
                    className="p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#2E5278]/60 dark:border-[#C8DCF0]/60 space-y-3 text-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={newSecType}
                        onChange={(e) => setNewSecType(e.target.value as typeof newSecType)}
                        className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      >
                        <option value="promo_banner">{lang === 'ar' ? 'بانر عرض (Promo)' : 'Promo Banner'}</option>
                        <option value="story">{lang === 'ar' ? 'قصة العلامة (Story)' : 'Brand Story'}</option>
                        <option value="announcement">{lang === 'ar' ? 'شريط إعلاني علوي' : 'Top Announcement'}</option>
                      </select>
                      <input
                        required
                        value={newSecTitleAr}
                        onChange={(e) => setNewSecTitleAr(e.target.value)}
                        placeholder={lang === 'ar' ? 'العنوان بالعربية' : 'Title (AR)'}
                        className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                      <input
                        dir="ltr"
                        value={newSecTitleEn}
                        onChange={(e) => setNewSecTitleEn(e.target.value)}
                        placeholder="Title (EN)"
                        className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                      <input
                        value={newSecSubAr}
                        onChange={(e) => setNewSecSubAr(e.target.value)}
                        placeholder={lang === 'ar' ? 'النص الفرعي بالعربية' : 'Subtitle (AR)'}
                        className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                      <input
                        dir="ltr"
                        value={newSecSubEn}
                        onChange={(e) => setNewSecSubEn(e.target.value)}
                        placeholder="Subtitle (EN)"
                        className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          dir="ltr"
                          value={newSecImageUrl}
                          onChange={(e) => setNewSecImageUrl(e.target.value)}
                          placeholder={lang === 'ar' ? 'رابط الصورة' : 'Image URL'}
                          className="flex-1 min-w-0 h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                        />
                        <label className="h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] inline-flex items-center cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleSingleImageUpload(e, (url) => setNewSecImageUrl(url))}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <input
                        value={newSecCtaAr}
                        onChange={(e) => setNewSecCtaAr(e.target.value)}
                        placeholder={lang === 'ar' ? 'نص الزر بالعربية' : 'Button Text (AR)'}
                        className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                      <input
                        dir="ltr"
                        value={newSecCtaEn}
                        onChange={(e) => setNewSecCtaEn(e.target.value)}
                        placeholder="Button Text (EN)"
                        className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                      />
                      <button
                        type="submit"
                        className="h-9 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold"
                      >
                        {lang === 'ar' ? 'إنشاء وحفظ' : 'Create Section'}
                      </button>
                    </div>
                  </form>
                )}

                {data.homepageSections.map((sec) => {
                  const sDraft = sectionDrafts[sec.id] || sec;
                  const sectionDirty =
                    sDraft.titleAr !== sec.titleAr ||
                    sDraft.titleEn !== sec.titleEn ||
                    sDraft.subtitleAr !== sec.subtitleAr ||
                    sDraft.subtitleEn !== sec.subtitleEn ||
                    sDraft.ctaTextAr !== sec.ctaTextAr ||
                    sDraft.ctaTextEn !== sec.ctaTextEn ||
                    sDraft.imageUrl !== sec.imageUrl ||
                    (sDraft.videoUrl || '') !== (sec.videoUrl || '') ||
                    sDraft.active !== sec.active;

                  return (
                    <div
                      key={sec.id}
                      className={`p-4 rounded-xl bg-white dark:bg-[#0C111B] border space-y-3 text-xs ${
                        sectionDirty
                          ? 'border-[#2E5278] dark:border-[#C8DCF0]'
                          : 'border-[#D8E2EE] dark:border-[#1D273B]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-sm uppercase tracking-wide text-[#2E5278] dark:text-[#C8DCF0]">
                          {sec.type} ({sec.id})
                        </span>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={sDraft.active}
                              onChange={(e) =>
                                setSectionDrafts((prev) => ({
                                  ...prev,
                                  [sec.id]: { ...sDraft, active: e.target.checked },
                                }))
                              }
                            />
                            <span>{lang === 'ar' ? 'ظاهر في الموقع' : 'Active'}</span>
                          </label>
                          {sec.id !== 'hero' && sec.id !== 'sec-hero' && (
                            <button
                              type="button"
                              onClick={() => adminFetch(`/api/admin/homepage/${sec.id}`, 'DELETE')}
                              className="text-red-600 hover:underline inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{lang === 'ar' ? 'حذف' : 'Delete'}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          value={sDraft.titleAr}
                          onChange={(e) =>
                            setSectionDrafts((prev) => ({
                              ...prev,
                              [sec.id]: { ...sDraft, titleAr: e.target.value },
                            }))
                          }
                          placeholder={lang === 'ar' ? 'العنوان بالعربية' : 'Title (AR)'}
                          className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                        />
                        <input
                          dir="ltr"
                          value={sDraft.titleEn}
                          onChange={(e) =>
                            setSectionDrafts((prev) => ({
                              ...prev,
                              [sec.id]: { ...sDraft, titleEn: e.target.value },
                            }))
                          }
                          placeholder={lang === 'ar' ? 'العنوان بالإنجليزية' : 'Title (EN)'}
                          className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                        />
                        <input
                          value={sDraft.subtitleAr}
                          onChange={(e) =>
                            setSectionDrafts((prev) => ({
                              ...prev,
                              [sec.id]: { ...sDraft, subtitleAr: e.target.value },
                            }))
                          }
                          placeholder={lang === 'ar' ? 'النص الفرعي بالعربية' : 'Subtitle (AR)'}
                          className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                        />
                        <input
                          dir="ltr"
                          value={sDraft.subtitleEn}
                          onChange={(e) =>
                            setSectionDrafts((prev) => ({
                              ...prev,
                              [sec.id]: { ...sDraft, subtitleEn: e.target.value },
                            }))
                          }
                          placeholder={lang === 'ar' ? 'النص الفرعي بالإنجليزية' : 'Subtitle (EN)'}
                          className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                        />
                        <input
                          value={sDraft.ctaTextAr || ''}
                          onChange={(e) =>
                            setSectionDrafts((prev) => ({
                              ...prev,
                              [sec.id]: { ...sDraft, ctaTextAr: e.target.value },
                            }))
                          }
                          placeholder={lang === 'ar' ? 'نص الزر بالعربية (CTA)' : 'CTA Button Text (AR)'}
                          className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                        />
                        <input
                          dir="ltr"
                          value={sDraft.ctaTextEn || ''}
                          onChange={(e) =>
                            setSectionDrafts((prev) => ({
                              ...prev,
                              [sec.id]: { ...sDraft, ctaTextEn: e.target.value },
                            }))
                          }
                          placeholder="CTA Button Text (EN)"
                          className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                        />
                        <div className="sm:col-span-2 flex items-center gap-2">
                          {sDraft.imageUrl && (
                            <img
                              src={sDraft.imageUrl}
                              alt=""
                              className="w-12 h-9 rounded object-cover border border-[#C5D3E3] dark:border-[#29354D] shrink-0"
                            />
                          )}
                          <input
                            dir="ltr"
                            value={sDraft.imageUrl || ''}
                            onChange={(e) =>
                              setSectionDrafts((prev) => ({
                                ...prev,
                                [sec.id]: { ...sDraft, imageUrl: e.target.value },
                              }))
                            }
                            placeholder={lang === 'ar' ? 'صورة القسم (رابط أو رفع من الجهاز)' : 'Section Image URL'}
                            className="flex-1 min-w-0 h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                          />
                          <label className="h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] inline-flex items-center gap-1 cursor-pointer font-semibold hover:border-[#2E5278] dark:hover:border-[#C8DCF0] shrink-0">
                            <Upload className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                            <span>{lang === 'ar' ? 'رفع صورة' : 'Upload'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) =>
                                handleSingleImageUpload(e, (url) =>
                                  setSectionDrafts((prev) => ({
                                    ...prev,
                                    [sec.id]: { ...sDraft, imageUrl: url },
                                  })),
                                )
                              }
                              className="hidden"
                            />
                          </label>
                        </div>
                        <div className="sm:col-span-2 flex items-center gap-2">
                          <input
                            dir="ltr"
                            value={sDraft.videoUrl || ''}
                            onChange={(e) =>
                              setSectionDrafts((prev) => ({
                                ...prev,
                                [sec.id]: { ...sDraft, videoUrl: e.target.value },
                              }))
                            }
                            placeholder={lang === 'ar' ? 'فيديو القسم (اختياري، مثل /assets/...mp4)' : 'Section Video URL (optional, e.g. /assets/...mp4)'}
                            className="flex-1 min-w-0 h-9 px-3 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-end">
                        <button
                          type="button"
                          disabled={savingSectionId === sec.id}
                          onClick={() => handleSaveSectionDraft(sec)}
                          className={`h-9 px-4 rounded-lg font-semibold inline-flex items-center gap-1.5 ${
                            sectionDirty
                              ? 'bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D]'
                              : 'border border-[#C5D3E3] dark:border-[#29354D] text-[#4D5E75] dark:text-[#CBD6E4] hover:border-[#2E5278] dark:hover:border-[#C8DCF0]'
                          }`}
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>
                            {savingSectionId === sec.id
                              ? lang === 'ar'
                                ? 'جاري الحفظ...'
                                : 'Saving...'
                              : lang === 'ar'
                                ? 'حفظ تعديلات القسم'
                                : 'Save Section'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* H. REVIEWS */}
          {tab === 'reviews' && (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-semibold">
                {lang === 'ar' ? 'إدارة تقييمات العملاء' : 'Review Moderation'}
              </h2>
              <div className="space-y-3 text-xs">
                {data.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold">
                        {rev.authorName} · {rev.rating}/5{' '}
                        {rev.verifiedPurchase ? '· Verified Purchase' : ''}
                      </p>
                      <p className="text-[#4D5E75] dark:text-[#8FA0B8]">{rev.comment}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        adminFetch(`/api/admin/reviews/${rev.id}/moderate`, 'POST', {
                          approved: !rev.approved,
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 ${
                        rev.approved
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{rev.approved ? 'Approved' : 'Approve'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* I. SETTINGS & SECURITY */}
          {tab === 'settings' && settingsDraft && (
            <div className="space-y-8">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adminFetch('/api/admin/settings', 'PUT', settingsDraft)
                    .then(() =>
                      notify(
                        lang === 'ar'
                          ? 'تم حفظ إعدادات المتجر بشكل دائم'
                          : 'Store settings saved permanently',
                        'success',
                      ),
                    )
                    .catch((err) => notify(err.message, 'error'));
                }}
                className="p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs"
              >
                <h3 className="sm:col-span-2 font-display text-xl font-semibold">
                  {lang === 'ar' ? 'إعدادات المتجر والعنوان' : 'Brand & Store Settings'}
                </h3>
                <input
                  value={settingsDraft.storeNameAr}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, storeNameAr: e.target.value })}
                  placeholder={lang === 'ar' ? 'اسم المتجر بالعربية' : 'Store Name (AR)'}
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <input
                  value={settingsDraft.storeNameEn}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, storeNameEn: e.target.value })}
                  placeholder={lang === 'ar' ? 'اسم المتجر بالإنجليزية' : 'Store Name (EN)'}
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <input
                  value={settingsDraft.taglineAr}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, taglineAr: e.target.value })}
                  placeholder={lang === 'ar' ? 'الشعار الفرعي بالعربية (اختياري)' : 'Tagline (AR)'}
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <input
                  value={settingsDraft.taglineEn}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, taglineEn: e.target.value })}
                  placeholder={lang === 'ar' ? 'الشعار الفرعي بالإنجليزية (اختياري)' : 'Tagline (EN)'}
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <input
                  value={settingsDraft.supportPhone}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, supportPhone: e.target.value })
                  }
                  placeholder={lang === 'ar' ? 'رقم الهاتف للدعم' : 'Support Phone'}
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono"
                />
                <input
                  value={settingsDraft.supportEmail}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, supportEmail: e.target.value })
                  }
                  placeholder={lang === 'ar' ? 'البريد الإلكتروني للدعم' : 'Support Email'}
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <input
                  value={settingsDraft.storeAddressAr}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, storeAddressAr: e.target.value })
                  }
                  placeholder={lang === 'ar' ? 'العنوان بالعربية' : 'Address (Arabic)'}
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <input
                  value={settingsDraft.storeAddressEn}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, storeAddressEn: e.target.value })
                  }
                  placeholder={lang === 'ar' ? 'العنوان بالإنجليزية' : 'Address (English)'}
                  className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <textarea
                  rows={2}
                  value={settingsDraft.descriptionAr}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, descriptionAr: e.target.value })
                  }
                  placeholder={lang === 'ar' ? 'وصف المتجر بالعربية' : 'Store Description (AR)'}
                  className="p-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <textarea
                  rows={2}
                  value={settingsDraft.descriptionEn}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, descriptionEn: e.target.value })
                  }
                  placeholder={lang === 'ar' ? 'وصف المتجر بالإنجليزية' : 'Store Description (EN)'}
                  className="p-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28]"
                />
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 p-3 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B]">
                  <span className="font-semibold">
                    {lang === 'ar' ? 'اللون المميز للمتجر (Accent Color):' : 'Brand Accent Color:'}
                  </span>
                  <input
                    type="color"
                    value={settingsDraft.accentGold || '#C8DCF0'}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, accentGold: e.target.value })}
                    className="w-9 h-9 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <input
                    dir="ltr"
                    value={settingsDraft.accentGold || '#C8DCF0'}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, accentGold: e.target.value })}
                    className="w-28 h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] font-mono"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="h-10 px-6 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold inline-flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    <span>{lang === 'ar' ? 'حفظ الإعدادات بشكل دائم' : 'Save Settings Permanently'}</span>
                  </button>
                </div>
              </form>

              <div className="p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4 text-xs">
                <h3 className="font-display text-xl font-semibold flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                  <span>
                    {lang === 'ar' ? 'تغيير كلمة مرور الإدارة' : 'Change Administration Password'}
                  </span>
                </h3>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (newPass !== confirmPass) {
                      notify(
                        lang === 'ar' ? 'كلمة المرور الجديدة غير متطابقة' : 'Passwords do not match',
                        'error',
                      );
                      return;
                    }
                    try {
                      const res = (await adminFetch('/api/admin/auth/change-password', 'POST', {
                        currentPassword: curPass,
                        newPassword: newPass,
                      })) as { token?: string };
                      if (res.token) setAdminSessionToken(res.token);
                      setCurPass('');
                      setNewPass('');
                      setConfirmPass('');
                      notify(
                        lang === 'ar'
                          ? 'تم تحديث كلمة مرور الإدارة بنجاح'
                          : 'Admin password updated',
                        'success',
                      );
                    } catch (err) {
                      notify(err instanceof Error ? err.message : 'Error', 'error');
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2"
                >
                  <input
                    type="password"
                    required
                    dir="ltr"
                    value={curPass}
                    onChange={(e) => setCurPass(e.target.value)}
                    placeholder={lang === 'ar' ? 'كلمة المرور الحالية' : 'Current Password'}
                    className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    dir="ltr"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    placeholder={lang === 'ar' ? 'كلمة المرور الجديدة' : 'New Password (min 8)'}
                    className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    dir="ltr"
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    placeholder={lang === 'ar' ? 'تأكيد الجديدة' : 'Confirm New Password'}
                    className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] font-mono"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] font-semibold"
                  >
                    {lang === 'ar' ? 'تحديث كلمة المرور' : 'Update Password'}
                  </button>
                </form>
              </div>

              <div className="p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3 text-xs">
                <h3 className="font-display text-xl font-semibold">
                  {lang === 'ar'
                    ? 'إعدادات الدخول من الأجهزة الأخرى (Google والتسجيل اليدوي والإدارة)'
                    : 'Cross-Device Sign-In Checklist (Google, Manual & Admin)'}
                </h3>
                <ul className="space-y-2 text-[#4D5E75] dark:text-[#8FA0B8] leading-relaxed list-disc ps-5">
                  <li>
                    {lang === 'ar'
                      ? 'لفتح المتجر والإدارة من أي هاتف أو جهاز آخر وبأي حساب أو بدون حساب، شارك التطبيق من AI Studio (Share App) واستخدم رابط المشاركة العام (Shared URL) بدلاً من رابط التطوير الخاص (ais-dev).'
                      : 'To open the store or /admin from any device with any account or no account, use the published Shared App URL rather than the private ais-dev workspace URL.'}
                  </li>
                  <li>
                    {lang === 'ar'
                      ? 'تسجيل الدخول بـ Google والتسجيل اليدوي مفعّلان بالفعل؛ تأكد فقط من إضافة النطاق العام الجديد (Hostname) داخل Firebase Console → Authentication → Settings → Authorized domains عند استخدام نطاق مخصص.'
                      : 'Google Sign-In and simple manual registration are active; ensure any custom live hostname is listed under Firebase Console → Authentication → Settings → Authorized domains.'}
                  </li>
                </ul>
                <div className="p-3 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] font-mono text-[11px] flex flex-wrap items-center justify-between gap-2" dir="ltr">
                  <span className="text-[#2E5278] dark:text-[#C8DCF0]">Project: {FIREBASE_PROJECT_ID}</span>
                </div>
              </div>
            </div>
          )}
          </div>
        </main>
      </div>
    </div>
  );
}
