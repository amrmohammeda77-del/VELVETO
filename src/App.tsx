import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { CompareDock } from './components/CompareDock';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { SnowfallEffect } from './components/SnowfallEffect';
import { StoreProvider, useStore } from './context/StoreContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AccountDashboardPage, AuthPage, WishlistPage } from './pages/AuthAndAccountPages';
import { CartPage, CheckoutPage } from './pages/CartAndCheckoutPages';
import { CatalogPage } from './pages/CatalogPage';
import { ComparePage } from './pages/ComparePage';
import { HomePage } from './pages/HomePage';
import { InfoPage } from './pages/InfoPages';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ScentFinderPage } from './pages/ScentFinderPage';
import { TrackOrderPage } from './pages/TrackOrderPage';

function ToastStack() {
  const { toasts } = useStore();
  if (toasts.length === 0) return null;
  return (
    <div className="fixed top-16 sm:top-20 end-3 start-3 sm:start-auto sm:end-4 z-50 space-y-2 sm:max-w-sm no-print">
      {toasts.map((item) => (
        <div
          key={item.id}
          className={`panel-drop-enter px-4 py-3 rounded-lg text-xs font-medium shadow-md border ${
            item.type === 'error'
              ? 'bg-red-950 text-red-100 border-red-800'
              : item.type === 'success'
                ? 'bg-[#0C111B] text-[#C8DCF0] border-[#C8DCF0]/40'
                : 'bg-white dark:bg-[#131A28] text-[#0B1220] dark:text-[#EFF4FA] border-[#D8E2EE] dark:border-[#243046]'
          }`}
        >
          {item.text}
        </div>
      ))}
    </div>
  );
}

function ScrollToTopButton() {
  const { lang } = useStore();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label={lang === 'ar' ? 'العودة للأعلى' : 'Scroll to top'}
      className="panel-drop-enter fixed bottom-4 start-4 sm:bottom-5 sm:start-5 z-40 w-11 h-11 rounded-full bg-white/95 dark:bg-[#131A28]/95 border border-[#C5D3E3] dark:border-[#29354D] text-[#0B1220] dark:text-[#C8DCF0] shadow-md flex items-center justify-center hover:border-[#2E5278] dark:hover:border-[#C8DCF0] hover:-translate-y-0.5 active:scale-95 transition-all no-print"
    >
      <ArrowUp className="w-4 h-4" />
    </button>
  );
}

function safeDecodeSlug(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

function StoreRouter() {
  const { route, lang, settings, products, variants } = useStore();
  const pathname = route.split('?')[0] || '/';

  // Dynamic SEO title, meta description & Product JSON-LD
  useEffect(() => {
    const storeTitle = lang === 'ar' ? settings.storeNameAr : settings.storeNameEn;
    let title = `${storeTitle} — Winter Haute Parfumerie`;
    let desc = lang === 'ar' ? settings.descriptionAr : settings.descriptionEn;
    let jsonLd: Record<string, unknown> | null = null;

    if (pathname.startsWith('/product/')) {
      const slug = safeDecodeSlug(pathname.replace('/product/', ''));
      const prod = products.find((p) => p.slug === slug || p.id === slug);
      if (prod) {
        const name = lang === 'ar' ? prod.nameAr : prod.nameEn;
        title = `${name} | ${storeTitle}`;
        desc = (lang === 'ar' ? prod.descriptionAr : prod.descriptionEn).slice(0, 155);
        const firstVar = variants.find((v) => v.productId === prod.id);
        jsonLd = {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name,
          brand: { '@type': 'Brand', name: prod.brand },
          description: desc,
          offers: firstVar
            ? {
                '@type': 'Offer',
                priceCurrency: 'EGP',
                price: ((firstVar.pricePiasters - firstVar.discountPiasters) / 100).toFixed(2),
                availability:
                  firstVar.availableStock > 0
                    ? 'https://schema.org/InStock'
                    : 'https://schema.org/OutOfStock',
              }
            : undefined,
        };
      }
    } else if (pathname === '/products') {
      title = `${lang === 'ar' ? 'جميع المنتجات' : 'All Products'} | ${storeTitle}`;
    } else if (pathname === '/scent-finder' || pathname === '/quiz') {
      title = `${lang === 'ar' ? 'مستشار العطور' : 'Scent Finder'} | ${storeTitle}`;
    } else if (pathname === '/compare') {
      title = `${lang === 'ar' ? 'مقارنة العطور' : 'Compare Perfumes'} | ${storeTitle}`;
    } else if (pathname === '/checkout') {
      title = `${lang === 'ar' ? 'إتمام الشراء' : 'Checkout'} | ${storeTitle}`;
    } else if (pathname === '/admin') {
      title = `${lang === 'ar' ? 'الإدارة' : 'Administration'} | ${storeTitle}`;
    }

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', desc);

    const existingLd = document.getElementById('dynamic-product-jsonld');
    if (existingLd) existingLd.remove();
    if (jsonLd) {
      const script = document.createElement('script');
      script.id = 'dynamic-product-jsonld';
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(jsonLd);
      document.head.appendChild(script);
    }
  }, [pathname, lang, settings, products, variants]);

  let content = <HomePage />;

  if (pathname === '/' || pathname === '') {
    content = <HomePage />;
  } else if (pathname === '/products' || pathname === '/search') {
    content = <CatalogPage />;
  } else if (pathname === '/scent-finder' || pathname === '/quiz') {
    content = <ScentFinderPage />;
  } else if (pathname === '/compare') {
    content = <ComparePage />;
  } else if (pathname === '/offers') {
    content = <CatalogPage offersOnly />;
  } else if (pathname.startsWith('/category/')) {
    const slug = safeDecodeSlug(pathname.replace('/category/', ''));
    content = <CatalogPage categorySlug={slug} />;
  } else if (pathname.startsWith('/product/')) {
    const slug = safeDecodeSlug(pathname.replace('/product/', ''));
    content = <ProductDetailPage slug={slug} />;
  } else if (pathname === '/cart') {
    content = <CartPage />;
  } else if (pathname === '/checkout') {
    content = <CheckoutPage />;
  } else if (pathname === '/track') {
    content = <TrackOrderPage />;
  } else if (pathname === '/login') {
    content = <AuthPage initialMode="login" />;
  } else if (pathname === '/register') {
    content = <AuthPage initialMode="register" />;
  } else if (pathname === '/forgot-password') {
    content = <AuthPage initialMode="forgot" />;
  } else if (pathname === '/account') {
    content = <AccountDashboardPage />;
  } else if (pathname === '/wishlist') {
    content = <WishlistPage />;
  } else if (pathname === '/about') {
    content = <InfoPage page="about" />;
  } else if (pathname === '/contact') {
    content = <InfoPage page="contact" />;
  } else if (pathname === '/faq') {
    content = <InfoPage page="faq" />;
  } else if (pathname === '/privacy') {
    content = <InfoPage page="privacy" />;
  } else if (pathname === '/terms') {
    content = <InfoPage page="terms" />;
  } else if (pathname === '/shipping-policy') {
    content = <InfoPage page="shipping" />;
  } else if (pathname === '/return-policy') {
    content = <InfoPage page="return" />;
  } else if (pathname === '/admin') {
    content = <AdminDashboardPage />;
  }

  // Global tactile click spring & pulse animation on any clicked button
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest('button:not(:disabled)') as HTMLButtonElement | null;
      if (!btn) return;
      btn.classList.remove('btn-click-animate');
      void btn.offsetWidth;
      btn.classList.add('btn-click-animate');
      window.setTimeout(() => {
        btn.classList.remove('btn-click-animate');
      }, 380);
    };
    document.addEventListener('click', handleGlobalClick, true);
    return () => document.removeEventListener('click', handleGlobalClick, true);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FA] dark:bg-[#06080D] text-[#0B1220] dark:text-[#EFF4FA]">
      <SnowfallEffect routeKey={route} />
      <div
        key={`route-bar-${route}`}
        aria-hidden="true"
        className="route-bar-sweep fixed top-0 inset-x-0 h-[2.5px] z-50 pointer-events-none bg-gradient-to-r from-[#2E5278] via-[#DCE8F5] to-[#7BA7D6] no-print"
      />
      <Header />
      <main className="flex-1 min-w-0 relative z-10">
        <div key={route} className="page-enter">
          {content}
        </div>
      </main>
      <Footer />
      <CartDrawer />
      <CompareDock />
      <ScrollToTopButton />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <StoreRouter />
      </StoreProvider>
    </ErrorBoundary>
  );
}
