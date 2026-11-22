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
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  }
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(safeAmount));
  return `${currency} ${formatted}`;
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

export function generateDocNumber(docType: DocType, language: OutputLanguage): string {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const randomSeq = String(Math.floor(100 + Math.random() * 900));
  if (docType === 'invoice') {
    return language === 'sw' ? `ANK-${year}${month}-${randomSeq}` : `INV-${year}${month}-${randomSeq}`;
  }
  return language === 'sw' ? `MKD-${year}${month}-${randomSeq}` : `QTN-${year}${month}-${randomSeq}`;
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
  let digits = (phone || '').replace(/\D/g, '');
  if (digits.startsWith('0') && digits.length === 10) {
    // Normalize local East African 07xx / 06xx number to +255 default if user omitted country code
    digits = `255${digits.slice(1)}`;
  }
  if (digits.length >= 9) {
    return `https://wa.me/${digits}?text=${encodedMsg}`;
  }
  return `https://wa.me/?text=${encodedMsg}`;
}

export function buildSyncedWhatsAppMessage(
  doc: QuoteDocument,
  business: BusinessSettings
): string {
  const { grandTotal } = calculateTotals(doc.items, doc.taxRate, doc.discount);
  const formattedTotal = formatMoney(grandTotal, doc.currency);
  const clientGreeting = doc.clientName ? ` ${doc.clientName}` : '';
  const sender = business.businessName ? business.businessName : 'SmartAnkara';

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

  if (doc.outputLanguage === 'sw') {
    const docTitle = doc.docType === 'invoice' ? 'Ankara (Invoice)' : 'Makadirio ya Bei (Quotation)';
    const moreLine = moreCount > 0 ? `\n...na vipengele vingine ${moreCount}.` : '';
    const paymentLine =
      doc.docType === 'invoice' && (business.lipaNamba || business.mpesa || business.mixxByYas || business.airtelMoney)
        ? `\n\n*Malipo:* ${
            [
              business.lipaNamba ? `Lipa Namba: ${business.lipaNamba}` : '',
              business.mpesa ? `M-Pesa: ${business.mpesa}` : '',
              business.mixxByYas ? `Mixx by Yas: ${business.mixxByYas}` : '',
              business.airtelMoney ? `Airtel Money: ${business.airtelMoney}` : '',
            ]
              .filter(Boolean)
              .join(' | ')
          }`
        : '';

    return `Habari${clientGreeting},\n\nTafadhali pokea *${docTitle}* (${doc.docNumber}) kwa ajili ya: *${
      doc.jobTitle || 'Huduma / Kazi'
    }*.\n\n${topItems}${moreLine}\n\n*Jumla Kuu: ${formattedTotal}*${paymentLine}\n\nAsante kwa kuendelea kufanya kazi na *${sender}*${
      business.phone ? ` (${business.phone})` : ''
    }.`;
  }

  const docTitle = doc.docType === 'invoice' ? 'Invoice' : 'Quotation';
  const moreLine = moreCount > 0 ? `\n...and ${moreCount} more item(s).` : '';
  const paymentLine =
    doc.docType === 'invoice' && (business.lipaNamba || business.mpesa || business.mixxByYas || business.airtelMoney)
      ? `\n\n*Payment Details:* ${
          [
            business.lipaNamba ? `Lipa Namba: ${business.lipaNamba}` : '',
            business.mpesa ? `M-Pesa: ${business.mpesa}` : '',
            business.mixxByYas ? `Mixx by Yas: ${business.mixxByYas}` : '',
            business.airtelMoney ? `Airtel Money: ${business.airtelMoney}` : '',
          ]
            .filter(Boolean)
            .join(' | ')
        }`
      : '';

  return `Hello${clientGreeting},\n\nPlease find your *${docTitle}* (${doc.docNumber}) for *${
    doc.jobTitle || 'Requested Services'
  }*:\n\n${topItems}${moreLine}\n\n*Grand Total: ${formattedTotal}*${paymentLine}\n\nThank you for your business,\n*${sender}*${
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
