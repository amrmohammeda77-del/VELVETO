import { SocialIconsRow } from '../components/SocialIcons';
import { useStore } from '../context/StoreContext';
import { t } from '../lib/i18n';
import { getConfiguredSocialLinks } from '../lib/social';

export function InfoPage({
  page,
}: {
  page: 'about' | 'contact' | 'faq' | 'privacy' | 'terms' | 'shipping' | 'return';
}) {
  const { lang, settings } = useStore();
  const dict = t(lang);
  const socialLinks = getConfiguredSocialLinks(settings);

  const titles: Record<typeof page, string> = {
    about: dict.aboutUs,
    contact: dict.contactUs,
    faq: dict.faq,
    privacy: dict.privacyPolicy,
    terms: dict.terms,
    shipping: dict.shippingPolicy,
    return: dict.returnPolicy,
  };

  const hasAddress = Boolean(lang === 'ar' ? settings.storeAddressAr : settings.storeAddressEn);
  const hasDirectContact = Boolean(
    settings.supportPhone || settings.supportEmail || socialLinks.length > 0,
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <h1 className="font-display text-2xl sm:text-4xl font-semibold border-b border-[#D8E2EE] dark:border-[#1D273B] pb-4 text-[#0B1220] dark:text-[#EFF4FA]">
        {titles[page]}
      </h1>

      {page === 'about' && (
        <div className="space-y-4 text-sm sm:text-base leading-relaxed text-[#334155] dark:text-[#CBD6E4]">
          {(lang === 'ar' ? settings.descriptionAr : settings.descriptionEn) ? (
            <p>{lang === 'ar' ? settings.descriptionAr : settings.descriptionEn}</p>
          ) : (
            <p>
              {lang === 'ar'
                ? `مرحباً بكم في متجر ${settings.storeNameAr}. سيتم إضافة نبذة المتجر وتفاصيل المنتجات فور تزويدنا بها.`
                : `Welcome to ${settings.storeNameEn}. Store details and catalog information will appear here once added.`}
            </p>
          )}
        </div>
      )}

      {page === 'contact' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          {!hasAddress && !hasDirectContact ? (
            <div className="sm:col-span-2 p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B]">
              <p className="text-[#4D5E75] dark:text-[#8FA0B8]">
                {lang === 'ar'
                  ? 'لم يتم إضافة وسائل التواصل أو العنوان بعد. سيتم تفعيلها فور إضافتها من الإدارة.'
                  : 'Contact channels and store address have not been added yet.'}
              </p>
            </div>
          ) : (
            <>
              {hasAddress && (
                <div className="p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-2">
                  <h2 className="font-display text-xl font-semibold">
                    {lang === 'ar' ? 'العنوان' : 'Address'}
                  </h2>
                  <p>{lang === 'ar' ? settings.storeAddressAr : settings.storeAddressEn}</p>
                </div>
              )}
              {(settings.supportPhone || settings.supportEmail) && (
                <div className="p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-2">
                  <h2 className="font-display text-xl font-semibold">
                    {lang === 'ar' ? 'التواصل المباشر' : 'Direct Contact'}
                  </h2>
                  {settings.supportPhone && (
                    <p className="font-mono" dir="ltr">
                      {settings.supportPhone}
                    </p>
                  )}
                  {settings.supportEmail && <p className="break-all">{settings.supportEmail}</p>}
                </div>
              )}
              {socialLinks.length > 0 && (
                <div className="sm:col-span-2 p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4">
                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-semibold">
                      {lang === 'ar' ? 'تطبيقات ووسائل التواصل' : 'Social & Messaging Apps'}
                    </h2>
                    <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                      {lang === 'ar'
                        ? 'اضغط على أي أيقونة للانتقال مباشرة إلى التطبيق والتواصل معنا.'
                        : 'Tap any app icon below to open our official channel directly.'}
                    </p>
                  </div>
                  <SocialIconsRow showLabels />
                </div>
              )}
            </>
          )}
        </div>
      )}

      {page === 'faq' && (
        <div className="space-y-4 text-sm">
          <div className="p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-1.5">
            <h3 className="font-semibold">
              {lang === 'ar' ? 'كيف يمكنني متابعة حالة طلبي؟' : 'How can I track my order?'}
            </h3>
            <p className="text-[#4D5E75] dark:text-[#8FA0B8]">
              {lang === 'ar'
                ? 'يمكنك متابعة حالة الطلب خطوة بخطوة عبر صفحة تتبع الطلب باستخدام رقم الطلب ورقم الموبايل.'
                : 'You can follow every update on the Track Order page using your order number and mobile number.'}
            </p>
          </div>
          <div className="p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-1.5">
            <h3 className="font-semibold">
              {lang === 'ar' ? 'ما هي مناطق الشحن المتاحة؟' : 'Where do you deliver in Egypt?'}
            </h3>
            <p className="text-[#4D5E75] dark:text-[#8FA0B8]">
              {lang === 'ar'
                ? 'يتم الشحن إلى محافظات مصر وفق أسعار الشحن الموضحة أثناء إتمام الطلب.'
                : 'Delivery is available across Egyptian governorates according to the shipping rates displayed at checkout.'}
            </p>
          </div>
        </div>
      )}

      {page === 'shipping' && (
        <p className="text-sm leading-relaxed text-[#334155] dark:text-[#CBD6E4]">
          {lang === 'ar'
            ? 'يتم شحن جميع الطلبات إلى محافظات جمهورية مصر العربية وفق رسوم الشحن الموضحة في صفحة إتمام الطلب.'
            : 'Orders ship across Egypt according to the governorate shipping rates shown at checkout.'}
        </p>
      )}

      {page === 'return' && (
        <p className="text-sm leading-relaxed text-[#334155] dark:text-[#CBD6E4]">
          {lang === 'ar'
            ? 'وفقاً لقانون حماية المستهلك المصري، يحق الاسترجاع أو الاستبدال خلال ١٤ يوماً للمنتجات بحالتها وتغليفها الأصلي.'
            : 'In accordance with Egyptian Consumer Protection regulations, unopened items in original packaging may be returned or exchanged within 14 days.'}
        </p>
      )}

      {page === 'privacy' && (
        <p className="text-sm leading-relaxed text-[#334155] dark:text-[#CBD6E4]">
          {lang === 'ar'
            ? 'نلتزم بحماية بيانات العملاء وعناوين التوصيل، ولا نقوم بتخزين بيانات البطاقات البنكية أو رموز التحقق مطلقاً.'
            : 'Customer profiles and delivery addresses are strictly isolated per account. Card numbers and CVVs are never stored on our servers.'}
        </p>
      )}

      {page === 'terms' && (
        <p className="text-sm leading-relaxed text-[#334155] dark:text-[#CBD6E4]">
          {lang === 'ar'
            ? 'تخضع كافة الطلبات للتحقق من توافر المخزون بالوحدة (SKU) والأسعار المعلنة بالجنيه المصري.'
            : 'All orders are subject to real-time SKU inventory verification and priced in Egyptian Pounds (EGP).'}
        </p>
      )}
    </div>
  );
}
