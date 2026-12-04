import { resolveFragranceProfile } from './fragranceProfile';
import type { Language, Product, ProductVariant } from '../types/commerce';

export type QuizGenderChoice = 'men' | 'women' | 'unisex' | 'any';
export type QuizTimeChoice = 'day' | 'evening' | 'versatile';
export type QuizSeasonChoice = 'summer' | 'winter' | 'spring' | 'autumn';
export type QuizVibeChoice = 'oud_amber' | 'fresh_citrus' | 'spicy_woody' | 'floral_sweet';

export interface ScentQuizAnswers {
  gender: QuizGenderChoice;
  timeOfDay: QuizTimeChoice;
  season: QuizSeasonChoice;
  vibe: QuizVibeChoice;
}

export interface QuizQuestionOption<T extends string> {
  value: T;
  labelAr: string;
  labelEn: string;
  hintAr: string;
  hintEn: string;
}

export interface ScentQuizStep<T extends string> {
  key: keyof ScentQuizAnswers;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  options: QuizQuestionOption<T>[];
}

export const SCENT_QUIZ_STEPS: [
  ScentQuizStep<QuizGenderChoice>,
  ScentQuizStep<QuizTimeChoice>,
  ScentQuizStep<QuizSeasonChoice>,
  ScentQuizStep<QuizVibeChoice>,
] = [
  {
    key: 'gender',
    titleAr: 'لمن تبحث عن العطر؟',
    titleEn: 'Who is this fragrance for?',
    subtitleAr: 'اختر الفئة الأقرب لذوقك لنضبط الطابع العطري الأساسي.',
    subtitleEn: 'Select the category that best matches the wearer.',
    options: [
      {
        value: 'men',
        labelAr: 'رجالي',
        labelEn: "Men's",
        hintAr: 'حضور قوي وثبات ذكوري أنيق',
        hintEn: 'Structured woody, spicy, and bold signatures',
      },
      {
        value: 'women',
        labelAr: 'حريمي',
        labelEn: "Women's",
        hintAr: 'نفحات أنثوية راقية وجذابة',
        hintEn: 'Expressive floral, velvet, and radiant trails',
      },
      {
        value: 'unisex',
        labelAr: 'للجنسين',
        labelEn: 'Unisex',
        hintAr: 'توازن متقن يناسب الجميع',
        hintEn: 'Balanced compositions shared effortlessly',
      },
      {
        value: 'any',
        labelAr: 'الكل — حسب الرائحة فقط',
        labelEn: 'Open to all',
        hintAr: 'أولوية قصوى لتركيبة العطر دون تقييد',
        hintEn: 'Prioritize scent DNA regardless of label',
      },
    ],
  },
  {
    key: 'timeOfDay',
    titleAr: 'متى تفضل ارتداء هذا العطر؟',
    titleEn: 'When will you wear it most?',
    subtitleAr: 'تحدد هذه الخطوة قوة الفوحان والتوازن بين النهار والمساء.',
    subtitleEn: 'This calibrates projection and day-to-night intensity.',
    options: [
      {
        value: 'day',
        labelAr: 'نهاري والعمل',
        labelEn: 'Daytime & Work',
        hintAr: 'انتعاش نقي وحضور مريح طوال اليوم',
        hintEn: 'Crisp, clean, and uplifting presence',
      },
      {
        value: 'evening',
        labelAr: 'مسائي والمناسبات',
        labelEn: 'Evening & Occasions',
        hintAr: 'عمق دافئ وفوحان لافت في السهرات',
        hintEn: 'Deep, magnetic projection for nights out',
      },
      {
        value: 'versatile',
        labelAr: 'متعدد الأوقات',
        labelEn: 'All-Day Versatile',
        hintAr: 'ينتقل بسلاسة من الصباح حتى المساء',
        hintEn: 'Adapts naturally from morning to dinner',
      },
    ],
  },
  {
    key: 'season',
    titleAr: 'ما هو الفصل المفضل لديك؟',
    titleEn: 'Which season suits this bottle?',
    subtitleAr: 'درجة الحرارة تغير من أداء النوتات العطرية وثباتها على البشرة.',
    subtitleEn: 'Climate shapes how base resins and citruses bloom.',
    options: [
      {
        value: 'summer',
        labelAr: 'الصيف والأجواء الدافئة',
        labelEn: 'Summer & Warm Weather',
        hintAr: 'خفة وإشراق ينتعش مع الحرارة',
        hintEn: 'Airy, bright, and refreshing in heat',
      },
      {
        value: 'winter',
        labelAr: 'الشتاء والليالي الباردة',
        labelEn: 'Winter & Cold Nights',
        hintAr: 'دفء مركز يبرز في البرودة',
        hintEn: 'Rich, enveloping warmth in crisp air',
      },
      {
        value: 'spring',
        labelAr: 'الربيع المعتدل',
        labelEn: 'Spring',
        hintAr: 'زهور نضرة ولمسة عشبية ناعمة',
        hintEn: 'Blooming florals and soft radiance',
      },
      {
        value: 'autumn',
        labelAr: 'الخريف',
        labelEn: 'Autumn',
        hintAr: 'توازن العنبر والتوابل والأخشاب',
        hintEn: 'Amber, spices, and grounded woods',
      },
    ],
  },
  {
    key: 'vibe',
    titleAr: 'أي عائلة عطرية تجذبك أكثر؟',
    titleEn: 'Which scent signature draws you in?',
    subtitleAr: 'نطابق اختيارك مباشرة مع الكوردات الفعلية لكل عطر في المتجر.',
    subtitleEn: 'Matched directly against every bottle’s real accord profile.',
    options: [
      {
        value: 'oud_amber',
        labelAr: 'عود وعنبر فاخر',
        labelEn: 'Oud, Amber & Leather',
        hintAr: 'طابع شرقي ملكي عميق وفخم',
        hintEn: 'Resinous, regal, smoky, and velvety dark',
      },
      {
        value: 'fresh_citrus',
        labelAr: 'حمضيات وانتعاش نقي',
        labelEn: 'Fresh Citrus & Aromatic',
        hintAr: 'برغموت، نيرولي، ونفحات بحرية صافية',
        hintEn: 'Bergamot, neroli, herbs, and marine air',
      },
      {
        value: 'spicy_woody',
        labelAr: 'توابل وأخشاب دافئة',
        labelEn: 'Warm Spicy & Woody',
        hintAr: 'فلفل أسود، زعفران، وخشب أرز أو صندل',
        hintEn: 'Pepper, cardamom, cedarwood, and vetiver',
      },
      {
        value: 'floral_sweet',
        labelAr: 'زهور مخملية وفانيليا',
        labelEn: 'Floral, Sweet & Vanilla',
        hintAr: 'ورد دمشقي، أوركيد، وفانيليا ناعمة',
        hintEn: 'Damask rose, orchid, jasmine, and gourmand vanilla',
      },
    ],
  },
];

export interface ScoredQuizRecommendation {
  product: Product;
  defaultVariant?: ProductVariant;
  matchPercent: number;
  score: number;
  reasonsAr: string[];
  reasonsEn: string[];
}

const VIBE_KEYWORDS: Record<QuizVibeChoice, RegExp> = {
  oud_amber: /oud|amber|leather|smoky|عود|عنبر|جلد|دخان|بخور/,
  fresh_citrus: /citrus|fresh|aromatic|white floral|marine|حمض|منعش|أروماتيك|زهور بيضاء|نيرولي/,
  spicy_woody: /spicy|woody|earthy|توابل|خشبي|ترابي/,
  floral_sweet: /floral|rose|sweet|vanilla|fruity|powdery|musky|زهر|ورد|حلو|سويت|فانيليا|فاكهي|بودر|مسك/,
};

export function scoreProductsForQuiz(
  products: Product[],
  variants: ProductVariant[],
  answers: ScentQuizAnswers,
): ScoredQuizRecommendation[] {
  const activeProducts = products.filter((p) => p.active);

  const scored: ScoredQuizRecommendation[] = activeProducts.map((product) => {
    const profile = resolveFragranceProfile(product);
    const productVariants = variants
      .filter((v) => v.productId === product.id && v.active)
      .sort((a, b) => a.sizeMl - b.sizeMl);
    const defaultVariant =
      productVariants.find((v) => v.availableStock > 0) || productVariants[0];

    let points = 0;
    const reasonsAr: string[] = [];
    const reasonsEn: string[] = [];

    // 1. Gender compatibility (max 30)
    if (answers.gender === 'any') {
      points += 24;
    } else if (product.gender === answers.gender) {
      points += 30;
      const gAr =
        product.gender === 'men' ? 'رجالي' : product.gender === 'women' ? 'حريمي' : 'للجنسين';
      const gEn =
        product.gender === 'men' ? "Men's" : product.gender === 'women' ? "Women's" : 'Unisex';
      reasonsAr.push(`يطابق فئة ${gAr}`);
      reasonsEn.push(`Matches your ${gEn} preference`);
    } else if (product.gender === 'unisex') {
      points += 19;
      reasonsAr.push('تركيبة متوازنة تناسب الجنسين');
      reasonsEn.push('Balanced unisex adaptability');
    } else {
      points += 4;
    }

    // 2. Olfactory Vibe / Accords (max 34)
    const regex = VIBE_KEYWORDS[answers.vibe];
    let accordMatchWeight = 0;
    const matchedAccordNamesAr: string[] = [];
    const matchedAccordNamesEn: string[] = [];

    for (const acc of profile.accords) {
      const hay = `${acc.nameEn} ${acc.nameAr}`.toLowerCase();
      if (regex.test(hay)) {
        accordMatchWeight += acc.strength;
        if (matchedAccordNamesAr.length < 2) {
          matchedAccordNamesAr.push(acc.nameAr);
          matchedAccordNamesEn.push(acc.nameEn);
        }
      }
    }
    const familyHay = `${product.fragranceFamily} ${product.descriptionEn} ${product.descriptionAr}`.toLowerCase();
    const familyBonus = regex.test(familyHay) ? 10 : 0;
    const accordPoints = Math.min(34, Math.round((accordMatchWeight / 180) * 26) + familyBonus);
    points += accordPoints;

    if (matchedAccordNamesEn.length > 0) {
      reasonsAr.push(`غني بنفحات ${matchedAccordNamesAr.join(' و')}`);
      reasonsEn.push(`Highlighted by ${matchedAccordNamesEn.join(' & ')} accords`);
    }

    // 3. Time of day (max 18)
    const dayPct = profile.dayPercent;
    const nightPct = 100 - dayPct;
    let timeScore = 10;
    if (answers.timeOfDay === 'day') {
      timeScore = Math.round((dayPct / 100) * 18);
      if (dayPct >= 55) {
        reasonsAr.push(`مثالي للاستخدام النهاري (${dayPct}%)`);
        reasonsEn.push(`Built for daytime wear (${dayPct}%)`);
      }
    } else if (answers.timeOfDay === 'evening') {
      timeScore = Math.round((nightPct / 100) * 18);
      if (nightPct >= 55) {
        reasonsAr.push(`حضور مسائي لافت (${nightPct}%)`);
        reasonsEn.push(`Strong evening presence (${nightPct}%)`);
      }
    } else {
      const balance = 1 - Math.abs(dayPct - 50) / 50;
      timeScore = Math.round(10 + balance * 8);
      reasonsAr.push('متوازن للنهار والمساء');
      reasonsEn.push('Versatile day-to-night profile');
    }
    points += timeScore;

    // 4. Season match (max 18)
    const seasonPct = profile.seasons[answers.season];
    const seasonScore = Math.round((seasonPct / 100) * 18);
    points += seasonScore;
    if (seasonPct >= 70) {
      const sLabelAr: Record<QuizSeasonChoice, string> = {
        winter: 'الشتاء',
        spring: 'الربيع',
        summer: 'الصيف',
        autumn: 'الخريف',
      };
      const sLabelEn: Record<QuizSeasonChoice, string> = {
        winter: 'Winter',
        spring: 'Spring',
        summer: 'Summer',
        autumn: 'Autumn',
      };
      reasonsAr.push(`أداء ممتاز في ${sLabelAr[answers.season]} (${seasonPct}%)`);
      reasonsEn.push(`Performs strongly in ${sLabelEn[answers.season]} (${seasonPct}%)`);
    }

    // Stock readiness nudge
    if (defaultVariant && defaultVariant.availableStock > 0) {
      points += 2;
    }

    const matchPercent = Math.min(99, Math.max(52, Math.round(points)));

    return {
      product,
      defaultVariant,
      matchPercent,
      score: points,
      reasonsAr: reasonsAr.slice(0, 3),
      reasonsEn: reasonsEn.slice(0, 3),
    };
  });

  return scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.product.ratingAvg - a.product.ratingAvg;
  });
}

export function getQuizSeasonLabel(season: QuizSeasonChoice, lang: Language): string {
  const mapAr: Record<QuizSeasonChoice, string> = {
    winter: 'الشتاء',
    spring: 'الربيع',
    summer: 'الصيف',
    autumn: 'الخريف',
  };
  const mapEn: Record<QuizSeasonChoice, string> = {
    winter: 'Winter',
    spring: 'Spring',
    summer: 'Summer',
    autumn: 'Autumn',
  };
  return lang === 'ar' ? mapAr[season] : mapEn[season];
}
