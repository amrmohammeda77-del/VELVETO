import { ArrowLeft, ArrowRight, Check, Gift, Instagram, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { useState } from 'react';
import { LuxuryImage } from '../components/LuxuryImage';
import { useStore } from '../context/StoreContext';
import { t } from '../lib/i18n';

export function HomePage() {
  const {
    lang,
    navigate,
    homepageSections,
    reviews,
    settings,
    notify,
  } = useStore();
  const dict = t(lang);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNews, setSubmittingNews] = useState(false);

  const hero = homepageSections.find((s) => s.type === 'hero' && s.active);
  const promo = homepageSections.find((s) => s.type === 'promo_banner' && s.active);
  const story = homepageSections.find((s) => s.type === 'story' && s.active);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNews(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      if (!res.ok) throw new Error('Invalid email');
      setNewsletterEmail('');
      notify(
        lang === 'ar' ? 'تم تسجيلك في النشرة البريدية بنجاح' : 'Subscribed successfully',
        'success',
      );
    } catch {
      notify(
        lang === 'ar' ? 'يرجى إدخال بريد إلكتروني صحيح' : 'Please enter a valid email address',
        'error',
      );
    } finally {
      setSubmittingNews(false);
    }
  };

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-12 sm:space-y-20 pb-14 sm:pb-20">
      {/* 1. Campaign Hero — VELVETO 4K Video Showcase */}
      {hero && (
        <section className="relative min-h-[420px] sm:min-h-[520px] lg:min-h-[600px] flex items-end bg-[#04060A] overflow-hidden border-b border-[#1B2436]">
          {hero.videoUrl ? (
            <>
              <video
                key={hero.videoUrl}
                src={hero.videoUrl}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                aria-label={lang === 'ar' ? hero.titleAr : hero.titleEn}
                className="absolute inset-0 w-full h-full object-contain sm:object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06080D]/95 via-[#06080D]/30 to-[#06080D]/15 pointer-events-none" />
            </>
          ) : hero.imageUrl ? (
            <>
              <LuxuryImage
                src={hero.imageUrl}
                alt={lang === 'ar' ? hero.titleAr : hero.titleEn}
                loading="eager"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#06080D]/90 via-[#06080D]/45 to-transparent" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#0D1320] via-[#06080D] to-[#030508]" />
          )}

          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 pt-48 sm:pt-56 pb-8 sm:pb-12">
            <div className="max-w-2xl space-y-3 sm:space-y-4">
              {(lang === 'ar' ? settings.taglineAr : settings.taglineEn) && (
                <p
                  style={{ '--reveal-idx': 0 } as React.CSSProperties}
                  className="hero-reveal text-[11px] sm:text-xs uppercase tracking-[0.22em] text-[#C8DCF0] font-medium"
                >
                  {lang === 'ar' ? settings.taglineAr : settings.taglineEn}
                </p>
              )}
              <h1
                className="hero-reveal font-display text-3xl sm:text-5xl lg:text-6xl font-semibold text-white tracking-[0.08em] leading-[1.12]"
                style={{ '--reveal-idx': 1, textWrap: 'balance' } as React.CSSProperties}
              >
                {lang === 'ar' ? settings.storeNameAr : settings.storeNameEn}
              </h1>
              {(lang === 'ar' ? hero.subtitleAr : hero.subtitleEn) && (
                <p
                  style={{ '--reveal-idx': 2 } as React.CSSProperties}
                  className="hero-reveal text-sm sm:text-base text-[#CBD6E4] leading-relaxed max-w-xl"
                >
                  {lang === 'ar' ? hero.subtitleAr : hero.subtitleEn}
                </p>
              )}
              <div
                style={{ '--reveal-idx': 3 } as React.CSSProperties}
                className="hero-reveal pt-1 flex flex-wrap gap-3"
              >
                <button
                  type="button"
                  onClick={() => navigate('/products')}
                  className="group h-12 px-7 rounded-lg bg-[#DCE8F5] text-[#06080D] text-sm font-semibold inline-flex items-center gap-2 hover:bg-white shadow-[0_10px_30px_-10px_rgba(200,220,240,0.45)] active:scale-[0.98] transition-all"
                >
                  <span>
                    {lang === 'ar'
                      ? hero.ctaTextAr || dict.exploreCollection
                      : hero.ctaTextEn || dict.exploreCollection}
                  </span>
                  <ArrowIcon className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Winter Haute Parfumerie Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          <div
            style={{ '--stagger': 0 } as React.CSSProperties}
            className="card-enter group p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] flex items-start gap-3.5 transition-all duration-300 hover:border-[#2E5278]/60 dark:hover:border-[#C8DCF0]/55 hover:-translate-y-0.5"
          >
            <div className="w-10 h-10 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#243046] flex items-center justify-center text-[#2E5278] dark:text-[#C8DCF0] shrink-0 transition-transform duration-300 group-hover:scale-105">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                {lang === 'ar' ? 'تركيز فائق وثبات يدوم' : 'Extrait Concentration'}
              </h3>
              <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] leading-relaxed">
                {lang === 'ar'
                  ? 'زيوت عطرية منتقاة بعناية وثبات شتوي متوازن طوال اليوم.'
                  : 'Curated aromatic oils balanced for crisp projection in cold weather.'}
              </p>
            </div>
          </div>

          <div
            style={{ '--stagger': 1 } as React.CSSProperties}
            className="card-enter group p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] flex items-start gap-3.5 transition-all duration-300 hover:border-[#2E5278]/60 dark:hover:border-[#C8DCF0]/55 hover:-translate-y-0.5"
          >
            <div className="w-10 h-10 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#243046] flex items-center justify-center text-[#2E5278] dark:text-[#C8DCF0] shrink-0 transition-transform duration-300 group-hover:scale-105">
              <Truck className="w-4 h-4" />
            </div>
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                {lang === 'ar' ? 'توصيل لجميع المحافظات' : 'Nationwide Egypt Delivery'}
              </h3>
              <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] leading-relaxed">
                {lang === 'ar'
                  ? 'شحن آمن لباب المنزل في القاهرة والمحافظات والمراكز.'
                  : 'Doorstep courier coverage across Cairo & governorates.'}
              </p>
            </div>
          </div>

          <div
            style={{ '--stagger': 2 } as React.CSSProperties}
            className="card-enter group p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] flex items-start gap-3.5 transition-all duration-300 hover:border-[#2E5278]/60 dark:hover:border-[#C8DCF0]/55 hover:-translate-y-0.5"
          >
            <div className="w-10 h-10 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#243046] flex items-center justify-center text-[#2E5278] dark:text-[#C8DCF0] shrink-0 transition-transform duration-300 group-hover:scale-105">
              {lang === 'ar' ? <Gift className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            </div>
            <div className="space-y-1 min-w-0">
              <h3 className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                {lang === 'ar' ? 'تغليف راقٍ وتوصيل مضمون' : 'Signature Frosted Packaging'}
              </h3>
              <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] leading-relaxed">
                {lang === 'ar'
                  ? 'عناية فائقة بالتغليف وتوصيل آمن حتى باب منزلك.'
                  : 'Refined winter gift presentation with secure doorstep delivery.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Promo & Story (only when active in homepage sections) */}
      {(promo || story) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {promo && (
            <div className="group rounded-xl overflow-hidden border border-[#D8E2EE] dark:border-[#1D273B] bg-[#0C111B] text-white flex flex-col transition-all duration-300 hover:border-[#C8DCF0]/50">
              {promo.imageUrl && (
                <div className="aspect-[16/10] overflow-hidden">
                  <LuxuryImage
                    src={promo.imageUrl}
                    alt={lang === 'ar' ? promo.titleAr : promo.titleEn}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
              )}
              <div className="p-5 sm:p-8 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <h3 className="font-display text-xl sm:text-2xl font-semibold">
                    {lang === 'ar' ? promo.titleAr : promo.titleEn}
                  </h3>
                  <p className="text-sm text-[#CBD6E4] leading-relaxed">
                    {lang === 'ar' ? promo.subtitleAr : promo.subtitleEn}
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => navigate('/products')}
                    className="h-10 px-5 rounded-lg bg-[#DCE8F5] text-[#06080D] text-xs font-semibold hover:bg-white"
                  >
                    {lang === 'ar' ? promo.ctaTextAr || dict.viewAll : promo.ctaTextEn || dict.viewAll}
                  </button>
                </div>
              </div>
            </div>
          )}

          {story && (
            <div className="group rounded-xl overflow-hidden border border-[#D8E2EE] dark:border-[#1D273B] bg-white dark:bg-[#0C111B] flex flex-col transition-all duration-300 hover:border-[#C8DCF0]/50">
              {story.imageUrl && (
                <div className="aspect-[16/10] overflow-hidden">
                  <LuxuryImage
                    src={story.imageUrl}
                    alt={lang === 'ar' ? story.titleAr : story.titleEn}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
              )}
              <div className="p-5 sm:p-8 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                    {lang === 'ar' ? story.titleAr : story.titleEn}
                  </h3>
                  <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8] leading-relaxed">
                    {lang === 'ar' ? story.subtitleAr : story.subtitleEn}
                  </p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => navigate('/about')}
                    className="h-10 px-5 rounded-lg border border-[#111A2B] dark:border-[#C8DCF0] text-xs font-semibold text-[#111A2B] dark:text-[#C8DCF0] hover:bg-[#E7EEF6] dark:hover:bg-[#131A28]"
                  >
                    {dict.aboutUs}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 5. Approved Reviews + Newsletter */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10 sm:space-y-16">
        {reviews.length > 0 && (
          <div className="space-y-6 sm:space-y-8">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {dict.testimonialsTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((rev) => (
                <div
                  key={rev.id}
                  className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3"
                >
                  <div className="flex items-center gap-1 text-[#2E5278] dark:text-[#C8DCF0]">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-[#2E5278] dark:fill-[#C8DCF0]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#314056] dark:text-[#CBD6E4] leading-relaxed">
                    “{rev.comment}”
                  </p>
                  <div className="pt-2 flex items-center justify-between text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    <span className="font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                      {rev.authorName}
                    </span>
                    {rev.verifiedPurchase && (
                      <span className="inline-flex items-center gap-1 text-[#2E5278] dark:text-[#C8DCF0]">
                        <Check className="w-3.5 h-3.5" />
                        {dict.verifiedPurchase}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
          {settings.instagramHandle && (
            <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] p-5 sm:p-8 flex flex-col justify-center space-y-2">
              <h3 className="font-display text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                {dict.instagramTitle}
              </h3>
              <span className="inline-flex items-center gap-2 text-sm text-[#2E5278] dark:text-[#C8DCF0] break-all">
                <Instagram className="w-4 h-4 shrink-0" />
                {settings.instagramHandle}
              </span>
            </div>
          )}

          <div
            className={`${
              settings.instagramHandle ? 'lg:col-span-7' : 'lg:col-span-12'
            } rounded-xl bg-[#0C111B] text-white p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6 border border-[#1D273B]`}
          >
            <div className="space-y-1 min-w-0">
              <h3 className="font-display text-xl sm:text-2xl font-semibold">{dict.newsletterTitle}</h3>
              <p className="text-sm text-[#CBD6E4]">{dict.newsletterDesc}</p>
            </div>
            <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2 w-full md:w-auto md:min-w-[340px]">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={dict.email}
                className="w-full sm:flex-1 min-w-0 h-11 px-4 rounded-lg bg-[#131A28] border border-[#29354D] text-sm text-white placeholder-[#8FA0B8] focus:outline-none focus:border-[#C8DCF0]"
              />
              <button
                type="submit"
                disabled={submittingNews}
                className="h-11 px-5 rounded-lg bg-[#DCE8F5] text-[#06080D] text-sm font-semibold hover:bg-white disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {dict.subscribe}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
