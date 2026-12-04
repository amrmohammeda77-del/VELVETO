import {
  Globe,
  Heart,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatEGP } from '../lib/egypt';
import { t } from '../lib/i18n';
import { LuxuryImage } from './LuxuryImage';

export function Header() {
  const {
    lang,
    setLang,
    resolvedTheme,
    setTheme,
    route,
    navigate,
    settings,
    homepageSections,
    products,
    variants,
    cartCount,
    setCartOpen,
    wishlist,
    user,
  } = useStore();

  const dict = t(lang);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const announcement = homepageSections.find((s) => s.type === 'announcement' && s.active);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => {
        const notes = [
          ...p.topNotesAr,
          ...p.topNotesEn,
          ...p.middleNotesAr,
          ...p.middleNotesEn,
          ...p.baseNotesAr,
          ...p.baseNotesEn,
        ]
          .join(' ')
          .toLowerCase();
        return (
          p.nameAr.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.fragranceFamily.toLowerCase().includes(q) ||
          notes.includes(q)
        );
      })
      .slice(0, 5);
  }, [searchQuery, products]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    navigate(`/products?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const navLinks = [
    { id: 'shop', label: dict.navShop, to: '/products' },
    { id: 'scent-finder', label: dict.scentFinderNav, to: '/scent-finder' },
    { id: 'offers', label: dict.navOffers, to: '/offers' },
    { id: 'track', label: dict.navTrack, to: '/track' },
    { id: 'about', label: dict.navAbout, to: '/about' },
  ];

  return (
    <div className="sticky top-0 z-40 no-print">
      {announcement && !bannerDismissed && (
        <div className="h-9 bg-[#090D16] dark:bg-[#0D1320] text-[#EFF4FA] border-b border-[#1D273B] px-4 flex items-center justify-between text-xs">
          <div className="w-6 shrink-0" />
          <p className="truncate text-center font-medium tracking-wide">
            {lang === 'ar' ? announcement.titleAr : announcement.titleEn}
          </p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="w-6 h-6 flex items-center justify-center text-[#8FA0B8] hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header
        className={`bg-[#F3F6FA]/95 dark:bg-[#06080D]/92 backdrop-blur-md border-b border-[#D8E2EE] dark:border-[#1B2436] transition-shadow duration-300 ${
          scrolled
            ? 'shadow-[0_6px_24px_-12px_rgba(11,18,32,0.16)] dark:shadow-[0_8px_28px_-12px_rgba(0,0,0,0.8)]'
            : ''
        }`}
      >
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-6">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-1 sm:gap-3 min-w-0 flex-1 lg:flex-initial">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="lg:hidden w-9 h-10 -ms-1 flex items-center justify-center rounded-lg text-[#0B1220] dark:text-[#EFF4FA] hover:text-[#2E5278] dark:hover:text-[#C8DCF0] shrink-0"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-base sm:text-2xl font-semibold tracking-[0.14em] uppercase text-[#0B1220] dark:text-[#EFF4FA] truncate max-w-[115px] sm:max-w-[240px] lg:max-w-none"
            >
              {lang === 'ar' ? settings.storeNameAr : settings.storeNameEn}
            </button>
          </div>

          {/* Zone 2: Concise Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4D5E75] dark:text-[#9AB0CA]">
            {navLinks.map((link) => {
              const active = route === link.to || (link.to !== '/' && route.startsWith(link.to));
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => navigate(link.to)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
                    active
                      ? 'text-[#0B1220] dark:text-[#EFF4FA] border-[#2E5278] dark:border-[#C8DCF0]'
                      : 'border-transparent hover:text-[#0B1220] dark:hover:text-[#EFF4FA]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Actions — Search + Theme + Language kept directly accessible on mobile */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search"
              className="w-9 h-10 sm:w-10 flex items-center justify-center rounded-lg text-[#0B1220] dark:text-[#EFF4FA] hover:bg-[#E7EEF6] dark:hover:bg-[#131A28] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label={resolvedTheme === 'dark' ? dict.lightMode : dict.darkMode}
              title={resolvedTheme === 'dark' ? dict.lightMode : dict.darkMode}
              className="flex w-9 h-10 sm:w-10 items-center justify-center rounded-lg text-[#0B1220] dark:text-[#EFF4FA] hover:bg-[#E7EEF6] dark:hover:bg-[#131A28] transition-colors"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#C8DCF0]" />
              ) : (
                <Moon className="w-4 h-4 text-[#2E5278]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
              aria-label="Switch Language"
              title={lang === 'ar' ? 'Switch to English' : 'التبديل للعربية'}
              className="flex h-10 px-2 sm:px-2.5 items-center gap-1 sm:gap-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-[#0B1220] dark:text-[#EFF4FA] hover:bg-[#E7EEF6] dark:hover:bg-[#131A28] transition-colors whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
              <span>{lang === 'ar' ? 'EN' : 'AR'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/wishlist')}
              aria-label={dict.wishlist}
              className="hidden sm:flex relative w-10 h-10 items-center justify-center rounded-lg text-[#0B1220] dark:text-[#EFF4FA] hover:bg-[#E7EEF6] dark:hover:bg-[#131A28] transition-colors"
            >
              <Heart className="w-4 h-4" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 end-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#2E5278] dark:bg-[#C8DCF0] text-white dark:text-[#06080D] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate(user ? '/account' : '/login')}
              aria-label={user ? dict.account : dict.login}
              className="w-9 h-10 sm:w-10 flex items-center justify-center rounded-lg text-[#0B1220] dark:text-[#EFF4FA] hover:bg-[#E7EEF6] dark:hover:bg-[#131A28] transition-colors"
            >
              <UserIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={dict.cart}
              className="relative h-9 sm:h-10 px-2 sm:px-3 flex items-center gap-1 sm:gap-2 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">{dict.cart}</span>
              <span key={cartCount} className="badge-pop tabular-nums font-mono">
                ({cartCount})
              </span>
            </button>
          </div>
        </div>

        {/* Slide-down Search Drawer */}
        {searchOpen && (
          <div className="panel-drop-enter border-t border-[#D8E2EE] dark:border-[#1D273B] bg-white dark:bg-[#0C111B] px-3 sm:px-6 py-4">
            <div className="max-w-3xl mx-auto">
              <form onSubmit={handleSearchSubmit} className="flex gap-2">
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={dict.searchPlaceholder}
                  className="flex-1 min-w-0 h-11 px-3.5 sm:px-4 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm text-[#0B1220] dark:text-[#EFF4FA] focus:outline-none focus:border-[#2E5278] dark:focus:border-[#C8DCF0]"
                />
                <button
                  type="submit"
                  className="px-4 sm:px-5 h-11 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-white dark:text-[#06080D] text-sm font-medium whitespace-nowrap shrink-0"
                >
                  {lang === 'ar' ? 'بحث' : 'Search'}
                </button>
              </form>

              {suggestions.length > 0 && (
                <div className="mt-3 divide-y divide-[#E7EEF6] dark:divide-[#1D273B] border border-[#D8E2EE] dark:border-[#1D273B] rounded-lg overflow-hidden">
                  {suggestions.map((p) => {
                    const firstVar = variants.find((v) => v.productId === p.id);
                    const netPrice = firstVar
                      ? firstVar.pricePiasters - firstVar.discountPiasters
                      : 0;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          navigate(`/product/${p.slug}`);
                        }}
                        className="w-full flex items-center justify-between gap-4 p-3 hover:bg-[#F3F6FA] dark:hover:bg-[#131A28] text-start transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <LuxuryImage
                            src={p.images[0]}
                            alt={lang === 'ar' ? p.nameAr : p.nameEn}
                            className="w-11 h-11 rounded object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate text-[#0B1220] dark:text-[#EFF4FA]">
                              {lang === 'ar' ? p.nameAr : p.nameEn}
                            </p>
                            <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] truncate">
                              {p.brand} · {p.fragranceFamily}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold tabular-nums text-[#2E5278] dark:text-[#C8DCF0] shrink-0">
                          {formatEGP(netPrice, lang)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="panel-drop-enter lg:hidden border-t border-[#D8E2EE] dark:border-[#1D273B] bg-[#F3F6FA] dark:bg-[#06080D] px-4 py-4 space-y-2 max-h-[80vh] overflow-y-auto">
            <div className="sm:hidden pb-3 mb-2 border-b border-[#D8E2EE] dark:border-[#1D273B]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/wishlist');
                }}
                className="w-full h-10 px-3 rounded-lg border border-[#D8E2EE] dark:border-[#1D273B] bg-white dark:bg-[#0C111B] text-xs font-semibold flex items-center justify-center gap-2 active:scale-[0.97] transition-transform"
              >
                <Heart className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                <span>
                  {dict.wishlist} ({wishlist.length})
                </span>
              </button>
            </div>
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(link.to);
                }}
                className="block w-full text-start py-2.5 px-3 rounded-lg text-sm font-medium text-[#0B1220] dark:text-[#EFF4FA] hover:bg-[#E7EEF6] dark:hover:bg-[#131A28] transition-colors"
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/compare');
              }}
              className="block w-full text-start py-2.5 px-3 rounded-lg text-sm font-medium text-[#2E5278] dark:text-[#C8DCF0] hover:bg-[#E7EEF6] dark:hover:bg-[#131A28] transition-colors"
            >
              {dict.compareNav}
            </button>
          </div>
        )}
      </header>
    </div>
  );
}
