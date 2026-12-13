export type DocType = 'quotation' | 'invoice';

export type CurrencyCode =
  | 'TZS'
  | 'KES'
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'SAR'
  | 'AED'
  | 'CNY'
  | 'JPY'
  | 'INR'
  | 'BRL';

export const SUPPORTED_CURRENCIES: {
  code: CurrencyCode;
  name: string;
  symbol: string;
  decimals: number;
}[] = [
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TZS', decimals: 0 },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KES', decimals: 0 },
  { code: 'USD', name: 'US Dollar', symbol: '$', decimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', decimals: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', decimals: 2 },
  { code: 'SAR', name: 'Saudi Riyal', symbol: 'SAR', decimals: 2 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED', decimals: 2 },
  { code: 'CNY', name: 'Chinese Yuan', symbol: 'CN¥', decimals: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', decimals: 0 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', decimals: 2 },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', decimals: 2 },
];

export type OutputLanguage =
  | 'en'
  | 'ar'
  | 'zh'
  | 'fr'
  | 'es'
  | 'pt'
  | 'hi'
  | 'de'
  | 'ja'
  | 'sw';

export const SUPPORTED_LANGUAGES: {
  code: OutputLanguage;
  label: string;
  nativeLabel: string;
  promptName: string;
}[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', promptName: 'English' },
  { code: 'ar', label: 'Arabic', nativeLabel: 'العربية', promptName: 'Arabic (العربية)' },
  { code: 'zh', label: 'Chinese', nativeLabel: '中文', promptName: 'Chinese (Simplified Chinese / 中文)' },
  { code: 'fr', label: 'French', nativeLabel: 'Français', promptName: 'French (Français)' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español', promptName: 'Spanish (Español)' },
  { code: 'pt', label: 'Portuguese', nativeLabel: 'Português', promptName: 'Portuguese (Português)' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', promptName: 'Hindi (हिन्दी)' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch', promptName: 'German (Deutsch)' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語', promptName: 'Japanese (日本語)' },
  { code: 'sw', label: 'Swahili', nativeLabel: 'Kiswahili', promptName: 'Swahili (Kiswahili)' },
];

export type ActiveScreen = 'create' | 'edit' | 'preview' | 'settings';

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface BusinessSettings {
  businessName: string;
  phone: string;
  emailOrLocation: string;
  logoDataUrl: string;
  lipaNamba: string;
  mpesa: string;
  mixxByYas: string;
  airtelMoney: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  defaultCurrency: CurrencyCode;
  defaultLanguage: OutputLanguage;
}

export interface QuoteDocument {
  id: string;
  docType: DocType;
  docNumber: string;
  issueDate: string;
  validOrDueDate: string;
  currency: CurrencyCode;
  outputLanguage: OutputLanguage;
  clientName: string;
  clientPhone: string;
  jobTitle: string;
  items: LineItem[];
  taxRate: number;
  discount: number;
  documentNotes: string;
  whatsappMessage: string;
  rawNotes: string;
  createdAt: string;
}

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  businessName: '',
  phone: '',
  emailOrLocation: '',
  logoDataUrl: '',
  lipaNamba: '',
  mpesa: '',
  mixxByYas: '',
  airtelMoney: '',
  bankName: '',
  bankAccountName: '',
  bankAccountNumber: '',
  defaultCurrency: 'TZS',
  defaultLanguage: 'en',
};
