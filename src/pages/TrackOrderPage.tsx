import { MessageCircle, PackageCheck, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStore } from '../context/StoreContext';
import { formatEGP, ORDER_STATUS_LABELS } from '../lib/egypt';
import { t } from '../lib/i18n';
import type { Order, OrderEvent } from '../types/commerce';

export function TrackOrderPage() {
  const { lang, route, settings, notify } = useStore();
  const dict = t(lang);

  const initialOrder = new URLSearchParams(route.split('?')[1] || '').get('order') || '';
  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ order: Order; events: OrderEvent[] } | null>(null);

  useEffect(() => {
    if (initialOrder) setOrderNumber(initialOrder);
  }, [initialOrder]);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !phone.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track/${encodeURIComponent(orderNumber.trim())}?phone=${encodeURIComponent(phone.trim())}`,
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Not found');
      setResult(data);
    } catch (err) {
      setResult(null);
      notify(err instanceof Error ? err.message : 'Unable to locate order', 'error');
    } finally {
      setLoading(false);
    }
  };

  const whatsappDigits = settings.whatsappNumber.replace(/[^\d]/g, '');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6 sm:space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
          {dict.trackOrder}
        </h1>
        <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">{dict.trackDesc}</p>
      </div>

      <form
        onSubmit={handleTrack}
        className="p-4 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4"
      >
        <input
          type="text"
          required
          dir="ltr"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder="DM-2026-1001"
          className="h-11 px-3.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm font-mono min-w-0"
        />
        <input
          type="tel"
          required
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="010XXXXXXXX"
          className="h-11 px-3.5 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-[#F3F6FA] dark:bg-[#131A28] text-sm font-mono min-w-0"
        />
        <button
          type="submit"
          disabled={loading}
          className="h-11 px-5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90"
        >
          <Search className="w-4 h-4" />
          <span>{dict.trackOrder}</span>
        </button>
      </form>

      {result && (
        <div className="p-4 sm:p-8 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7EEF6] dark:border-[#1D273B] pb-4">
            <div className="flex items-center gap-3">
              <PackageCheck className="w-6 h-6 text-[#2E5278] dark:text-[#C8DCF0] shrink-0" />
              <div>
                <p className="font-mono text-sm font-semibold">{result.order.orderNumber}</p>
                <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                  {new Date(result.order.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG')}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm">
              <span className="text-[#2E5278] dark:text-[#C8DCF0] font-semibold">
                {ORDER_STATUS_LABELS[result.order.orderStatus][lang]}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold">
              {lang === 'ar' ? 'سجل حالة الطلب' : 'Activity Timeline'}
            </h2>
            <div className="space-y-2.5">
              {result.events.map((evt) => (
                <div
                  key={evt.id}
                  className="p-3 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <span className="font-semibold">{evt.action}</span>
                    <span className="mx-2">·</span>
                    <span className="text-[#4D5E75] dark:text-[#8FA0B8]">{evt.note}</span>
                  </div>
                  <span className="font-mono text-[#64748B] dark:text-[#8FA0B8] shrink-0">
                    {new Date(evt.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E7EEF6] dark:border-[#1D273B]">
            <span className="text-sm font-semibold tabular-nums">
              {dict.total}: {formatEGP(result.order.totalPiasters, lang)}
            </span>
            {whatsappDigits && (
              <a
                href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
                  `Order inquiry: ${result.order.orderNumber}`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#2E5278] dark:text-[#C8DCF0] hover:underline"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{dict.whatsappSupport}</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
