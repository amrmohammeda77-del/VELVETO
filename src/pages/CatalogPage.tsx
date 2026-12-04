import { ArrowLeft, ArrowRight, GitCompareArrows, SlidersHorizontal, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { LuxuryImage } from '../components/LuxuryImage';
import { ProductCard } from '../components/ProductCard';
import { CatalogSkeleton } from '../components/ProductCardSkeleton';
import { useStore } from '../context/StoreContext';
import { formatEGP } from '../lib/egypt';
import { t } from '../lib/i18n';

interface CatalogPageProps {
  categorySlug?: string;
  offersOnly?: boolean;
}

export function CatalogPage({ categorySlug, offersOnly = false }: CatalogPageProps) {
  const {
    lang,
    products,
    variants,
    categories,
    recentlyViewed,
    compareIds,
    route,
    navigate,
    loadingStorefront,
  } = useStore();
  const dict = t(lang);

  const urlQuery = useMemo(() => {
    const idx = route.indexOf('?');
    if (idx === -1) return '';
    return new URLSearchParams(route.slice(idx)).get('q') || '';
  }, [route]);

  const [query, setQuery] = useState(urlQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedGender, setSelectedGender] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [selectedFamily, setSelectedFamily] = useState<string>('all');
  const [selectedSize, setSelectedSize] = useState<number | 'all'>('all');
  const [maxPriceEgp, setMaxPriceEgp] = useState<number>(6000);
  const [onlyDiscounts, setOnlyDiscounts] = useState<boolean>(offersOnly);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'featured' | 'newest' | 'price_asc' | 'price_desc' | 'rating'>('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    if (categorySlug) {
      const found = categories.find((c) => c.slug === categorySlug);
      setSelectedCategory(found ? found.id : 'all');
      setSelectedGender('all');
    } else {
      setSelectedCategory('all');
    }
  }, [categorySlug, categories]);

  useEffect(() => {
    setOnlyDiscounts(offersOnly);
  }, [offersOnly]);

  const brands = useMemo(() => Array.from(new Set(products.map((p) => p.brand))), [products]);
  const families = useMemo(
    () => Array.from(new Set(products.map((p) => p.fragranceFamily))),
    [products],
  );
  const sizes = useMemo(
    () => Array.from(new Set(variants.map((v) => v.sizeMl))).sort((a, b) => a - b),
    [variants],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'all') {
        const activeCat = categories.find((c) => c.id === selectedCategory);
        const matchesCat =
          p.categoryId === selectedCategory ||
          (activeCat && !p.categoryId && p.gender === activeCat.slug);
        if (!matchesCat) return false;
      }
      if (selectedGender !== 'all' && p.gender !== selectedGender) return false;
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (selectedFamily !== 'all' && p.fragranceFamily !== selectedFamily) return false;

      const pVars = variants.filter((v) => v.productId === p.id && v.active);
      if (selectedSize !== 'all' && !pVars.some((v) => v.sizeMl === selectedSize)) return false;
      if (onlyDiscounts && !pVars.some((v) => v.discountPiasters > 0)) return false;
      if (onlyAvailable && !pVars.some((v) => v.availableStock > 0)) return false;

      const minVarPiasters = pVars.length
        ? Math.min(...pVars.map((v) => Math.max(0, v.pricePiasters - v.discountPiasters)))
        : 0;
      if (minVarPiasters > maxPriceEgp * 100) return false;

      if (q) {
        const hay = [
          p.nameAr,
          p.nameEn,
          p.brand,
          p.fragranceFamily,
          ...p.topNotesAr,
          ...p.topNotesEn,
          ...p.middleNotesAr,
          ...p.middleNotesEn,
          ...p.baseNotesAr,
          ...p.baseNotesEn,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    const getMinPrice = (productId: string) => {
      const pVars = variants.filter((v) => v.productId === productId && v.active);
      return pVars.length
        ? Math.min(...pVars.map((v) => Math.max(0, v.pricePiasters - v.discountPiasters)))
        : 0;
    };

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return getMinPrice(a.id) - getMinPrice(b.id);
      if (sortBy === 'price_desc') return getMinPrice(b.id) - getMinPrice(a.id);
      if (sortBy === 'rating') return b.ratingAvg - a.ratingAvg;
      if (sortBy === 'newest') return (b.newArrival ? 1 : 0) - (a.newArrival ? 1 : 0);
      return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    });
  }, [
    products,
    variants,
    categories,
    query,
    selectedCategory,
    selectedGender,
    selectedBrand,
    selectedFamily,
    selectedSize,
    maxPriceEgp,
    onlyDiscounts,
    onlyAvailable,
    sortBy,
  ]);

  const recentProducts = useMemo(
    () =>
      recentlyViewed
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 3),
    [recentlyViewed, products],
  );

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setSelectedGender('all');
    setSelectedBrand('all');
    setSelectedFamily('all');
    setSelectedSize('all');
    setMaxPriceEgp(6000);
    setOnlyDiscounts(false);
    setOnlyAvailable(false);
  };

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const activeCategories = useMemo(
    () => categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories],
  );
  const showGroupedSections =
    !offersOnly &&
    selectedCategory === 'all' &&
    selectedGender === 'all' &&
    selectedBrand === 'all' &&
    selectedFamily === 'all' &&
    selectedSize === 'all' &&
    !onlyDiscounts &&
    !onlyAvailable &&
    maxPriceEgp >= 6000 &&
    !query.trim() &&
    sortBy === 'featured' &&
    activeCategories.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-8 sm:space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#D8E2EE] dark:border-[#1D273B] pb-5 sm:pb-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
            {offersOnly
              ? dict.specialOffers
              : activeCategoryObj
                ? lang === 'ar'
                  ? activeCategoryObj.nameAr
                  : activeCategoryObj.nameEn
                : dict.navShop}
          </h1>
          <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
            {lang === 'ar'
              ? `عرض ${filtered.length} منتج`
              : `Showing ${filtered.length} products`}
          </p>
        </div>

        {products.length > 0 && (
          <div className="w-full md:w-auto flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/scent-finder')}
                className="h-10 px-3 rounded-lg border border-[#2E5278]/45 dark:border-[#C8DCF0]/45 bg-[#E5EDF7] dark:bg-[#131A28] text-xs font-semibold text-[#2E5278] dark:text-[#C8DCF0] inline-flex items-center gap-1.5 whitespace-nowrap hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{dict.scentFinderNav}</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/compare')}
                className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
              >
                <GitCompareArrows className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                <span>
                  {dict.compareNav}
                  {compareIds.length > 0 ? ` (${compareIds.length})` : ''}
                </span>
              </button>
            </div>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.searchPlaceholder}
              className="h-10 px-3.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-sm w-full sm:w-56 min-w-0"
            />
            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label={dict.sortBy}
                className="flex-1 sm:flex-initial h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-sm min-w-0"
              >
                <option value="featured">{dict.sortFeatured}</option>
                <option value="newest">{dict.sortNewest}</option>
                <option value="price_asc">{dict.sortPriceLow}</option>
                <option value="price_desc">{dict.sortPriceHigh}</option>
                <option value="rating">{dict.sortRating}</option>
              </select>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
                className="lg:hidden h-10 px-3.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-sm font-medium inline-flex items-center gap-1.5 shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                <span>{dict.filters}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Category Sections Quick Tabs */}
      {categories.length > 0 && !offersOnly && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedGender('all');
              navigate('/products');
            }}
            className={`h-9 px-4 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] border-transparent'
                : 'bg-white dark:bg-[#0C111B] border-[#D8E2EE] dark:border-[#1D273B] text-[#334155] dark:text-[#CBD6E4] hover:border-[#2E5278] dark:hover:border-[#C8DCF0]'
            }`}
          >
            {dict.allCategories} ({products.length})
          </button>
          {categories
            .filter((c) => c.active)
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((cat) => {
              const count = products.filter(
                (p) => p.categoryId === cat.id || (!p.categoryId && p.gender === cat.slug),
              ).length;
              const isActive = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setSelectedGender('all');
                    navigate(`/category/${cat.slug}`);
                  }}
                  className={`h-9 px-4 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] border-transparent'
                      : 'bg-white dark:bg-[#0C111B] border-[#D8E2EE] dark:border-[#1D273B] text-[#334155] dark:text-[#CBD6E4] hover:border-[#2E5278] dark:hover:border-[#C8DCF0]'
                  }`}
                >
                  {lang === 'ar' ? cat.nameAr : cat.nameEn} ({count})
                </button>
              );
            })}
        </div>
      )}

      {loadingStorefront && products.length === 0 ? (
        <CatalogSkeleton />
      ) : products.length === 0 ? (
        <div className="p-6 sm:p-12 text-center rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3">
          <p className="text-base font-medium text-[#0B1220] dark:text-[#EFF4FA]">
            {lang === 'ar' ? 'تشكيلتنا العطرية قيد التجهيز حالياً.' : 'Our fragrance collection is arriving soon.'}
          </p>
          <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
            {lang === 'ar'
              ? 'سيتم طرح أحدث الإصدارات والعطور المختارة هنا قريباً.'
              : 'New fragrance releases will be showcased here shortly.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Filters Sidebar */}
          <aside
            className={`${
              mobileFiltersOpen ? 'block' : 'hidden'
            } lg:block lg:col-span-3 min-w-0 p-4 sm:p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <SlidersHorizontal className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                <span>{dict.filters}</span>
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-[#2E5278] dark:text-[#C8DCF0] hover:underline flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                {dict.clearFilters}
              </button>
            </div>

            {categories.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#4D5E75] dark:text-[#8FA0B8]">
                  {dict.navCategories}
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                >
                  <option value="all">{dict.allCategories}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.nameAr : c.nameEn}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#4D5E75] dark:text-[#8FA0B8]">
                {lang === 'ar' ? 'التصنيف' : 'Type'}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'all', label: dict.allGenders },
                    { id: 'men', label: dict.men },
                    { id: 'women', label: dict.women },
                    { id: 'unisex', label: dict.unisex },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGender(g.id)}
                    className={`h-9 rounded-lg text-xs font-medium border transition-colors ${
                      selectedGender === g.id
                        ? 'bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] border-transparent'
                        : 'border-[#D8E2EE] dark:border-[#29354D] text-[#334155] dark:text-[#CBD6E4]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {brands.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar' ? 'العلامة' : 'Brand'}
                </label>
                <select
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                >
                  <option value="all">{dict.allGenders}</option>
                  {brands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {families.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar' ? 'الفئة' : 'Collection'}
                </label>
                <select
                  value={selectedFamily}
                  onChange={(e) => setSelectedFamily(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                >
                  <option value="all">{dict.allGenders}</option>
                  {families.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {sizes.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar' ? 'الحجم' : 'Size'}
                </label>
                <select
                  value={selectedSize === 'all' ? 'all' : String(selectedSize)}
                  onChange={(e) =>
                    setSelectedSize(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="w-full h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
                >
                  <option value="all">{dict.allGenders}</option>
                  {sizes.map((s) => (
                    <option key={s} value={s}>
                      {s} ml
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#4D5E75] dark:text-[#8FA0B8]">{dict.priceRange}</span>
                <span className="font-semibold tabular-nums">{formatEGP(maxPriceEgp * 100, lang)}</span>
              </div>
              <input
                type="range"
                min={1000}
                max={6000}
                step={250}
                value={maxPriceEgp}
                onChange={(e) => setMaxPriceEgp(Number(e.target.value))}
                className="w-full accent-[#2E5278] dark:accent-[#C8DCF0]"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[#E7EEF6] dark:border-[#1D273B]">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyDiscounts}
                  onChange={(e) => setOnlyDiscounts(e.target.checked)}
                  className="accent-[#2E5278] dark:accent-[#C8DCF0]"
                />
                <span>{dict.onlyDiscounts}</span>
              </label>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="accent-[#2E5278] dark:accent-[#C8DCF0]"
                />
                <span>{dict.onlyAvailable}</span>
              </label>
            </div>
          </aside>

          {/* Product Grid or Grouped Sections */}
          <div className="lg:col-span-9 min-w-0">
            {filtered.length === 0 ? (
              <div className="p-6 sm:p-12 text-center rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4">
                <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
                  {lang === 'ar'
                    ? 'لا توجد منتجات مطابقة لخيارات البحث الحالية.'
                    : 'No products matched your current filters.'}
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-5 py-2.5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-medium"
                >
                  {dict.clearFilters}
                </button>
              </div>
            ) : showGroupedSections ? (
              <div className="space-y-12">
                {activeCategories.map((cat) => {
                  const sectionProducts = filtered.filter(
                    (p) => p.categoryId === cat.id || (!p.categoryId && p.gender === cat.slug),
                  );
                  return (
                    <section key={cat.id} id={`section-${cat.slug}`} className="space-y-5">
                      <div className="flex items-end justify-between gap-4 border-b border-[#D8E2EE] dark:border-[#1D273B] pb-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          {cat.imageUrl && (
                            <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#E5EDF7] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] shrink-0">
                              <LuxuryImage
                                src={cat.imageUrl}
                                alt={lang === 'ar' ? cat.nameAr : cat.nameEn}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA] truncate">
                              {lang === 'ar' ? `قسم ${cat.nameAr}` : `${cat.nameEn} Section`}
                            </h2>
                            <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] tabular-nums">
                              {lang === 'ar'
                                ? `${sectionProducts.length} عطور متوفرة`
                                : `${sectionProducts.length} fragrances`}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.id);
                            setSelectedGender('all');
                            navigate(`/category/${cat.slug}`);
                          }}
                          className="text-xs sm:text-sm font-medium text-[#2E5278] dark:text-[#C8DCF0] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                        >
                          <span>{dict.viewAll}</span>
                          <ArrowIcon className="w-4 h-4" />
                        </button>
                      </div>

                      {sectionProducts.length === 0 ? (
                        <div className="p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] text-center text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
                          {lang === 'ar'
                            ? 'لا توجد منتجات مضافة في هذا القسم حالياً.'
                            : 'No products in this section yet.'}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                          {sectionProducts.map((product, idx) => (
                            <ProductCard key={product.id} product={product} index={idx} />
                          ))}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((product, idx) => (
                  <ProductCard key={product.id} product={product} index={idx} />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {recentProducts.length > 0 && (
        <section className="pt-8 border-t border-[#D8E2EE] dark:border-[#1D273B] space-y-6">
          <h2 className="font-display text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
            {dict.recentlyViewed}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {recentProducts.map((p, idx) => (
              <ProductCard key={p.id} product={p} index={idx} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
