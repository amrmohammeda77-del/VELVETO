import { Check, GitCompareArrows, Heart, ShoppingBag } from 'lucide-react';
import { type CSSProperties, useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatEGP } from '../lib/egypt';
import { getSillageLabel, resolveFragranceProfile } from '../lib/fragranceProfile';
import { t } from '../lib/i18n';
import type { Product } from '../types/commerce';
import { LuxuryImage } from './LuxuryImage';

interface ProductCardProps {
  product: Product;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const {
    lang,
    variants,
    navigate,
    addToCart,
    wishlist,
    toggleWishlist,
    compareIds,
    toggleCompare,
  } = useStore();
  const isCompared = compareIds.includes(product.id);
  const dict = t(lang);
  const [justAdded, setJustAdded] = useState(false);
  const [heartAnimating, setHeartAnimating] = useState(false);
  const [isOpening, setIsOpening] = useState(false);

  const productVariants = variants
    .filter((v) => v.productId === product.id && v.active)
    .sort((a, b) => a.sizeMl - b.sizeMl);

  const defaultVariant =
    productVariants.find((v) => v.availableStock > 0) || productVariants[0];

  const totalStock = productVariants.reduce((sum, v) => sum + v.availableStock, 0);
  const netPiasters = defaultVariant
    ? Math.max(0, defaultVariant.pricePiasters - defaultVariant.discountPiasters)
    : 0;
  const hasDiscount = defaultVariant ? defaultVariant.discountPiasters > 0 : false;
  const isWished = wishlist.includes(product.id);
  const secondaryImage = product.images[1];
  const scentProfile = resolveFragranceProfile(product);
  const topAccords = [...scentProfile.accords]
    .sort((a, b) => b.strength - a.strength)
    .slice(0, 4);

  useEffect(() => {
    if (!justAdded) return;
    const timer = window.setTimeout(() => setJustAdded(false), 1200);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  useEffect(() => {
    if (!heartAnimating) return;
    const timer = window.setTimeout(() => setHeartAnimating(false), 360);
    return () => window.clearTimeout(timer);
  }, [heartAnimating]);

  const handleOpenProduct = () => {
    setIsOpening(true);
    window.setTimeout(() => {
      navigate(`/product/${product.slug}`);
    }, 95);
  };

  return (
    <article
      style={{ '--stagger': Math.min(index, 8) } as CSSProperties}
      className={`card-enter group flex flex-col bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] rounded-xl overflow-hidden transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#2E5278]/60 dark:hover:border-[#C8DCF0]/55 hover:shadow-[0_14px_34px_-14px_rgba(148,180,218,0.28)] active:scale-[0.985] ${
        isOpening ? 'scale-[0.985] border-[#2E5278] dark:border-[#C8DCF0]/75' : ''
      }`}
    >
      <div className="perfume-sheen relative aspect-[4/3] bg-[#E5EDF7] dark:bg-[#131A28] overflow-hidden">
        <button
          type="button"
          onClick={handleOpenProduct}
          className="block w-full h-full text-start cursor-pointer"
          aria-label={lang === 'ar' ? product.nameAr : product.nameEn}
        >
          <LuxuryImage
            src={product.images[0]}
            alt={lang === 'ar' ? product.nameAr : product.nameEn}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          {secondaryImage && (
            <LuxuryImage
              src={secondaryImage}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-0 transition-all duration-500 ease-out group-hover:opacity-100 group-hover:scale-[1.04]"
            />
          )}
        </button>

        <button
          type="button"
          onClick={() => toggleCompare(product.id)}
          aria-label={isCompared ? dict.inCompare : dict.addToCompare}
          title={isCompared ? dict.inCompare : dict.addToCompare}
          className={`absolute top-3 start-3 z-10 w-9 h-9 rounded-full border flex items-center justify-center active:scale-90 transition-all ${
            isCompared
              ? 'bg-[#111A2B] dark:bg-[#DCE8F5] border-[#2E5278] dark:border-[#C8DCF0] text-[#C8DCF0] dark:text-[#06080D]'
              : 'bg-white/90 dark:bg-[#0C111B]/90 border-[#D8E2EE] dark:border-[#29354D] text-[#0B1220] dark:text-[#EFF4FA] hover:text-[#2E5278] dark:hover:text-[#C8DCF0] hover:border-[#2E5278]/60 dark:hover:border-[#C8DCF0]/60'
          }`}
        >
          <GitCompareArrows className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            setHeartAnimating(true);
            toggleWishlist(product.id);
          }}
          aria-label={dict.wishlist}
          className="absolute top-3 end-3 z-10 w-9 h-9 rounded-full bg-white/90 dark:bg-[#0C111B]/90 border border-[#D8E2EE] dark:border-[#29354D] flex items-center justify-center text-[#0B1220] dark:text-[#EFF4FA] hover:text-[#2E5278] dark:hover:text-[#C8DCF0] hover:border-[#2E5278]/60 dark:hover:border-[#C8DCF0]/60 active:scale-90 transition-all"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${isWished ? 'fill-[#2E5278] text-[#2E5278] dark:fill-[#C8DCF0] dark:text-[#C8DCF0]' : ''} ${
              heartAnimating ? 'heart-pop' : ''
            }`}
          />
        </button>
        {/* Subtle Accord Spectrum Hairline */}
        {topAccords.length > 0 && (
          <div className="absolute inset-x-0 bottom-0 h-1 flex z-10 pointer-events-none" aria-hidden="true">
            {topAccords.map((acc, i) => (
              <span
                key={i}
                style={{
                  width: `${100 / topAccords.length}%`,
                  backgroundColor: acc.color,
                }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
            <span className="truncate">
              {product.brand} · {product.fragranceFamily}
            </span>
            <span className="shrink-0 font-medium text-[#2E5278] dark:text-[#C8DCF0]">
              {totalStock === 0
                ? dict.outOfStock
                : hasDiscount
                  ? dict.specialOffers
                  : product.bestSeller
                    ? dict.bestSellers
                    : ''}
            </span>
          </div>

          <button
            type="button"
            onClick={handleOpenProduct}
            className="block text-start w-full cursor-pointer"
          >
            <h3 className="font-display text-lg font-semibold text-[#0B1220] dark:text-[#EFF4FA] group-hover:text-[#2E5278] dark:group-hover:text-[#C8DCF0] transition-colors line-clamp-1">
              {lang === 'ar' ? product.nameAr : product.nameEn}
            </h3>
          </button>

          <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] line-clamp-1">
            {productVariants.map((v) => v.label).join(' / ')}
            {' · '}
            {lang === 'ar'
              ? `ثبات ${scentProfile.longevityHours}س · ${getSillageLabel(scentProfile.sillage, 'ar')}`
              : `${scentProfile.longevityHours}h · ${getSillageLabel(scentProfile.sillage, 'en')}`}
          </p>
        </div>

        <div className="pt-3 border-t border-[#E7EEF6] dark:border-[#1D273B] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-base font-semibold tabular-nums text-[#0B1220] dark:text-[#EFF4FA]">
                {formatEGP(netPiasters, lang)}
              </span>
              {hasDiscount && defaultVariant && (
                <span className="text-xs line-through tabular-nums text-[#64748B]">
                  {formatEGP(defaultVariant.pricePiasters, lang)}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={!defaultVariant || totalStock === 0}
            onClick={() => {
              if (!defaultVariant) return;
              addToCart(product.id, defaultVariant.id, 1);
              setJustAdded(true);
            }}
            className={`h-9 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 active:scale-95 disabled:opacity-40 transition-all whitespace-nowrap shrink-0 ${
              justAdded
                ? 'bg-[#2E5278] dark:bg-white text-white dark:text-[#06080D]'
                : 'bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] hover:opacity-90'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'تمت الإضافة' : 'Added'}</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>{totalStock === 0 ? dict.outOfStock : dict.addToCart}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
