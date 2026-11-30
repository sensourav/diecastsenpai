import {
  BLUEPRINT_LIMITS,
  BODY_STYLES,
  CONDITIONS,
  EDITION_TIERS,
  SUPPORTED_CURRENCIES,
  type BodyStyle,
  type CurrencyCode,
  type DiecastCondition,
  type DiecastDraft,
  type DiecastItem,
  type EditionTier,
} from '../types/diecast';

export function formatCurrencyFromInr(inrValue: number, currency: CurrencyCode = 'INR'): string {
  const cfg = SUPPORTED_CURRENCIES[currency];
  const safeInr = Number.isFinite(inrValue) ? inrValue : 0;
  const converted = safeInr * cfg.perInr;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals,
    }).format(converted);
  } catch {
    return `${cfg.symbol}${converted.toFixed(cfg.decimals)}`;
  }
}

export function formatCurrencyCompactFromInr(
  inrValue: number,
  currency: CurrencyCode = 'INR'
): string {
  const cfg = SUPPORTED_CURRENCIES[currency];
  const converted = (Number.isFinite(inrValue) ? inrValue : 0) * cfg.perInr;
  const abs = Math.abs(converted);
  const sign = converted < 0 ? '-' : '';
  if (currency === 'INR') {
    if (abs >= 10000000) return `${sign}${cfg.symbol}${(abs / 10000000).toFixed(2)}Cr`;
    if (abs >= 100000) return `${sign}${cfg.symbol}${(abs / 100000).toFixed(2)}L`;
  }
  if (abs >= 1000000000) return `${sign}${cfg.symbol}${(abs / 1000000000).toFixed(2)}B`;
  if (abs >= 1000000) return `${sign}${cfg.symbol}${(abs / 1000000).toFixed(2)}M`;
  if (abs >= 1000) return `${sign}${cfg.symbol}${(abs / 1000).toFixed(1)}K`;
  return `${sign}${cfg.symbol}${Math.round(abs)}`;
}

export function formatInr(value: number): string {
  return formatCurrencyFromInr(value, 'INR');
}

export function createSafeId(prefix = 'dc'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeHexColor(hex?: string): string {
  if (!hex || typeof hex !== 'string') return '';
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return '';
}

export function inferBodyStyle(make: string, model: string): BodyStyle {
  const text = `${make} ${model}`.toLowerCase();
  if (
    /\b(defender|land rover|bronco|wrangler|jeep|4x4|hilux|tacoma|pickup|truck|g-class|g63|crawler|jimny|pajero|land cruiser|ranger|f-150|ram|unimog)\b/.test(
      text
    )
  ) {
    return '4x4 / Off-Road';
  }
  if (
    /\b(gt3|gt2|gt4|rsr|competizione|le mans|dtm|nismo|race|cup|time attack|f1|imsa|super gt|911 gt3 rs|wtcc)\b/.test(
      text
    )
  ) {
    return 'GT3 / Race Wing';
  }
  if (
    /\b(f40|f50|enzo|laferrari|ferrari|lamborghini|bugatti|pagani|koenigsegg|mclaren|hypercar|valkyrie|prototype|huayra|revuelto|countach|aventador)\b/.test(
      text
    )
  ) {
    return 'Supercar / Prototype';
  }
  if (
    /\b(mustang|camaro|challenger|charger|chevelle|corvette|pontiac|plymouth|barracuda|nova|impala|bel air|muscle|rs 2\.7|2000gt|hakosuka|kenmeri|fairlady)\b/.test(
      text
    )
  ) {
    return 'Muscle / Classic';
  }
  if (
    /\b(civic|hatch|wagon|avant|touring|stagea|rs6|impreza|golf|gti|yaris|integrale|ae86|cr-x|type r|corolla|lancer|evo|van|bus)\b/.test(
      text
    )
  ) {
    return 'JDM Hatch / Wagon';
  }
  return 'Sports / Coupe';
}

export function sanitizeDraft(draft: Partial<DiecastDraft> & Pick<DiecastDraft, 'brand' | 'make' | 'model'>): DiecastDraft {
  const yearNum = Math.round(Number(draft.year) || new Date().getFullYear());
  const purchaseNum = Math.max(
    0,
    Math.min(BLUEPRINT_LIMITS.MAX_PRICE_INR, Number(draft.purchasePriceInr) || 0)
  );
  const marketNum = Math.max(
    0,
    Math.min(BLUEPRINT_LIMITS.MAX_PRICE_INR, Number(draft.marketValueInr) || 0)
  );
  const cond: DiecastCondition =
    draft.condition && CONDITIONS.includes(draft.condition) ? draft.condition : 'Carded';
  const edition: EditionTier =
    draft.editionTier && EDITION_TIERS.includes(draft.editionTier) ? draft.editionTier : 'Standard';
  const bodyStyle: BodyStyle =
    draft.bodyStyle && BODY_STYLES.includes(draft.bodyStyle)
      ? draft.bodyStyle
      : inferBodyStyle(draft.make || '', draft.model || '');

  const cleanMake = sanitizeText(draft.make || 'Unknown', BLUEPRINT_LIMITS.MAX_MAKE_LEN) || 'Unknown';
  const cleanModel = sanitizeText(draft.model || 'Model', BLUEPRINT_LIMITS.MAX_MODEL_LEN) || 'Model';

  return {
    brand: sanitizeText(draft.brand || 'Hot Wheels', BLUEPRINT_LIMITS.MAX_BRAND_LEN) || 'Hot Wheels',
    make: cleanMake,
    model: cleanModel,
    year: Math.max(BLUEPRINT_LIMITS.MIN_YEAR, Math.min(BLUEPRINT_LIMITS.MAX_YEAR, yearNum)),
    scale: sanitizeText(draft.scale || '1:64', BLUEPRINT_LIMITS.MAX_SCALE_LEN) || '1:64',
    barcode: sanitizeText(draft.barcode || '', BLUEPRINT_LIMITS.MAX_BARCODE_LEN),
    condition: cond,
    purchasePriceInr: Math.round(purchaseNum * 100) / 100,
    marketValueInr: Math.round(marketNum * 100) / 100,
    purchaseDate: sanitizeText(
      draft.purchaseDate || getTodayIsoDate(),
      BLUEPRINT_LIMITS.MAX_PURCHASE_DATE_LEN
    ),
    notes: sanitizeText(draft.notes || '', BLUEPRINT_LIMITS.MAX_NOTES_LEN),
    colorName: sanitizeText(draft.colorName || '', BLUEPRINT_LIMITS.MAX_COLOR_NAME_LEN),
    colorHex: sanitizeHexColor(draft.colorHex).slice(0, BLUEPRINT_LIMITS.MAX_COLOR_HEX_LEN),
    editionTier: edition,
    serialNumber: sanitizeText(draft.serialNumber || '', BLUEPRINT_LIMITS.MAX_SERIAL_LEN),
    bodyStyle,
    storageLocation: sanitizeText(
      draft.storageLocation || '',
      BLUEPRINT_LIMITS.MAX_STORAGE_LEN
    ),
    isWishlist: Boolean(draft.isWishlist),
  };
}

export function inferBrandFromBarcode(barcode: string): string | null {
  const clean = barcode.replace(/\s+/g, '');
  if (!clean) return null;
  if (/^(027084|887961|194735|074299)/.test(clean)) return 'Hot Wheels';
  if (/^(035995|8879617|8879618)/.test(clean)) return 'Matchbox';
  if (/^(4904810)/.test(clean)) return 'Tomica';
  if (/^(346745|4006333)/.test(clean)) return 'Majorette';
  if (/^(489521|810152)/.test(clean)) return 'Mini GT';
  if (/^(489523)/.test(clean)) return 'Kaido House';
  if (/^(697)/.test(clean)) return 'CM Model';
  return null;
}

async function loadImageElement(source: Blob | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    let objectUrl: string | null = null;
    img.onload = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    if (typeof source === 'string') {
      img.src = source;
    } else {
      objectUrl = URL.createObjectURL(source);
      img.src = objectUrl;
    }
  });
}

export async function compressImageAsset(
  source: Blob | string,
  maxDimension: number,
  maxBytes: number,
  initialQuality = 0.78
): Promise<string> {
  const img = await loadImageElement(source);
  let width = img.naturalWidth || img.width || maxDimension;
  let height = img.naturalHeight || img.height || maxDimension;

  const scale = Math.min(1, maxDimension / Math.max(width, height));
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.drawImage(img, 0, 0, width, height);

  let quality = initialQuality;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxBytes && quality > 0.32) {
    quality -= 0.1;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  let currentScale = 0.8;
  while (dataUrl.length > maxBytes && currentScale >= 0.4) {
    canvas.width = Math.max(120, Math.round(width * currentScale));
    canvas.height = Math.max(90, Math.round(height * currentScale));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL('image/jpeg', 0.6);
    currentScale -= 0.15;
  }

  return dataUrl.slice(0, maxBytes);
}

export function isSafeImageSrc(src?: string | null): boolean {
  if (!src || typeof src !== 'string') return false;
  if (src.startsWith('/src/assets/')) return true;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(src);
}

function escapeCsvCell(value: string | number): string {
  let str = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportDiecastsToCsv(
  items: DiecastItem[],
  filenamePrefix = 'diecastsenpai_inventory',
  currency: CurrencyCode = 'INR'
): void {
  const cfg = SUPPORTED_CURRENCIES[currency];
  const factor = Math.pow(10, cfg.decimals);
  const convert = (inrVal: number) =>
    Math.round((Number(inrVal) || 0) * cfg.perInr * factor) / factor;

  const headers = [
    'Brand',
    'Make',
    'Model',
    'Year',
    'Scale',
    'Condition',
    'Edition',
    'Serial Number',
    'Color',
    'Color Hex',
    'Body Style',
    'Storage Location',
    'Wishlist',
    'Barcode',
    `Purchase Price (${cfg.code})`,
    `Market Value (${cfg.code})`,
    `Gain/Loss (${cfg.code})`,
    'Purchase Date',
    'Photos',
    'Notes',
  ];

  const rows = items.map((item) => {
    const purchase = convert(item.purchasePriceInr);
    const market = convert(item.marketValueInr);
    const gain = Math.round((market - purchase) * factor) / factor;
    return [
      escapeCsvCell(item.brand),
      escapeCsvCell(item.make),
      escapeCsvCell(item.model),
      escapeCsvCell(item.year),
      escapeCsvCell(item.scale),
      escapeCsvCell(item.condition),
      escapeCsvCell(item.editionTier || 'Standard'),
      escapeCsvCell(item.serialNumber || ''),
      escapeCsvCell(item.colorName || ''),
      escapeCsvCell(item.colorHex || ''),
      escapeCsvCell(item.bodyStyle || inferBodyStyle(item.make, item.model)),
      escapeCsvCell(item.storageLocation || ''),
      escapeCsvCell(item.isWishlist ? 'Yes' : 'No'),
      escapeCsvCell(item.barcode),
      escapeCsvCell(purchase),
      escapeCsvCell(market),
      escapeCsvCell(gain),
      escapeCsvCell(item.purchaseDate),
      escapeCsvCell(item.photoCount),
      escapeCsvCell(item.notes),
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenamePrefix}_${getTodayIsoDate()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function detectCurrencyInHeader(headerText: string | undefined, fallback: CurrencyCode): CurrencyCode {
  if (!headerText) return fallback;
  const upper = headerText.toUpperCase();
  const codes: CurrencyCode[] = ['INR', 'USD', 'PHP', 'THB', 'MYR', 'IDR'];
  for (const code of codes) {
    if (upper.includes(`(${code})`) || upper.endsWith(` ${code}`)) {
      return code;
    }
  }
  return fallback;
}

export function parseCsvToDrafts(
  csvText: string,
  fallbackCurrency: CurrencyCode = 'INR'
): DiecastDraft[] {
  const lines: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  const normalized = csvText.replace(/^\uFEFF/, '');
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    const next = normalized[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      lines.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      lines.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    lines.push(row);
  }

  if (lines.length < 2) return [];
  const rawHeaders = lines[0].map((h) => h.trim());
  const headerMap = rawHeaders.map((h) => h.toLowerCase());

  const idx = (candidates: string[]) =>
    headerMap.findIndex((h) => candidates.some((c) => h.includes(c)));

  const brandIdx = idx(['brand']);
  const makeIdx = idx(['make', 'manufacturer']);
  const modelIdx = idx(['model']);
  const yearIdx = idx(['year']);
  const scaleIdx = idx(['scale']);
  const condIdx = idx(['condition']);
  const editionIdx = idx(['edition']);
  const serialIdx = idx(['serial']);
  const colorNameIdx = headerMap.findIndex((h) => h === 'color' || h === 'paint' || h === 'color name');
  const colorHexIdx = idx(['color hex', 'hex']);
  const bodyIdx = idx(['body style', 'silhouette']);
  const storageIdx = idx(['storage', 'location', 'shelf']);
  const wishlistIdx = idx(['wishlist', 'hunt']);
  const barcodeIdx = idx(['barcode', 'upc', 'ean']);
  const purchaseIdx = idx(['purchase price', 'cost', 'paid']);
  const marketIdx = idx(['market value', 'value', 'current']);
  const dateIdx = idx(['purchase date', 'date']);
  const notesIdx = idx(['notes', 'note']);

  const purchaseCurrency = detectCurrencyInHeader(
    purchaseIdx >= 0 ? rawHeaders[purchaseIdx] : undefined,
    fallbackCurrency
  );
  const marketCurrency = detectCurrencyInHeader(
    marketIdx >= 0 ? rawHeaders[marketIdx] : undefined,
    fallbackCurrency
  );
  const purchaseRate = SUPPORTED_CURRENCIES[purchaseCurrency].perInr || 1;
  const marketRate = SUPPORTED_CURRENCIES[marketCurrency].perInr || 1;

  const drafts: DiecastDraft[] = [];
  for (let i = 1; i < lines.length; i++) {
    const r = lines[i];
    if (r.every((c) => !c.trim())) continue;
    const rawCond = (condIdx >= 0 ? r[condIdx]?.trim() : 'Carded') as DiecastCondition;
    const condition = CONDITIONS.includes(rawCond) ? rawCond : 'Carded';

    const rawEdition = (editionIdx >= 0 ? r[editionIdx]?.trim() : 'Standard') as EditionTier;
    const editionTier = EDITION_TIERS.includes(rawEdition) ? rawEdition : 'Standard';

    const rawBody = (bodyIdx >= 0 ? r[bodyIdx]?.trim() : '') as BodyStyle;
    const makeVal = (makeIdx >= 0 ? r[makeIdx] : '') || 'Unknown';
    const modelVal = (modelIdx >= 0 ? r[modelIdx] : '') || 'Model';
    const bodyStyle = BODY_STYLES.includes(rawBody) ? rawBody : inferBodyStyle(makeVal, modelVal);

    const rawWishlist = (wishlistIdx >= 0 ? r[wishlistIdx]?.trim().toLowerCase() : '') || '';
    const isWishlist = rawWishlist === 'yes' || rawWishlist === 'true' || rawWishlist === '1';

    const rawPurchase =
      Number(String(purchaseIdx >= 0 ? r[purchaseIdx] : '0').replace(/[^0-9.]/g, '')) || 0;
    const rawMarket =
      Number(String(marketIdx >= 0 ? r[marketIdx] : '0').replace(/[^0-9.]/g, '')) || 0;

    drafts.push(
      sanitizeDraft({
        brand: (brandIdx >= 0 ? r[brandIdx] : '') || 'Hot Wheels',
        make: makeVal,
        model: modelVal,
        year: Number(yearIdx >= 0 ? r[yearIdx] : new Date().getFullYear()) || new Date().getFullYear(),
        scale: (scaleIdx >= 0 ? r[scaleIdx] : '') || '1:64',
        barcode: barcodeIdx >= 0 ? r[barcodeIdx] || '' : '',
        condition,
        editionTier,
        serialNumber: serialIdx >= 0 ? r[serialIdx] || '' : '',
        colorName: colorNameIdx >= 0 ? r[colorNameIdx] || '' : '',
        colorHex: colorHexIdx >= 0 ? r[colorHexIdx] || '' : '',
        bodyStyle,
        storageLocation: storageIdx >= 0 ? r[storageIdx] || '' : '',
        isWishlist,
        purchasePriceInr: rawPurchase / purchaseRate,
        marketValueInr: rawMarket / marketRate,
        purchaseDate: (dateIdx >= 0 ? r[dateIdx] : '') || getTodayIsoDate(),
        notes: notesIdx >= 0 ? r[notesIdx] || '' : '',
      })
    );
  }
  return drafts;
}
