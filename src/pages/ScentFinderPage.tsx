import {
  ArrowLeft,
  ArrowRight,
  Check,
  GitCompareArrows,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { LuxuryImage } from '../components/LuxuryImage';
import { useStore } from '../context/StoreContext';
import { formatEGP } from '../lib/egypt';
import { getSillageLabel, resolveFragranceProfile } from '../lib/fragranceProfile';
import {
  SCENT_QUIZ_STEPS,
  type ScentQuizAnswers,
  scoreProductsForQuiz,
} from '../lib/scentQuiz';

const DEFAULT_ANSWERS: Partial<ScentQuizAnswers> = {};

export function ScentFinderPage() {
  const {
    lang,
    products,
    variants,
    addToCart,
    navigate,
    compareIds,
    toggleCompare,
    setCompareList,
  } = useStore();

  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<Partial<ScentQuizAnswers>>(DEFAULT_ANSWERS);
  const [showResults, setShowResults] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);

  const currentStep = SCENT_QUIZ_STEPS[stepIdx];
  const BackArrow = lang === 'ar' ? ArrowRight : ArrowLeft;
  const ForwardArrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  const isComplete =
    Boolean(answers.gender) &&
    Boolean(answers.timeOfDay) &&
    Boolean(answers.season) &&
    Boolean(answers.vibe);

  const results = useMemo(() => {
    if (!showResults || !isComplete) return [];
    return scoreProductsForQuiz(products, variants, answers as ScentQuizAnswers).slice(0, 3);
  }, [showResults, isComplete, products, variants, answers]);

  const handleSelectOption = (value: string) => {
    const next = { ...answers, [currentStep.key]: value } as Partial<ScentQuizAnswers>;
    setAnswers(next);
    if (stepIdx < SCENT_QUIZ_STEPS.length - 1) {
      setStepIdx((prev) => prev + 1);
    } else {
      setShowResults(true);
    }
  };

  const handleReset = () => {
    setAnswers({});
    setStepIdx(0);
    setShowResults(false);
  };

  const handleCompareTopMatches = () => {
    const ids = results.map((r) => r.product.id).slice(0, 3);
    if (ids.length > 0) {
      setCompareList(ids);
      navigate('/compare');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
      {/* Page Header */}
      <div className="space-y-2 border-b border-[#D8E2EE] dark:border-[#1D273B] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#2E5278] dark:text-[#C8DCF0] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'استشارة عطرية مخصصة' : 'Personal Fragrance Consultation'}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
            {lang === 'ar' ? 'مستشار العطور' : 'Interactive Scent Finder'}
          </h1>
          <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
            {lang === 'ar'
              ? 'أجب عن ٤ أسئلة سريعة لنرشح لك العطور الأقرب لشخصيتك من تشكيلتنا المتاحة.'
              : 'Answer 4 focused questions to match your signature with our live collection.'}
          </p>
        </div>
        {showResults && (
          <button
            type="button"
            onClick={handleReset}
            className="h-10 px-4 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] bg-white dark:bg-[#0C111B] text-xs font-semibold inline-flex items-center gap-2 hover:border-[#2E5278] dark:hover:border-[#C8DCF0] shrink-0 self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0]" />
            <span>{lang === 'ar' ? 'إعادة الاختبار' : 'Retake Quiz'}</span>
          </button>
        )}
      </div>

      {!showResults ? (
        <div className="bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] rounded-xl p-5 sm:p-8 space-y-6">
          {/* Progress Track */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
              <span className="font-medium text-[#0B1220] dark:text-[#EFF4FA] tabular-nums">
                {lang === 'ar'
                  ? `الخطوة ${stepIdx + 1} من ${SCENT_QUIZ_STEPS.length}`
                  : `Step ${stepIdx + 1} of ${SCENT_QUIZ_STEPS.length}`}
              </span>
              <span className="tabular-nums font-mono">
                {Math.round(((stepIdx + 1) / SCENT_QUIZ_STEPS.length) * 100)}%
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[#E5EDF7] dark:bg-[#1D273B] overflow-hidden">
              <div
                className="h-full bg-[#2E5278] dark:bg-[#C8DCF0] transition-all duration-300"
                style={{ width: `${((stepIdx + 1) / SCENT_QUIZ_STEPS.length) * 100}%` }}
              />
            </div>
          </div>

          {/* Step Heading */}
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
              {lang === 'ar' ? currentStep.titleAr : currentStep.titleEn}
            </h2>
            <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
              {lang === 'ar' ? currentStep.subtitleAr : currentStep.subtitleEn}
            </p>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentStep.options.map((opt) => {
              const selected = answers[currentStep.key] === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectOption(opt.value)}
                  className={`p-4 sm:p-5 rounded-xl border text-start transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.985] ${
                    selected
                      ? 'border-[#2E5278] dark:border-[#C8DCF0] bg-[#E5EDF7] dark:bg-[#162033]'
                      : 'border-[#D8E2EE] dark:border-[#1D273B] bg-[#F3F6FA] dark:bg-[#131A28] hover:border-[#2E5278]/70 dark:hover:border-[#C8DCF0]/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-display text-base sm:text-lg font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                        {lang === 'ar' ? opt.labelAr : opt.labelEn}
                      </p>
                      <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8] leading-relaxed">
                        {lang === 'ar' ? opt.hintAr : opt.hintEn}
                      </p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                        selected
                          ? 'border-[#2E5278] dark:border-[#C8DCF0] bg-[#111A2B] dark:bg-[#C8DCF0] text-white dark:text-[#06080D]'
                          : 'border-[#C5D3E3] dark:border-[#29354D]'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Step Footer Controls */}
          <div className="pt-4 border-t border-[#E7EEF6] dark:border-[#1D273B] flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="h-10 px-4 rounded-lg border border-[#C5D3E3] dark:border-[#29354D] text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-35"
            >
              <BackArrow className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'السابق' : 'Back'}</span>
            </button>

            {stepIdx < SCENT_QUIZ_STEPS.length - 1 ? (
              <button
                type="button"
                disabled={!answers[currentStep.key]}
                onClick={() => setStepIdx((i) => i + 1)}
                className="h-10 px-5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <span>{lang === 'ar' ? 'التالي' : 'Next'}</span>
                <ForwardArrow className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!isComplete}
                onClick={() => setShowResults(true)}
                className="h-10 px-5 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'عرض الترشيحات' : 'View Recommendations'}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B]">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#0B1220] dark:text-[#EFF4FA]">
                {lang === 'ar' ? 'أفضل ٣ ترشيحات لك' : 'Your Top 3 Matches'}
              </h2>
              <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                {lang === 'ar'
                  ? 'تم ترتيب النتائج بناءً على توافق الكوردات ووقت الاستخدام والموسم.'
                  : 'Ranked by accord harmony, wear time, and seasonal performance.'}
              </p>
            </div>
            {results.length >= 2 && (
              <button
                type="button"
                onClick={handleCompareTopMatches}
                className="h-10 px-4 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold inline-flex items-center gap-2 hover:opacity-90"
              >
                <GitCompareArrows className="w-4 h-4" />
                <span>
                  {lang === 'ar' ? 'قارن بين أفضل النتائج' : 'Compare Top Matches'}
                </span>
              </button>
            )}
          </div>

          {results.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B]">
              <p className="text-sm text-[#4D5E75] dark:text-[#8FA0B8]">
                {lang === 'ar' ? 'لا توجد عطور نشطة حالياً.' : 'No active perfumes available.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {results.map((rec, idx) => {
                const { product, defaultVariant, matchPercent, reasonsAr, reasonsEn } = rec;
                const profile = resolveFragranceProfile(product);
                const topAccords = [...profile.accords]
                  .sort((a, b) => b.strength - a.strength)
                  .slice(0, 4);
                const netPrice = defaultVariant
                  ? Math.max(0, defaultVariant.pricePiasters - defaultVariant.discountPiasters)
                  : 0;
                const isComparing = compareIds.includes(product.id);
                const reasons = lang === 'ar' ? reasonsAr : reasonsEn;

                return (
                  <article
                    key={product.id}
                    className="flex flex-col rounded-xl overflow-hidden bg-white dark:bg-[#0C111B] border border-[#D8E2EE] dark:border-[#1D273B] shadow-sm"
                  >
                    <div className="relative aspect-[4/3] bg-[#E5EDF7] dark:bg-[#131A28] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${product.slug}`)}
                        className="w-full h-full block cursor-pointer"
                      >
                        <LuxuryImage
                          src={product.images[0]}
                          alt={lang === 'ar' ? product.nameAr : product.nameEn}
                          className="w-full h-full object-cover"
                        />
                      </button>
                      <div className="px-3 py-1.5 bg-[#06080D]/90 text-[#EFF4FA] text-xs font-semibold flex items-center justify-between border-t border-[#1D273B]">
                        <span>
                          {idx === 0
                            ? lang === 'ar'
                              ? 'الاختيار الأول'
                              : 'Top Match'
                            : lang === 'ar'
                              ? `المركز #${idx + 1}`
                              : `Match #${idx + 1}`}
                        </span>
                        <span className="text-[#C8DCF0] font-mono tabular-nums">
                          {matchPercent}%
                        </span>
                      </div>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <div>
                          <p className="text-[11px] text-[#2E5278] dark:text-[#C8DCF0] font-medium">
                            {product.brand} · {product.fragranceFamily}
                          </p>
                          <button
                            type="button"
                            onClick={() => navigate(`/product/${product.slug}`)}
                            className="text-start w-full"
                          >
                            <h3 className="font-display text-xl font-semibold text-[#0B1220] dark:text-[#EFF4FA] hover:text-[#2E5278] dark:hover:text-[#C8DCF0] transition-colors">
                              {lang === 'ar' ? product.nameAr : product.nameEn}
                            </h3>
                          </button>
                          <p className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                            {lang === 'ar'
                              ? `ثبات ${profile.longevityHours} ساعات · ${getSillageLabel(profile.sillage, 'ar')}`
                              : `${profile.longevityHours}h longevity · ${getSillageLabel(profile.sillage, 'en')}`}
                          </p>
                        </div>

                        {/* Top Accords hairline bars */}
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

                        {/* Why Matched */}
                        {reasons.length > 0 && (
                          <ul className="space-y-1 pt-2 border-t border-[#E7EEF6] dark:border-[#1D273B] text-xs text-[#334155] dark:text-[#CBD6E4]">
                            {reasons.map((r, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <Check className="w-3.5 h-3.5 text-[#2E5278] dark:text-[#C8DCF0] shrink-0 mt-0.5" />
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="pt-3 border-t border-[#E7EEF6] dark:border-[#1D273B] space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-base font-semibold tabular-nums text-[#0B1220] dark:text-[#EFF4FA]">
                            {formatEGP(netPrice, lang)}
                          </span>
                          {defaultVariant && (
                            <span className="text-xs text-[#4D5E75] dark:text-[#8FA0B8]">
                              {defaultVariant.label}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={!defaultVariant || defaultVariant.availableStock === 0}
                            onClick={() => {
                              if (!defaultVariant) return;
                              addToCart(product.id, defaultVariant.id, 1);
                              setAddedId(product.id);
                              window.setTimeout(() => setAddedId(null), 1200);
                            }}
                            className="flex-1 h-10 px-3 rounded-lg bg-[#111A2B] dark:bg-[#DCE8F5] text-[#F3F6FA] dark:text-[#06080D] text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
                          >
                            {addedId === product.id ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <ShoppingBag className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {addedId === product.id
                                ? lang === 'ar'
                                  ? 'تمت الإضافة'
                                  : 'Added'
                                : lang === 'ar'
                                  ? 'أضف للسلة'
                                  : 'Add to Bag'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCompare(product.id)}
                            aria-label={lang === 'ar' ? 'مقارنة' : 'Compare'}
                            className={`h-10 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                              isComparing
                                ? 'border-[#2E5278] dark:border-[#C8DCF0] bg-[#E5EDF7] dark:bg-[#162033] text-[#2E5278] dark:text-[#C8DCF0]'
                                : 'border-[#C5D3E3] dark:border-[#29354D]'
                            }`}
                          >
                            <GitCompareArrows className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
