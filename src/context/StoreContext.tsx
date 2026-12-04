import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  auth,
  deleteUserAddress,
  ensureUserProfile,
  loadUserAddresses,
  loadUserCartWithMeta,
  loadUserWishlist,
  logoutUser as firebaseLogoutUser,
  saveUserAddress,
  saveUserCart,
  saveUserProfile,
  saveUserWishlist,
} from '../lib/firebase';
import {
  INITIAL_BRANDS,
  INITIAL_CATEGORIES,
  INITIAL_HOMEPAGE_SECTIONS,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
  INITIAL_SHIPPING_ZONES,
  INITIAL_VARIANTS,
} from '../lib/seedData';
import type {
  AdminRole,
  Brand,
  CartItem,
  Category,
  CustomerAddress,
  HomepageSection,
  Language,
  LoyaltyAccount,
  LoyaltyTransaction,
  Product,
  ProductVariant,
  Review,
  ShippingZone,
  StoreSettings,
  ThemeMode,
  UserProfile,
} from '../types/commerce';

export interface ClientUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  isServerSession?: boolean;
}

interface ServerCustomerSession {
  token: string;
  user: ClientUser;
  addresses: CustomerAddress[];
}

interface ToastMessage {
  id: string;
  text: string;
  type: 'info' | 'success' | 'error';
}

interface StoreContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  resolvedTheme: 'light' | 'dark';
  route: string;
  navigate: (to: string) => void;

  // Catalog & Storefront
  settings: StoreSettings;
  homepageSections: HomepageSection[];
  categories: Category[];
  brands: Brand[];
  products: Product[];
  variants: ProductVariant[];
  shippingZones: ShippingZone[];
  reviews: Review[];
  loadingStorefront: boolean;
  refreshStorefront: () => Promise<void>;

  // Auth
  user: ClientUser | null;
  authReady: boolean;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  adminRole: AdminRole | null;
  adminToken: string | null;
  initialAdminOverview: unknown | null;
  clearInitialAdminOverview: () => void;
  adminSessionNotice: string;
  setAdminSessionNotice: (msg: string) => void;
  loginAdminWithPassword: (username: string, password: string) => Promise<void>;
  logoutAdmin: (notice?: string) => void;
  setAdminSessionToken: (token: string | null) => void;
  registerCustomerWithEmail: (fullName: string, email: string, password: string, rememberMe?: boolean, phone?: string) => Promise<void>;
  loginCustomerWithEmail: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  logoutCustomer: () => Promise<void>;
  loadClientAddresses: () => Promise<CustomerAddress[]>;
  saveClientProfile: (patch: Partial<UserProfile>) => Promise<void>;
  saveClientAddress: (addr: CustomerAddress) => Promise<void>;
  deleteClientAddress: (addressId: string) => Promise<void>;
  getIdToken: () => Promise<string | null>;

  // Cart & Wishlist & Recently Viewed
  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (productId: string, variantId: string, quantity?: number) => void;
  updateCartQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  cartCount: number;

  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  recentlyViewed: string[];
  recordView: (productId: string) => void;

  // Side-by-Side Comparison (max 3)
  compareIds: string[];
  toggleCompare: (productId: string) => void;
  setCompareList: (productIds: string[]) => void;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;

  // Loyalty & First-Order Welcome Offer
  loyaltyAccount: LoyaltyAccount | null;
  loyaltyTransactions: LoyaltyTransaction[];
  welcomeEligible: boolean;
  refreshLoyalty: () => Promise<void>;

  toasts: ToastMessage[];
  notify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'daralmisk_cart_v1';
const CART_OWNER_STORAGE_KEY = 'daralmisk_cart_owner_v1';
const CART_UPDATED_AT_STORAGE_KEY = 'daralmisk_cart_updated_at_v1';
const CART_GUEST_DIRTY_KEY = 'daralmisk_cart_guest_dirty_v1';
const WISHLIST_STORAGE_KEY = 'daralmisk_wishlist_v1';
const RECENT_STORAGE_KEY = 'daralmisk_recent_v1';
const COMPARE_STORAGE_KEY = 'velveto_compare_v1';
const LANG_STORAGE_KEY = 'velveto_lang_v1';
const THEME_STORAGE_KEY = 'velveto_theme_v1';

function normalizeCartList(
  rawItems: CartItem[],
  availableVariants: ProductVariant[] = [],
  availableProducts: Product[] = [],
): CartItem[] {
  const consolidated = new Map<string, CartItem>();
  for (const raw of rawItems) {
    if (!raw || typeof raw.variantId !== 'string' || !raw.variantId) continue;
    const qty = Math.floor(Number(raw.quantity));
    if (!Number.isFinite(qty) || qty <= 0) continue;

    if (availableVariants.length > 0) {
      const variant = availableVariants.find((v) => v.id === raw.variantId && v.active);
      if (!variant || variant.availableStock <= 0) continue;
      const product = availableProducts.find(
        (p) => (p.id === raw.productId || p.id === variant.productId) && p.active,
      );
      if (!product) continue;
      const prev = consolidated.get(variant.id);
      const mergedQty = Math.min(variant.availableStock, 50, (prev ? prev.quantity : 0) + qty);
      if (mergedQty > 0) {
        consolidated.set(variant.id, {
          productId: product.id,
          variantId: variant.id,
          quantity: mergedQty,
        });
      }
    } else {
      if (typeof raw.productId !== 'string' || !raw.productId) continue;
      const prev = consolidated.get(raw.variantId);
      const mergedQty = Math.min(50, (prev ? prev.quantity : 0) + qty);
      consolidated.set(raw.variantId, {
        productId: raw.productId,
        variantId: raw.variantId,
        quantity: mergedQty,
      });
    }
  }
  return Array.from(consolidated.values());
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'ar' || saved === 'en' ? saved : 'en';
  });

  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' || saved === 'light' || saved === 'system' ? saved : 'dark';
  });

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,
  );

  const [route, setRoute] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname + window.location.search : '/',
  );

  const [settings, setSettings] = useState<StoreSettings>(INITIAL_SETTINGS);
  const [homepageSections, setHomepageSections] = useState<HomepageSection[]>(
    INITIAL_HOMEPAGE_SECTIONS,
  );
  const [categories, setCategories] = useState<Category[]>(INITIAL_CATEGORIES);
  const [brands, setBrands] = useState<Brand[]>(INITIAL_BRANDS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [variants, setVariants] = useState<ProductVariant[]>(INITIAL_VARIANTS);
  const [shippingZones, setShippingZones] = useState<ShippingZone[]>(INITIAL_SHIPPING_ZONES);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [loadingStorefront, setLoadingStorefront] = useState(true);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [serverCustomer, setServerCustomer] = useState<ServerCustomerSession | null>(null);
  const serverCustomerRef = useRef<ServerCustomerSession | null>(null);
  serverCustomerRef.current = serverCustomer;
  const user: ClientUser | null = useMemo(() => {
    if (firebaseUser) {
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
        emailVerified: firebaseUser.emailVerified,
        isServerSession: false,
      };
    }
    return serverCustomer?.user ?? null;
  }, [firebaseUser, serverCustomer]);
  const [authReady, setAuthReady] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const syncedSessionUidRef = useRef<string | null>(null);
  // Admin session Bearer token is held in React memory and backed by an HttpOnly session cookie on the server
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [initialAdminOverview, setInitialAdminOverview] = useState<unknown | null>(null);
  const [adminSessionNotice, setAdminSessionNotice] = useState('');
  const isAdmin = Boolean(adminToken);
  const adminRole: AdminRole | null = adminToken ? 'super_admin' : null;

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as CartItem[]) : [];
      return Array.isArray(parsed) ? normalizeCartList(parsed) : [];
    } catch {
      return [];
    }
  });
  const cartRef = useRef<CartItem[]>(cart);
  cartRef.current = cart;
  const variantsRef = useRef<ProductVariant[]>(variants);
  variantsRef.current = variants;
  const productsRef = useRef<Product[]>(products);
  productsRef.current = products;
  const [cartOpen, setCartOpen] = useState(false);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
    } catch {
      return [];
    }
  });

  const [loyaltyAccount, setLoyaltyAccount] = useState<LoyaltyAccount | null>(null);
  const [loyaltyTransactions, setLoyaltyTransactions] = useState<LoyaltyTransaction[]>([]);
  const [welcomeEligible, setWelcomeEligible] = useState<boolean>(true);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    localStorage.setItem(LANG_STORAGE_KEY, next);
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  // Apply RTL/LTR and dark mode class on <html>
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    if (resolvedTheme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [resolvedTheme]);

  // Browser history navigation
  useEffect(() => {
    const onPop = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to: string) => {
    if (window.location.pathname + window.location.search !== to) {
      window.history.pushState({}, '', to);
      setRoute(to);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
        setHomepageSections(data.homepageSections);
        setCategories(data.categories);
        setBrands(data.brands);
        setProducts(data.products);
        setVariants(data.variants);
        setShippingZones(data.shippingZones);
        setReviews(data.reviews);
      }
    } catch (err) {
      console.error('Failed to load storefront:', err);
    } finally {
      setLoadingStorefront(false);
    }
  }, []);

  const hydrateServerCustomerSession = useCallback(
    (payload: {
      token: string;
      user: {
        uid: string;
        email: string;
        displayName: string;
        phone?: string;
        preferredLang?: 'ar' | 'en';
        preferredTheme?: 'light' | 'dark' | 'system';
      };
      addresses?: CustomerAddress[];
      wishlist?: string[];
      cart?: CartItem[];
    }) => {
      const clientUser: ClientUser = {
        uid: payload.user.uid,
        email: payload.user.email,
        displayName: payload.user.displayName,
        photoURL: null,
        emailVerified: true,
        isServerSession: true,
      };
      const session: ServerCustomerSession = {
        token: payload.token,
        user: clientUser,
        addresses: Array.isArray(payload.addresses) ? payload.addresses : [],
      };
      serverCustomerRef.current = session;
      setServerCustomer(session);
      setUserProfile({
        uid: payload.user.uid,
        fullName: payload.user.displayName,
        email: payload.user.email,
        phone: payload.user.phone || '',
        preferredLang: payload.user.preferredLang || 'en',
        preferredTheme: payload.user.preferredTheme || 'dark',
        role: 'customer',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const localCart = cartRef.current;
      const remoteCart = Array.isArray(payload.cart) ? payload.cart : [];
      const guestDirty = localStorage.getItem(CART_GUEST_DIRTY_KEY) === '1';
      let resolvedCart: CartItem[] = localCart;
      if (guestDirty && localCart.length > 0) {
        const mergedMap = new Map<string, CartItem>();
        for (const item of remoteCart) mergedMap.set(item.variantId, { ...item });
        for (const item of localCart) {
          const existing = mergedMap.get(item.variantId);
          if (existing) existing.quantity = Math.min(50, Math.max(existing.quantity, item.quantity));
          else mergedMap.set(item.variantId, { ...item });
        }
        resolvedCart = Array.from(mergedMap.values());
      } else if (remoteCart.length > 0) {
        resolvedCart = remoteCart;
      }
      const sanitizedCart = normalizeCartList(
        resolvedCart,
        variantsRef.current,
        productsRef.current,
      );
      cartRef.current = sanitizedCart;
      setCart(sanitizedCart);
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(sanitizedCart));
      localStorage.setItem(CART_OWNER_STORAGE_KEY, payload.user.uid);
      localStorage.setItem(CART_UPDATED_AT_STORAGE_KEY, new Date().toISOString());
      localStorage.removeItem(CART_GUEST_DIRTY_KEY);
      if (sanitizedCart.length > 0 || guestDirty) {
        fetch('/api/customers/cart', {
          method: 'PUT',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${payload.token}`,
          },
          body: JSON.stringify({ items: sanitizedCart }),
        }).catch(() => {});
      }

      const remoteWish = Array.isArray(payload.wishlist) ? payload.wishlist : [];
      setWishlist((localWish) => {
        const mergedWish = Array.from(new Set([...remoteWish, ...localWish]));
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(mergedWish));
        if (mergedWish.length > remoteWish.length) {
          fetch('/api/customers/wishlist', {
            method: 'PUT',
            credentials: 'same-origin',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${payload.token}`,
            },
            body: JSON.stringify({ productIds: mergedWish }),
          }).catch(() => {});
        }
        return mergedWish;
      });

      fetch('/api/loyalty/my', {
        credentials: 'same-origin',
        headers: { Authorization: `Bearer ${payload.token}` },
      })
        .then(async (res) => {
          if (!res.ok) return;
          const data = (await res.json()) as {
            account?: LoyaltyAccount;
            transactions?: LoyaltyTransaction[];
            welcomeEligible?: boolean;
          };
          if (data.account) setLoyaltyAccount(data.account);
          if (Array.isArray(data.transactions)) setLoyaltyTransactions(data.transactions);
          if (typeof data.welcomeEligible === 'boolean') setWelcomeEligible(data.welcomeEligible);
        })
        .catch(() => {});
    },
    [],
  );

  useEffect(() => {
    refreshStorefront();
    fetch('/api/admin/auth/session', { credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) return;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return;
        const json = (await res.json().catch(() => null)) as {
          authenticated?: boolean;
          token?: string;
          overview?: unknown;
        } | null;
        if (json?.authenticated && json.token) {
          setInitialAdminOverview(json.overview ?? null);
          setAdminToken(json.token);
        }
      })
      .catch(() => {});

    fetch('/api/customers/auth/session', { credentials: 'same-origin' })
      .then(async (res) => {
        if (!res.ok) return;
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('application/json')) return;
        const json = (await res.json().catch(() => null)) as {
          authenticated?: boolean;
          token?: string;
          user?: {
            uid: string;
            email: string;
            displayName: string;
            phone?: string;
            preferredLang?: 'ar' | 'en';
            preferredTheme?: 'light' | 'dark' | 'system';
          };
          addresses?: CustomerAddress[];
          wishlist?: string[];
          cart?: CartItem[];
        } | null;
        if (json?.authenticated && json.token && json.user && !auth.currentUser) {
          hydrateServerCustomerSession({
            token: json.token,
            user: json.user,
            addresses: json.addresses,
            wishlist: json.wishlist,
            cart: json.cart,
          });
        }
      })
      .catch(() => {});
  }, [refreshStorefront, hydrateServerCustomerSession]);

  // Sanitize stale or out-of-range cart entries once live catalog loads
  useEffect(() => {
    if (loadingStorefront || variants.length === 0) return;
    const cleaned = normalizeCartList(cartRef.current, variants, products);
    const changed =
      cleaned.length !== cartRef.current.length ||
      cleaned.some(
        (item, idx) =>
          item.variantId !== cartRef.current[idx]?.variantId ||
          item.quantity !== cartRef.current[idx]?.quantity ||
          item.productId !== cartRef.current[idx]?.productId,
      );
    if (changed) {
      cartRef.current = cleaned;
      setCart(cleaned);
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cleaned));
      localStorage.setItem(CART_UPDATED_AT_STORAGE_KEY, new Date().toISOString());
      if (auth.currentUser) {
        saveUserCart(auth.currentUser.uid, cleaned).catch(() => {});
      }
    }
  }, [loadingStorefront, variants, products]);

  // Firebase Auth listener + conflict-free Cart/Wishlist sync on login
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        if (serverCustomerRef.current) {
          setAuthReady(true);
          return;
        }
        if (syncedSessionUidRef.current !== null) {
          // User explicitly signed out: reset authenticated cart/owner state
          cartRef.current = [];
          setCart([]);
          localStorage.removeItem(CART_STORAGE_KEY);
          localStorage.removeItem(CART_OWNER_STORAGE_KEY);
          localStorage.removeItem(CART_UPDATED_AT_STORAGE_KEY);
          localStorage.removeItem(CART_GUEST_DIRTY_KEY);
        }
        setUserProfile(null);
        syncedSessionUidRef.current = null;
        setLoyaltyAccount(null);
        setLoyaltyTransactions([]);
        setWelcomeEligible(true);
        setAuthReady(true);
        return;
      }

      if (serverCustomerRef.current) {
        serverCustomerRef.current = null;
        setServerCustomer(null);
      }

      try {
        if (syncedSessionUidRef.current !== fbUser.uid) {
          syncedSessionUidRef.current = fbUser.uid;
          fbUser
            .getIdToken()
            .then((tok) => {
              if (!tok) return;
              return fetch('/api/customers/session', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${tok}`,
                },
                body: JSON.stringify({
                  displayName: fbUser.displayName || '',
                  provider: fbUser.providerData?.[0]?.providerId || 'firebase',
                  phone: fbUser.phoneNumber || '',
                }),
              });
            })
            .catch(() => {});
        }

        const profile = await ensureUserProfile(fbUser, {
          preferredLang: lang,
          preferredTheme: theme,
        });
        setUserProfile(profile);

        const remote = await loadUserCartWithMeta(fbUser.uid);
        const localCart = cartRef.current;
        const savedOwner = localStorage.getItem(CART_OWNER_STORAGE_KEY);
        const localUpdatedAt = localStorage.getItem(CART_UPDATED_AT_STORAGE_KEY) || '';
        const guestDirty = localStorage.getItem(CART_GUEST_DIRTY_KEY) === '1';

        let resolved: CartItem[];
        if (savedOwner === fbUser.uid && !guestDirty) {
          // Same signed-in user reloading: pick newer timestamp, never sum duplicates
          if (remote.updatedAt && (!localUpdatedAt || remote.updatedAt > localUpdatedAt)) {
            resolved = remote.items;
          } else {
            resolved = localCart;
          }
        } else if (guestDirty && localCart.length > 0) {
          // Guest edited cart while signed out, then signed in: merge once without inflating existing items
          const mergedMap = new Map<string, CartItem>();
          for (const item of remote.items) mergedMap.set(item.variantId, { ...item });
          for (const item of localCart) {
            const existing = mergedMap.get(item.variantId);
            if (existing) {
              existing.quantity = Math.min(50, Math.max(existing.quantity, item.quantity));
            } else {
              mergedMap.set(item.variantId, { ...item });
            }
          }
          resolved = Array.from(mergedMap.values());
        } else if (remote.items.length > 0) {
          resolved = remote.items;
        } else {
          resolved = localCart;
        }

        const sanitized = normalizeCartList(resolved, variantsRef.current, productsRef.current);
        const nowIso = new Date().toISOString();
        cartRef.current = sanitized;
        setCart(sanitized);
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(sanitized));
        localStorage.setItem(CART_OWNER_STORAGE_KEY, fbUser.uid);
        localStorage.setItem(CART_UPDATED_AT_STORAGE_KEY, nowIso);
        localStorage.removeItem(CART_GUEST_DIRTY_KEY);
        saveUserCart(fbUser.uid, sanitized).catch(() => {});

        const remoteWish = await loadUserWishlist(fbUser.uid);
        setWishlist((localWish) => {
          const mergedWish = Array.from(new Set([...remoteWish, ...localWish]));
          localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(mergedWish));
          saveUserWishlist(fbUser.uid, mergedWish).catch(() => {});
          return mergedWish;
        });

        fbUser
          .getIdToken()
          .then((tok) => {
            if (!tok) return;
            return fetch('/api/loyalty/my', {
              headers: { Authorization: `Bearer ${tok}` },
            }).then(async (res) => {
              if (!res.ok) return;
              const data = (await res.json()) as {
                account?: LoyaltyAccount;
                transactions?: LoyaltyTransaction[];
                welcomeEligible?: boolean;
              };
              if (data.account) setLoyaltyAccount(data.account);
              if (Array.isArray(data.transactions)) setLoyaltyTransactions(data.transactions);
              if (typeof data.welcomeEligible === 'boolean') {
                setWelcomeEligible(data.welcomeEligible);
              }
            });
          })
          .catch(() => {});
      } catch (err) {
        console.error('Auth hydration error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  const getIdToken = useCallback(async () => {
    if (auth.currentUser) {
      return auth.currentUser.getIdToken();
    }
    return serverCustomerRef.current?.token ?? null;
  }, []);

  const registerCustomerWithEmail = useCallback(
    async (fullName: string, email: string, password: string, rememberMe = true, phone = '') => {
      const res = await fetch('/api/customers/auth/register', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, password, rememberMe, phone }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json') || (res.redirected && res.url.includes('accounts.google.com'))) {
        const err = new Error('PROXY_HTML_RESPONSE') as Error & { code?: string };
        err.code = 'PROXY_HTML_RESPONSE';
        throw err;
      }
      const json = (await res.json().catch(() => ({}))) as {
        token?: string;
        user?: {
          uid: string;
          email: string;
          displayName: string;
          phone?: string;
          preferredLang?: 'ar' | 'en';
          preferredTheme?: 'light' | 'dark' | 'system';
        };
        addresses?: CustomerAddress[];
        wishlist?: string[];
        cart?: CartItem[];
        error?: string;
        message?: string;
      };
      if (!res.ok || !json.token || !json.user) {
        const err = new Error(json.message || json.error || `HTTP_${res.status}`) as Error & {
          code?: string;
        };
        err.code = json.error || `HTTP_${res.status}`;
        throw err;
      }
      hydrateServerCustomerSession({
        token: json.token,
        user: json.user,
        addresses: json.addresses,
        wishlist: json.wishlist,
        cart: json.cart,
      });
    },
    [hydrateServerCustomerSession],
  );

  const loginCustomerWithEmail = useCallback(
    async (email: string, password: string, rememberMe = true) => {
      const res = await fetch('/api/customers/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json') || (res.redirected && res.url.includes('accounts.google.com'))) {
        const err = new Error('PROXY_HTML_RESPONSE') as Error & { code?: string };
        err.code = 'PROXY_HTML_RESPONSE';
        throw err;
      }
      const json = (await res.json().catch(() => ({}))) as {
        token?: string;
        user?: {
          uid: string;
          email: string;
          displayName: string;
          phone?: string;
          preferredLang?: 'ar' | 'en';
          preferredTheme?: 'light' | 'dark' | 'system';
        };
        addresses?: CustomerAddress[];
        wishlist?: string[];
        cart?: CartItem[];
        error?: string;
        message?: string;
      };
      if (!res.ok || !json.token || !json.user) {
        const err = new Error(json.message || json.error || `HTTP_${res.status}`) as Error & {
          code?: string;
        };
        err.code = json.error || `HTTP_${res.status}`;
        throw err;
      }
      hydrateServerCustomerSession({
        token: json.token,
        user: json.user,
        addresses: json.addresses,
        wishlist: json.wishlist,
        cart: json.cart,
      });
    },
    [hydrateServerCustomerSession],
  );

  const logoutCustomer = useCallback(async () => {
    const hadServer = Boolean(serverCustomerRef.current);
    serverCustomerRef.current = null;
    setServerCustomer(null);
    await fetch('/api/customers/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
    }).catch(() => {});
    if (auth.currentUser) {
      await firebaseLogoutUser().catch(() => {});
    }
    if (hadServer) {
      cartRef.current = [];
      setCart([]);
      localStorage.removeItem(CART_STORAGE_KEY);
      localStorage.removeItem(CART_OWNER_STORAGE_KEY);
      localStorage.removeItem(CART_UPDATED_AT_STORAGE_KEY);
      localStorage.removeItem(CART_GUEST_DIRTY_KEY);
      setUserProfile(null);
      setLoyaltyAccount(null);
      setLoyaltyTransactions([]);
      setWelcomeEligible(true);
    }
  }, []);

  const loadClientAddresses = useCallback(async (): Promise<CustomerAddress[]> => {
    if (auth.currentUser) {
      return loadUserAddresses(auth.currentUser.uid);
    }
    const session = serverCustomerRef.current;
    if (!session) return [];
    const res = await fetch('/api/customers/auth/session', {
      credentials: 'same-origin',
      headers: { Authorization: `Bearer ${session.token}` },
    });
    if (!res.ok) return session.addresses;
    const data = (await res.json().catch(() => ({}))) as { addresses?: CustomerAddress[] };
    const addrs = Array.isArray(data.addresses) ? data.addresses : session.addresses;
    setServerCustomer((prev) => (prev ? { ...prev, addresses: addrs } : prev));
    return addrs;
  }, []);

  const saveClientProfile = useCallback(async (patch: Partial<UserProfile>) => {
    if (auth.currentUser) {
      await saveUserProfile(auth.currentUser.uid, patch);
      setUserProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      return;
    }
    const session = serverCustomerRef.current;
    if (!session) throw new Error('Not signed in');
    const res = await fetch('/api/customers/profile', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(patch),
    });
    if (!res.ok) throw new Error('Failed to save profile');
    const data = (await res.json()) as {
      user: {
        uid: string;
        email: string;
        displayName: string;
        phone?: string;
        preferredLang?: 'ar' | 'en';
        preferredTheme?: 'light' | 'dark' | 'system';
      };
    };
    setServerCustomer((prev) =>
      prev
        ? {
            ...prev,
            user: {
              ...prev.user,
              displayName: data.user.displayName,
            },
          }
        : prev,
    );
    setUserProfile((prev) =>
      prev
        ? {
            ...prev,
            fullName: data.user.displayName,
            phone: data.user.phone || '',
          }
        : prev,
    );
  }, []);

  const saveClientAddress = useCallback(async (addr: CustomerAddress) => {
    if (auth.currentUser) {
      await saveUserAddress(auth.currentUser.uid, addr);
      return;
    }
    const session = serverCustomerRef.current;
    if (!session) throw new Error('Not signed in');
    const res = await fetch('/api/customers/addresses', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(addr),
    });
    if (!res.ok) throw new Error('Failed to save address');
    const data = (await res.json()) as { address: CustomerAddress };
    setServerCustomer((prev) =>
      prev ? { ...prev, addresses: [...prev.addresses, data.address] } : prev,
    );
  }, []);

  const deleteClientAddress = useCallback(async (addressId: string) => {
    if (auth.currentUser) {
      await deleteUserAddress(auth.currentUser.uid, addressId);
      return;
    }
    const session = serverCustomerRef.current;
    if (!session) throw new Error('Not signed in');
    await fetch(`/api/customers/addresses/${encodeURIComponent(addressId)}`, {
      method: 'DELETE',
      credentials: 'same-origin',
      headers: { Authorization: `Bearer ${session.token}` },
    });
    setServerCustomer((prev) =>
      prev ? { ...prev, addresses: prev.addresses.filter((a) => a.id !== addressId) } : prev,
    );
  }, []);

  const loginAdminWithPassword = useCallback(async (username: string, password: string) => {
    const cleanBidi = (raw: string) =>
      String(raw || '')
        .replace(/[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, '')
        .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
        .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06F0))
        .replace(/\uFF03/g, '#')
        .trim();

    const cleanedUsername = cleanBidi(username);
    const cleanedPassword = cleanBidi(password);

    const res = await fetch('/api/admin/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: cleanedUsername, password: cleanedPassword }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json') || (res.redirected && res.url.includes('accounts.google.com'))) {
      const err = new Error('PROXY_HTML_RESPONSE') as Error & {
        code?: string;
        status?: number;
      };
      err.code = 'PROXY_HTML_RESPONSE';
      err.status = res.status;
      throw err;
    }
    const json = (await res.json().catch(() => ({}))) as {
      token?: string;
      overview?: unknown;
      message?: string;
      error?: string;
    };
    if (!res.ok || !json.token) {
      const err = new Error(json.message || json.error || `HTTP_${res.status}`) as Error & {
        code?: string;
        status?: number;
      };
      err.code = json.error || `HTTP_${res.status}`;
      err.status = res.status;
      throw err;
    }
    setAdminSessionNotice('');
    setInitialAdminOverview(json.overview ?? null);
    setAdminToken(json.token);
  }, []);

  const logoutAdmin = useCallback((notice?: string) => {
    setAdminToken(null);
    setInitialAdminOverview(null);
    fetch('/api/admin/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    if (typeof notice === 'string') {
      setAdminSessionNotice(notice);
    }
  }, []);

  const clearInitialAdminOverview = useCallback(() => {
    setInitialAdminOverview(null);
  }, []);

  const setAdminSessionToken = useCallback((token: string | null) => {
    setAdminToken(token);
  }, []);

  const persistCart = useCallback((next: CartItem[]) => {
    const nowIso = new Date().toISOString();
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    localStorage.setItem(CART_UPDATED_AT_STORAGE_KEY, nowIso);
    if (auth.currentUser) {
      localStorage.setItem(CART_OWNER_STORAGE_KEY, auth.currentUser.uid);
      localStorage.removeItem(CART_GUEST_DIRTY_KEY);
      saveUserCart(auth.currentUser.uid, next).catch(() => {});
    } else if (serverCustomerRef.current) {
      localStorage.setItem(CART_OWNER_STORAGE_KEY, serverCustomerRef.current.user.uid);
      localStorage.removeItem(CART_GUEST_DIRTY_KEY);
      fetch('/api/customers/cart', {
        method: 'PUT',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${serverCustomerRef.current.token}`,
        },
        body: JSON.stringify({ items: next }),
      }).catch(() => {});
    } else {
      localStorage.setItem(CART_GUEST_DIRTY_KEY, '1');
    }
  }, []);

  const addToCart = useCallback(
    (productId: string, variantId: string, quantity: number = 1) => {
      const variant = variants.find((v) => v.id === variantId && v.active);
      if (!variant || variant.availableStock <= 0) {
        notify(lang === 'ar' ? 'نفدت الكمية لهذا الحجم' : 'This size is out of stock', 'error');
        return;
      }
      const requestedQty = Math.max(1, Math.floor(Number(quantity) || 1));
      const prev = cartRef.current;
      const existing = prev.find((i) => i.variantId === variantId);
      const currentQty = existing ? existing.quantity : 0;
      const maxAllowed = Math.min(variant.availableStock, 50);
      const nextQty = Math.min(maxAllowed, currentQty + requestedQty);

      if (nextQty <= currentQty && existing) {
        notify(
          lang === 'ar'
            ? `الحد الأقصى المتاح ${maxAllowed} قطعة`
            : `Maximum available stock is ${maxAllowed}`,
          'error',
        );
        return;
      }

      const next = existing
        ? prev.map((i) => (i.variantId === variantId ? { ...i, quantity: nextQty } : i))
        : [...prev, { productId, variantId, quantity: nextQty }];
      cartRef.current = next;
      setCart(next);
      persistCart(next);
      notify(lang === 'ar' ? 'تمت الإضافة إلى السلة' : 'Added to your bag', 'success');
    },
    [variants, lang, notify, persistCart],
  );

  const updateCartQuantity = useCallback(
    (variantId: string, quantity: number) => {
      const variant = variants.find((v) => v.id === variantId);
      const requestedQty = Math.floor(Number(quantity));
      const prev = cartRef.current;

      if (!Number.isFinite(requestedQty) || requestedQty <= 0 || (variant && variant.availableStock <= 0)) {
        const next = prev.filter((i) => i.variantId !== variantId);
        cartRef.current = next;
        setCart(next);
        persistCart(next);
        return;
      }

      const maxStock = variant ? Math.min(variant.availableStock, 50) : 50;
      const clampedQty = Math.min(maxStock, Math.max(1, requestedQty));
      const next = prev.map((i) =>
        i.variantId === variantId ? { ...i, quantity: clampedQty } : i,
      );
      cartRef.current = next;
      setCart(next);
      persistCart(next);
    },
    [variants, persistCart],
  );

  const removeFromCart = useCallback(
    (variantId: string) => {
      const next = cartRef.current.filter((i) => i.variantId !== variantId);
      cartRef.current = next;
      setCart(next);
      persistCart(next);
    },
    [persistCart],
  );

  const clearCart = useCallback(() => {
    cartRef.current = [];
    setCart([]);
    persistCart([]);
  }, [persistCart]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
        if (auth.currentUser) {
          saveUserWishlist(auth.currentUser.uid, next).catch(() => {});
        } else if (serverCustomerRef.current) {
          fetch('/api/customers/wishlist', {
            method: 'PUT',
            credentials: 'same-origin',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${serverCustomerRef.current.token}`,
            },
            body: JSON.stringify({ productIds: next }),
          }).catch(() => {});
        }
        notify(
          exists
            ? lang === 'ar'
              ? 'تمت الإزالة من المفضلة'
              : 'Removed from wishlist'
            : lang === 'ar'
              ? 'تمت الإضافة للمفضلة'
              : 'Saved to wishlist',
          'info',
        );
        return next;
      });
    },
    [lang, notify],
  );

  const recordView = useCallback((productId: string) => {
    setRecentlyViewed((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(0, 6);
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const refreshLoyalty = useCallback(async () => {
    const tok = auth.currentUser
      ? await auth.currentUser.getIdToken().catch(() => null)
      : serverCustomerRef.current?.token ?? null;
    if (!tok) {
      setLoyaltyAccount(null);
      setLoyaltyTransactions([]);
      setWelcomeEligible(true);
      return;
    }
    try {
      const res = await fetch('/api/loyalty/my', {
        credentials: 'same-origin',
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        account?: LoyaltyAccount;
        transactions?: LoyaltyTransaction[];
        welcomeEligible?: boolean;
      };
      if (data.account) setLoyaltyAccount(data.account);
      if (Array.isArray(data.transactions)) setLoyaltyTransactions(data.transactions);
      if (typeof data.welcomeEligible === 'boolean') {
        setWelcomeEligible(data.welcomeEligible);
      }
    } catch {
      // Ignore silent refresh error
    }
  }, []);

  const toggleCompare = useCallback(
    (productId: string) => {
      setCompareIds((prev) => {
        const exists = prev.includes(productId);
        if (exists) {
          const next = prev.filter((id) => id !== productId);
          localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
          return next;
        }
        if (prev.length >= 3) {
          notify(
            lang === 'ar'
              ? 'يمكنك مقارنة ٣ عطور كحد أقصى في نفس الوقت'
              : 'You can compare up to 3 perfumes at once',
            'info',
          );
          return prev;
        }
        const next = [...prev, productId];
        localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
        notify(
          lang === 'ar' ? 'تمت الإضافة إلى المقارنة' : 'Added to comparison',
          'success',
        );
        return next;
      });
    },
    [lang, notify],
  );

  const setCompareList = useCallback((productIds: string[]) => {
    const clean = Array.from(new Set(productIds.filter(Boolean))).slice(0, 3);
    localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(clean));
    setCompareIds(clean);
  }, []);

  const removeFromCompare = useCallback((productId: string) => {
    setCompareIds((prev) => {
      const next = prev.filter((id) => id !== productId);
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    localStorage.removeItem(COMPARE_STORAGE_KEY);
    setCompareIds([]);
  }, []);

  const cartCount = useMemo(() => {
    if (variants.length === 0) {
      return cart.reduce((acc, item) => acc + item.quantity, 0);
    }
    return cart.reduce((acc, item) => {
      const variant = variants.find((v) => v.id === item.variantId && v.active);
      const product = variant
        ? products.find((p) => (p.id === item.productId || p.id === variant.productId) && p.active)
        : undefined;
      return variant && product ? acc + item.quantity : acc;
    }, 0);
  }, [cart, variants, products]);

  return (
    <StoreContext.Provider
      value={{
        lang,
        setLang,
        theme,
        setTheme,
        resolvedTheme,
        route,
        navigate,
        settings,
        homepageSections,
        categories,
        brands,
        products,
        variants,
        shippingZones,
        reviews,
        loadingStorefront,
        refreshStorefront,
        user,
        authReady,
        userProfile,
        isAdmin,
        adminRole,
        adminToken,
        initialAdminOverview,
        clearInitialAdminOverview,
        adminSessionNotice,
        setAdminSessionNotice,
        loginAdminWithPassword,
        logoutAdmin,
        setAdminSessionToken,
        registerCustomerWithEmail,
        loginCustomerWithEmail,
        logoutCustomer,
        loadClientAddresses,
        saveClientProfile,
        saveClientAddress,
        deleteClientAddress,
        getIdToken,
        cart,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        wishlist,
        toggleWishlist,
        recentlyViewed,
        recordView,
        compareIds,
        toggleCompare,
        setCompareList,
        removeFromCompare,
        clearCompare,
        loyaltyAccount,
        loyaltyTransactions,
        welcomeEligible,
        refreshLoyalty,
        toasts,
        notify,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
