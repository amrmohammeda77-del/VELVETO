import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import { useStore } from '../context/StoreContext';
import { formatEGP } from '../lib/egypt';
import { t } from '../lib/i18n';
import { LuxuryImage } from './LuxuryImage';

export function CartDrawer() {
  const {
    lang,
    cart,
    cartOpen,
    setCartOpen,
    products,
    variants,
    updateCartQuantity,
    removeFromCart,
    navigate,
  } = useStore();

  const dict = t(lang);

  useEffect(() => {
    if (!cartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const lines = cart
    .map((item) => {
      const variant = variants.find((v) => v.id === item.variantId);
      const product = products.find((p) => p.id === item.productId || p.id === variant?.productId);
      if (!variant || !product) return null;
      const unitNet = Math.max(0, variant.pricePiasters - variant.discountPiasters);
      return {
        ...item,
        product,
        variant,
        unitNet,
        lineTotal: unitNet * item.quantity,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotalPiasters = lines.reduce((sum, l) => sum + l.lineTotal, 0);

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setCartOpen(false);
      }}
      className="backdrop-enter fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs no-print"
    >
      <div className="drawer-enter-end w-full max-w-md bg-[#F3F6FA] dark:bg-[#090D15] text-[#0B1220] dark:text-[#EFF4FA] h-full flex flex-col border-s border-[#D8E2EE] dark:border-[#1D273B] shadow-2xl">
        <div className="px-4 sm:px-6 py-4 border-b border-[#D8E2EE] dark:border-[#1D273B] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#2E5278] dark:text-[#C8DCF0]" />
            <h2 className="font-display text-xl font-semibold">{dict.cart}</h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-[#E7EEF6] dark:hover:bg-[#131A28]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {lines.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">{dict.emptyCart}</p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/products');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-white dark:text-[#06080D] text-sm font-medium"
              >
                {dict.continueShopping}
              </button>
            </div>
          ) : (
            lines.map((line) => (
              <div
                key={line.variantId}
                className="flex gap-4 pb-4 border-b border-[#D8E2EE] dark:border-[#1D273B]"
              >
                <LuxuryImage
                  src={line.product.images[0]}
                  alt={lang === 'ar' ? line.product.nameAr : line.product.nameEn}
                  className="w-20 h-20 rounded-lg object-cover shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold truncate">
                      {lang === 'ar' ? line.product.nameAr : line.product.nameEn}
                    </h3>
                    <button
                      type="button"
                      onClick={() => removeFromCart(line.variantId)}
                      aria-label="Remove item"
                      className="text-[#64748B] hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                    {line.variant.label} · {line.variant.sku}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <div className="inline-flex items-center border border-[#C5D3E3] dark:border-[#29354D] rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(line.variantId, line.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#E7EEF6] dark:hover:bg-[#131A28]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-semibold tabular-nums">
                        {line.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={line.quantity >= line.variant.availableStock}
                        onClick={() => updateCartQuantity(line.variantId, line.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-[#E7EEF6] dark:hover:bg-[#131A28] disabled:opacity-40"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">
                      {formatEGP(line.lineTotal, lang)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {lines.length > 0 && (
          <div className="p-6 border-t border-[#D8E2EE] dark:border-[#1D273B] bg-white dark:bg-[#0C111B] space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#4D5E75] dark:text-[#8FA0B8]">{dict.subtotal}</span>
              <span className="text-lg font-semibold tabular-nums">
                {formatEGP(subtotalPiasters, lang)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="h-11 rounded-lg border border-[#111A2B] dark:border-[#C8DCF0] text-sm font-medium hover:bg-[#E7EEF6] dark:hover:bg-[#131A28]"
              >
                {lang === 'ar' ? 'عرض السلة' : 'View Bag'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="h-11 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-white dark:text-[#06080D] text-sm font-semibold hover:opacity-90"
              >
                {dict.proceedCheckout}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
