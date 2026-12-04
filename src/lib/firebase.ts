import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  inMemoryPersistence,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type Auth,
  type User,
  type UserCredential,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CartItem, CustomerAddress, Language, ThemeMode, UserProfile } from '../types/commerce';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createFirestoreClient(): Firestore {
  if (typeof window === 'undefined') {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId,
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreClient();

function createAuthClient(): Auth {
  if (typeof window === 'undefined') {
    return getAuth(app);
  }
  try {
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
        inMemoryPersistence,
      ],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(app);
  }
}

export const auth = createAuthClient();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function probeFirestoreRestConfig(): Promise<'ok' | 'bad_config' | 'unreachable'> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const restUrl =
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}` +
      `/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}` +
      `/documents/test/connection?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(restUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (res.status === 200 || res.status === 404 || res.status === 403) {
      return 'ok';
    }
    const text = await res.text().catch(() => '');
    if (
      res.status === 400 ||
      text.includes('API_KEY_INVALID') ||
      (text.includes('NOT_FOUND') && text.toLowerCase().includes('database'))
    ) {
      return 'bad_config';
    }
    return 'unreachable';
  } catch {
    return 'unreachable';
  } finally {
    clearTimeout(timer);
  }
}

async function probeFirestoreWebChannel(): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  try {
    const dbPath = `projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}`;
    const base =
      `https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/channel` +
      `?database=${encodeURIComponent(dbPath)}&VER=8&CVER=22&X-HTTP-Session-Id=gsessionid`;
    const rid = Math.floor(10000 + Math.random() * 80000);

    const initRes = await fetch(`${base}&RID=${rid}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'count=0',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!initRes.ok) {
      return false;
    }

    const gsid = initRes.headers.get('x-http-session-id') || '';
    const initText = await initRes.text().catch(() => '');
    const sidMatch = initText.match(/\["c","([^"]+)"/);
    const sid = sidMatch ? sidMatch[1] : '';
    if (!sid) {
      return false;
    }

    const streamUrl =
      `${base}&RID=rpc&SID=${encodeURIComponent(sid)}&AID=0&CI=0&TYPE=xmlhttp` +
      (gsid ? `&gsessionid=${encodeURIComponent(gsid)}` : '');
    const streamRes = await fetch(streamUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!streamRes.ok) {
      return false;
    }

    const reader = streamRes.body?.getReader();
    if (reader) {
      try {
        const chunk = await reader.read();
        if (chunk.done && (!chunk.value || chunk.value.length === 0)) {
          return false;
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
    }
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    controller.abort();
  }
}

export async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }

  const restStatus = await probeFirestoreRestConfig();
  if (restStatus === 'bad_config') {
    console.error('Please check your Firebase configuration.');
    return;
  }
  if (restStatus === 'unreachable') {
    console.warn('Cloud Firestore REST endpoint is currently unreachable; continuing via store API.');
    return;
  }

  const streamReady = await probeFirestoreWebChannel();
  if (!streamReady) {
    console.warn('Cloud Firestore streaming channel is blocked or slow in this browser; skipping watch connection.');
    return;
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Cloud Firestore client went offline during startup check; continuing via store API.');
    }
  }
}

let redirectOutcomePromise: Promise<{ cred: UserCredential | null; error: unknown | null }> | null = null;
let redirectConsumed = false;

if (typeof window !== 'undefined') {
  void testConnection();
  redirectOutcomePromise = getRedirectResult(auth, browserPopupRedirectResolver)
    .then((cred) => ({ cred, error: null }))
    .catch((err) => {
      console.warn('Redirect sign-in result check:', err);
      return { cred: null, error: err };
    });
}

export async function consumeRedirectAuthResult(): Promise<{
  cred: UserCredential | null;
  error: unknown | null;
}> {
  if (!redirectOutcomePromise || redirectConsumed) {
    return { cred: null, error: null };
  }
  redirectConsumed = true;
  return redirectOutcomePromise;
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function cleanAuthInput(value: string): string {
  return String(value || '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, '')
    .trim();
}

function getFirebaseErrorCode(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    return String((error as { code?: unknown }).code || '');
  }
  const msg = error instanceof Error ? error.message : String(error || '');
  const match = msg.match(/\((auth\/[a-z0-9-]+)\)/i);
  return match ? match[1] : '';
}

export function formatFirebaseAuthError(
  error: unknown,
  lang: Language,
  providerLabel?: 'google' | 'email',
): { code: string; message: string } {
  const code = getFirebaseErrorCode(error);
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'INVALID_CREDENTIAL':
      return {
        code,
        message:
          lang === 'ar'
            ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة. تأكد من صحة البيانات أو أنشئ حساباً جديداً.'
            : 'Incorrect email or password. Please verify your credentials or create a new account.',
      };
    case 'auth/invalid-email':
    case 'INVALID_EMAIL':
      return {
        code,
        message:
          lang === 'ar'
            ? 'صيغة البريد الإلكتروني غير صحيحة.'
            : 'Please enter a valid email address.',
      };
    case 'INVALID_NAME':
      return {
        code,
        message:
          lang === 'ar'
            ? 'يرجى إدخال الاسم الكامل (حرفان على الأقل).'
            : 'Full name must be at least 2 characters.',
      };
    case 'INVALID_PHONE':
      return {
        code,
        message:
          lang === 'ar'
            ? 'يرجى إدخال رقم هاتف مصري صحيح.'
            : 'Please enter a valid Egyptian phone number.',
      };
    case 'auth/email-already-in-use':
    case 'EMAIL_ALREADY_IN_USE':
      return {
        code,
        message:
          lang === 'ar'
            ? 'هذا البريد الإلكتروني مسجل بالفعل. قم بتسجيل الدخول أو استخدم بريداً آخر.'
            : 'This email is already registered. Please sign in or use a different email.',
      };
    case 'auth/weak-password':
    case 'WEAK_PASSWORD':
      return {
        code,
        message:
          lang === 'ar'
            ? 'كلمة المرور ضعيفة جداً. يجب أن تكون 6 أحرف أو أرقام على الأقل.'
            : 'Password is too weak. Use at least 6 characters.',
      };
    case 'PROXY_HTML_RESPONSE':
      return {
        code,
        message:
          lang === 'ar'
            ? 'تم حظر الطلب بسبب رابط التطوير (ais-dev). استخدم رابط المشاركة العام (Share App) عند فتح المتجر من جهاز أو حساب آخر.'
            : 'Request was blocked by workspace access protection. Use the published Shared App URL on external devices.',
      };
    case 'auth/operation-not-allowed':
      return {
        code,
        message:
          providerLabel === 'google'
            ? lang === 'ar'
              ? 'تسجيل الدخول عبر Google غير مُفعّل حالياً في إعدادات Firebase. يمكنك استخدام التسجيل اليدوي أدناه.'
              : 'Google Sign-In is currently disabled in Firebase settings. Use manual registration below.'
            : lang === 'ar'
              ? 'هذه الطريقة غير مفعلة حالياً. يمكنك التسجيل بالبريد الإلكتروني أو Google.'
              : 'This sign-in method is not enabled yet. Use Email/Password or Google.',
      };
    case 'auth/unauthorized-domain':
      return {
        code,
        message:
          lang === 'ar'
            ? `النطاق الحالي (${host}) غير مضاف ضمن النطاقات المصرح بها في إعدادات Firebase Authentication.`
            : `This domain (${host}) is not listed under Authorized Domains in Firebase Authentication settings.`,
      };
    case 'auth/popup-blocked':
      return {
        code,
        message:
          lang === 'ar'
            ? 'المتصفح حظر نافذة تسجيل الدخول المنبثقة. يرجى السماح بالنوافذ المنبثقة لهذا الموقع والمحاولة مرة أخرى.'
            : 'Popup window was blocked by your browser. Please allow popups for this site and try again.',
      };
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return {
        code,
        message:
          lang === 'ar'
            ? 'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.'
            : 'Sign-in window was closed before completion.',
      };
    case 'auth/account-exists-with-different-credential':
      return {
        code,
        message:
          lang === 'ar'
            ? 'هذا البريد مرتبط بطريقة دخول أخرى (مثل Google أو البريد الإلكتروني). سجل الدخول بالطريقة الأصلية.'
            : 'An account already exists with this email under another sign-in method (such as Google or Email).',
      };
    case 'auth/too-many-requests':
      return {
        code,
        message:
          lang === 'ar'
            ? 'محاولات متكررة كثيرة. انتظر قليلاً ثم أعد المحاولة.'
            : 'Too many attempts. Please wait a moment and try again.',
      };
    case 'auth/network-request-failed':
      return {
        code,
        message:
          lang === 'ar'
            ? 'تعذر الاتصال بالشبكة أثناء تسجيل الدخول. تحقق من الإنترنت وحاول مجدداً.'
            : 'Network error during authentication. Check your connection and retry.',
      };
    case 'auth/user-disabled':
      return {
        code,
        message:
          lang === 'ar'
            ? 'تم تعطيل هذا الحساب مؤقتاً. تواصل مع الدعم.'
            : 'This account has been disabled.',
      };
    case 'auth/iframe-popup-blocked':
      return {
        code,
        message:
          lang === 'ar'
            ? 'المتصفح داخل النافذة المصغرة يمنع نافذة تسجيل الدخول. افتح المتجر في علامة تبويب مستقلة لإكمال الدخول فوراً.'
            : 'The embedded preview blocked the sign-in popup. Open the store in a standalone browser tab to sign in.',
      };
    case 'auth/web-storage-unsupported':
      return {
        code,
        message:
          lang === 'ar'
            ? 'المتصفح يعطّل تخزين الجلسة (ملفات تعريف الارتباط / الوضع المتخفي). فعّل التخزين أو استخدم متصفحاً عادياً.'
            : 'Browser storage/cookies are disabled (such as strict Private mode). Enable cookies or use a standard browser tab.',
      };
    case 'auth/internal-error':
      return {
        code,
        message:
          lang === 'ar'
            ? 'تعذر إتمام الاتصال بمزود تسجيل الدخول. تأكد من فتح المتجر في متصفح عادي وليس داخل متصفح تطبيقات مثل فيسبوك أو إنستغرام.'
            : 'Unable to reach sign-in provider. Try opening the site in Safari or Chrome directly rather than an in-app browser.',
      };
    default:
      return {
        code: code || 'auth/unknown',
        message:
          error instanceof Error && error.message
            ? lang === 'ar'
              ? `تعذر إتمام تسجيل الدخول (${code || 'خطأ غير متوقع'}).`
              : error.message
            : lang === 'ar'
              ? 'تعذر إتمام تسجيل الدخول.'
              : 'Authentication failed.',
      };
  }
}

export const FIREBASE_OAUTH_REDIRECT_URI = `https://${firebaseConfig.authDomain}/__/auth/handler`;
export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;

function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function loginWithGoogle() {
  try {
    return await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
  } catch (err) {
    const code = getFirebaseErrorCode(err);
    if (
      isEmbeddedIframe() &&
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        code === 'auth/internal-error' ||
        code === 'auth/popup-closed-by-user')
    ) {
      const iframeErr = new Error('Embedded iframe blocked popup') as Error & { code?: string };
      iframeErr.code = 'auth/iframe-popup-blocked';
      throw iframeErr;
    }
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, googleProvider, browserPopupRedirectResolver);
      return null;
    }
    throw err;
  }
}

export async function registerWithEmail(fullName: string, email: string, password: string) {
  const cleanName = cleanAuthInput(fullName);
  const cleanEmail = cleanAuthInput(email);
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
  }
  await sendEmailVerification(cred.user).catch(() => {});
  return cred;
}

export async function loginWithEmail(email: string, password: string) {
  const cleanEmail = cleanAuthInput(email);
  return signInWithEmailAndPassword(auth, cleanEmail, password);
}

export async function resetPassword(email: string) {
  const cleanEmail = cleanAuthInput(email);
  return sendPasswordResetEmail(auth, cleanEmail);
}

export async function resendVerificationEmail() {
  if (!auth.currentUser) throw new Error('Not signed in');
  return sendEmailVerification(auth.currentUser);
}

export async function logoutUser() {
  return signOut(auth);
}

export async function ensureUserProfile(
  user: User,
  defaults?: { preferredLang?: Language; preferredTheme?: ThemeMode },
): Promise<UserProfile> {
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const now = new Date().toISOString();
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const safeEmail = user.email && user.email.length >= 3
      ? user.email
      : `${user.uid}@client.nothing.eg`;
    const profile: UserProfile = {
      uid: user.uid,
      fullName: user.displayName || user.email?.split('@')[0] || 'Client',
      email: safeEmail,
      phone: '',
      photoUrl: user.photoURL || '',
      preferredLang: defaults?.preferredLang || 'ar',
      preferredTheme: defaults?.preferredTheme || 'light',
      role: 'customer',
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(ref, profile);
    return profile;
  } catch (err) {
    // Non-fatal fallback if Firestore rules/network delay initial sync
    console.warn('Profile sync skipped:', err);
    return {
      uid: user.uid,
      fullName: user.displayName || user.email?.split('@')[0] || 'Client',
      email: user.email || '',
      role: 'customer',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }
}

export async function saveUserProfile(uid: string, patch: Partial<UserProfile>): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    const now = new Date().toISOString();
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        fullName: patch.fullName || 'Client',
        email: patch.email || '',
        phone: patch.phone || '',
        photoUrl: patch.photoUrl || '',
        preferredLang: patch.preferredLang || 'ar',
        preferredTheme: patch.preferredTheme || 'light',
        role: 'customer',
        createdAt: now,
        updatedAt: now,
      });
    } else {
      const existing = snap.data() as UserProfile;
      await setDoc(ref, {
        ...existing,
        fullName: patch.fullName ?? existing.fullName,
        phone: patch.phone ?? existing.phone ?? '',
        photoUrl: patch.photoUrl ?? existing.photoUrl ?? '',
        preferredLang: patch.preferredLang ?? existing.preferredLang ?? 'ar',
        preferredTheme: patch.preferredTheme ?? existing.preferredTheme ?? 'light',
        updatedAt: now,
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadUserAddresses(uid: string): Promise<CustomerAddress[]> {
  const path = `users/${uid}/addresses`;
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'addresses'));
    return snap.docs.map((d) => d.data() as CustomerAddress);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserAddress(uid: string, address: CustomerAddress): Promise<void> {
  const path = `users/${uid}/addresses/${address.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'addresses', address.id), address);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteUserAddress(uid: string, addressId: string): Promise<void> {
  const path = `users/${uid}/addresses/${addressId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function loadUserWishlist(uid: string): Promise<string[]> {
  const path = `wishlists/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'wishlists', uid));
    if (!snap.exists()) return [];
    const data = snap.data() as { productIds?: string[] };
    return Array.isArray(data.productIds) ? data.productIds : [];
  } catch {
    return [];
  }
}

export async function saveUserWishlist(uid: string, productIds: string[]): Promise<void> {
  const path = `wishlists/${uid}`;
  try {
    await setDoc(doc(db, 'wishlists', uid), {
      userId: uid,
      productIds,
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadUserCartWithMeta(
  uid: string,
): Promise<{ items: CartItem[]; updatedAt: string | null }> {
  try {
    const snap = await getDoc(doc(db, 'carts', uid));
    if (!snap.exists()) return { items: [], updatedAt: null };
    const data = snap.data() as { items?: CartItem[]; updatedAt?: unknown };
    const items = Array.isArray(data.items)
      ? data.items.filter(
          (i): i is CartItem =>
            Boolean(i) &&
            typeof i.variantId === 'string' &&
            typeof i.productId === 'string' &&
            Number.isFinite(Number(i.quantity)) &&
            Number(i.quantity) >= 1,
        )
      : [];
    const updatedAt = typeof data.updatedAt === 'string' ? data.updatedAt : null;
    return { items, updatedAt };
  } catch {
    return { items: [], updatedAt: null };
  }
}

export async function loadUserCart(uid: string): Promise<CartItem[]> {
  const { items } = await loadUserCartWithMeta(uid);
  return items;
}

export async function saveUserCart(uid: string, items: CartItem[], couponCode?: string): Promise<void> {
  const path = `carts/${uid}`;
  try {
    await setDoc(doc(db, 'carts', uid), {
      userId: uid,
      items,
      ...(couponCode ? { couponCode } : {}),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
