export const DEFAULT_BRANDS = [
  'Hot Wheels',
  'Matchbox',
  'Majorette',
  'Tomica',
  'CM Model',
  'Kaido House',
  'Mini GT',
] as const;

export const DEFAULT_SCALES = ['1:64', '1:43', '1:24', '1:18'] as const;

export const CONDITIONS = ['Carded', 'Loose', 'Boxed', 'Mint'] as const;
export type DiecastCondition = (typeof CONDITIONS)[number];

export const EDITION_TIERS = [
  'Standard',
  'Premium',
  'Chase / STH',
  'Limited / Numbered',
  'Custom / Wheel Swap',
  'Error',
] as const;
export type EditionTier = (typeof EDITION_TIERS)[number];

export const BODY_STYLES = [
  'Sports / Coupe',
  'GT3 / Race Wing',
  'Muscle / Classic',
  'JDM Hatch / Wagon',
  '4x4 / Off-Road',
  'Supercar / Prototype',
] as const;
export type BodyStyle = (typeof BODY_STYLES)[number];

export interface PaintPreset {
  name: string;
  hex: string;
}

export const PAINT_PRESETS: PaintPreset[] = [
  { name: 'Midnight Blue', hex: '#1E3A8A' },
  { name: 'Chalk Grey', hex: '#D1D5DB' },
  { name: 'Championship White', hex: '#F8FAFC' },
  { name: 'Rosso Corsa', hex: '#DC2626' },
  { name: 'Racing Yellow', hex: '#EAB308' },
  { name: 'British Racing Green', hex: '#14532D' },
  { name: 'Bayside Blue', hex: '#2563EB' },
  { name: 'Gulf Sky', hex: '#38BDF8' },
  { name: 'Sunset Orange', hex: '#EA580C' },
  { name: 'Spectraflame Violet', hex: '#7E22CE' },
  { name: 'ZAMAC Silver', hex: '#94A3B8' },
  { name: 'Obsidian Black', hex: '#18181B' },
];

export type ViewMode = 'grid' | 'shelf' | 'table';
export type NavTab = 'dashboard' | 'garage' | 'scanner' | 'settings';
export type SortOption =
  | 'updated-desc'
  | 'value-desc'
  | 'value-asc'
  | 'gain-desc'
  | 'year-desc'
  | 'name-asc';

export type CurrencyCode = 'INR' | 'USD' | 'PHP' | 'THB' | 'MYR' | 'IDR';

export interface CurrencyConfig {
  code: CurrencyCode;
  label: string;
  symbol: string;
  locale: string;
  /** Exchange rate relative to 1 INR (stored base unit) */
  perInr: number;
  decimals: number;
}

export const SUPPORTED_CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: {
    code: 'INR',
    label: 'Indian Rupee (INR)',
    symbol: '₹',
    locale: 'en-IN',
    perInr: 1,
    decimals: 0,
  },
  USD: {
    code: 'USD',
    label: 'US Dollar (USD)',
    symbol: '$',
    locale: 'en-US',
    perInr: 1 / 84.5,
    decimals: 2,
  },
  PHP: {
    code: 'PHP',
    label: 'Philippine Peso (PHP)',
    symbol: '₱',
    locale: 'en-PH',
    perInr: 58.5 / 84.5,
    decimals: 0,
  },
  THB: {
    code: 'THB',
    label: 'Thai Baht (THB)',
    symbol: '฿',
    locale: 'th-TH',
    perInr: 34.5 / 84.5,
    decimals: 0,
  },
  MYR: {
    code: 'MYR',
    label: 'Malaysian Ringgit (MYR)',
    symbol: 'RM',
    locale: 'en-MY',
    perInr: 4.45 / 84.5,
    decimals: 2,
  },
  IDR: {
    code: 'IDR',
    label: 'Indonesian Rupiah (IDR)',
    symbol: 'Rp',
    locale: 'id-ID',
    perInr: 15850 / 84.5,
    decimals: 0,
  },
};

export type GarageThemeId =
  | 'collector-garage'
  | 'trackside-flame'
  | 'tokyo-redbox'
  | 'riviera-rally'
  | 'heritage-ochre'
  | 'carbon-gt'
  | 'asphalt-works'
  | 'midnight-works'
  | 'corsa-italiana'
  | 'bavarian-heritage'
  | 'acrylic-showcase';

export interface GarageThemeOption {
  id: GarageThemeId;
  label: string;
  swatch: string;
}

export const GARAGE_THEMES: GarageThemeOption[] = [
  { id: 'collector-garage', label: 'Collector Garage', swatch: '#F59E0B' },
  { id: 'trackside-flame', label: 'Trackside Flame', swatch: '#F97316' },
  { id: 'tokyo-redbox', label: 'Tokyo Redbox', swatch: '#DC2626' },
  { id: 'riviera-rally', label: 'Riviera Rally', swatch: '#0EA5E9' },
  { id: 'heritage-ochre', label: 'Heritage Ochre', swatch: '#EA580C' },
  { id: 'carbon-gt', label: 'Carbon GT', swatch: '#06B6D4' },
  { id: 'asphalt-works', label: 'Asphalt Works', swatch: '#10B981' },
  { id: 'midnight-works', label: 'Midnight Works', swatch: '#A855F7' },
  { id: 'corsa-italiana', label: 'Corsa Italiana', swatch: '#E11D48' },
  { id: 'bavarian-heritage', label: 'Bavarian Heritage', swatch: '#16A34A' },
  { id: 'acrylic-showcase', label: 'Acrylic Showcase', swatch: '#6366F1' },
];

// Blueprint volumetric constraints (synchronized with firestore.rules)
export const BLUEPRINT_LIMITS = {
  MAX_BRAND_LEN: 60,
  MAX_MAKE_LEN: 80,
  MAX_MODEL_LEN: 120,
  MIN_YEAR: 1900,
  MAX_YEAR: 2100,
  MAX_SCALE_LEN: 20,
  MAX_BARCODE_LEN: 64,
  MAX_PURCHASE_DATE_LEN: 32,
  MAX_NOTES_LEN: 1000,
  MAX_COLOR_NAME_LEN: 40,
  MAX_COLOR_HEX_LEN: 16,
  MAX_SERIAL_LEN: 32,
  MAX_STORAGE_LEN: 60,
  MAX_PRICE_INR: 100000000,
  MAX_THUMBNAIL_BYTES: 180000,
  MAX_PHOTO_BYTES: 450000,
  MAX_PHOTOS_PER_ITEM: 12,
  MAX_CAPTION_LEN: 160,
  MAX_CUSTOM_BRANDS: 30,
  MAX_GOAL_TITLE_LEN: 80,
  MAX_GOAL_TARGET: 10000000000,
} as const;

export type GoalType = 'total_count' | 'target_value';

export interface CollectionGoal {
  id: string;
  ownerId: string;
  title: string;
  type: GoalType;
  /** Target count (models) or target market value (stored in base INR) */
  targetAmount: number;
  /** 'ALL' or a specific brand name */
  brandFilter: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CollectionGoalDraft {
  title: string;
  type: GoalType;
  targetAmount: number;
  brandFilter: string;
}

export interface DiecastPhoto {
  id: string;
  ownerId: string;
  diecastId: string;
  dataUrl: string;
  caption: string;
  isPrimary: boolean;
  order: number;
  createdAt?: unknown;
}

export interface DiecastItem {
  id: string;
  ownerId: string;
  brand: string;
  make: string;
  model: string;
  year: number;
  scale: string;
  barcode: string;
  condition: DiecastCondition;
  purchasePriceInr: number;
  marketValueInr: number;
  purchaseDate: string;
  notes: string;
  thumbnailUrl: string;
  photoCount: number;
  colorName?: string;
  colorHex?: string;
  editionTier?: EditionTier;
  serialNumber?: string;
  bodyStyle?: BodyStyle;
  storageLocation?: string;
  isWishlist?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  localPhotos?: DiecastPhoto[];
}

export interface ValuationSnapshot {
  id: string;
  ownerId: string;
  recordedDate: string;
  totalPurchaseInr: number;
  totalMarketInr: number;
  itemCount: number;
  note: string;
  createdAt?: unknown;
}

export interface DiecastDraft {
  brand: string;
  make: string;
  model: string;
  year: number;
  scale: string;
  barcode: string;
  condition: DiecastCondition;
  purchasePriceInr: number;
  marketValueInr: number;
  purchaseDate: string;
  notes: string;
  colorName: string;
  colorHex: string;
  editionTier: EditionTier;
  serialNumber: string;
  bodyStyle: BodyStyle;
  storageLocation: string;
  isWishlist: boolean;
}

export interface BulkEditPayload {
  brand?: string;
  scale?: string;
  year?: number;
  condition?: DiecastCondition;
  editionTier?: EditionTier;
  bodyStyle?: BodyStyle;
  storageLocation?: string;
  isWishlistAction?: 'keep' | 'owned' | 'wishlist';
  marketValueMode?: 'none' | 'set' | 'adjust-percent' | 'adjust-inr';
  marketValueAmount?: number;
}
