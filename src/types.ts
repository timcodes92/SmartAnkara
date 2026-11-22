export type DocType = 'quotation' | 'invoice';

export type CurrencyCode = 'TZS' | 'USD' | 'KES';

export type OutputLanguage = 'en' | 'sw';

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
