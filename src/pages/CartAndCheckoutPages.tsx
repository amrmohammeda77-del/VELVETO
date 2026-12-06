import {
  Award,
  CheckCircle2,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Trash2,
  Truck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { LuxuryImage } from '../components/LuxuryImage';
import { useStore } from '../context/StoreContext';
import {
  formatEGP,
  isValidEgyptPhone,
  ORDER_STATUS_LABELS,
} from '../lib/egypt';
import { t } from '../lib/i18n';
import { buildWhatsappOrderHref } from '../lib/social';
import type {
  CheckoutCalculation,
  CustomerAddress,
  Order,
} from '../types/commerce';

function formatPromoError(code: string, lang: 'ar' | 'en'): string {
  const mapAr: Record<string, string> = {
    WELCOME_COUPON_FIRST_ORDER_ONLY: 'كود الترحيب مخصص للطلب الأول فقط.',
    COUPON_MIN_ORDER_NOT_MET: 'إجمالي الطلب أقل من الحد الأدنى لتفعيل الكود.',
    COUPON_EXPIRED: 'انتهت صلاحية كود الخصم.',
    COUPON_USAGE_LIMIT_REACHED: 'تم استنفاد الحد الأقصى لاستخدام هذا الكود.',
    COUPON_INVALID: 'كود الخصم غير صحيح أو غير مفعل.',
    LOYALTY_MIN_POINTS_NOT_MET: 'عدد النقاط أقل من الحد الأدنى للاستبدال.',
    LOYALTY_INSUFFICIENT_POINTS: 'رصيد نقاط الولاء غير كافٍ.',
    LOYALTY_AUTH_REQUIRED: 'يرجى تسجيل الدخول لاستبدال نقاط الولاء.',
    LOYALTY_DISABLED: 'برنامج نقاط الولاء متوقف حالياً.',
  };
  const mapEn: Record<string, string> = {
    WELCOME_COUPON_FIRST_ORDER_ONLY: 'Welcome code is valid on your first order only.',
    COUPON_MIN_ORDER_NOT_MET: 'Order subtotal does not meet the minimum for this code.',
    COUPON_EXPIRED: 'This promo code has expired.',
    COUPON_USAGE_LIMIT_REACHED: 'This promo code has reached its usage limit.',
    COUPON_INVALID: 'Invalid or inactive promo code.',
    LOYALTY_MIN_POINTS_NOT_MET: 'Minimum redeemable loyalty points not reached.',
    LOYALTY_INSUFFICIENT_POINTS: 'Insufficient loyalty points balance.',
    LOYALTY_AUTH_REQUIRED: 'Sign in to redeem your loyalty points.',
    LOYALTY_DISABLED: 'Loyalty points redemption is currently paused.',
  };
  return (lang === 'ar' ? mapAr[code] : mapEn[code]) || code;
}

export function CartPage() {
  const {
    lang,
    cart,
    products,
    variants,
    settings,
    user,
    getIdToken,
    updateCartQuantity,
    removeFromCart,
    navigate,
  } = useStore();
  const dict = t(lang);

  const [couponCode, setCouponCode] = useState('');
  const [calc, setCalc] = useState<CheckoutCalculation | null>(null);

  useEffect(() => {
    if (cart.length === 0) {
      setCalc(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const tok = await getIdToken().catch(() => null);
      if (tok) headers.Authorization = `Bearer ${tok}`;
      const res = await fetch('/api/checkout/calculate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          items: cart,
          couponCode: couponCode || undefined,
          customerEmail: user?.email || undefined,
        }),
      });
      if (!res.ok || cancelled) return;
      const data = await res.json();
      if (!cancelled && data) setCalc(data);
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cart, couponCode, user?.email, getIdToken]);

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">{dict.cart}</h1>
        <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">{dict.emptyCart}</p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="px-6 py-3 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold"
        >
          {dict.continueShopping}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">{dict.cart}</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        <div className="lg:col-span-8 min-w-0 space-y-4">
          {cart.map((item) => {
            const variant = variants.find((v) => v.id === item.variantId);
            const product = products.find((p) => p.id === item.productId || p.id === variant?.productId);
            if (!variant || !product) return null;
            const unitNet = Math.max(0, variant.pricePiasters - variant.discountPiasters);
            return (
              <div
                key={item.variantId}
                className="flex gap-3 sm:gap-4 p-3.5 sm:p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B]"
              >
                <LuxuryImage
                  src={product.images[0]}
                  alt={lang === 'ar' ? product.nameAr : product.nameEn}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg object-cover shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-base sm:text-lg font-semibold truncate text-[#0B1220] dark:text-[#EFF4FA]">
                        {lang === 'ar' ? product.nameAr : product.nameEn}
                      </h3>
                      <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                        {variant.label} · {variant.sku}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(variant.id)}
                      aria-label="Remove item"
                      className="text-[#64748B] dark:text-[#8FA0B8] hover:text-red-600 p-1 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2">
                    <div className="inline-flex items-center border border-[#C5D3E3] dark:border-[#29354D] rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(variant.id, item.quantity - 1)}
                        className="w-9 h-9 flex items-center justify-center"
                        aria-label="Decrease"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-9 text-center text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= variant.availableStock}
                        onClick={() => updateCartQuantity(variant.id, item.quantity + 1)}
                        className="w-9 h-9 flex items-center justify-center disabled:opacity-40"
                        aria-label="Increase"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="text-sm sm:text-base font-semibold tabular-nums">
                      {formatEGP(unitNet * item.quantity, lang)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="lg:col-span-4 min-w-0 p-4 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5">
          <h2 className="font-display text-xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
            {lang === 'ar' ? 'ملخص الطلب' : 'Order Summary'}
          </h2>


          <div className="flex gap-2">
            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder={dict.couponPlaceholder}
              className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-xs font-mono"
            />
          </div>
          {calc?.couponError && (
            <p className="text-xs text-red-600">{formatPromoError(calc.couponError, lang)}</p>
          )}
          {calc?.appliedCouponCode && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">
              {lang === 'ar' ? 'تم تفعيل الكود:' : 'Applied:'} {calc.appliedCouponCode}
            </p>
          )}
          {calc && (
            <div className="space-y-2 text-sm border-t border-[#E5EDF7] dark:border-[#1D273B] pt-4">
              <div className="flex justify-between">
                <span className="text-[#4D5E75] dark:text-[#8FA0B8]">{dict.subtotal}</span>
                <span className="tabular-nums">{formatEGP(calc.subtotalPiasters, lang)}</span>
              </div>
              {calc.discountPiasters > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>{dict.discount}</span>
                  <span className="tabular-nums">-{formatEGP(calc.discountPiasters, lang)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#E5EDF7] dark:border-[#1D273B]">
                <span>{dict.total}</span>
                <span className="tabular-nums">{formatEGP(calc.totalPiasters, lang)}</span>
              </div>
              {user && (calc.loyaltyPointsToEarn ?? 0) > 0 && (
                <p className="text-xs text-[#2E5278] dark:text-[#C8DCF0] flex items-center justify-between pt-1">
                  <span>{lang === 'ar' ? 'نقاط ولاء مكتسبة متوقعة' : 'Est. points to earn'}</span>
                  <span className="font-mono font-semibold tabular-nums">
                    +{calc.loyaltyPointsToEarn}
                  </span>
                </p>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full h-11 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold hover:opacity-90"
          >
            {dict.proceedCheckout}
          </button>
        </aside>
      </div>
    </div>
  );
}

export function CheckoutPage() {
  const {
    lang,
    cart,
    shippingZones,
    settings,
    user,
    loyaltyAccount,
    getIdToken,
    loadClientAddresses,
    clearCart,
    refreshStorefront,
    refreshLoyalty,
    navigate,
    notify,
  } = useStore();
  const dict = t(lang);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);

  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [governorate, setGovernorate] = useState(shippingZones[0]?.governorateEn || 'Cairo');
  const [city, setCity] = useState(shippingZones[0]?.cities[0]?.nameEn || 'Zamalek');
  const [area, setArea] = useState(shippingZones[0]?.cities[0]?.areas[0] || '');
  const [street, setStreet] = useState('');
  const [buildingNumber, setBuildingNumber] = useState('');
  const [floor, setFloor] = useState('');
  const [apartment, setApartment] = useState('');
  const [instructions, setInstructions] = useState('');
  const [fulfillmentMethod, setFulfillmentMethod] = useState<'delivery' | 'pickup'>('delivery');

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [redeemPointsInput, setRedeemPointsInput] = useState(0);

  const [calculation, setCalculation] = useState<CheckoutCalculation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() => `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      loadClientAddresses()
        .then((addrs) => setSavedAddresses(addrs))
        .catch(() => {});
    }
  }, [user, loadClientAddresses]);

  useEffect(() => {
    if (user) {
      if (!customerName && user.displayName) setCustomerName(user.displayName);
      if (!customerEmail && user.email) setCustomerEmail(user.email);
    }
  }, [user]);

  const currentZone = useMemo(
    () =>
      shippingZones.find((z) => z.governorateEn === governorate) || shippingZones[0],
    [shippingZones, governorate],
  );

  const cityOptions = useMemo(
    () => (currentZone?.cities || []).filter((c) => c.active !== false),
    [currentZone],
  );
  const currentCityObj =
    cityOptions.find((c) => c.nameEn === city || c.nameAr === city) || cityOptions[0];

  useEffect(() => {
    if (cityOptions.length > 0 && !cityOptions.some((c) => c.nameEn === city || c.nameAr === city)) {
      setCity(cityOptions[0].nameEn);
      setArea(cityOptions[0].areas[0] || '');
    }
  }, [cityOptions, city]);

  useEffect(() => {
    if (cart.length === 0) return;
    let cancelled = false;
    (async () => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const tok = await getIdToken().catch(() => null);
      if (tok) headers.Authorization = `Bearer ${tok}`;
      const res = await fetch('/api/checkout/calculate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          items: cart,
          governorate: fulfillmentMethod === 'delivery' ? governorate : undefined,
          city: fulfillmentMethod === 'delivery' ? city : undefined,
          couponCode: appliedCoupon || undefined,
          customerEmail: customerEmail || user?.email || undefined,
          customerPhone: customerPhone || undefined,
          redeemLoyaltyPoints: redeemPointsInput > 0 ? redeemPointsInput : undefined,
        }),
      });
      if (!res.ok || cancelled) return;
      const data = await res.json();
      if (!cancelled && data) setCalculation(data);
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    cart,
    fulfillmentMethod,
    governorate,
    city,
    appliedCoupon,
    customerEmail,
    customerPhone,
    redeemPointsInput,
    user?.email,
    getIdToken,
  ]);

  const applySavedAddress = (addr: CustomerAddress) => {
    setCustomerName(addr.fullName);
    setCustomerPhone(addr.phone);
    setGovernorate(addr.governorate);
    setCity(addr.city);
    setArea(addr.area);
    setStreet(addr.street);
    setBuildingNumber(addr.buildingNumber);
    setFloor(addr.floor || '');
    setApartment(addr.apartment || '');
    setInstructions(addr.instructions || '');
  };

  const validateStep1 = (): boolean => {
    if (!customerName.trim() || customerName.trim().length < 2) {
      notify(lang === 'ar' ? 'أدخل الاسم الكامل' : 'Enter your full name', 'error');
      return false;
    }
    if (!isValidEgyptPhone(customerPhone)) {
      notify(
        lang === 'ar'
          ? 'رقم الموبايل المصري غير صحيح (مثال: 01012345678)'
          : 'Enter a valid Egyptian mobile number (e.g. 01012345678)',
        'error',
      );
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      notify(lang === 'ar' ? 'أدخل بريد إلكتروني صحيح' : 'Enter a valid email address', 'error');
      return false;
    }
    if (fulfillmentMethod === 'delivery' && (!governorate.trim() || !city.trim())) {
      notify(
        lang === 'ar'
          ? 'اختر المحافظة والمدينة للتوصيل'
          : 'Select governorate and city for delivery',
        'error',
      );
      return false;
    }
    return true;
  };

  const handlePlaceOrder = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const token = await getIdToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/checkout/submit', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          governorate,
          city,
          area,
          street,
          buildingNumber,
          floor,
          apartment,
          instructions,
          fulfillmentMethod,
          items: cart,
          couponCode: appliedCoupon || undefined,
          redeemLoyaltyPoints: redeemPointsInput > 0 ? redeemPointsInput : undefined,
          paymentMethod: 'cod',
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || 'Checkout failed');
      }
      setConfirmedOrder(data.order);
      clearCart();
      await Promise.all([refreshStorefront(), refreshLoyalty()]);
      setStep(4);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Checkout error', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0 && step !== 4) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">{dict.checkoutTitle}</h1>
        <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">{dict.emptyCart}</p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="px-6 py-3 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold"
        >
          {dict.continueShopping}
        </button>
      </div>
    );
  }

  const steps = [
    { num: 1, label: dict.stepCustomer },
    { num: 2, label: dict.stepShipping },
    { num: 3, label: dict.stepReview },
    { num: 4, label: dict.stepConfirmed },
  ] as const;

  const getWhatsappOrderHref = (ord: Order) => {
    const lines = ord.items
      .map(
        (i) =>
          `- ${lang === 'ar' ? i.productNameAr : i.productNameEn} (${i.sizeLabel}) x${i.quantity}: ${formatEGP(i.lineTotalPiasters, lang)}`,
      )
      .join('\n');
    const method = ord.fulfillmentMethod === 'pickup'
      ? (lang === 'ar' ? 'استلام من المحل' : 'Store pickup')
      : (lang === 'ar' ? 'توصيل للعنوان' : 'Home delivery');
    const address = ord.fulfillmentMethod === 'pickup'
      ? (lang === 'ar' ? 'لا يوجد عنوان — استلام من المحل' : 'No address — store pickup')
      : `${ord.governorate || 'غير محدد'} - ${ord.city || 'غير محدد'}${ord.area ? ` - ${ord.area}` : ''}${ord.street ? `، ${ord.street}` : ''}${ord.buildingNumber ? ` عمارة ${ord.buildingNumber}` : ''}${ord.floor ? `، الدور ${ord.floor}` : ''}${ord.apartment ? `، شقة ${ord.apartment}` : ''}${ord.instructions ? `، تعليمات: ${ord.instructions}` : ''}`;
    const msg =
      lang === 'ar'
        ? `طلب جديد #${ord.orderNumber}\nالعميل: ${ord.customerName}\nالموبايل: ${ord.customerPhone}\nالبريد: ${ord.customerEmail}\nطريقة الاستلام: ${method}\nالعنوان: ${address}\nالمنتجات:\n${lines}\nالشحن: ${ord.shippingPiasters ? formatEGP(ord.shippingPiasters, 'ar') : 'مجاني'}\nالإجمالي النهائي: ${formatEGP(ord.totalPiasters, 'ar')}`
        : `New Order #${ord.orderNumber}\nCustomer: ${ord.customerName}\nPhone: ${ord.customerPhone}\nEmail: ${ord.customerEmail}\nFulfillment: ${method}\nAddress: ${ord.fulfillmentMethod === 'pickup' ? address : `${ord.governorate}, ${ord.city}, ${ord.area}, ${ord.street} Bldg ${ord.buildingNumber}${ord.floor ? `, Floor ${ord.floor}` : ''}${ord.apartment ? `, Apt ${ord.apartment}` : ''}${ord.instructions ? `, Instructions: ${ord.instructions}` : ''}`}\nItems:\n${lines}\nShipping: ${ord.shippingPiasters ? formatEGP(ord.shippingPiasters, 'en') : 'Free'}\nFinal total: ${formatEGP(ord.totalPiasters, 'en')}`;
    return buildWhatsappOrderHref(settings.whatsappNumber, msg);
  };
  const whatsappOrderHref = confirmedOrder ? getWhatsappOrderHref(confirmedOrder) : null;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      <div className="space-y-4">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">{dict.checkoutTitle}</h1>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0">
          {steps.map((s) => (
            <div
              key={s.num}
              className={`py-2 px-3 rounded-lg border text-xs font-medium text-center whitespace-nowrap shrink-0 sm:shrink sm:truncate ${
                step === s.num
                  ? 'border-[#2E5278] dark:border-[#C8DCF0] bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D]'
                  : step > s.num
                    ? 'border-[#2E5278]/50 dark:border-[#C8DCF0]/50 text-[#2E5278] dark:text-[#C8DCF0]'
                    : 'border-[#D8E2EE] dark:border-[#1D273B] text-[#64748B] dark:text-[#8FA0B8]'
              }`}
            >
              {s.num}. {s.label}
            </div>
          ))}
        </div>
      </div>

      {step === 4 && confirmedOrder ? (
        <div className="p-5 sm:p-8 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-6">
          <div className="flex items-center gap-3 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="w-7 h-7" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                {dict.orderConfirmed}
              </h2>
              <p className="text-sm font-mono text-[#2E5278] dark:text-[#C8DCF0]">
                {dict.orderNumber}: {confirmedOrder.orderNumber}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] text-sm">
            <div>
              <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">{dict.orderStatus}</p>
              <p className="font-semibold">
                {ORDER_STATUS_LABELS[confirmedOrder.orderStatus][lang]}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">{dict.total}</p>
              <p className="font-semibold tabular-nums">
                {formatEGP(confirmedOrder.totalPiasters, lang)}
              </p>
            </div>
          </div>

          {((confirmedOrder.loyaltyPointsEarned || 0) > 0 ||
            (confirmedOrder.loyaltyPointsRedeemed || 0) > 0) && (
            <div className="p-3.5 rounded-lg border border-[#2E5278]/40 dark:border-[#C8DCF0]/40 bg-[#E5EDF7] dark:bg-[#162033] flex flex-wrap items-center justify-between gap-2 text-xs">
              {(confirmedOrder.loyaltyPointsRedeemed || 0) > 0 && (
                <span>
                  {lang === 'ar'
                    ? `تم استبدال ${confirmedOrder.loyaltyPointsRedeemed} نقطة (خصم ${formatEGP(confirmedOrder.loyaltyDiscountPiasters || 0, 'ar')})`
                    : `Redeemed ${confirmedOrder.loyaltyPointsRedeemed} pts (-${formatEGP(confirmedOrder.loyaltyDiscountPiasters || 0, 'en')})`}
                </span>
              )}
              {(confirmedOrder.loyaltyPointsEarned || 0) > 0 && (
                <span className="font-semibold text-[#2E5278] dark:text-[#C8DCF0]">
                  {lang === 'ar'
                    ? `ستُضاف +${confirmedOrder.loyaltyPointsEarned} نقطة لحسابك فور تأكيد استلام الطلب`
                    : `+${confirmedOrder.loyaltyPointsEarned} points will be credited upon delivery confirmation`}
                </span>
              )}
            </div>
          )}

          <div className="space-y-2 text-sm">
            <p className="font-semibold">
              {confirmedOrder.fulfillmentMethod === 'pickup'
                ? (lang === 'ar' ? 'طريقة الاستلام:' : 'Fulfillment:')
                : (lang === 'ar' ? 'عنوان التوصيل المسجل:' : 'Registered Egypt Delivery Address:')}
            </p>
            <p className="text-[#4D5E75] dark:text-[#CBD6E4]">
              {confirmedOrder.customerName} · {confirmedOrder.customerPhone} ·{' '}
              {confirmedOrder.fulfillmentMethod === 'pickup'
                ? (lang === 'ar' ? 'استلام من المحل · بدون توصيل' : 'Store pickup · No delivery')
                : `${confirmedOrder.governorate}, ${confirmedOrder.city}, ${confirmedOrder.area}, ${confirmedOrder.street} #${confirmedOrder.buildingNumber}`}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            {whatsappOrderHref && (
              <a
                href={whatsappOrderHref}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 px-5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold inline-flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{dict.whatsappOrder}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => navigate(`/track?order=${confirmedOrder.orderNumber}`)}
              className="h-11 px-5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-sm font-medium"
            >
              {dict.trackOrder}
            </button>
          </div>
          {whatsappOrderHref && (
            <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
              {lang === 'ar'
                ? 'سيفتح واتساب برسالة الطلب جاهزة. اضغط إرسال داخل واتساب لإتمام الإرسال.'
                : 'WhatsApp will open with your order ready. Press Send in WhatsApp to submit it.'}
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div key={step} className="lg:col-span-8 min-w-0 p-4 sm:p-8 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-6 tab-panel-enter">
            {step === 1 && (
              <div className="space-y-5">
                <h2 className="font-display text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">{dict.stepCustomer}</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setFulfillmentMethod('delivery')}
                    className={`p-4 rounded-lg border text-sm text-start ${fulfillmentMethod === 'delivery' ? 'border-[#2E5278] bg-[#E5EDF7] dark:bg-[#162033] font-semibold' : 'border-[#D8E2EE] dark:border-[#1D273B]'}`}
                  >
                    <span className="block">{lang === 'ar' ? 'توصيل للعنوان' : 'Home delivery'}</span>
                    <span className="block text-xs text-[#64748B] dark:text-[#8FA0B8] mt-1">
                      {lang === 'ar' ? 'يُحسب رسوم الشحن حسب المنطقة' : 'Shipping fee is calculated by area'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillmentMethod('pickup')}
                    className={`p-4 rounded-lg border text-sm text-start ${fulfillmentMethod === 'pickup' ? 'border-[#2E5278] bg-[#E5EDF7] dark:bg-[#162033] font-semibold' : 'border-[#D8E2EE] dark:border-[#1D273B]'}`}
                  >
                    <span className="block">{lang === 'ar' ? 'استلام من المحل' : 'Store pickup'}</span>
                    <span className="block text-xs text-[#64748B] dark:text-[#8FA0B8] mt-1">
                      {lang === 'ar' ? 'بدون رسوم توصيل' : 'No delivery fee'}
                    </span>
                  </button>
                </div>

                {savedAddresses.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-[#4D5E75] dark:text-[#8FA0B8]">
                      {lang === 'ar' ? 'العناوين المحفوظة:' : 'Saved Addresses:'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {savedAddresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => applySavedAddress(addr)}
                          className="px-3 py-1.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-xs hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
                        >
                          {addr.label} — {addr.area}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium">{dict.fullName}</label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium">{dict.egyptPhone}</label>
                    <input
                      type="tel"
                      dir="ltr"
                      placeholder="01012345678"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-medium">{dict.email}</label>
                    <input
                      type="email"
                      dir="ltr"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                    />
                  </div>
                  <div className={`space-y-1 ${fulfillmentMethod !== 'delivery' ? 'hidden' : ''}`}>
                    <label className="text-xs font-medium">
                      {dict.governorate} <span className="text-red-600">*</span>
                    </label>
                    <select
                      value={governorate}
                      onChange={(e) => {
                        const nextGov = e.target.value;
                        setGovernorate(nextGov);
                        const z = shippingZones.find((item) => item.governorateEn === nextGov);
                        if (z && z.cities[0]) {
                          setCity(z.cities[0].nameEn);
                          setArea(z.cities[0].areas[0] || '');
                        }
                      }}
                      className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                    >
                      {shippingZones.map((z) => (
                        <option key={z.id} value={z.governorateEn}>
                          {lang === 'ar' ? z.governorateAr : z.governorateEn}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={`space-y-1 ${fulfillmentMethod !== 'delivery' ? 'hidden' : ''}`}>
                    <label className="text-xs font-medium">
                      {dict.city} <span className="text-red-600">*</span>
                    </label>
                    <select
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        const cObj = cityOptions.find((c) => c.nameEn === e.target.value);
                        if (cObj?.areas[0]) setArea(cObj.areas[0]);
                      }}
                      className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                    >
                      {cityOptions.map((c) => (
                        <option key={c.nameEn} value={c.nameEn}>
                          {lang === 'ar' ? c.nameAr : c.nameEn}
                          {typeof c.feeOverridePiasters === 'number'
                            ? ` (${formatEGP(c.feeOverridePiasters, lang)})`
                            : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className={`space-y-1 ${fulfillmentMethod !== 'delivery' ? 'hidden' : ''}`}>
                    <label className="text-xs font-medium">
                      {dict.area} <span className="text-[#64748B]">({lang === 'ar' ? 'اختياري' : 'optional'})</span>
                    </label>
                    <input
                      type="text"
                      list="egypt-areas"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                    />
                    <datalist id="egypt-areas">
                      {(currentCityObj?.areas || []).map((a) => (
                        <option key={a} value={a} />
                      ))}
                    </datalist>
                  </div>
                  <div className={`space-y-1 ${fulfillmentMethod !== 'delivery' ? 'hidden' : ''}`}>
                    <label className="text-xs font-medium">
                      {dict.street} <span className="text-[#64748B]">({lang === 'ar' ? 'اختياري' : 'optional'})</span>
                    </label>
                    <input
                      type="text"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                    />
                  </div>
                  <div className={`space-y-1 ${fulfillmentMethod !== 'delivery' ? 'hidden' : ''}`}>
                    <label className="text-xs font-medium">
                      {dict.buildingNumber} <span className="text-[#64748B]">({lang === 'ar' ? 'اختياري' : 'optional'})</span>
                    </label>
                    <input
                      type="text"
                      value={buildingNumber}
                      onChange={(e) => setBuildingNumber(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                    />
                  </div>
                  <div className={`grid grid-cols-2 gap-3 ${fulfillmentMethod !== 'delivery' ? 'hidden' : ''}`}>
                    <div className="space-y-1">
                      <label className="text-xs font-medium">{dict.floor}</label>
                      <input
                        type="text"
                        value={floor}
                        onChange={(e) => setFloor(e.target.value)}
                        className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium">{dict.apartment}</label>
                      <input
                        type="text"
                        value={apartment}
                        onChange={(e) => setApartment(e.target.value)}
                        className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                      />
                    </div>
                  </div>
                  <div className={`sm:col-span-2 space-y-1 ${fulfillmentMethod !== 'delivery' ? 'hidden' : ''}`}>
                    <label className="text-xs font-medium">{dict.instructions}</label>
                    <input
                      type="text"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => validateStep1() && setStep(2)}
                    className="h-11 px-6 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold"
                  >
                    {dict.next}
                  </button>
                </div>
              </div>
            )}

            {step === 2 && currentZone && (
              <div className="space-y-6">
                <h2 className="font-display text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">{dict.stepShipping}</h2>
                {fulfillmentMethod === 'pickup' ? (
                  <div className="p-4 sm:p-5 rounded-xl border border-[#2E5278] dark:border-[#C8DCF0] bg-[#F3F6FA] dark:bg-[#131A28] flex items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">
                        {lang === 'ar' ? 'استلام الطلب من المحل' : 'Collect the order from the store'}
                      </p>
                      <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                        {lang === 'ar' ? 'لا توجد رسوم توصيل' : 'No delivery charges'}
                      </p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {lang === 'ar' ? 'مجاني' : 'Free'}
                    </span>
                  </div>
                ) : (
                <div className="p-4 sm:p-5 rounded-xl border border-[#2E5278] dark:border-[#C8DCF0] bg-[#F3F6FA] dark:bg-[#131A28] flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                  <div className="flex items-start gap-3">
                    <Truck className="w-5 h-5 text-[#2E5278] dark:text-[#C8DCF0] mt-0.5" />
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">
                        {lang === 'ar'
                          ? `توصيل سريع إلى ${currentZone.governorateAr} — ${currentCityObj?.nameAr || city}`
                          : `Express Courier to ${currentZone.governorateEn} — ${currentCityObj?.nameEn || city}`}
                      </p>
                      <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                        {lang === 'ar' ? currentZone.estimatedDaysAr : currentZone.estimatedDaysEn} ·{' '}
                        {lang === 'ar'
                          ? `شحن مجاني للطلبات فوق ${formatEGP(currentZone.freeThresholdPiasters, 'ar')}`
                          : `Free shipping over ${formatEGP(currentZone.freeThresholdPiasters, 'en')}`}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-semibold tabular-nums">
                    {calculation?.freeShippingApplied
                      ? dict.freeShipping
                      : formatEGP(
                          calculation?.shippingPiasters ??
                            (typeof currentCityObj?.feeOverridePiasters === 'number'
                              ? currentCityObj.feeOverridePiasters
                              : currentZone.feePiasters),
                          lang,
                        )}
                  </span>
                </div>
                )}

                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="h-11 px-5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-sm"
                  >
                    {dict.previous}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="h-11 px-6 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold"
                  >
                    {dict.next}
                  </button>
                </div>
              </div>
            )}

            {step === 3 && calculation && (
              <div className="space-y-6">
                <h2 className="font-display text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">{dict.stepReview}</h2>
                <div className="divide-y divide-[#E5EDF7] dark:divide-[#1D273B] border border-[#D8E2EE] dark:border-[#1D273B] rounded-xl">
                  {calculation.items.map((item) => (
                    <div key={item.variantId} className="p-4 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-semibold">
                          {lang === 'ar' ? item.productNameAr : item.productNameEn}
                        </p>
                        <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                          {item.sizeLabel} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums">
                        {formatEGP(item.lineTotalPiasters, lang)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] text-sm space-y-1">
                  <p className="font-semibold">
                    {customerName} · {customerPhone}
                  </p>
                  <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {fulfillmentMethod === 'pickup'
                      ? (lang === 'ar' ? 'استلام من المحل — بدون توصيل' : 'Store pickup — no delivery')
                      : `${governorate}, ${city}, ${area}, ${street} #${buildingNumber}`}
                  </p>
                </div>

                <div className="flex justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="h-11 px-5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-sm"
                  >
                    {dict.previous}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handlePlaceOrder}
                    className="h-11 px-7 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{submitting ? '...' : dict.placeOrder}</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Summary Sidebar */}
          <aside className="lg:col-span-4 min-w-0 p-4 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5">
            <h3 className="font-display text-xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {lang === 'ar' ? 'الفاتورة التقديرية' : 'Order Summary'}
            </h3>


            <div className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder={dict.couponPlaceholder}
                className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setAppliedCoupon(couponCode.trim().toUpperCase())}
                className="h-10 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold shrink-0"
              >
                {dict.applyCoupon}
              </button>
            </div>
            {calculation?.couponError && (
              <p className="text-xs text-red-600">{formatPromoError(calculation.couponError, lang)}</p>
            )}
            {calculation?.appliedCouponCode && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                {lang === 'ar' ? 'تم تفعيل الكود:' : 'Applied:'} {calculation.appliedCouponCode}
              </p>
            )}

            {settings.loyaltyEnabled !== false && user && (loyaltyAccount?.pointsBalance || 0) > 0 && (
              <div className="p-3.5 rounded-lg border border-[#D8E2EE] dark:border-[#1D273B] bg-[#F3F6FA] dark:bg-[#131A28] space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold inline-flex items-center gap-1.5 text-[#0B1220] dark:text-[#EFF4FA]">
                    <Award className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                    <span>{lang === 'ar' ? 'نقاط الولاء المتاحة' : 'Your Loyalty Points'}</span>
                  </span>
                  <span className="font-mono font-semibold text-[#2E5278] dark:text-[#C8DCF0] tabular-nums">
                    {loyaltyAccount?.pointsBalance} {lang === 'ar' ? 'نقطة' : 'pts'}
                  </span>
                </div>
                <p className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar'
                    ? `الحد الأدنى للاستبدال ${settings.loyaltyMinRedeemPoints ?? 50} نقطة · بحد أقصى ${settings.loyaltyMaxRedeemPercent ?? 30}% من الطلب`
                    : `Min ${settings.loyaltyMinRedeemPoints ?? 50} pts · up to ${settings.loyaltyMaxRedeemPercent ?? 30}% of merchandise`}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={loyaltyAccount?.pointsBalance || 0}
                    value={redeemPointsInput || ''}
                    onChange={(e) =>
                      setRedeemPointsInput(
                        Math.max(0, Math.min(loyaltyAccount?.pointsBalance || 0, Math.floor(Number(e.target.value) || 0))),
                      )
                    }
                    placeholder="0"
                    className="flex-1 min-w-0 h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setRedeemPointsInput(loyaltyAccount?.pointsBalance || 0)}
                    className="h-9 px-3 rounded bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-[11px] font-semibold shrink-0"
                  >
                    {lang === 'ar' ? 'استخدام' : 'Use'}
                  </button>
                  {redeemPointsInput > 0 && (
                    <button
                      type="button"
                      onClick={() => setRedeemPointsInput(0)}
                      className="h-9 px-2.5 rounded border border-[#C5D3E3] dark:border-[#29354D] text-[11px]"
                    >
                      ×
                    </button>
                  )}
                </div>
                {calculation?.loyaltyError && (
                  <p className="text-[11px] text-red-600">
                    {formatPromoError(calculation.loyaltyError, lang)}
                  </p>
                )}
              </div>
            )}

            {calculation && (
              <div className="space-y-2.5 text-sm border-t border-[#E5EDF7] dark:border-[#1D273B] pt-4">
                <div className="flex justify-between">
                  <span className="text-[#4D5E75] dark:text-[#8FA0B8]">{dict.subtotal}</span>
                  <span className="tabular-nums">{formatEGP(calculation.subtotalPiasters, lang)}</span>
                </div>
                {calculation.discountPiasters > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>{dict.discount}</span>
                    <span className="tabular-nums">
                      -{formatEGP(calculation.discountPiasters, lang)}
                    </span>
                  </div>
                )}
                {(calculation.loyaltyDiscountPiasters ?? 0) > 0 && (
                  <div className="flex justify-between text-xs text-emerald-700 dark:text-emerald-400">
                    <span>
                      {lang === 'ar'
                        ? `يشمل استبدال ${calculation.loyaltyPointsUsed} نقطة`
                        : `Includes ${calculation.loyaltyPointsUsed} pts redeemed`}
                    </span>
                    <span className="tabular-nums">
                      -{formatEGP(calculation.loyaltyDiscountPiasters || 0, lang)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#4D5E75] dark:text-[#8FA0B8]">{dict.shipping}</span>
                  <span className="tabular-nums">
                    {calculation.freeShippingApplied
                      ? dict.freeShipping
                      : formatEGP(calculation.shippingPiasters, lang)}
                  </span>
                </div>
                <div className="flex justify-between text-base font-semibold pt-3 border-t border-[#E5EDF7] dark:border-[#1D273B]">
                  <span>{dict.total}</span>
                  <span className="tabular-nums text-[#2E5278] dark:text-[#C8DCF0]">
                    {formatEGP(calculation.totalPiasters, lang)}
                  </span>
                </div>
                {user && (calculation.loyaltyPointsToEarn ?? 0) > 0 && (
                  <p className="text-xs text-[#2E5278] dark:text-[#C8DCF0] flex items-center justify-between pt-1">
                    <span>{lang === 'ar' ? 'نقاط مكتسبة عند الاستلام' : 'Points earned on delivery'}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      +{calculation.loyaltyPointsToEarn}
                    </span>
                  </p>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
