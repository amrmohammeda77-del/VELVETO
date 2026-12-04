import {
  Check,
  Film,
  GitCompareArrows,
  Heart,
  MessageCircle,
  Minus,
  Play,
  Plus,
  ShoppingBag,
  Star,
  ZoomIn,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { FragranceProfileSection } from '../components/FragranceProfileSection';
import { LuxuryImage } from '../components/LuxuryImage';

function getVideoEmbedUrl(url: string): string | null {
  const clean = url.trim();
  if (!clean) return null;
  try {
    const u = new URL(clean);
    if (u.hostname.includes('youtube.com')) {
      if (u.pathname.startsWith('/shorts/')) {
        const id = u.pathname.split('/')[2];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      if (u.pathname.startsWith('/embed/')) return clean;
      const v = u.searchParams.get('v');
      return v ? `https://www.youtube.com/embed/${v}` : null;
    }
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.replace(/^\//, '').split('/')[0];
      return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
    }
  } catch {
    return null;
  }
  return null;
}
import { ProductCard } from '../components/ProductCard';
import { ProductDetailSkeleton } from '../components/ProductCardSkeleton';
import { useStore } from '../context/StoreContext';
import { formatEGP } from '../lib/egypt';
import { t } from '../lib/i18n';

interface ProductDetailPageProps {
  slug: string;
}

export function ProductDetailPage({ slug }: ProductDetailPageProps) {
  const {
    lang,
    products,
    variants,
    reviews,
    settings,
    user,
    getIdToken,
    addToCart,
    wishlist,
    toggleWishlist,
    compareIds,
    toggleCompare,
    recordView,
    refreshStorefront,
    navigate,
    notify,
    loadingStorefront,
  } = useStore();
  const dict = t(lang);

  const product = products.find((p) => p.slug === slug || p.id === slug);
  const productVariants = useMemo(
    () =>
      product
        ? variants.filter((v) => v.productId === product.id && v.active).sort((a, b) => a.sizeMl - b.sizeMl)
        : [],
    [product, variants],
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedMediaIdx, setSelectedMediaIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [heartAnimating, setHeartAnimating] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const mediaItems = useMemo(() => {
    if (!product) return [] as Array<{ type: 'image' | 'video'; url: string }>;
    const imgs = (product.images || []).filter(Boolean).map((url) => ({
      type: 'image' as const,
      url,
    }));
    const rawVids = [
      ...(Array.isArray(product.videos) ? product.videos : []),
      ...(product.videoUrl ? [product.videoUrl] : []),
    ]
      .map((u) => u.trim())
      .filter(Boolean);
    const uniqueVids = Array.from(new Set(rawVids)).map((url) => ({
      type: 'video' as const,
      url,
    }));
    return [...imgs, ...uniqueVids];
  }, [product]);

  useEffect(() => {
    if (product) {
      recordView(product.id);
      const firstAvail = productVariants.find((v) => v.availableStock > 0) || productVariants[0];
      setSelectedVariantId(firstAvail?.id || '');
      setSelectedMediaIdx(0);
      setQuantity(1);
    }
  }, [product?.id]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen]);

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

  if (loadingStorefront && !product) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">
          {lang === 'ar' ? 'المنتج غير موجود' : 'Product Not Found'}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="px-6 py-2.5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-medium"
        >
          {dict.continueShopping}
        </button>
      </div>
    );
  }

  const activeVariant =
    productVariants.find((v) => v.id === selectedVariantId) || productVariants[0];

  const netPiasters = activeVariant
    ? Math.max(0, activeVariant.pricePiasters - activeVariant.discountPiasters)
    : 0;
  const hasDiscount = activeVariant ? activeVariant.discountPiasters > 0 : false;
  const isWished = wishlist.includes(product.id);
  const isCompared = compareIds.includes(product.id);

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const related = products
    .filter((p) => p.id !== product.id && (p.categoryId === product.categoryId || p.gender === product.gender))
    .slice(0, 3);

  const whatsappDigits = settings.whatsappNumber.replace(/[^\d]/g, '');
  const waMessage =
    lang === 'ar'
      ? `مرحباً ${settings.storeNameAr}، أستفسر عن المنتج: ${product.nameAr} (${activeVariant?.label || ''})`
      : `Hello ${settings.storeNameEn}, I have a question about: ${product.nameEn} (${activeVariant?.label || ''})`;
  const waHref = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(waMessage)}`;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const token = await getIdToken();
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          productId: product.id,
          authorName: user.displayName || user.email?.split('@')[0] || 'Client',
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      if (!res.ok) throw new Error('Failed');
      setReviewComment('');
      await refreshStorefront();
      notify(
        lang === 'ar'
          ? 'تم إرسال تقييمك وبانتظار موافقة الإدارة'
          : 'Review submitted for moderation',
        'success',
      );
    } catch {
      notify(lang === 'ar' ? 'تعذر إرسال التقييم' : 'Unable to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeMedia = mediaItems[selectedMediaIdx] || mediaItems[0];
  const embedUrl = activeMedia?.type === 'video' ? getVideoEmbedUrl(activeMedia.url) : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-10 sm:space-y-16">
      {/* Contiguous Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* Gallery Left */}
        <div className="lg:col-span-6 min-w-0 space-y-4 lg:sticky lg:top-24">
          <div
            onClick={() => {
              if (activeMedia?.type === 'image') setZoomOpen(true);
            }}
            className={`perfume-sheen group relative aspect-[4/3] rounded-xl overflow-hidden bg-[#E5EDF7] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] ${
              activeMedia?.type === 'image' ? 'cursor-zoom-in' : ''
            }`}
          >
            {activeMedia?.type === 'video' ? (
              embedUrl ? (
                <iframe
                  key={`vid-embed-${selectedMediaIdx}`}
                  src={embedUrl}
                  title={lang === 'ar' ? product.nameAr : product.nameEn}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="page-enter w-full h-full border-0 bg-black"
                />
              ) : (
                <video
                  key={`vid-${selectedMediaIdx}`}
                  src={activeMedia.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="page-enter w-full h-full object-contain bg-black"
                />
              )
            ) : (
              <>
                <LuxuryImage
                  key={selectedMediaIdx}
                  src={activeMedia?.url || product.images[0]}
                  alt={lang === 'ar' ? product.nameAr : product.nameEn}
                  loading="eager"
                  className="page-enter w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                {activeMedia?.url && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setZoomOpen(true);
                    }}
                    aria-label="Zoom image"
                    className="absolute bottom-3 end-3 w-10 h-10 rounded-full bg-white/90 dark:bg-[#0C111B]/90 border border-[#D8E2EE] dark:border-[#29354D] flex items-center justify-center hover:border-[#2E5278] dark:hover:border-[#C8DCF0] active:scale-95 transition-all"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </div>

          {mediaItems.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {mediaItems.map((item, idx) => (
                <button
                  key={`${item.type}-${idx}`}
                  type="button"
                  onClick={() => setSelectedMediaIdx(idx)}
                  className={`relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-lg overflow-hidden border-2 active:scale-95 transition-all ${
                    selectedMediaIdx === idx
                      ? 'border-[#2E5278] dark:border-[#C8DCF0] shadow-sm'
                      : 'border-[#D8E2EE] dark:border-[#1D273B] opacity-75 hover:opacity-100'
                  }`}
                >
                  {item.type === 'video' ? (
                    <div className="w-full h-full bg-[#0C111B] text-[#C8DCF0] flex flex-col items-center justify-center gap-1">
                      <div className="w-7 h-7 rounded-full bg-[#C8DCF0]/20 flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </div>
                      <span className="text-[10px] font-semibold">
                        {lang === 'ar' ? 'فيديو' : 'Video'}
                      </span>
                    </div>
                  ) : (
                    <LuxuryImage src={item.url} alt="Thumbnail" className="w-full h-full object-cover" />
                  )}
                </button>
              ))}
            </div>
          )}
          {mediaItems.some((m) => m.type === 'video') && (
            <div className="flex items-center gap-1.5 text-[11px] text-[#2E5278] dark:text-[#C8DCF0]">
              <Film className="w-3.5 h-3.5" />
              <span>
                {lang === 'ar'
                  ? 'يتضمن فيديو استعراضي للعطر'
                  : 'Includes fragrance showcase video'}
              </span>
            </div>
          )}
        </div>

        {/* Sticky Purchase Details Right */}
        <div className="lg:col-span-6 min-w-0 space-y-5 sm:space-y-6">
          <div className="space-y-2 border-b border-[#D8E2EE] dark:border-[#1D273B] pb-5">
            <p className="text-xs text-[#2E5278] dark:text-[#C8DCF0] font-medium">
              {product.brand} · {product.fragranceFamily} ·{' '}
              {product.gender === 'men'
                ? dict.men
                : product.gender === 'women'
                  ? dict.women
                  : dict.unisex}
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {lang === 'ar' ? product.nameAr : product.nameEn}
            </h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
              <span className="inline-flex items-center gap-1 text-[#2E5278] dark:text-[#C8DCF0] font-semibold">
                <Star className="w-3.5 h-3.5 fill-current" />
                {product.ratingAvg}
              </span>
              <span>·</span>
              <span>
                {productReviews.length}{' '}
                {lang === 'ar' ? 'تقييم' : 'reviews'}
              </span>
              {activeVariant && (
                <>
                  <span>·</span>
                  <span className="font-mono">{activeVariant.sku}</span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#334155] dark:text-[#CBD6E4] leading-relaxed">
            {lang === 'ar' ? product.descriptionAr : product.descriptionEn}
          </p>

          {/* Price & Availability */}
          {activeVariant && (
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-2xl font-semibold tabular-nums text-[#0B1220] dark:text-[#EFF4FA]">
                  {formatEGP(netPiasters, lang)}
                </span>
                {hasDiscount && (
                  <span className="text-base line-through tabular-nums text-[#64748B]">
                    {formatEGP(activeVariant.pricePiasters, lang)}
                  </span>
                )}
              </div>
              <span
                className={`text-xs font-semibold ${
                  activeVariant.availableStock === 0
                    ? 'text-red-600'
                    : activeVariant.availableStock <= activeVariant.lowStockThreshold
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {activeVariant.availableStock === 0
                  ? dict.outOfStock
                  : `${activeVariant.availableStock} ${dict.availableUnits}`}
              </span>
            </div>
          )}

          {/* Size Selector */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {dict.selectSize}
            </label>
            <div className="flex flex-wrap gap-2.5">
              {productVariants.map((v) => {
                const selected = activeVariant?.id === v.id;
                const net = Math.max(0, v.pricePiasters - v.discountPiasters);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantId(v.id);
                      setQuantity(1);
                    }}
                    className={`px-4 py-2.5 rounded-lg border text-start active:scale-[0.97] transition-all ${
                      selected
                        ? 'border-[#2E5278] dark:border-[#C8DCF0] bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] shadow-sm'
                        : 'border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] hover:border-[#2E5278] dark:hover:border-[#C8DCF0]'
                    }`}
                  >
                    <div className="text-xs font-semibold">{v.label}</div>
                    <div className="text-[11px] opacity-80 tabular-nums">{formatEGP(net, lang)}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Primary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center h-12 border border-[#C5D3E3] dark:border-[#29354D] rounded-lg bg-white dark:bg-[#0C111B]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="w-11 h-full flex items-center justify-center"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span key={quantity} className="badge-pop w-10 text-center text-sm font-semibold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                disabled={!activeVariant || quantity >= activeVariant.availableStock}
                onClick={() =>
                  setQuantity((q) => Math.min(activeVariant?.availableStock || 1, q + 1))
                }
                className="w-11 h-full flex items-center justify-center disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={!activeVariant || activeVariant.availableStock === 0}
              onClick={() => {
                if (!activeVariant) return;
                addToCart(product.id, activeVariant.id, quantity);
                setJustAdded(true);
              }}
              className={`flex-1 min-w-[140px] sm:min-w-[180px] h-12 px-5 sm:px-6 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-40 transition-all ${
                justAdded
                  ? 'bg-[#2E5278] dark:bg-white text-white dark:text-[#06080D]'
                  : 'bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] hover:opacity-90'
              }`}
            >
              {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
              <span>
                {!activeVariant || activeVariant.availableStock === 0
                  ? dict.outOfStock
                  : justAdded
                    ? lang === 'ar'
                      ? 'تمت الإضافة للسلة'
                      : 'Added to Bag'
                    : dict.addToCart}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHeartAnimating(true);
                toggleWishlist(product.id);
              }}
              aria-label={dict.wishlist}
              className="w-12 h-12 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] flex items-center justify-center hover:border-[#2E5278] dark:hover:border-[#C8DCF0] active:scale-95 transition-all"
            >
              <Heart
                className={`w-5 h-5 transition-colors ${isWished ? 'fill-[#2E5278] text-[#2E5278] dark:fill-[#C8DCF0] dark:text-[#C8DCF0]' : ''} ${
                  heartAnimating ? 'heart-pop' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => toggleCompare(product.id)}
              aria-label={isCompared ? dict.inCompare : dict.addToCompare}
              title={isCompared ? dict.inCompare : dict.addToCompare}
              className={`h-12 px-3.5 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold active:scale-95 transition-all ${
                isCompared
                  ? 'border-[#2E5278] dark:border-[#C8DCF0] bg-[#E5EDF7] dark:bg-[#162033] text-[#2E5278] dark:text-[#C8DCF0]'
                  : 'border-[#C5D3E3] dark:border-[#29354D] hover:border-[#2E5278] dark:hover:border-[#C8DCF0]'
              }`}
            >
              <GitCompareArrows className="w-4 h-4" />
              <span className="hidden sm:inline">
                {isCompared ? dict.inCompare : dict.addToCompare}
              </span>
            </button>
          </div>

          {whatsappDigits.length >= 10 && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#2E5278] dark:text-[#C8DCF0] hover:underline"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? 'استفسر عن هذا المنتج عبر واتساب'
                  : 'Inquire about this product on WhatsApp'}
              </span>
            </a>
          )}
        </div>
      </div>

      {/* Fragrance Breakdown: Main Accords, Longevity & Sillage, Day Time, Seasons & Notes */}
      <FragranceProfileSection product={product} lang={lang} />

      {/* Reviews Section */}
      <section className="pt-10 border-t border-[#D8E2EE] dark:border-[#1D273B] grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 min-w-0 space-y-4">
          <h2 className="font-display text-2xl font-semibold">{dict.customerReviews}</h2>
          {productReviews.length === 0 ? (
            <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
              {lang === 'ar' ? 'لا توجد تقييمات معتمدة بعد.' : 'No approved reviews yet.'}
            </p>
          ) : (
            <div className="space-y-4">
              {productReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 sm:p-5 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{rev.authorName}</span>
                    <div className="flex items-center gap-1 text-[#2E5278] dark:text-[#C8DCF0]">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-[#334155] dark:text-[#CBD6E4]">{rev.comment}</p>
                  {rev.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#2E5278] dark:text-[#C8DCF0]">
                      <Check className="w-3.5 h-3.5" />
                      {dict.verifiedPurchase}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 min-w-0 p-4 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-4">
          <h3 className="font-display text-xl font-semibold">{dict.writeReview}</h3>
          <form onSubmit={handleReviewSubmit} className="space-y-4">
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setReviewRating(num)}
                  className="p-1"
                  aria-label={`${num} stars`}
                >
                  <Star
                    className={`w-5 h-5 ${
                      num <= reviewRating ? 'fill-[#2E5278] text-[#2E5278] dark:fill-[#C8DCF0] dark:text-[#C8DCF0]' : 'text-[#8FA0B8]'
                    }`}
                  />
                </button>
              ))}
            </div>
            <textarea
              required
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'شاركنا رأيك في المنتج وتجربة التوصيل...'
                  : 'Share your feedback about the product and delivery...'
              }
              className="w-full p-3 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm"
            />
            <button
              type="submit"
              disabled={submittingReview}
              className="h-10 px-5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold"
            >
              {user ? dict.submitReview : dict.login}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="pt-10 border-t border-[#D8E2EE] dark:border-[#1D273B] space-y-6">
          <h2 className="font-display text-2xl font-semibold">{dict.relatedProducts}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {related.map((p, idx) => (
              <ProductCard key={p.id} product={p} index={idx} />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox */}
      {zoomOpen && activeMedia?.type === 'image' && (
        <div
          className="backdrop-enter fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom"
            className="absolute top-5 end-5 w-10 h-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25 active:scale-95 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={activeMedia.url}
            alt={lang === 'ar' ? product.nameAr : product.nameEn}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="modal-zoom-enter max-h-[85vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
