import {
  Flower2,
  Hourglass,
  Leaf,
  Moon,
  Snowflake,
  Sun,
  Wind,
} from 'lucide-react';
import {
  getAccordTextColor,
  getResolvedPyramidNotes,
  getSillageLabel,
  resolveFragranceProfile,
  resolveNoteTiles,
} from '../lib/fragranceProfile';
import type { Language, Product } from '../types/commerce';
import { LuxuryImage } from './LuxuryImage';

interface FragranceProfileSectionProps {
  product: Product;
  lang: Language;
}

export function FragranceProfileSection({ product, lang }: FragranceProfileSectionProps) {
  const profile = resolveFragranceProfile(product);
  const noteTiles = resolveNoteTiles(product, lang);
  const pyramid = getResolvedPyramidNotes(product, lang);

  const sortedAccords = [...profile.accords].sort((a, b) => b.strength - a.strength);
  const nightPercent = Math.max(0, 100 - profile.dayPercent);

  const seasonItems = [
    {
      key: 'winter',
      label: lang === 'ar' ? 'شتاء' : 'Winter',
      value: profile.seasons.winter,
      fillLight: '#63A8EA',
      fillDark: 'rgba(85, 156, 224, 0.48)',
      accentHex: '#559CE0',
      icon: Snowflake,
    },
    {
      key: 'spring',
      label: lang === 'ar' ? 'ربيع' : 'Spring',
      value: profile.seasons.spring,
      fillLight: '#96D962',
      fillDark: 'rgba(138, 209, 83, 0.44)',
      accentHex: '#7DC844',
      icon: Flower2,
    },
    {
      key: 'summer',
      label: lang === 'ar' ? 'صيف' : 'Summer',
      value: profile.seasons.summer,
      fillLight: '#F4CE46',
      fillDark: 'rgba(244, 206, 70, 0.44)',
      accentHex: '#E8B923',
      icon: Sun,
    },
    {
      key: 'autumn',
      label: lang === 'ar' ? 'خريف' : 'Autumn',
      value: profile.seasons.autumn,
      fillLight: '#E57A35',
      fillDark: 'rgba(229, 122, 53, 0.46)',
      accentHex: '#DA6C27',
      icon: Leaf,
    },
  ];

  const tierLabels = {
    top: lang === 'ar' ? 'مقدمة' : 'Top',
    middle: lang === 'ar' ? 'قلب' : 'Heart',
    base: lang === 'ar' ? 'قاعدة' : 'Base',
  };

  return (
    <section
      aria-label={lang === 'ar' ? 'تحليل ومكونات العطر' : 'Fragrance Breakdown'}
      className="pt-8 sm:pt-10 border-t border-[#D8E2EE] dark:border-[#1D273B] space-y-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
          {lang === 'ar' ? 'تفاصيل وبصمة العطر' : 'Fragrance Profile & Accords'}
        </h2>
        <span className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
          {product.gender === 'men'
            ? lang === 'ar'
              ? 'رجالي'
              : 'For Men'
            : product.gender === 'women'
              ? lang === 'ar'
                ? 'حريمي'
                : 'For Women'
              : lang === 'ar'
                ? 'للجنسين'
                : 'Unisex'}
          {product.brand ? ` · ${product.brand}` : ''}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Notes Visual Grid + Olfactory Pyramid */}
        <div className="lg:col-span-5 min-w-0 p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-5">
          <div className="flex items-center justify-between border-b border-[#E7EEF6] dark:border-[#1D273B] pb-3">
            <h3 className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {lang === 'ar' ? 'مكونات العطر (Notes)' : 'Notes'}
            </h3>
            <span className="text-[11px] text-[#2E5278] dark:text-[#C8DCF0] tabular-nums">
              {noteTiles.length} {lang === 'ar' ? 'نوتة عطرية' : 'key notes'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {noteTiles.map((tile, idx) => (
              <div
                key={`${tile.label}-${idx}`}
                style={{ '--stagger': idx } as React.CSSProperties}
                className="card-enter group flex flex-col items-center text-center gap-2 p-2.5 rounded-xl bg-[#F3F6FA] dark:bg-[#131A28] border border-[#E7EEF6] dark:border-[#1D273B] hover:border-[#2E5278]/60 dark:hover:border-[#C8DCF0]/55 hover:-translate-y-0.5 transition-all duration-300"
              >
                <div
                  className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0 border border-[#D8E2EE]/70 dark:border-[#29354D]"
                  style={{ backgroundColor: tile.bgTint }}
                >
                  <LuxuryImage
                    src={tile.imageUrl}
                    alt={tile.label}
                    loading="lazy"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="space-y-0.5 min-w-0 w-full">
                  <p className="text-xs font-semibold text-[#0B1220] dark:text-[#EFF4FA] leading-snug line-clamp-2">
                    {tile.label}
                  </p>
                  <p className="text-[10px] text-[#64748B] dark:text-[#8FA0B8]">
                    {tierLabels[tile.tier]}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Structured Pyramid Rows */}
          <div className="pt-3 border-t border-[#E7EEF6] dark:border-[#1D273B] space-y-2.5 text-xs">
            <div className="flex items-start justify-between gap-3">
              <span className="font-semibold text-[#2E5278] dark:text-[#C8DCF0] shrink-0">
                {lang === 'ar' ? 'المقدمة' : 'Top Notes'}
              </span>
              <span className="text-[#334155] dark:text-[#CBD6E4] text-end">
                {pyramid.top.join(' · ')}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="font-semibold text-[#2E5278] dark:text-[#C8DCF0] shrink-0">
                {lang === 'ar' ? 'القلب' : 'Heart Notes'}
              </span>
              <span className="text-[#334155] dark:text-[#CBD6E4] text-end">
                {pyramid.middle.join(' · ')}
              </span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="font-semibold text-[#2E5278] dark:text-[#C8DCF0] shrink-0">
                {lang === 'ar' ? 'القاعدة' : 'Base Notes'}
              </span>
              <span className="text-[#334155] dark:text-[#CBD6E4] text-end">
                {pyramid.base.join(' · ')}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Main Accords + Fragrance Profile + Day Time + Seasons */}
        <div className="lg:col-span-7 min-w-0 space-y-4">
          {/* 1. Main Accords */}
          <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                {lang === 'ar' ? 'الاتفاقات الرئيسية (Main Accords)' : 'Main Accords'}
              </h3>
              <span className="text-[11px] text-[#4D5E75] dark:text-[#8FA0B8]">
                {lang === 'ar' ? 'التركيز والطابع' : 'Intensity'}
              </span>
            </div>

            <div className="space-y-2">
              {sortedAccords.map((accord, idx) => {
                const label = lang === 'ar' ? accord.nameAr || accord.nameEn : accord.nameEn || accord.nameAr;
                const widthPct = Math.min(100, Math.max(24, accord.strength));
                const textColor = getAccordTextColor(accord.color);
                return (
                  <div key={`${label}-${idx}`} className="w-full">
                    <div
                      className="bar-grow h-9 sm:h-10 rounded-md flex items-center justify-between px-3.5 transition-all duration-200 hover:brightness-105 hover:translate-x-0.5 rtl:hover:-translate-x-0.5"
                      style={{
                        '--bar-idx': idx,
                        width: `${widthPct}%`,
                        backgroundColor: accord.color,
                        color: textColor,
                      } as React.CSSProperties}
                    >
                      <span className="text-xs sm:text-sm font-semibold truncate">{label}</span>
                      <span className="text-[11px] font-mono tabular-nums opacity-85 ms-2 shrink-0">
                        {accord.strength}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Fragrance Profile (Longevity & Sillage) */}
          <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3">
            <h3 className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {lang === 'ar' ? 'أداء العطر (Fragrance Profile)' : 'Fragrance Profile'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="h-11 px-4 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                  <Hourglass className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                  <span>{lang === 'ar' ? 'الثبات' : 'Longevity'}</span>
                </span>
                <span className="text-sm font-semibold tabular-nums text-[#0B1220] dark:text-[#EFF4FA]">
                  {lang === 'ar' ? `${profile.longevityHours} ساعات` : `${profile.longevityHours} h`}
                </span>
              </div>

              <div className="h-11 px-4 rounded-lg bg-[#F3F6FA] dark:bg-[#131A28] border border-[#D8E2EE] dark:border-[#1D273B] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                  <Wind className="w-4 h-4 text-[#2E5278] dark:text-[#C8DCF0]" />
                  <span>{lang === 'ar' ? 'الفوحان' : 'Sillage'}</span>
                </span>
                <span className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                  {getSillageLabel(profile.sillage, lang)}
                </span>
              </div>
            </div>
          </div>

          {/* 3. Day Time */}
          <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                {lang === 'ar' ? 'وقت الاستخدام (Day Time)' : 'Day Time'}
              </h3>
              <span className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] tabular-nums">
                {lang === 'ar'
                  ? `نهاري ${profile.dayPercent}% · ليلي ${nightPercent}%`
                  : `${profile.dayPercent}% Day · ${nightPercent}% Night`}
              </span>
            </div>

            <div className="h-10 w-full rounded-lg overflow-hidden flex border border-[#C5D3E3] dark:border-[#29354D]">
              {profile.dayPercent > 0 && (
                <div
                  className="h-full bg-[#A8D5F2] dark:bg-[#2F6489] text-[#142D45] dark:text-[#EFF4FA] flex items-center justify-center gap-1.5 px-2 text-xs font-semibold transition-all duration-300 overflow-hidden"
                  style={{ width: `${profile.dayPercent}%` }}
                >
                  <Sun className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-300" />
                  {profile.dayPercent >= 18 && (
                    <span className="whitespace-nowrap">
                      {lang === 'ar' ? 'نهاري' : 'Day'}
                    </span>
                  )}
                </div>
              )}
              {nightPercent > 0 && (
                <div
                  className="h-full bg-[#4A5A72] dark:bg-[#1A2436] text-white flex items-center justify-center gap-1.5 px-2 text-xs font-semibold transition-all duration-300 overflow-hidden"
                  style={{ width: `${nightPercent}%` }}
                >
                  <Moon className="w-3.5 h-3.5 shrink-0 text-[#C8DCF0]" />
                  {nightPercent >= 18 && (
                    <span className="whitespace-nowrap">
                      {lang === 'ar' ? 'ليلي' : 'Night'}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 4. Seasons */}
          <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] space-y-3">
            <h3 className="text-sm font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {lang === 'ar' ? 'الفصول المناسبة (Seasons)' : 'Seasons'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {seasonItems.map((season, idx) => {
                const Icon = season.icon;
                return (
                  <div
                    key={season.key}
                    className="relative h-10 rounded-lg overflow-hidden bg-[#E5EDF7] dark:bg-[#131A28] border border-[#C5D3E3] dark:border-[#29354D]"
                  >
                    {/* Light mode fill */}
                    <div
                      className="bar-grow absolute inset-y-0 start-0 dark:hidden"
                      style={{
                        '--bar-idx': idx,
                        width: `${season.value}%`,
                        backgroundColor: season.fillLight,
                      } as React.CSSProperties}
                    />
                    {/* Dark mode fill */}
                    <div
                      className="bar-grow hidden dark:block absolute inset-y-0 start-0"
                      style={{
                        '--bar-idx': idx,
                        width: `${season.value}%`,
                        backgroundColor: season.fillDark,
                      } as React.CSSProperties}
                    />
                    <div className="relative z-10 h-full px-3 flex items-center justify-between gap-2 text-xs font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                      <span className="inline-flex items-center gap-2">
                        <Icon
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: season.accentHex }}
                        />
                        <span>{season.label}</span>
                      </span>
                      <span className="font-mono tabular-nums text-[11px] opacity-80">
                        {season.value}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
