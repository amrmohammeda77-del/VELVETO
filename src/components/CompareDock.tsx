import { GitCompareArrows, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { LuxuryImage } from './LuxuryImage';

export function CompareDock() {
  const { lang, route, products, compareIds, removeFromCompare, clearCompare, navigate } =
    useStore();

  const pathname = route.split('?')[0] || '/';
  if (
    compareIds.length === 0 ||
    pathname === '/compare' ||
    pathname === '/admin'
  ) {
    return null;
  }

  const items = compareIds
    .map((id) => products.find((p) => p.id === id && p.active))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (items.length === 0) return null;

  return (
    <div className="panel-drop-enter fixed bottom-16 sm:bottom-5 inset-x-3 sm:inset-x-auto sm:start-1/2 sm:-translate-x-1/2 z-40 no-print">
      <div className="mx-auto max-w-xl px-3.5 py-2 rounded-xl bg-[#0C111B]/95 dark:bg-[#131A28]/95 text-[#EFF4FA] border border-[#C8DCF0]/40 shadow-lg backdrop-blur-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex items-center -space-x-1.5 rtl:space-x-reverse shrink-0">
            {items.map((p) => (
              <div
                key={p.id}
                className="relative w-8 h-8 rounded-full overflow-hidden border border-[#C8DCF0]/60 bg-[#1D273B]"
              >
                <LuxuryImage
                  src={p.images[0]}
                  alt={lang === 'ar' ? p.nameAr : p.nameEn}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => removeFromCompare(p.id)}
                  aria-label={`Remove ${lang === 'ar' ? p.nameAr : p.nameEn}`}
                  className="absolute inset-0 bg-black/55 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity"
                >
                  <X className="w-3 h-3 text-white" />
                </button>
              </div>
            ))}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate">
              {lang === 'ar'
                ? `مقارنة العطور (${items.length}/3)`
                : `Compare Perfumes (${items.length}/3)`}
            </p>
            <p className="text-[11px] text-[#8FA0B8] truncate">
              {items.map((p) => (lang === 'ar' ? p.nameAr : p.nameEn)).join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/compare')}
            className="h-8 px-3 rounded-lg bg-[#DCE8F5] text-[#06080D] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white whitespace-nowrap"
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'قارن الآن' : 'Compare'}</span>
          </button>
          <button
            type="button"
            onClick={clearCompare}
            aria-label={lang === 'ar' ? 'مسح' : 'Clear'}
            className="w-8 h-8 rounded-lg border border-[#29354D] text-[#8FA0B8] hover:text-white flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
