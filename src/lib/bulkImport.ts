import type { FragranceProfileData } from '../types/commerce';

export interface BulkImportProductInput {
  nameAr: string;
  nameEn: string;
  descriptionAr?: string;
  descriptionEn?: string;
  brand?: string;
  category?: string;
  gender?: 'men' | 'women' | 'unisex';
  tag?: string;
  imageUrl?: string;
  images?: string[];
  sku?: string;
  sizeLabel?: string;
  sizeMl?: number;
  priceEgp: number;
  discountEgp?: number;
  stock: number;
  featured?: boolean;
  newArrival?: boolean;
  bestSeller?: boolean;
  active?: boolean;
  topNotesAr?: string[];
  topNotesEn?: string[];
  middleNotesAr?: string[];
  middleNotesEn?: string[];
  baseNotesAr?: string[];
  baseNotesEn?: string[];
  fragranceProfile?: FragranceProfileData;
}

export interface ParsedBulkImportResult {
  format: 'csv' | 'json';
  rows: BulkImportProductInput[];
  parseErrors: string[];
}

function normalizeHeaderKey(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

function toBoolean(val: unknown, fallback: boolean): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') {
    const clean = val.trim().toLowerCase();
    if (!clean) return fallback;
    if (['true', '1', 'yes', 'y', 'نعم'].includes(clean)) return true;
    if (['false', '0', 'no', 'n', 'لا'].includes(clean)) return false;
  }
  return fallback;
}

function toNumber(val: unknown, fallback: number): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const cleaned = val.trim().replace(/,/g, '');
    if (!cleaned) return fallback;
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function normalizeGender(val: unknown): 'men' | 'women' | 'unisex' {
  const s = String(val || '').trim().toLowerCase();
  if (s === 'men' || s === 'male' || s === 'رجالي') return 'men';
  if (s === 'women' || s === 'female' || s === 'نسائي' || s === 'حريمي') return 'women';
  return 'unisex';
}

function splitImageList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => String(v || '').trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(/[|;,]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * RFC-4180 compliant CSV parser handling quoted cells, escaped quotes (""),
 * embedded commas/newlines inside quotes, and UTF-8 BOM.
 */
export function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim().length > 0));
}

function mapRawRecord(rawObj: Record<string, unknown>, rowIndex: number): {
  item?: BulkImportProductInput;
  error?: string;
} {
  const normalized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawObj)) {
    normalized[normalizeHeaderKey(k)] = v;
  }

  const pick = (...keys: string[]): unknown => {
    for (const k of keys) {
      const val = normalized[normalizeHeaderKey(k)];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        return val;
      }
    }
    return undefined;
  };

  const nameAr = String(
    pick('nameAr', 'name_ar', 'titleAr', 'arabicName', 'الاسم', 'الاسمبالعربية') || '',
  ).trim();
  const nameEn = String(
    pick('nameEn', 'name_en', 'titleEn', 'englishName', 'name', 'title', 'productName') || '',
  ).trim();

  if (!nameAr && !nameEn) {
    return { error: `Row ${rowIndex}: Missing product name (nameAr or nameEn).` };
  }

  const pricePiastersRaw = pick('pricePiasters', 'price_piasters');
  const priceEgpRaw = pick('priceEgp', 'price_egp', 'price', 'السعر');
  const priceEgp =
    priceEgpRaw !== undefined
      ? toNumber(priceEgpRaw, -1)
      : pricePiastersRaw !== undefined
        ? toNumber(pricePiastersRaw, -1) / 100
        : -1;

  if (!Number.isFinite(priceEgp) || priceEgp < 0) {
    return { error: `Row ${rowIndex} (${nameEn || nameAr}): Invalid or missing priceEgp.` };
  }

  const discountPiastersRaw = pick('discountPiasters', 'discount_piasters');
  const discountEgpRaw = pick('discountEgp', 'discount_egp', 'discount', 'الخصم');
  const discountEgp =
    discountEgpRaw !== undefined
      ? Math.max(0, toNumber(discountEgpRaw, 0))
      : discountPiastersRaw !== undefined
        ? Math.max(0, toNumber(discountPiastersRaw, 0) / 100)
        : 0;

  const stockRaw = pick('stock', 'availableStock', 'qty', 'quantity', 'المخزون');
  const stock = Math.max(0, Math.floor(toNumber(stockRaw, 0)));

  const images = splitImageList(
    pick('images', 'imageUrls', 'imageUrl', 'image_url', 'image', 'photo', 'الصورة'),
  );

  const sizeMlRaw = pick('sizeMl', 'size_ml', 'unitSize');
  const sizeMl = Math.max(1, Math.floor(toNumber(sizeMlRaw, 1)));
  const sizeLabelRaw = pick('sizeLabel', 'size_label', 'variant', 'size', 'الحجم');
  const sizeLabel = sizeLabelRaw ? String(sizeLabelRaw).trim() : undefined;

  const splitNotesList = (val: unknown): string[] | undefined => {
    if (Array.isArray(val)) {
      const cleaned = val.map((v) => String(v || '').trim()).filter(Boolean);
      return cleaned.length > 0 ? cleaned : undefined;
    }
    if (typeof val === 'string' && val.trim()) {
      const cleaned = val
        .split(/[|;،,]/)
        .map((s) => s.trim())
        .filter(Boolean);
      return cleaned.length > 0 ? cleaned : undefined;
    }
    return undefined;
  };

  const rawProfile = rawObj.fragranceProfile as FragranceProfileData | undefined;

  return {
    item: {
      nameAr: nameAr || nameEn,
      nameEn: nameEn || nameAr,
      descriptionAr: String(pick('descriptionAr', 'description_ar', 'descAr', 'الوصف') || '').trim(),
      descriptionEn: String(pick('descriptionEn', 'description_en', 'descEn', 'description') || '').trim(),
      brand: String(pick('brand', 'العلامة') || '').trim(),
      category: String(pick('categoryId', 'category', 'categoryName', 'القسم') || '').trim(),
      gender: normalizeGender(pick('gender', 'type', 'النوع')),
      tag: String(pick('tag', 'collection', 'fragranceFamily', 'family', 'الفئة') || '').trim(),
      imageUrl: images[0] || '',
      images,
      sku: String(pick('sku', 'code', 'الكود') || '').trim().toUpperCase(),
      sizeLabel,
      sizeMl,
      priceEgp,
      discountEgp,
      stock,
      featured: toBoolean(pick('featured', 'مميز'), false),
      newArrival: toBoolean(pick('newArrival', 'new_arrival', 'new', 'جديد'), true),
      bestSeller: toBoolean(pick('bestSeller', 'best_seller'), false),
      active: toBoolean(pick('active', 'مفعل'), true),
      topNotesAr: splitNotesList(pick('topNotesAr', 'topNotes')),
      topNotesEn: splitNotesList(pick('topNotesEn', 'topNotes')),
      middleNotesAr: splitNotesList(pick('middleNotesAr', 'middleNotes')),
      middleNotesEn: splitNotesList(pick('middleNotesEn', 'middleNotes')),
      baseNotesAr: splitNotesList(pick('baseNotesAr', 'baseNotes')),
      baseNotesEn: splitNotesList(pick('baseNotesEn', 'baseNotes')),
      fragranceProfile:
        rawProfile && typeof rawProfile === 'object' ? rawProfile : undefined,
    },
  };
}

export function parseBulkProductsText(rawText: string): ParsedBulkImportResult {
  const trimmed = rawText.replace(/^\uFEFF/, '').trim();
  if (!trimmed) {
    return { format: 'csv', rows: [], parseErrors: ['Input is empty.'] };
  }

  // Detect JSON array or object wrapper
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const arr = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object'
          ? Array.isArray((parsed as { products?: unknown[] }).products)
            ? (parsed as { products: unknown[] }).products
            : Array.isArray((parsed as { items?: unknown[] }).items)
              ? (parsed as { items: unknown[] }).items
              : null
          : null;

      if (!arr) {
        return {
          format: 'json',
          rows: [],
          parseErrors: ['JSON must be an array of products or { "products": [...] }.'],
        };
      }

      const rows: BulkImportProductInput[] = [];
      const parseErrors: string[] = [];
      arr.forEach((entry, idx) => {
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
          parseErrors.push(`Item ${idx + 1}: Must be a JSON object.`);
          return;
        }
        const mapped = mapRawRecord(entry as Record<string, unknown>, idx + 1);
        if (mapped.error) parseErrors.push(mapped.error);
        else if (mapped.item) rows.push(mapped.item);
      });

      return { format: 'json', rows, parseErrors };
    } catch (err) {
      return {
        format: 'json',
        rows: [],
        parseErrors: [
          `Invalid JSON: ${err instanceof Error ? err.message : 'Syntax error'}`,
        ],
      };
    }
  }

  // Parse CSV
  const matrix = parseCsvMatrix(trimmed);
  if (matrix.length < 2) {
    return {
      format: 'csv',
      rows: [],
      parseErrors: ['CSV must include a header row and at least one product row.'],
    };
  }

  const headers = matrix[0];
  const rows: BulkImportProductInput[] = [];
  const parseErrors: string[] = [];

  for (let i = 1; i < matrix.length; i++) {
    const cells = matrix[i];
    const obj: Record<string, string> = {};
    headers.forEach((h, colIdx) => {
      obj[h] = cells[colIdx] ?? '';
    });
    const mapped = mapRawRecord(obj, i + 1);
    if (mapped.error) parseErrors.push(mapped.error);
    else if (mapped.item) rows.push(mapped.item);
  }

  return { format: 'csv', rows, parseErrors };
}

export const CSV_TEMPLATE_CONTENT = [
  'nameAr,nameEn,descriptionAr,descriptionEn,brand,category,tag,priceEgp,discountEgp,stock,sku,sizeLabel,imageUrl,featured',
  '"منتج مثال ١","Sample Product 1","وصف مختصر للمنتج","Short product description","VELVETO","General","Standard",450,0,25,"VLV-001","Standard","https://example.com/product-1.jpg",true',
].join('\n');

export const JSON_TEMPLATE_CONTENT = JSON.stringify(
  [
    {
      nameAr: 'منتج مثال ١',
      nameEn: 'Sample Product 1',
      descriptionAr: 'وصف مختصر للمنتج',
      descriptionEn: 'Short product description',
      brand: 'VELVETO',
      category: 'General',
      tag: 'Standard',
      priceEgp: 450,
      discountEgp: 0,
      stock: 25,
      sku: 'VLV-001',
      sizeLabel: 'Standard',
      imageUrl: 'https://example.com/product-1.jpg',
      featured: true,
    },
  ],
  null,
  2,
);
