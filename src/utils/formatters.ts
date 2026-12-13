import type {
  BusinessSettings,
  CurrencyCode,
  DocType,
  LineItem,
  OutputLanguage,
  QuoteDocument,
} from '../types';

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (currency === 'TZS' || currency === 'KES') {
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.round(safeAmount));
    return `${currency} ${formatted}`;
  }
  const decimals = currency === 'JPY' ? 0 : 2;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(currency === 'JPY' ? Math.round(safeAmount) : safeAmount);
  } catch {
    const formatted = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(currency === 'JPY' ? Math.round(safeAmount) : safeAmount);
    return `${currency} ${formatted}`;
  }
}

export function calculateTotals(
  items: LineItem[],
  taxRate: number,
  discount: number
) {
  const subtotal = items.reduce((sum, item) => {
    const q = Number.isFinite(item.quantity) ? item.quantity : 0;
    const p = Number.isFinite(item.unitPrice) ? item.unitPrice : 0;
    return sum + q * p;
  }, 0);

  const safeDiscount = Math.max(0, Math.min(subtotal, Number.isFinite(discount) ? discount : 0));
  const taxableAmount = Math.max(0, subtotal - safeDiscount);
  const safeTaxRate = Math.max(0, Number.isFinite(taxRate) ? taxRate : 0);
  const taxAmount = (taxableAmount * safeTaxRate) / 100;
  const grandTotal = taxableAmount + taxAmount;

  return {
    subtotal,
    discountAmount: safeDiscount,
    taxAmount,
    grandTotal,
  };
}

export function generateDocNumber(docType: DocType, _language: OutputLanguage): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const randomSeq = String(Math.floor(100 + Math.random() * 900));
  return docType === 'invoice' ? `INV-${year}${month}-${randomSeq}` : `QTN-${year}${month}-${randomSeq}`;
}

export function getTodayIso(): string {
  return new Date().toISOString().split('T')[0];
}

export function getFutureIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const encodedMsg = encodeURIComponent(message);
  const digits = (phone || '').replace(/\D/g, '');
  if (digits.length >= 9) {
    return `https://wa.me/${digits}?text=${encodedMsg}`;
  }
  return `https://wa.me/?text=${encodedMsg}`;
}

const MESSAGE_TEMPLATES: Record<
  OutputLanguage,
  {
    hello: string;
    invoice: string;
    quotation: string;
    intro: (docTitle: string, docNumber: string, jobTitle: string) => string;
    more: (count: number) => string;
    total: string;
    payment: string;
    closing: string;
  }
> = {
  en: {
    hello: 'Hello',
    invoice: 'Invoice',
    quotation: 'Quotation',
    intro: (t, n, j) => `Please find your *${t}* (${n}) for *${j || 'Requested Services'}*:`,
    more: (c) => `\n...and ${c} more item(s).`,
    total: 'Grand Total',
    payment: 'Payment Details',
    closing: 'Thank you for your business,',
  },
  ar: {
    hello: 'مرحباً',
    invoice: 'فاتورة',
    quotation: 'عرض سعر',
    intro: (t, n, j) => `نرفق لكم *${t}* (${n}) بخصوص *${j || 'الخدمات المطلوبة'}*:`,
    more: (c) => `\n...و ${c} بنود إضافية.`,
    total: 'الإجمالي الكلي',
    payment: 'تفاصيل الدفع',
    closing: 'شكراً لتعاملكم معنا،',
  },
  zh: {
    hello: '您好',
    invoice: '发票',
    quotation: '报价单',
    intro: (t, n, j) => `这是您的 *${t}* (${n})，项目：*${j || '相关服务'}*：`,
    more: (c) => `\n...另有 ${c} 项。`,
    total: '总计',
    payment: '付款方式',
    closing: '感谢您的惠顾，',
  },
  fr: {
    hello: 'Bonjour',
    invoice: 'Facture',
    quotation: 'Devis',
    intro: (t, n, j) => `Veuillez trouver votre *${t}* (${n}) pour *${j || 'Prestations demandées'}* :`,
    more: (c) => `\n...et ${c} autre(s) article(s).`,
    total: 'Total TTC',
    payment: 'Coordonnées de paiement',
    closing: 'Merci pour votre confiance,',
  },
  es: {
    hello: 'Hola',
    invoice: 'Factura',
    quotation: 'Presupuesto',
    intro: (t, n, j) => `Adjunto encontrará su *${t}* (${n}) para *${j || 'Servicios solicitados'}*:`,
    more: (c) => `\n...y ${c} artículo(s) más.`,
    total: 'Total General',
    payment: 'Detalles de pago',
    closing: 'Gracias por su preferencia,',
  },
  pt: {
    hello: 'Olá',
    invoice: 'Fatura',
    quotation: 'Orçamento',
    intro: (t, n, j) => `Segue o seu *${t}* (${n}) referente a *${j || 'Serviços solicitados'}*:`,
    more: (c) => `\n...e mais ${c} item(ns).`,
    total: 'Total Geral',
    payment: 'Dados de pagamento',
    closing: 'Obrigado pela preferência,',
  },
  hi: {
    hello: 'नमस्ते',
    invoice: 'चालान (Invoice)',
    quotation: 'कोटेशन (Quotation)',
    intro: (t, n, j) => `*${j || 'सेवाओं'}* के लिए आपका *${t}* (${n}) नीचे दिया गया है:`,
    more: (c) => `\n...और ${c} अतिरिक्त आइटम।`,
    total: 'कुल योग',
    payment: 'भुगतान विवरण',
    closing: 'आपके व्यवसाय के लिए धन्यवाद,',
  },
  de: {
    hello: 'Hallo',
    invoice: 'Rechnung',
    quotation: 'Angebot',
    intro: (t, n, j) => `Anbei erhalten Sie Ihr *${t}* (${n}) für *${j || 'Angefragte Leistungen'}*:`,
    more: (c) => `\n...und ${c} weitere Position(en).`,
    total: 'Gesamtbetrag',
    payment: 'Zahlungsdetails',
    closing: 'Vielen Dank für Ihren Auftrag,',
  },
  ja: {
    hello: 'お世話になっております',
    invoice: '請求書',
    quotation: 'お見積書',
    intro: (t, n, j) => `*${j || 'ご依頼内容'}* の *${t}* (${n}) をお送りいたします。`,
    more: (c) => `\n...他 ${c} 件。`,
    total: '合計金額',
    payment: 'お支払い先',
    closing: 'よろしくお願いいたします。',
  },
  sw: {
    hello: 'Habari',
    invoice: 'Ankara (Invoice)',
    quotation: 'Makadirio ya Bei (Quotation)',
    intro: (t, n, j) => `Tafadhali pokea *${t}* (${n}) kwa ajili ya *${j || 'Huduma'}*:`,
    more: (c) => `\n...na vipengele vingine ${c}.`,
    total: 'Jumla Kuu',
    payment: 'Malipo',
    closing: 'Asante kwa kuendelea kufanya kazi na',
  },
};

export function buildSyncedWhatsAppMessage(
  doc: QuoteDocument,
  business: BusinessSettings
): string {
  const { grandTotal } = calculateTotals(doc.items, doc.taxRate, doc.discount);
  const formattedTotal = formatMoney(grandTotal, doc.currency);
  const clientGreeting = doc.clientName ? ` ${doc.clientName}` : '';
  const sender = business.businessName ? business.businessName : 'TimQuote';
  const tpl = MESSAGE_TEMPLATES[doc.outputLanguage] || MESSAGE_TEMPLATES.en;

  const topItems = doc.items
    .filter((i) => i.description.trim())
    .slice(0, 5)
    .map(
      (i) =>
        `• ${i.description} (${i.quantity} × ${formatMoney(i.unitPrice, doc.currency)}) = ${formatMoney(
          i.quantity * i.unitPrice,
          doc.currency
        )}`
    )
    .join('\n');

  const moreCount = Math.max(0, doc.items.length - 5);
  const docTitle = doc.docType === 'invoice' ? tpl.invoice : tpl.quotation;
  const moreLine = moreCount > 0 ? tpl.more(moreCount) : '';

  const paymentChannels = [
    business.lipaNamba ? `Paybill / Till: ${business.lipaNamba}` : '',
    business.mpesa ? `M-Pesa: ${business.mpesa}` : '',
    business.mixxByYas ? `Mixx by Yas: ${business.mixxByYas}` : '',
    business.airtelMoney ? `Airtel Money: ${business.airtelMoney}` : '',
    business.bankName && business.bankAccountNumber
      ? `${business.bankName}: ${business.bankAccountNumber}`
      : '',
  ].filter(Boolean);

  const paymentLine =
    doc.docType === 'invoice' && paymentChannels.length > 0
      ? `\n\n*${tpl.payment}:* ${paymentChannels.join(' | ')}`
      : '';

  return `${tpl.hello}${clientGreeting},\n\n${tpl.intro(docTitle, doc.docNumber, doc.jobTitle)}\n\n${topItems}${moreLine}\n\n*${tpl.total}: ${formattedTotal}*${paymentLine}\n\n${tpl.closing}\n*${sender}*${
    business.phone ? ` (${business.phone})` : ''
  }`;
}

export function resizeLogoToDataUrl(file: File, maxDim = 280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function createNewItemId(): string {
  return `item_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
