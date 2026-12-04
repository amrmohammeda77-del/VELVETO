import type {
  FragranceAccord,
  FragranceProfileData,
  Language,
  Product,
  SillageLevel,
} from '../types/commerce';

export interface AccordPreset {
  key: string;
  nameAr: string;
  nameEn: string;
  color: string;
  textColor: string;
}

export const ACCORD_PRESETS: AccordPreset[] = [
  { key: 'warm_spicy', nameAr: 'توابل دافئة', nameEn: 'Warm Spicy', color: '#C23B0B', textColor: '#FFFFFF' },
  { key: 'earthy', nameAr: 'ترابي', nameEn: 'Earthy', color: '#4E4738', textColor: '#FFFFFF' },
  { key: 'woody', nameAr: 'خشبي', nameEn: 'Woody', color: '#784814', textColor: '#FFFFFF' },
  { key: 'sweet', nameAr: 'سويت / حلو', nameEn: 'Sweet', color: '#DC2F2F', textColor: '#FFFFFF' },
  { key: 'amber', nameAr: 'عنبر', nameEn: 'Amber', color: '#B44B0D', textColor: '#FFFFFF' },
  { key: 'oud', nameAr: 'عود', nameEn: 'Oud', color: '#4A2C1D', textColor: '#FFFFFF' },
  { key: 'floral', nameAr: 'زهري', nameEn: 'Floral', color: '#C54B78', textColor: '#FFFFFF' },
  { key: 'vanilla', nameAr: 'فانيليا', nameEn: 'Vanilla', color: '#A37A32', textColor: '#FFFFFF' },
  { key: 'musky', nameAr: 'مسكي', nameEn: 'Musky', color: '#7D6E64', textColor: '#FFFFFF' },
  { key: 'citrus', nameAr: 'حمضيات', nameEn: 'Citrus', color: '#B8840E', textColor: '#FFFFFF' },
  { key: 'fresh', nameAr: 'منعش', nameEn: 'Fresh', color: '#247E8C', textColor: '#FFFFFF' },
  { key: 'leather', nameAr: 'جلدي', nameEn: 'Leather', color: '#53352E', textColor: '#FFFFFF' },
  { key: 'smoky', nameAr: 'بخوري ومدخن', nameEn: 'Smoky', color: '#50535C', textColor: '#FFFFFF' },
  { key: 'fruity', nameAr: 'فاكهي', nameEn: 'Fruity', color: '#B5385F', textColor: '#FFFFFF' },
  { key: 'powdery', nameAr: 'بودري', nameEn: 'Powdery', color: '#8C6E7C', textColor: '#FFFFFF' },
  { key: 'aromatic', nameAr: 'عطري أروماتيك', nameEn: 'Aromatic', color: '#2E6F5E', textColor: '#FFFFFF' },
];

export const SILLAGE_OPTIONS: {
  value: SillageLevel;
  labelAr: string;
  labelEn: string;
}[] = [
  { value: 'soft', labelAr: 'ناعم (قريب من البشرة)', labelEn: 'Soft' },
  { value: 'moderate', labelAr: 'متوسط', labelEn: 'Moderate' },
  { value: 'strong', labelAr: 'قوي', labelEn: 'Strong' },
  { value: 'enormous', labelAr: 'فواح جداً', labelEn: 'Enormous' },
];

export function getSillageLabel(level: SillageLevel, lang: Language): string {
  const found = SILLAGE_OPTIONS.find((opt) => opt.value === level) || SILLAGE_OPTIONS[2];
  return lang === 'ar' ? found.labelAr : found.labelEn;
}

export function getAccordTextColor(hexColor: string): string {
  const clean = hexColor.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65 ? '#0B1220' : '#FFFFFF';
}

export interface FragrancePresetTemplate {
  id: string;
  labelAr: string;
  labelEn: string;
  profile: FragranceProfileData;
  topNotesAr: string[];
  topNotesEn: string[];
  middleNotesAr: string[];
  middleNotesEn: string[];
  baseNotesAr: string[];
  baseNotesEn: string[];
}

export const FRAGRANCE_PRESETS: FragrancePresetTemplate[] = [
  {
    id: 'dark-luxury',
    labelAr: 'توابل داكنة وفانيليا (مسائي)',
    labelEn: 'Dark Spicy & Gourmand',
    profile: {
      accords: [
        { nameAr: 'توابل دافئة', nameEn: 'Warm Spicy', strength: 96, color: '#C23B0B' },
        { nameAr: 'ترابي', nameEn: 'Earthy', strength: 84, color: '#4E4738' },
        { nameAr: 'خشبي', nameEn: 'Woody', strength: 82, color: '#784814' },
        { nameAr: 'سويت / حلو', nameEn: 'Sweet', strength: 76, color: '#DC2F2F' },
        { nameAr: 'عنبر', nameEn: 'Amber', strength: 68, color: '#B44B0D' },
      ],
      longevityHours: 8,
      sillage: 'strong',
      dayPercent: 30,
      seasons: { winter: 88, spring: 36, summer: 22, autumn: 82 },
    },
    topNotesAr: ['كمأة', 'برغموت', 'ياسمين'],
    topNotesEn: ['Truffle', 'Bergamot', 'Jasmine'],
    middleNotesAr: ['أوركيد', 'توابل دافئة'],
    middleNotesEn: ['Orchid', 'Spicy Notes'],
    baseNotesAr: ['شوكولاتة داكنة', 'باتشولي', 'فانيليا'],
    baseNotesEn: ['Dark Chocolate', 'Patchouli', 'Vanilla'],
  },
  {
    id: 'oriental-oud',
    labelAr: 'عود وعنبر شرقي فاخر',
    labelEn: 'Oriental Oud & Amber',
    profile: {
      accords: [
        { nameAr: 'عود', nameEn: 'Oud', strength: 98, color: '#4A2C1D' },
        { nameAr: 'عنبر', nameEn: 'Amber', strength: 88, color: '#B44B0D' },
        { nameAr: 'خشبي', nameEn: 'Woody', strength: 80, color: '#784814' },
        { nameAr: 'توابل دافئة', nameEn: 'Warm Spicy', strength: 72, color: '#C23B0B' },
        { nameAr: 'بخوري ومدخن', nameEn: 'Smoky', strength: 62, color: '#50535C' },
      ],
      longevityHours: 10,
      sillage: 'enormous',
      dayPercent: 22,
      seasons: { winter: 94, spring: 32, summer: 18, autumn: 86 },
    },
    topNotesAr: ['زعفران', 'هيل'],
    topNotesEn: ['Saffron', 'Cardamom'],
    middleNotesAr: ['عود كمبودي', 'ورد طائفي'],
    middleNotesEn: ['Cambodian Oud', 'Taif Rose'],
    baseNotesAr: ['عنبر', 'بخور', 'خشب الصندل'],
    baseNotesEn: ['Amber', 'Incense', 'Sandalwood'],
  },
  {
    id: 'fresh-day',
    labelAr: 'منعش صيفي وحمضيات',
    labelEn: 'Fresh Citrus & Aquatic',
    profile: {
      accords: [
        { nameAr: 'حمضيات', nameEn: 'Citrus', strength: 95, color: '#B8840E' },
        { nameAr: 'منعش', nameEn: 'Fresh', strength: 86, color: '#247E8C' },
        { nameAr: 'عطري أروماتيك', nameEn: 'Aromatic', strength: 76, color: '#2E6F5E' },
        { nameAr: 'خشبي', nameEn: 'Woody', strength: 64, color: '#784814' },
        { nameAr: 'مسكي', nameEn: 'Musky', strength: 58, color: '#7D6E64' },
      ],
      longevityHours: 6,
      sillage: 'moderate',
      dayPercent: 82,
      seasons: { winter: 25, spring: 84, summer: 95, autumn: 52 },
    },
    topNotesAr: ['برغموت', 'ليمون إيطالي', 'نعناع'],
    topNotesEn: ['Bergamot', 'Italian Lemon', 'Mint'],
    middleNotesAr: ['نيرولي', 'لافندر'],
    middleNotesEn: ['Neroli', 'Lavender'],
    baseNotesAr: ['مسك أبيض', 'خشب الأرز'],
    baseNotesEn: ['White Musk', 'Cedarwood'],
  },
  {
    id: 'floral-soft',
    labelAr: 'زهري ناعم وأنيق',
    labelEn: 'Soft Floral & Vanilla',
    profile: {
      accords: [
        { nameAr: 'زهري', nameEn: 'Floral', strength: 94, color: '#C54B78' },
        { nameAr: 'سويت / حلو', nameEn: 'Sweet', strength: 82, color: '#DC2F2F' },
        { nameAr: 'فانيليا', nameEn: 'Vanilla', strength: 76, color: '#A37A32' },
        { nameAr: 'مسكي', nameEn: 'Musky', strength: 66, color: '#7D6E64' },
        { nameAr: 'بودري', nameEn: 'Powdery', strength: 56, color: '#8C6E7C' },
      ],
      longevityHours: 7,
      sillage: 'moderate',
      dayPercent: 60,
      seasons: { winter: 45, spring: 92, summer: 68, autumn: 74 },
    },
    topNotesAr: ['كمثرى', 'فلفل وردي'],
    topNotesEn: ['Pear', 'Pink Pepper'],
    middleNotesAr: ['ورد دمشقي', 'ياسمين', 'أوركيد'],
    middleNotesEn: ['Damask Rose', 'Jasmine', 'Orchid'],
    baseNotesAr: ['فانيليا', 'مسك أبيض'],
    baseNotesEn: ['Vanilla', 'White Musk'],
  },
];

function inferDefaultPresetForProduct(product: Product): FragrancePresetTemplate {
  const haystack = `${product.fragranceFamily} ${product.nameEn} ${product.nameAr} ${product.descriptionEn}`.toLowerCase();
  if (/oud|عود|amber|عنبر|leather|جلد|oriental|شرق/.test(haystack)) {
    return FRAGRANCE_PRESETS[1];
  }
  if (/fresh|citrus|neroli|aqua|summer|صيف|منعش|حمضيات|نيرولي/.test(haystack)) {
    return FRAGRANCE_PRESETS[2];
  }
  if (/rose|floral|orchid|jasmine|ورد|زهر|ياسمين/.test(haystack) || product.gender === 'women') {
    return /black|dark|spice|توابل/.test(haystack) ? FRAGRANCE_PRESETS[0] : FRAGRANCE_PRESETS[3];
  }
  return FRAGRANCE_PRESETS[0];
}

export function resolveFragranceProfile(product: Product): FragranceProfileData {
  const fallback = inferDefaultPresetForProduct(product).profile;
  const raw = product.fragranceProfile;
  if (!raw) {
    return fallback;
  }

  const accords: FragranceAccord[] =
    Array.isArray(raw.accords) && raw.accords.length > 0
      ? raw.accords
          .map((a) => ({
            nameAr: String(a.nameAr || a.nameEn || '').trim(),
            nameEn: String(a.nameEn || a.nameAr || '').trim(),
            strength: Math.min(100, Math.max(12, Math.round(Number(a.strength) || 60))),
            color: a.color || '#C23B0B',
          }))
          .filter((a) => a.nameAr || a.nameEn)
      : fallback.accords;

  const longevityHours =
    Number.isFinite(raw.longevityHours) && raw.longevityHours > 0
      ? Math.min(24, Math.max(1, Math.round(raw.longevityHours)))
      : fallback.longevityHours;

  const sillage: SillageLevel =
    raw.sillage === 'soft' ||
    raw.sillage === 'moderate' ||
    raw.sillage === 'strong' ||
    raw.sillage === 'enormous'
      ? raw.sillage
      : fallback.sillage;

  const dayPercent =
    Number.isFinite(raw.dayPercent)
      ? Math.min(100, Math.max(0, Math.round(raw.dayPercent)))
      : fallback.dayPercent;

  const seasons = {
    winter: clampPct(raw.seasons?.winter, fallback.seasons.winter),
    spring: clampPct(raw.seasons?.spring, fallback.seasons.spring),
    summer: clampPct(raw.seasons?.summer, fallback.seasons.summer),
    autumn: clampPct(raw.seasons?.autumn, fallback.seasons.autumn),
  };

  return {
    accords,
    longevityHours,
    sillage,
    dayPercent,
    seasons,
  };
}

function clampPct(val: unknown, fallback: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(100, Math.max(0, Math.round(num)));
}

export type NoteVisualKind =
  | 'chocolate'
  | 'truffle'
  | 'leaf'
  | 'flower'
  | 'spice'
  | 'vanilla'
  | 'wood'
  | 'citrus'
  | 'amber'
  | 'musk'
  | 'coffee'
  | 'leather'
  | 'fruit'
  | 'drop';

export interface ResolvedNoteTile {
  label: string;
  tier: 'top' | 'middle' | 'base';
  kind: NoteVisualKind;
  bgTint: string;
  accentColor: string;
  imageUrl: string;
}

const NOTE_KIND_IMAGES: Record<NoteVisualKind, string> = {
  citrus: '/src/assets/images/note_citrus_bergamot_1795493362058.jpg',
  flower: '/src/assets/images/note_flower_rose_1795493362508.jpg',
  wood: '/src/assets/images/note_wood_oud_1795493363663.jpg',
  spice: '/src/assets/images/note_spice_saffron_1795493364270.jpg',
  amber: '/src/assets/images/note_amber_resin_1795493364266.jpg',
  vanilla: '/src/assets/images/note_vanilla_tonka_1795493364343.jpg',
  truffle: '/src/assets/images/note_truffle_earthy_1795493364761.jpg',
  chocolate: '/src/assets/images/note_chocolate_gourmand_1795493364755.jpg',
  leaf: '/src/assets/images/note_leaf_patchouli_1795493365247.jpg',
  musk: '/src/assets/images/note_musk_powder_1795493364557.jpg',
  leather: '/src/assets/images/note_leather_suede_1795493365573.jpg',
  coffee: '/src/assets/images/note_coffee_beans_1795493365444.jpg',
  fruit: '/src/assets/images/note_fruit_lychee_1795493433350.jpg',
  drop: '/src/assets/images/note_marine_drops_1795493433421.jpg',
};

const INGREDIENT_IMAGE_RULES: Array<{
  pattern: RegExp;
  kind: NoteVisualKind;
  bgTint: string;
  accentColor: string;
  imageUrl: string;
}> = [
  // Citrus
  {
    pattern: /grapefruit|جريب فروت/,
    kind: 'citrus',
    bgTint: '#FCECE8',
    accentColor: '#C44536',
    imageUrl: '/src/assets/images/note_grapefruit_slice_1795493818779.jpg',
  },
  {
    pattern: /mandarin|tangerine|orange|يوسفي|مندرين|برتقال/,
    kind: 'citrus',
    bgTint: '#FDF0DF',
    accentColor: '#D46A14',
    imageUrl: '/src/assets/images/note_mandarin_orange_1795493904941.jpg',
  },
  {
    pattern: /lemon|lime|ليمون/,
    kind: 'citrus',
    bgTint: '#FCF7DA',
    accentColor: '#C49A10',
    imageUrl: '/src/assets/images/note_amalfi_lemon_1795493905728.jpg',
  },
  {
    pattern: /bergamot|citrus|برغموت|حمضيات/,
    kind: 'citrus',
    bgTint: '#F4F7DF',
    accentColor: '#7D8C18',
    imageUrl: '/src/assets/images/note_citrus_bergamot_1795493362058.jpg',
  },

  // Florals
  {
    pattern: /orchid|أوركيد|اوركيد/,
    kind: 'flower',
    bgTint: '#F6E8EE',
    accentColor: '#7A2040',
    imageUrl: '/src/assets/images/note_black_orchid_1795493904096.jpg',
  },
  {
    pattern: /lotus|لوتس/,
    kind: 'flower',
    bgTint: '#FAF0EF',
    accentColor: '#C2747C',
    imageUrl: '/src/assets/images/note_lotus_blossom_1795493904171.jpg',
  },
  {
    pattern: /peony|فاوانيا/,
    kind: 'flower',
    bgTint: '#FBECEE',
    accentColor: '#C96876',
    imageUrl: '/src/assets/images/note_pink_peony_1795493904771.jpg',
  },
  {
    pattern: /lavender|لافندر|خزامى/,
    kind: 'flower',
    bgTint: '#EFEBF7',
    accentColor: '#6E4BA3',
    imageUrl: '/src/assets/images/note_wild_lavender_1795493818779.jpg',
  },
  {
    pattern: /neroli|orange blossom|زهر البرتقال|نيرولي/,
    kind: 'flower',
    bgTint: '#F6F7EE',
    accentColor: '#6C8430',
    imageUrl: '/src/assets/images/note_neroli_blossom_1795493905500.jpg',
  },
  {
    pattern: /jasmine|ياسمين/,
    kind: 'flower',
    bgTint: '#F4F6EE',
    accentColor: '#5B7A3B',
    imageUrl: '/src/assets/images/note_jasmine_flower_1795493988712.jpg',
  },
  {
    pattern: /rose(?!mary)|floral|violet|ورد|زهر|زهرة|بنفسج/,
    kind: 'flower',
    bgTint: '#F9E8F0',
    accentColor: '#C4457B',
    imageUrl: '/src/assets/images/note_flower_rose_1795493362508.jpg',
  },

  // Herbs & Greens
  {
    pattern: /rosemary|إكليل الجبل|اكليل الجبل/,
    kind: 'leaf',
    bgTint: '#E9F2EA',
    accentColor: '#3E6B47',
    imageUrl: '/src/assets/images/note_rosemary_herb_1795493988420.jpg',
  },
  {
    pattern: /mint|spearmint|peppermint|نعناع/,
    kind: 'leaf',
    bgTint: '#E6F4E8',
    accentColor: '#2E7D42',
    imageUrl: '/src/assets/images/note_mint_leaves_1795493989347.jpg',
  },
  {
    pattern: /patchouli|tea|green|leaf|herb|sage|basil|باتشولي|شاي|ورق|ريحان|أخضر|مريمية/,
    kind: 'leaf',
    bgTint: '#E9F3E6',
    accentColor: '#3E7A38',
    imageUrl: '/src/assets/images/note_leaf_patchouli_1795493365247.jpg',
  },

  // Spices & Aromatics
  {
    pattern: /pink pepper|فلفل وردي/,
    kind: 'spice',
    bgTint: '#FBEAE8',
    accentColor: '#B83F4B',
    imageUrl: '/src/assets/images/note_pink_pepper_1795493819902.jpg',
  },
  {
    pattern: /black pepper|peppercorn|pepper|فلفل أسود|فلفل اسود|فلفل/,
    kind: 'spice',
    bgTint: '#EDEAE5',
    accentColor: '#3B3632',
    imageUrl: '/src/assets/images/note_black_pepper_1795493818299.jpg',
  },
  {
    pattern: /saffron|زعفران/,
    kind: 'spice',
    bgTint: '#FAEBDF',
    accentColor: '#B83316',
    imageUrl: '/src/assets/images/note_spice_saffron_1795493364270.jpg',
  },
  {
    pattern: /cardamom|هيل|حبهان/,
    kind: 'spice',
    bgTint: '#EFF3E5',
    accentColor: '#567830',
    imageUrl: '/src/assets/images/note_green_cardamom_1795493819532.jpg',
  },
  {
    pattern: /cinnamon|قرفة/,
    kind: 'spice',
    bgTint: '#F5E7DC',
    accentColor: '#8C431A',
    imageUrl: '/src/assets/images/note_cinnamon_quills_1795493818533.jpg',
  },
  {
    pattern: /nutmeg|جوزة الطيب/,
    kind: 'spice',
    bgTint: '#EFE6DE',
    accentColor: '#734B2D',
    imageUrl: '/src/assets/images/note_nutmeg_spice_1795493818774.jpg',
  },
  {
    pattern: /licorice|anise|عرق سوس|عرقسوس|يانسون/,
    kind: 'spice',
    bgTint: '#EFE8DF',
    accentColor: '#634329',
    imageUrl: '/src/assets/images/note_licorice_root_1795493819900.jpg',
  },
  {
    pattern: /spic|clove|ginger|coriander|juniper|توابل|بهار|قرنفل|زنجبيل/,
    kind: 'spice',
    bgTint: '#F7EAE1',
    accentColor: '#A14616',
    imageUrl: '/src/assets/images/note_warm_spices_1795493989633.jpg',
  },

  // Woods
  {
    pattern: /oud|agarwood|عود/,
    kind: 'wood',
    bgTint: '#EDE4DC',
    accentColor: '#4E2E1C',
    imageUrl: '/src/assets/images/note_wood_oud_1795493363663.jpg',
  },
  {
    pattern: /sandal|صندل/,
    kind: 'wood',
    bgTint: '#F5ECE1',
    accentColor: '#8B5D2E',
    imageUrl: '/src/assets/images/note_sandalwood_wood_1795493820128.jpg',
  },
  {
    pattern: /cedar|خشب الأرز|خشب الارز|أرز|ارز/,
    kind: 'wood',
    bgTint: '#F2E9DD',
    accentColor: '#7D4E24',
    imageUrl: '/src/assets/images/note_cedarwood_bark_1795493819969.jpg',
  },
  {
    pattern: /cashmere|كشمير/,
    kind: 'wood',
    bgTint: '#EFECE8',
    accentColor: '#7A7065',
    imageUrl: '/src/assets/images/note_cashmere_wood_1795493988415.jpg',
  },
  {
    pattern: /vetiver|فيتيفر|نجيل الهند/,
    kind: 'wood',
    bgTint: '#EFE8DC',
    accentColor: '#6E532B',
    imageUrl: '/src/assets/images/note_vetiver_roots_1795493903076.jpg',
  },
  {
    pattern: /wood|خشب/,
    kind: 'wood',
    bgTint: '#F1E8DD',
    accentColor: '#73441A',
    imageUrl: '/src/assets/images/note_wood_oud_1795493363663.jpg',
  },

  // Resins & Ambers
  {
    pattern: /frankincense|incense|لبان|بخور/,
    kind: 'amber',
    bgTint: '#F4EFE7',
    accentColor: '#8A7856',
    imageUrl: '/src/assets/images/note_frankincense_resin_1795493904170.jpg',
  },
  {
    pattern: /benzoin|myrrh|بنزوين|مر/,
    kind: 'amber',
    bgTint: '#EFE5DF',
    accentColor: '#6B341E',
    imageUrl: '/src/assets/images/note_benzoin_resin_1795493989635.jpg',
  },
  {
    pattern: /ambergris|ambroxan|أمبروكسان|امبروكسان|عنبر رمادي/,
    kind: 'amber',
    bgTint: '#EDF0F2',
    accentColor: '#5D6C75',
    imageUrl: '/src/assets/images/note_ambroxan_ambergris_1795493989114.jpg',
  },
  {
    pattern: /amber|resin|عنبر/,
    kind: 'amber',
    bgTint: '#F9EBDD',
    accentColor: '#B85614',
    imageUrl: '/src/assets/images/note_amber_resin_1795493364266.jpg',
  },

  // Sweet / Gourmand / Truffle
  {
    pattern: /tonka|تونكا/,
    kind: 'vanilla',
    bgTint: '#EDE8E3',
    accentColor: '#4A3A30',
    imageUrl: '/src/assets/images/note_tonka_beans_1795493989481.jpg',
  },
  {
    pattern: /vanilla|فانيليا|فانيلا/,
    kind: 'vanilla',
    bgTint: '#FBF5E2',
    accentColor: '#B8892E',
    imageUrl: '/src/assets/images/note_vanilla_tonka_1795493364343.jpg',
  },
  {
    pattern: /truffle|كمأة|ترافل|earthy|تراب/,
    kind: 'truffle',
    bgTint: '#EDEAE4',
    accentColor: '#4A4238',
    imageUrl: '/src/assets/images/note_truffle_earthy_1795493364761.jpg',
  },
  {
    pattern: /chocolate|cacao|caramel|sugar|honey|praline|شوكولاته|شوكولاتة|كاكاو|كراميل|عسل|برالين/,
    kind: 'chocolate',
    bgTint: '#F4EAE3',
    accentColor: '#5D3320',
    imageUrl: '/src/assets/images/note_chocolate_gourmand_1795493364755.jpg',
  },

  // Fruits
  {
    pattern: /currant|berry|cherry|plum|كشمش|توت|كرز|برقوق/,
    kind: 'fruit',
    bgTint: '#EFEAF4',
    accentColor: '#56376E',
    imageUrl: '/src/assets/images/note_black_currant_1795493903596.jpg',
  },
  {
    pattern: /pear|apple|كمثرى|تفاح/,
    kind: 'fruit',
    bgTint: '#F4F6E9',
    accentColor: '#6B8236',
    imageUrl: '/src/assets/images/note_white_pear_1795493903889.jpg',
  },
  {
    pattern: /lychee|peach|coconut|fruit|ليتشي|خوخ|فاكهة/,
    kind: 'fruit',
    bgTint: '#FBEAEF',
    accentColor: '#B53B5E',
    imageUrl: '/src/assets/images/note_fruit_lychee_1795493433350.jpg',
  },

  // Leather, Coffee, Marine & Musk
  {
    pattern: /coffee|espresso|قهوة|اسبريسو/,
    kind: 'coffee',
    bgTint: '#EFE7E2',
    accentColor: '#523426',
    imageUrl: '/src/assets/images/note_coffee_beans_1795493365444.jpg',
  },
  {
    pattern: /leather|suede|tobacco|جلد|سويد|تبغ/,
    kind: 'leather',
    bgTint: '#EFE6E2',
    accentColor: '#5E382D',
    imageUrl: '/src/assets/images/note_leather_suede_1795493365573.jpg',
  },
  {
    pattern: /marine|aqua|ocean|water|sea|salt|بحري|مائي|ماء|بحر/,
    kind: 'drop',
    bgTint: '#EAF4F6',
    accentColor: '#2A7886',
    imageUrl: '/src/assets/images/note_marine_drops_1795493433421.jpg',
  },
  {
    pattern: /musk|powdery|powder|iris|orris|clean|مسك|بودر|سوسن/,
    kind: 'musk',
    bgTint: '#F1EFF2',
    accentColor: '#6D6570',
    imageUrl: '/src/assets/images/note_musk_powder_1795493364557.jpg',
  },
];

export function matchNoteVisual(noteLabel: string): {
  kind: NoteVisualKind;
  bgTint: string;
  accentColor: string;
  imageUrl: string;
} {
  const s = noteLabel.toLowerCase();
  for (const rule of INGREDIENT_IMAGE_RULES) {
    if (rule.pattern.test(s)) {
      return {
        kind: rule.kind,
        bgTint: rule.bgTint,
        accentColor: rule.accentColor,
        imageUrl: rule.imageUrl,
      };
    }
  }
  return {
    kind: 'drop',
    bgTint: '#EDF3FA',
    accentColor: '#2E5278',
    imageUrl: NOTE_KIND_IMAGES.drop,
  };
}

export function resolveNoteTiles(product: Product, lang: Language): ResolvedNoteTile[] {
  const top = (lang === 'ar' ? product.topNotesAr : product.topNotesEn).filter(Boolean);
  const middle = (lang === 'ar' ? product.middleNotesAr : product.middleNotesEn).filter(Boolean);
  const base = (lang === 'ar' ? product.baseNotesAr : product.baseNotesEn).filter(Boolean);

  const tiles: ResolvedNoteTile[] = [];
  const seenLabels = new Set<string>();
  const usedImages = new Set<string>();

  const pickDistinctImage = (
    primary: ReturnType<typeof matchNoteVisual>,
  ): ReturnType<typeof matchNoteVisual> => {
    if (!usedImages.has(primary.imageUrl)) {
      usedImages.add(primary.imageUrl);
      return primary;
    }
    const sameKindFallback = INGREDIENT_IMAGE_RULES.find(
      (r) => r.kind === primary.kind && !usedImages.has(r.imageUrl),
    );
    if (sameKindFallback) {
      usedImages.add(sameKindFallback.imageUrl);
      return {
        kind: sameKindFallback.kind,
        bgTint: sameKindFallback.bgTint,
        accentColor: sameKindFallback.accentColor,
        imageUrl: sameKindFallback.imageUrl,
      };
    }
    usedImages.add(primary.imageUrl);
    return primary;
  };

  const pushNotes = (items: string[], tier: 'top' | 'middle' | 'base') => {
    for (const label of items) {
      const clean = label.trim();
      const key = clean.toLowerCase();
      if (!clean || seenLabels.has(key)) continue;
      seenLabels.add(key);
      const vis = pickDistinctImage(matchNoteVisual(clean));
      tiles.push({ label: clean, tier, ...vis });
    }
  };

  pushNotes(top, 'top');
  pushNotes(middle, 'middle');
  pushNotes(base, 'base');

  // If product has fewer than 3 explicit notes, supplement cleanly from matched preset
  if (tiles.length === 0) {
    const preset = inferDefaultPresetForProduct(product);
    pushNotes(lang === 'ar' ? preset.topNotesAr : preset.topNotesEn, 'top');
    pushNotes(lang === 'ar' ? preset.middleNotesAr : preset.middleNotesEn, 'middle');
    pushNotes(lang === 'ar' ? preset.baseNotesAr : preset.baseNotesEn, 'base');
  }

  return tiles.slice(0, 9);
}

export function getResolvedPyramidNotes(product: Product, lang: Language) {
  const preset = inferDefaultPresetForProduct(product);
  const top = (lang === 'ar' ? product.topNotesAr : product.topNotesEn).filter(Boolean);
  const middle = (lang === 'ar' ? product.middleNotesAr : product.middleNotesEn).filter(Boolean);
  const base = (lang === 'ar' ? product.baseNotesAr : product.baseNotesEn).filter(Boolean);

  const hasAny = top.length > 0 || middle.length > 0 || base.length > 0;
  return {
    top: hasAny ? top : lang === 'ar' ? preset.topNotesAr : preset.topNotesEn,
    middle: hasAny ? middle : lang === 'ar' ? preset.middleNotesAr : preset.middleNotesEn,
    base: hasAny ? base : lang === 'ar' ? preset.baseNotesAr : preset.baseNotesEn,
  };
}
