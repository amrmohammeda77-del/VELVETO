import {
  Award,
  Eye,
  EyeOff,
  Gift,
  LogOut,
  MapPin,
  Package,
  Plus,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import {
  formatEGP,
  isValidEgyptPhone,
  normalizeEgyptPhone,
  ORDER_STATUS_LABELS,
} from '../lib/egypt';
import {
  formatFirebaseAuthError,
  resendVerificationEmail,
  resetPassword,
} from '../lib/firebase';
import { t } from '../lib/i18n';
import type { CustomerAddress, Order } from '../types/commerce';

export function AuthPage({ initialMode = 'login' }: { initialMode?: 'login' | 'register' | 'forgot' }) {
  const {
    lang,
    user,
    navigate,
    notify,
    registerCustomerWithEmail,
    loginCustomerWithEmail,
  } = useStore();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [formError, setFormError] = useState('');
  const [formErrorCode, setFormErrorCode] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setFormError('');
    setFormErrorCode('');
  }, [initialMode]);

  useEffect(() => {
    if (user) {
      navigate('/account');
    }
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormErrorCode('');
    setBusy(true);
    try {
      if (mode === 'register') {
        const normalizedPhone = normalizeEgyptPhone(phone);
        if (!normalizedPhone || !isValidEgyptPhone(normalizedPhone)) {
          throw Object.assign(new Error('Please enter a valid Egyptian phone number.'), { code: 'INVALID_PHONE' });
        }
        await registerCustomerWithEmail(fullName, email, password, rememberMe, normalizedPhone);
        notify(
          lang === 'ar'
            ? 'تم إنشاء الحساب وتسجيل الدخول بنجاح'
            : 'Account created and signed in successfully',
          'success',
        );
      } else if (mode === 'login') {
        await loginCustomerWithEmail(email, password, rememberMe);
        notify(lang === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Signed in successfully', 'success');
      } else {
        await resetPassword(email);
        notify(
          lang === 'ar'
            ? 'تم إرسال رابط استعادة كلمة المرور لبريدك'
            : 'Password reset email dispatched',
          'success',
        );
        setMode('login');
      }
    } catch (err) {
      const formatted = formatFirebaseAuthError(err, lang, 'email');
      setFormError(formatted.message);
      setFormErrorCode(formatted.code);
      notify(formatted.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-8 sm:py-14">
      <div className="p-5 sm:p-8 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-6">
        <div className="space-y-1 text-center">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
            {mode === 'register'
              ? lang === 'ar'
                ? 'إنشاء حساب جديد'
                : 'Create Client Account'
              : mode === 'forgot'
                ? lang === 'ar'
                  ? 'استعادة كلمة المرور'
                  : 'Reset Password'
                : lang === 'ar'
                  ? 'تسجيل الدخول'
                  : 'Client Sign In'}
          </h1>
          <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
            {lang === 'ar'
              ? 'الوصول لطلباتك، عناوينك في مصر، وقائمة المفضلة'
              : 'Access your orders, saved Egyptian addresses, and wishlist'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#334155] dark:text-[#CBD6E4]">
                {lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}
              </label>
              <input
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder={lang === 'ar' ? 'مثال: أحمد محمد' : 'Your full name'}
                className="w-full h-11 px-3.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
              />
            </div>
          )}
          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#334155] dark:text-[#CBD6E4]">
                {lang === 'ar' ? 'رقم الهاتف' : 'Phone Number'}
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="+20 10 1234 5678"
                className="w-full h-11 px-3.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
              />
            </div>
          )}
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#334155] dark:text-[#CBD6E4]">
              {lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
            </label>
            <input
              type="email"
              required
              dir="ltr"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="name@example.com"
              className="w-full h-11 px-3.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
            />
          </div>
          {mode !== 'forgot' && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#334155] dark:text-[#CBD6E4]">
                {lang === 'ar' ? 'كلمة المرور' : 'Password'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  dir="ltr"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder={lang === 'ar' ? '٦ أحرف على الأقل' : 'At least 6 characters'}
                  className="w-full h-11 ps-3.5 pe-11 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={
                  showPassword
                    ? lang === 'ar'
                      ? 'إخفاء كلمة المرور'
                      : 'Hide password'
                    : lang === 'ar'
                      ? 'إظهار كلمة المرور'
                      : 'Show password'
                }
                className="absolute inset-y-0 end-2 flex items-center justify-center w-8 text-[#4D5E75] dark:text-[#8FA0B8] hover:text-[#0B1220] dark:hover:text-[#EFF4FA]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
              </div>
            </div>
          )}

          {formError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 text-xs text-red-700 dark:text-red-200 leading-relaxed space-y-2"
            >
              <p>{formError}</p>
              {(formErrorCode === 'auth/iframe-popup-blocked' ||
                formErrorCode === 'auth/popup-blocked' ||
                formErrorCode === 'auth/popup-closed-by-user' ||
                formErrorCode === 'auth/internal-error') &&
                typeof window !== 'undefined' && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block font-semibold underline text-red-800 dark:text-red-100"
                  >
                    {lang === 'ar'
                      ? 'فتح الصفحة في متصفح/علامة تبويب مستقلة'
                      : 'Open page in standalone browser tab'}
                  </a>
                )}
            </div>
          )}

          {mode !== 'forgot' && (
            <label className="flex items-center gap-2 text-xs text-[#4D5E75] dark:text-[#8FA0B8] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
                className="w-4 h-4"
              />
              <span>{lang === 'ar' ? 'تذكرني على هذا الجهاز' : 'Remember me on this device'}</span>
            </label>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {busy
              ? lang === 'ar'
                ? 'جاري المعالجة...'
                : 'Please wait...'
              : mode === 'register'
                ? lang === 'ar'
                  ? 'تسجيل الحساب'
                  : 'Register'
                : mode === 'forgot'
                  ? lang === 'ar'
                    ? 'إرسال رابط الاستعادة'
                    : 'Send Reset Link'
                  : lang === 'ar'
                    ? 'دخول'
                    : 'Sign In'}
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#2E5278] dark:text-[#C8DCF0] pt-2">
          <button
            type="button"
            onClick={() => {
              setFormError('');
              setMode(mode === 'register' ? 'login' : 'register');
            }}
            className="hover:underline"
          >
            {mode === 'register'
              ? lang === 'ar'
                ? 'لديك حساب بالفعل؟ تسجيل الدخول'
                : 'Already have an account? Sign in'
              : lang === 'ar'
                ? 'إنشاء حساب جديد'
                : 'Create an account'}
          </button>
          {mode === 'login' && (
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setMode('forgot');
              }}
              className="hover:underline"
            >
              {lang === 'ar' ? 'نسيت كلمة المرور؟' : 'Forgot password?'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function AccountDashboardPage() {
  const {
    lang,
    user,
    userProfile,
    shippingZones,
    settings,
    loyaltyAccount,
    loyaltyTransactions,
    refreshLoyalty,
    getIdToken,
    logoutCustomer,
    loadClientAddresses,
    saveClientProfile,
    saveClientAddress,
    deleteClientAddress,
    navigate,
    notify,
  } = useStore();
  const dict = t(lang);

  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [showAddAddress, setShowAddAddress] = useState(false);

  const [newLabel, setNewLabel] = useState('Home');
  const [newGov, setNewGov] = useState(shippingZones[0]?.governorateEn || 'Cairo');
  const [newCity, setNewCity] = useState(shippingZones[0]?.cities[0]?.nameEn || 'Zamalek');
  const [newArea, setNewArea] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [newBldg, setNewBldg] = useState('');
  const [newPhone, setNewPhone] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    setProfileName(userProfile?.fullName || user.displayName || '');
    setProfilePhone(userProfile?.phone || '');

    getIdToken()
      .then((tok) => {
        if (!tok) return;
        return fetch('/api/orders/my', {
          credentials: 'same-origin',
          headers: { Authorization: `Bearer ${tok}` },
        });
      })
      .then((r) => (r && r.ok ? r.json() : null))
      .then((d) => d && setOrders(d.orders || []))
      .catch(() => {});

    loadClientAddresses()
      .then((addrs) => setAddresses(addrs))
      .catch(() => {});

    refreshLoyalty().catch(() => {});
  }, [user, userProfile, getIdToken, loadClientAddresses, refreshLoyalty, navigate]);

  if (!user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profilePhone && !isValidEgyptPhone(profilePhone)) {
      notify(lang === 'ar' ? 'رقم الموبايل غير صحيح' : 'Invalid Egyptian mobile number', 'error');
      return;
    }
    try {
      await saveClientProfile({
        fullName: profileName,
        phone: profilePhone ? normalizeEgyptPhone(profilePhone) || '' : '',
      });
      notify(lang === 'ar' ? 'تم تحديث الملف الشخصي' : 'Profile saved', 'success');
    } catch {
      notify(lang === 'ar' ? 'تعذر الحفظ' : 'Unable to save profile', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizeEgyptPhone(newPhone);
    if (!norm) {
      notify(lang === 'ar' ? 'أدخل رقم موبايل مصري صحيح' : 'Enter valid Egyptian mobile number', 'error');
      return;
    }
    const addr: CustomerAddress = {
      id: `addr-${Date.now()}`,
      userId: user.uid,
      label: newLabel,
      fullName: profileName || user.displayName || 'Customer',
      phone: norm,
      governorate: newGov,
      city: newCity,
      area: newArea,
      street: newStreet,
      buildingNumber: newBldg,
      isDefault: addresses.length === 0,
      createdAt: new Date().toISOString(),
    };
    try {
      await saveClientAddress(addr);
      setAddresses((prev) => [...prev, addr]);
      setShowAddAddress(false);
      setNewArea('');
      setNewStreet('');
      setNewBldg('');
      notify(lang === 'ar' ? 'تم حفظ العنوان' : 'Address saved', 'success');
    } catch {
      notify(lang === 'ar' ? 'يرجى تأكيد البريد الإلكتروني لحفظ العناوين' : 'Verify your email to save addresses', 'error');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await deleteClientAddress(id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch {
      notify(lang === 'ar' ? 'تعذر حذف العنوان' : 'Unable to delete address', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8 sm:space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D8E2EE] dark:border-[#1D273B] pb-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] flex items-center justify-center shrink-0">
            <UserIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA] break-words">
              {user.displayName || user.email}
            </h1>
            <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] break-all">
              {user.email || (lang === 'ar' ? 'حساب عميل' : 'Client Account')}
              {user.email ? (
                <>
                  {' · '}
                  {user.emailVerified
                    ? lang === 'ar'
                      ? 'بريد موثق'
                      : 'Verified'
                    : lang === 'ar'
                      ? 'بانتظار تأكيد البريد'
                      : 'Email verification pending'}
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {user.email && !user.emailVerified && (
            <button
              type="button"
              onClick={() =>
                resendVerificationEmail()
                  .then(() =>
                    notify(
                      lang === 'ar'
                        ? 'تم إعادة إرسال رسالة تأكيد البريد'
                        : 'Verification email sent',
                      'success',
                    ),
                  )
                  .catch(() =>
                    notify(
                      lang === 'ar'
                        ? 'يرجى الانتظار قليلاً قبل إعادة الإرسال'
                        : 'Please wait a moment before resending',
                      'error',
                    ),
                  )
              }
              className="h-10 px-4 rounded-lg border border-[#2E5278]/50 dark:border-[#C8DCF0]/40 text-xs font-medium text-[#2E5278] dark:text-[#C8DCF0]"
            >
              {lang === 'ar' ? 'إرسال رابط التفعيل' : 'Verify Email'}
            </button>
          )}
          <button
            type="button"
            onClick={() => logoutCustomer().then(() => navigate('/'))}
            className="h-10 px-4 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-xs font-medium text-[#0B1220] dark:text-[#EFF4FA] inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            <span>{dict.logout}</span>
          </button>
        </div>
      </div>

      {/* Loyalty Rewards & Welcome Gift Summary */}
      {settings.loyaltyEnabled !== false && (
        <section className="p-4 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#E5EDF7] dark:bg-[#162033] border border-[#2E5278]/30 dark:border-[#C8DCF0]/30 flex items-center justify-center shrink-0">
                <Award className="w-5 h-5 text-[#2E5278] dark:text-[#C8DCF0]" />
              </div>
              <div>
                <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                  {dict.loyaltyTitle}
                </h2>
                <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar'
                    ? `اكسب ${settings.loyaltyPointsPer100Egp ?? 10} نقاط لكل ١٠٠ ج.م. عند تأكيد استلام الطلب`
                    : `Earn ${settings.loyaltyPointsPer100Egp ?? 10} pts per 100 EGP upon delivery confirmation`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="px-4 py-2 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B]">
                <p className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar' ? 'رصيدك الحالي' : 'Current Balance'}
                </p>
                <p className="font-semibold tabular-nums text-[#2E5278] dark:text-[#C8DCF0]">
                  {loyaltyAccount?.pointsBalance ?? 0} {lang === 'ar' ? 'نقطة' : 'pts'}{' '}
                  <span className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    (
                    {formatEGP(
                      (loyaltyAccount?.pointsBalance ?? 0) *
                        (settings.loyaltyPointValuePiasters ?? 100),
                      lang,
                    )}
                    )
                  </span>
                </p>
              </div>
              <div className="px-4 py-2 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B]">
                <p className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar' ? 'إجمالي المكتسب' : 'Lifetime Earned'}
                </p>
                <p className="font-semibold tabular-nums text-[#0B1220] dark:text-[#EFF4FA]">
                  {loyaltyAccount?.lifetimeEarned ?? 0} {lang === 'ar' ? 'نقطة' : 'pts'}
                </p>
              </div>
            </div>
          </div>

          {loyaltyTransactions.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#E5EDF7] dark:border-[#1D273B]">
              <p className="text-xs font-semibold text-[#4D5E75] dark:text-[#8FA0B8]">
                {lang === 'ar' ? 'سجل حركات النقاط' : 'Points Activity'}
              </p>
              <div className="divide-y divide-[#E5EDF7] dark:divide-[#1D273B] max-h-52 overflow-y-auto">
                {loyaltyTransactions.slice(0, 10).map((ltx) => (
                  <div
                    key={ltx.id}
                    className="py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">
                        {lang === 'ar' ? ltx.noteAr : ltx.noteEn}
                      </p>
                      <p className="text-[11px] text-[#64748B] dark:text-[#8FA0B8]">
                        {new Date(ltx.createdAt).toLocaleDateString(
                          lang === 'ar' ? 'ar-EG' : 'en-GB',
                        )}
                      </p>
                    </div>
                    <span
                      className={`font-mono font-semibold tabular-nums shrink-0 ${
                        ltx.points >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {ltx.points >= 0 ? `+${ltx.points}` : ltx.points}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        {/* Profile & Saved Addresses */}
        <div className="lg:col-span-5 min-w-0 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="p-4 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4"
          >
            <h2 className="font-display text-xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {lang === 'ar' ? 'البيانات الشخصية' : 'Personal Profile'}
            </h2>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              placeholder={dict.fullName}
              className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
            />
            <input
              type="tel"
              dir="ltr"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              placeholder="01012345678"
              className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm font-mono"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold"
            >
              {lang === 'ar' ? 'حفظ التعديلات' : 'Save Changes'}
            </button>
          </form>

          <div className="p-4 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#0B1220] dark:text-[#EFF4FA] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                <span>{lang === 'ar' ? 'العناوين المحفوظة' : 'Saved Addresses'}</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowAddAddress((v) => !v)}
                className="text-xs font-semibold text-[#2E5278] dark:text-[#C8DCF0] inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'إضافة' : 'Add'}</span>
              </button>
            </div>

            {showAddAddress && (
              <form onSubmit={handleAddAddress} className="space-y-2.5 pt-2 border-t border-[#E5EDF7] dark:border-[#1D273B]">
                <input
                  type="text"
                  required
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Home / Office"
                  className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-xs"
                />
                <select
                  value={newGov}
                  onChange={(e) => setNewGov(e.target.value)}
                  className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-xs"
                >
                  {shippingZones.map((z) => (
                    <option key={z.id} value={z.governorateEn}>
                      {lang === 'ar' ? z.governorateAr : z.governorateEn}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder={dict.city}
                  className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-xs"
                />
                <input
                  type="text"
                  required
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  placeholder={dict.area}
                  className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-xs"
                />
                <input
                  type="text"
                  required
                  value={newStreet}
                  onChange={(e) => setNewStreet(e.target.value)}
                  placeholder={dict.street}
                  className="w-full h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={newBldg}
                    onChange={(e) => setNewBldg(e.target.value)}
                    placeholder={dict.buildingNumber}
                    className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-xs"
                  />
                  <input
                    type="tel"
                    required
                    dir="ltr"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="010XXXXXXXX"
                    className="h-9 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-xs font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold"
                >
                  {lang === 'ar' ? 'حفظ العنوان' : 'Save Address'}
                </button>
              </form>
            )}

            <div className="space-y-2.5">
              {addresses.length === 0 ? (
                <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar' ? 'لا توجد عناوين محفوظة.' : 'No saved addresses yet.'}
                </p>
              ) : (
                addresses.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] flex items-start justify-between gap-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold">{a.label}</p>
                      <p className="text-[#4D5E75] dark:text-[#8FA0B8]">
                        {a.governorate}, {a.city}, {a.area}, {a.street} #{a.buildingNumber}
                      </p>
                      <p className="font-mono text-[11px]">{a.phone}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(a.id)}
                      aria-label="Delete address"
                      className="text-[#64748B] dark:text-[#8FA0B8] hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Order History */}
        <div className="lg:col-span-7 min-w-0 p-4 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5">
          <h2 className="font-display text-xl font-semibold text-[#0B1220] dark:text-[#EFF4FA] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#2E5278] dark:text-[#C8DCF0]" />
            <span>{lang === 'ar' ? 'سجل الطلبات' : 'Order History'}</span>
          </h2>
          {orders.length === 0 ? (
            <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
              {lang === 'ar' ? 'لم تقم بأي طلبات بعد.' : 'You have not placed any orders yet.'}
            </p>
          ) : (
            <div className="space-y-3">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-4 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] flex flex-wrap items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <p className="font-mono font-semibold">{ord.orderNumber}</p>
                    <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                      {ORDER_STATUS_LABELS[ord.orderStatus][lang]}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold tabular-nums">
                      {formatEGP(ord.totalPiasters, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate(`/track?order=${ord.orderNumber}`)}
                      className="text-xs font-semibold text-[#2E5278] dark:text-[#C8DCF0] hover:underline"
                    >
                      {dict.trackOrder}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function WishlistPage() {
  const { lang, products, wishlist, navigate } = useStore();
  const dict = t(lang);
  const items = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <h1 className="font-display text-3xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">{dict.wishlist}</h1>
      {items.length === 0 ? (
        <div className="p-12 text-center rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4">
          <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
            {lang === 'ar' ? 'قائمة المفضلة فارغة.' : 'Your wishlist is empty.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="px-6 py-2.5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold"
          >
            {dict.continueShopping}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
