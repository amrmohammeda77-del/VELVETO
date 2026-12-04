import {
  Check,
  Clock,
  GitCompareArrows,
  Moon,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Wind,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { LuxuryImage } from '../components/LuxuryImage';
import { useStore } from '../context/StoreContext';
import { formatEGP } from '../lib/egypt';
import {
  getResolvedPyramidNotes,
  getSillageLabel,
  resolveFragranceProfile,
} from '../lib/fragranceProfile';
import type { Product } from '../types/commerce';

export function ComparePage() {
  const {
    lang,
    products,
    variants,
    compareIds,
    setCompareList,
    removeFromCompare,
    clearCompare,
    addToCart,
    navigate,
  } = useStore();

  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<Record<string, string>>(
    {},
  );
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const comparedProducts = useMemo(
    () =>
      compareIds
        .map((id) => activeProducts.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p))
        .slice(0, 3),
    [compareIds, activeProducts],
  );

  useEffect(() => {
    setSelectedVariantByProduct((prev) => {
      const next = { ...prev };
      for (const prod of comparedProducts) {
        if (!next[prod.id]) {
          const pVars = variants
            .filter((v) => v.productId === prod.id && v.active)
            .sort((a, b) => a.sizeMl - b.sizeMl);
          const first = pVars.find((v) => v.availableStock > 0) || pVars[0];
          if (first) next[prod.id] = first.id;
        }
      }
      return next;
    });
  }, [comparedProducts, variants]);

  const availableToAdd = useMemo(
    () => activeProducts.filter((p) => !compareIds.includes(p.id)),
    [activeProducts, compareIds],
  );

  const handleReplaceSlot = (slotIdx: number, nextProductId: string) => {
    if (!nextProductId) return;
    const nextIds = [...compareIds];
    nextIds[slotIdx] = nextProductId;
    setCompareList(nextIds);
  };

  const handleAddSlot = (productId: string) => {
    if (!productId || compareIds.includes(productId) || compareIds.length >= 3) return;
    setCompareList([...compareIds, productId]);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#D8E2EE] dark:border-[#1D273B] pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2E5278] dark:text-[#C8DCF0] inline-flex items-center gap-1.5">
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'مقارنة عطرية دقيقة' : 'Side-by-Side Comparison'}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
            {lang === 'ar' ? 'مقارنة العطور' : 'Compare Perfumes'}
          </h1>
          <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
            {lang === 'ar'
              ? 'قارن حتى ٣ عطور في نفس الوقت من حيث السعر، الثبات، الفوحان، المواسم، والمكونات.'
              : 'Evaluate up to 3 fragrances side-by-side across size pricing, longevity, sillage, seasons, and notes.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/scent-finder')}
            className="h-10 px-4 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#2E5278] dark:hover:border-[#C8DCF0]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
            <span>{lang === 'ar' ? 'مستشار العطور' : 'Scent Finder'}</span>
          </button>
          {comparedProducts.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="h-10 px-4 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-xs font-medium text-[#4D5E75] dark:text-[#8FA0B8] hover:text-red-600 inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'مسح المقارنة' : 'Clear All'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Add / Quick Picker Bar when fewer than 3 perfumes */}
      {comparedProducts.length < 3 && activeProducts.length > 0 && (
        <div className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {lang === 'ar'
                ? `اختر عطر للإضافة إلى المقارنة (${comparedProducts.length}/3)`
                : `Select a fragrance to add (${comparedProducts.length}/3)`}
            </p>
            <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
              {lang === 'ar'
                ? 'يمكنك إضافة عطور مباشرة هنا أو من صفحة المتجر.'
                : 'Add bottles directly below or toggle compare from any catalog card.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0] shrink-0" />
            <select
              value=""
              onChange={(e) => handleAddSlot(e.target.value)}
              aria-label={lang === 'ar' ? 'اختر عطر للمقارنة' : 'Pick a perfume to compare'}
              className="h-10 px-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm min-w-[210px]"
            >
              <option value="">
                {lang === 'ar' ? '— اختر عطراً —' : '— Choose a fragrance —'}
              </option>
              {availableToAdd.map((p) => (
                <option key={p.id} value={p.id}>
                  {lang === 'ar' ? p.nameAr : p.nameEn}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {comparedProducts.length === 0 ? (
        <div className="p-8 sm:p-12 text-center rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4">
          <p className="text-base font-medium text-[#0B1220] dark:text-[#EFF4FA]">
            {lang === 'ar'
              ? 'لم تختر أي عطور للمقارنة بعد.'
              : 'No perfumes selected for comparison yet.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="h-10 px-5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold"
            >
              {lang === 'ar' ? 'تصفح العطور' : 'Browse Perfumes'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/scent-finder')}
              className="h-10 px-5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-xs font-semibold"
            >
              {lang === 'ar' ? 'جرّب مستشار العطور' : 'Try Scent Finder'}
            </button>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div
            className={`grid gap-4 sm:gap-6 min-w-[680px] ${
              comparedProducts.length === 1
                ? 'grid-cols-1 max-w-md'
                : comparedProducts.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-3'
            }`}
          >
            {comparedProducts.map((product, slotIdx) => {
              const pVars = variants
                .filter((v) => v.productId === product.id && v.active)
                .sort((a, b) => a.sizeMl - b.sizeMl);
              const selectedVar =
                pVars.find((v) => v.id === selectedVariantByProduct[product.id]) ||
                pVars.find((v) => v.availableStock > 0) ||
                pVars[0];
              const netPrice = selectedVar
                ? Math.max(0, selectedVar.pricePiasters - selectedVar.discountPiasters)
                : 0;
              const profile = resolveFragranceProfile(product);
              const topAccords = [...profile.accords]
                .sort((a, b) => b.strength - a.strength)
                .slice(0, 5);
              const pyramid = getResolvedPyramidNotes(product, lang);
              const nightPct = Math.max(0, 100 - profile.dayPercent);

              const seasonRows = [
                {
                  key: 'winter',
                  label: lang === 'ar' ? 'الشتاء' : 'Winter',
                  val: profile.seasons.winter,
                },
                {
                  key: 'spring',
                  label: lang === 'ar' ? 'الربيع' : 'Spring',
                  val: profile.seasons.spring,
                },
                {
                  key: 'summer',
                  label: lang === 'ar' ? 'الصيف' : 'Summer',
                  val: profile.seasons.summer,
                },
                {
                  key: 'autumn',
                  label: lang === 'ar' ? 'الخريف' : 'Autumn',
                  val: profile.seasons.autumn,
                },
              ];

              return (
                <div
                  key={product.id}
                  className="bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] rounded-xl overflow-hidden flex flex-col"
                >
                  {/* Swap / Remove Toolbar */}
                  <div className="px-4 py-2.5 bg-[#F3F6FA] dark:bg-[#131A28] border-b border-[#D8E2EE] dark:border-[#1D273B] flex items-center justify-between gap-2">
                    <select
                      value={product.id}
                      onChange={(e) => handleReplaceSlot(slotIdx, e.target.value)}
                      aria-label={lang === 'ar' ? 'تغيير العطر' : 'Switch perfume'}
                      className="flex-1 min-w-0 h-8 px-2 rounded border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-xs"
                    >
                      <option value={product.id}>
                        {lang === 'ar' ? product.nameAr : product.nameEn}
                      </option>
                      {availableToAdd.map((alt) => (
                        <option key={alt.id} value={alt.id}>
                          {lang === 'ar' ? alt.nameAr : alt.nameEn}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeFromCompare(product.id)}
                      aria-label={lang === 'ar' ? 'إزالة من المقارنة' : 'Remove from comparison'}
                      className="w-8 h-8 rounded flex items-center justify-center text-[#4D5E75] dark:text-[#8FA0B8] hover:text-red-600 shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Image & Identity */}
                  <div className="p-4 sm:p-5 space-y-4 border-b border-[#E7EEF6] dark:border-[#1D273B]">
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${product.slug}`)}
                      className="block w-full aspect-[4/3] rounded-lg overflow-hidden bg-[#E5EDF7] dark:bg-[#131A28]"
                    >
                      <LuxuryImage
                        src={product.images[0]}
                        alt={lang === 'ar' ? product.nameAr : product.nameEn}
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                      />
                    </button>

                    <div className="space-y-1">
                      <p className="text-[11px] text-[#2E5278] dark:text-[#C8DCF0] font-medium truncate">
                        {product.brand} · {product.fragranceFamily}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${product.slug}`)}
                        className="text-start w-full"
                      >
                        <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0B1220] dark:text-[#EFF4FA] hover:text-[#2E5278] dark:hover:text-[#C8DCF0] transition-colors line-clamp-1">
                          {lang === 'ar' ? product.nameAr : product.nameEn}
                        </h2>
                      </button>
                      <div className="flex items-center gap-2 text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                        <span className="inline-flex items-center gap-1 text-[#2E5278] dark:text-[#C8DCF0] font-semibold">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {product.ratingAvg}
                        </span>
                        <span>·</span>
                        <span>
                          {product.gender === 'men'
                            ? lang === 'ar'
                              ? 'رجالي'
                              : "Men's"
                            : product.gender === 'women'
                              ? lang === 'ar'
                                ? 'حريمي'
                                : "Women's"
                              : lang === 'ar'
                                ? 'للجنسين'
                                : 'Unisex'}
                        </span>
                      </div>
                    </div>

                    {/* Variant Selector + Direct Add */}
                    <div className="space-y-2.5 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {pVars.map((v) => {
                          const isSelected = selectedVar?.id === v.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() =>
                                setSelectedVariantByProduct((prev) => ({
                                  ...prev,
                                  [product.id]: v.id,
                                }))
                              }
                              className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                                isSelected
                                  ? 'border-[#2E5278] dark:border-[#C8DCF0] bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D]'
                                  : 'border-[#C5D3E3] dark:border-[#29354D]'
                              }`}
                            >
                              {v.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-lg font-semibold tabular-nums text-[#0B1220] dark:text-[#EFF4FA]">
                          {formatEGP(netPrice, lang)}
                        </span>
                        <button
                          type="button"
                          disabled={!selectedVar || selectedVar.availableStock === 0}
                          onClick={() => {
                            if (!selectedVar) return;
                            addToCart(product.id, selectedVar.id, 1);
                            setJustAddedId(product.id);
                            window.setTimeout(() => setJustAddedId(null), 1200);
                          }}
                          className="h-9 px-3.5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
                        >
                          {justAddedId === product.id ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <ShoppingBag className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {!selectedVar || selectedVar.availableStock === 0
                              ? lang === 'ar'
                                ? 'نفد'
                                : 'Out'
                              : lang === 'ar'
                                ? 'أضف'
                                : 'Add'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Performance Stats */}
                  <div className="p-4 sm:p-5 space-y-4 border-b border-[#E7EEF6] dark:border-[#1D273B] text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#4D5E75] dark:text-[#8FA0B8] inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                        <span>{lang === 'ar' ? 'الثبات' : 'Longevity'}</span>
                      </span>
                      <span className="font-semibold tabular-nums">
                        {lang === 'ar'
                          ? `${profile.longevityHours} ساعات`
                          : `${profile.longevityHours} hrs`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[#4D5E75] dark:text-[#8FA0B8] inline-flex items-center gap-1.5">
                        <Wind className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
                        <span>{lang === 'ar' ? 'الفوحان' : 'Sillage'}</span>
                      </span>
                      <span className="font-semibold">{getSillageLabel(profile.sillage, lang)}</span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                        <span className="inline-flex items-center gap-1">
                          <Sun className="w-3 h-3 text-[#2E5278] dark:text-[#C8DCF0]" />
                          {lang === 'ar' ? 'نهاري' : 'Day'} {profile.dayPercent}%
                        </span>
                        <span className="inline-flex items-center gap-1">
                          {lang === 'ar' ? 'ليلي' : 'Night'} {nightPct}%
                          <Moon className="w-3 h-3 text-[#2E5278] dark:text-[#8FA0B8]" />
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#E5EDF7] dark:bg-[#1D273B] overflow-hidden flex">
                        <div
                          className="h-full bg-[#5A8AC2] dark:bg-[#C8DCF0]"
                          style={{ width: `${profile.dayPercent}%` }}
                        />
                        <div className="h-full bg-[#243248]" style={{ width: `${nightPct}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Main Accords */}
                  <div className="p-4 sm:p-5 space-y-2.5 border-b border-[#E7EEF6] dark:border-[#1D273B]">
                    <p className="text-xs font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                      {lang === 'ar' ? 'النسب العطرية الرئيسية' : 'Main Accords'}
                    </p>
                    <div className="space-y-1.5">
                      {topAccords.map((acc, i) => (
                        <div key={i} className="space-y-0.5">
                          <div className="flex justify-between text-[11px] text-[#334155] dark:text-[#CBD6E4]">
                            <span>{lang === 'ar' ? acc.nameAr : acc.nameEn}</span>
                            <span className="tabular-nums font-mono">{acc.strength}%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#E5EDF7] dark:bg-[#1D273B] overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${acc.strength}%`, backgroundColor: acc.color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Seasonal Suitability */}
                  <div className="p-4 sm:p-5 space-y-2.5 border-b border-[#E7EEF6] dark:border-[#1D273B]">
                    <p className="text-xs font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                      {lang === 'ar' ? 'الملاءمة الموسمية' : 'Seasonality'}
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      {seasonRows.map((s) => (
                        <div key={s.key} className="space-y-1">
                          <div className="flex justify-between text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                            <span>{s.label}</span>
                            <span className="tabular-nums font-mono">{s.val}%</span>
                          </div>
                          <div className="h-1 rounded-full bg-[#E5EDF7] dark:bg-[#1D273B] overflow-hidden">
                            <div
                              className="h-full bg-[#2E5278] dark:bg-[#C8DCF0]"
                              style={{ width: `${s.val}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pyramid Notes */}
                  <div className="p-4 sm:p-5 space-y-3 text-xs">
                    <p className="font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                      {lang === 'ar' ? 'الهرم العطري' : 'Olfactory Pyramid'}
                    </p>
                    <div className="space-y-2 text-[#334155] dark:text-[#CBD6E4]">
                      <div>
                        <span className="font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                          {lang === 'ar' ? 'المقدمة: ' : 'Top: '}
                        </span>
                        <span>{pyramid.top.join(' · ')}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                          {lang === 'ar' ? 'القلب: ' : 'Heart: '}
                        </span>
                        <span>{pyramid.middle.join(' · ')}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                          {lang === 'ar' ? 'القاعدة: ' : 'Base: '}
                        </span>
                        <span>{pyramid.base.join(' · ')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
