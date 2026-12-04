import { useStore } from '../context/StoreContext';
import { t } from '../lib/i18n';
import { getConfiguredSocialLinks } from '../lib/social';
import { SocialIconsRow } from './SocialIcons';

export function Footer() {
  const { lang, navigate, settings, categories } = useStore();
  const dict = t(lang);
  const socialLinks = getConfiguredSocialLinks(settings);

  const hasContactInfo = Boolean(
    (lang === 'ar' ? settings.storeAddressAr : settings.storeAddressEn) ||
      settings.supportPhone ||
      settings.supportEmail ||
      socialLinks.length > 0,
  );

  return (
    <footer className="relative z-10 bg-[#070B12] text-[#CBD6E4] border-t border-[#1D273B] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10">
        <div className="space-y-3">
          <h2 className="font-display text-2xl font-semibold tracking-[0.12em] uppercase text-white">
            {lang === 'ar' ? settings.storeNameAr : settings.storeNameEn}
          </h2>
          {(lang === 'ar' ? settings.taglineAr : settings.taglineEn) && (
            <p className="text-xs text-[#C8DCF0] tracking-wider">
              {lang === 'ar' ? settings.taglineAr : settings.taglineEn}
            </p>
          )}
          {(lang === 'ar' ? settings.descriptionAr : settings.descriptionEn) && (
            <p className="text-sm text-[#8FA0B8] leading-relaxed">
              {lang === 'ar' ? settings.descriptionAr : settings.descriptionEn}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">{dict.navCategories}</h3>
          {categories.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              {lang === 'ar' ? 'لا توجد أقسام مضافة بعد' : 'No categories added yet'}
            </p>
          ) : (
            <ul className="space-y-2 text-sm text-[#8FA0B8]">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/category/${cat.slug}`)}
                    className="hover:text-[#C8DCF0] transition-colors"
                  >
                    {lang === 'ar' ? cat.nameAr : cat.nameEn}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">{dict.policies}</h3>
          <ul className="space-y-2 text-sm text-[#8FA0B8]">
            <li>
              <button type="button" onClick={() => navigate('/scent-finder')} className="hover:text-[#C8DCF0]">
                {dict.scentFinderNav}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/compare')} className="hover:text-[#C8DCF0]">
                {dict.compareNav}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/about')} className="hover:text-[#C8DCF0]">
                {dict.aboutUs}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/contact')} className="hover:text-[#C8DCF0]">
                {dict.contactUs}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/faq')} className="hover:text-[#C8DCF0]">
                {dict.faq}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/shipping-policy')} className="hover:text-[#C8DCF0]">
                {dict.shippingPolicy}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/return-policy')} className="hover:text-[#C8DCF0]">
                {dict.returnPolicy}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/privacy')} className="hover:text-[#C8DCF0]">
                {dict.privacyPolicy}
              </button>
            </li>
            <li>
              <button type="button" onClick={() => navigate('/terms')} className="hover:text-[#C8DCF0]">
                {dict.terms}
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-white">{dict.contactUs}</h3>
          {hasContactInfo ? (
            <>
              {(lang === 'ar' ? settings.storeAddressAr : settings.storeAddressEn) && (
                <p className="text-sm text-[#8FA0B8]">
                  {lang === 'ar' ? settings.storeAddressAr : settings.storeAddressEn}
                </p>
              )}
              {settings.supportPhone && (
                <p className="text-sm text-[#8FA0B8] font-mono" dir="ltr">
                  {settings.supportPhone}
                </p>
              )}
              {settings.supportEmail && (
                <p className="text-sm text-[#8FA0B8] break-all">{settings.supportEmail}</p>
              )}
              {socialLinks.length > 0 && (
                <div className="pt-1 space-y-2">
                  <p className="text-xs text-[#C8DCF0] font-semibold">
                    {lang === 'ar' ? 'تواصل معنا عبر' : 'Follow & Chat'}
                  </p>
                  <SocialIconsRow variant="darkFooter" />
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-[#64748B]">
              {lang === 'ar' ? 'لم يتم إضافة وسائل تواصل بعد' : 'Contact channels not added yet'}
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-[#1D273B] py-5 px-4 sm:px-6 text-xs text-[#64748B]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-start">
          <span>
            © {new Date().getFullYear()} {lang === 'ar' ? settings.storeNameAr : settings.storeNameEn} ·{' '}
            {lang === 'ar' ? 'جميع الأسعار بالجنيه المصري (ج.م.)' : 'All prices in Egyptian Pounds (EGP)'}
          </span>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="text-[11px] text-[#64748B] hover:text-[#C8DCF0] transition-colors"
          >
            {dict.adminDashboard}
          </button>
        </div>
      </div>
    </footer>
  );
}
