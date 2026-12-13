import { useState } from 'react';
import {
  Printer,
  MessageCircle,
  ArrowLeft,
  Copy,
  Check,
  Building2,
} from 'lucide-react';
import type { BusinessSettings, OutputLanguage, QuoteDocument } from '../types';
import {
  buildWhatsAppUrl,
  calculateTotals,
  formatMoney,
} from '../utils/formatters';

interface PreviewExportScreenProps {
  document: QuoteDocument;
  business: BusinessSettings;
  onBackToEdit: () => void;
  onGoToSettings: () => void;
}

export function PreviewExportScreen({
  document,
  business,
  onBackToEdit,
  onGoToSettings,
}: PreviewExportScreenProps) {
  const [copied, setCopied] = useState(false);

  const { subtotal, discountAmount, taxAmount, grandTotal } = calculateTotals(
    document.items,
    document.taxRate,
    document.discount
  );

  const lang = document.outputLanguage;
  const isRtl = lang === 'ar';

  const headingByLang: Record<OutputLanguage, { invoice: string; quotation: string }> = {
    en: { invoice: 'INVOICE', quotation: 'QUOTATION' },
    ar: { invoice: 'فاتورة / INVOICE', quotation: 'عرض سعر / QUOTATION' },
    zh: { invoice: '发票 / INVOICE', quotation: '报价单 / QUOTATION' },
    fr: { invoice: 'FACTURE', quotation: 'DEVIS' },
    es: { invoice: 'FACTURA', quotation: 'PRESUPUESTO' },
    pt: { invoice: 'FATURA', quotation: 'ORÇAMENTO' },
    hi: { invoice: 'चालान / INVOICE', quotation: 'कोटेशन / QUOTATION' },
    de: { invoice: 'RECHNUNG', quotation: 'ANGEBOT' },
    ja: { invoice: '請求書 / INVOICE', quotation: 'お見積書 / QUOTATION' },
    sw: { invoice: 'ANKARA / INVOICE', quotation: 'MAKADIRIO / QUOTATION' },
  };

  const docHeading =
    document.docType === 'invoice'
      ? (headingByLang[lang] || headingByLang.en).invoice
      : (headingByLang[lang] || headingByLang.en).quotation;

  const localizedLabels: Record<
    OutputLanguage,
    {
      docNumber: string;
      issueDate: string;
      dueDate: string;
      validUntil: string;
      billTo: string;
      preparedFor: string;
      project: string;
      itemDesc: string;
      qty: string;
      unitPrice: string;
      total: string;
      subtotal: string;
      discount: string;
      taxLabel: string;
      grandTotal: string;
      paymentTitle: string;
      notesTitle: string;
      preparedBy: string;
      thankYou: string;
      defaultClient: string;
      defaultJob: string;
    }
  > = {
    en: {
      docNumber: 'Document No.',
      issueDate: 'Issue Date',
      dueDate: 'Due Date',
      validUntil: 'Valid Until',
      billTo: 'Bill To',
      preparedFor: 'Prepared For',
      project: 'Project / Scope',
      itemDesc: 'Item Description',
      qty: 'Qty',
      unitPrice: 'Unit Price',
      total: 'Total',
      subtotal: 'Subtotal',
      discount: 'Discount',
      taxLabel: 'VAT / Tax',
      grandTotal: 'GRAND TOTAL',
      paymentTitle: 'Payment Details',
      notesTitle: 'Terms & Notes',
      preparedBy: 'Authorized Signature',
      thankYou: 'Thank you for your business.',
      defaultClient: 'Valued Client',
      defaultJob: 'Services & Materials',
    },
    ar: {
      docNumber: 'رقم المستند',
      issueDate: 'تاريخ الإصدار',
      dueDate: 'تاريخ الاستحقاق',
      validUntil: 'صالح حتى',
      billTo: 'فاتورة إلى',
      preparedFor: 'أُعدت لـ',
      project: 'المشروع / النطاق',
      itemDesc: 'وصف البند',
      qty: 'الكمية',
      unitPrice: 'سعر الوحدة',
      total: 'المجموع',
      subtotal: 'المجموع الفرعي',
      discount: 'الخصم',
      taxLabel: 'الضريبة',
      grandTotal: 'الإجمالي الكلي',
      paymentTitle: 'تفاصيل الدفع',
      notesTitle: 'الشروط والملاحظات',
      preparedBy: 'التوقيع المعتمد',
      thankYou: 'شكراً لتعاملكم معنا.',
      defaultClient: 'عميلنا العزيز',
      defaultJob: 'الخدمات والمواد',
    },
    zh: {
      docNumber: '单据编号',
      issueDate: '开具日期',
      dueDate: '到期日',
      validUntil: '有效期至',
      billTo: '付款方',
      preparedFor: '客户名称',
      project: '项目内容',
      itemDesc: '项目说明',
      qty: '数量',
      unitPrice: '单价',
      total: '小计',
      subtotal: '合计',
      discount: '折扣',
      taxLabel: '税费',
      grandTotal: '总计金额',
      paymentTitle: '付款信息',
      notesTitle: '条款与备注',
      preparedBy: '授权签章',
      thankYou: '感谢您的惠顾。',
      defaultClient: '尊敬的客户',
      defaultJob: '服务与材料',
    },
    fr: {
      docNumber: 'N° de document',
      issueDate: "Date d'émission",
      dueDate: "Date d'échéance",
      validUntil: "Valable jusqu'au",
      billTo: 'Facturer à',
      preparedFor: 'Préparé pour',
      project: 'Projet / Objet',
      itemDesc: 'Description',
      qty: 'Qté',
      unitPrice: 'Prix unitaire',
      total: 'Total',
      subtotal: 'Sous-total',
      discount: 'Remise',
      taxLabel: 'TVA',
      grandTotal: 'TOTAL TTC',
      paymentTitle: 'Coordonnées de paiement',
      notesTitle: 'Conditions & Notes',
      preparedBy: 'Signature autorisée',
      thankYou: 'Merci pour votre confiance.',
      defaultClient: 'Client',
      defaultJob: 'Prestations & Fournitures',
    },
    es: {
      docNumber: 'N.º de documento',
      issueDate: 'Fecha de emisión',
      dueDate: 'Fecha de vencimiento',
      validUntil: 'Válido hasta',
      billTo: 'Facturar a',
      preparedFor: 'Preparado para',
      project: 'Proyecto / Alcance',
      itemDesc: 'Descripción',
      qty: 'Cant.',
      unitPrice: 'Precio unitario',
      total: 'Total',
      subtotal: 'Subtotal',
      discount: 'Descuento',
      taxLabel: 'IVA / Impuesto',
      grandTotal: 'TOTAL GENERAL',
      paymentTitle: 'Detalles de pago',
      notesTitle: 'Términos y notas',
      preparedBy: 'Firma autorizada',
      thankYou: 'Gracias por su preferencia.',
      defaultClient: 'Estimado cliente',
      defaultJob: 'Servicios y materiales',
    },
    pt: {
      docNumber: 'N.º do documento',
      issueDate: 'Data de emissão',
      dueDate: 'Data de vencimento',
      validUntil: 'Válido até',
      billTo: 'Faturar para',
      preparedFor: 'Preparado para',
      project: 'Projeto / Escopo',
      itemDesc: 'Descrição',
      qty: 'Qtd.',
      unitPrice: 'Preço unitário',
      total: 'Total',
      subtotal: 'Subtotal',
      discount: 'Desconto',
      taxLabel: 'Imposto / IVA',
      grandTotal: 'TOTAL GERAL',
      paymentTitle: 'Dados de pagamento',
      notesTitle: 'Termos e notas',
      preparedBy: 'Assinatura autorizada',
      thankYou: 'Obrigado pela preferência.',
      defaultClient: 'Prezado cliente',
      defaultJob: 'Serviços e materiais',
    },
    hi: {
      docNumber: 'दस्तावेज़ संख्या',
      issueDate: 'जारी करने की तिथि',
      dueDate: 'देय तिथि',
      validUntil: 'मान्य तिथि',
      billTo: 'बिल प्राप्तकर्ता',
      preparedFor: 'ग्राहक नाम',
      project: 'कार्य / विवरण',
      itemDesc: 'विवरण',
      qty: 'मात्रा',
      unitPrice: 'इकाई मूल्य',
      total: 'राशि',
      subtotal: 'उप-योग',
      discount: 'छूट',
      taxLabel: 'कर / GST',
      grandTotal: 'कुल योग',
      paymentTitle: 'भुगतान विवरण',
      notesTitle: 'नियम एवं शर्तें',
      preparedBy: 'अधिकृत हस्ताक्षर',
      thankYou: 'आपके व्यवसाय के लिए धन्यवाद।',
      defaultClient: 'सम्मानित ग्राहक',
      defaultJob: 'सेवाएं और सामग्री',
    },
    de: {
      docNumber: 'Belegnummer',
      issueDate: 'Ausstellungsdatum',
      dueDate: 'Fälligkeitsdatum',
      validUntil: 'Gültig bis',
      billTo: 'Rechnung an',
      preparedFor: 'Angebot für',
      project: 'Projekt / Leistung',
      itemDesc: 'Beschreibung',
      qty: 'Menge',
      unitPrice: 'Einzelpreis',
      total: 'Gesamt',
      subtotal: 'Zwischensumme',
      discount: 'Rabatt',
      taxLabel: 'MwSt.',
      grandTotal: 'GESAMTBETRAG',
      paymentTitle: 'Zahlungsinformationen',
      notesTitle: 'Hinweise & Bedingungen',
      preparedBy: 'Unterschrift',
      thankYou: 'Vielen Dank für Ihren Auftrag.',
      defaultClient: 'Geschätzter Kunde',
      defaultJob: 'Leistungen & Material',
    },
    ja: {
      docNumber: '書類番号',
      issueDate: '発行日',
      dueDate: 'お支払期限',
      validUntil: '有効期限',
      billTo: '御中',
      preparedFor: '御中',
      project: '件名',
      itemDesc: '品目・内容',
      qty: '数量',
      unitPrice: '単価',
      total: '金額',
      subtotal: '小計',
      discount: '割引',
      taxLabel: '消費税',
      grandTotal: '合計金額',
      paymentTitle: 'お支払い先',
      notesTitle: '備考・条件',
      preparedBy: '担当者',
      thankYou: '毎度ありがとうございます。',
      defaultClient: 'お客様',
      defaultJob: 'サービス・資材一式',
    },
    sw: {
      docNumber: 'Namba ya Hati',
      issueDate: 'Tarehe',
      dueDate: 'Tarehe ya Mwisho',
      validUntil: 'Inatumika Hadi',
      billTo: 'Imeandaliwa Kwa',
      preparedFor: 'Makadirio Kwa',
      project: 'Kazi / Mradi',
      itemDesc: 'Maelezo ya Huduma / Bidhaa',
      qty: 'Idadi',
      unitPrice: 'Bei Kila Moja',
      total: 'Jumla',
      subtotal: 'Jumla Ndogo',
      discount: 'Punguzo',
      taxLabel: 'Kodi / VAT',
      grandTotal: 'JUMLA KUU',
      paymentTitle: 'Maelezo ya Malipo',
      notesTitle: 'Masharti na Maelezo',
      preparedBy: 'Imeandaliwa na',
      thankYou: 'Asante kwa kufanya kazi nasi.',
      defaultClient: 'Mteja Mheshimiwa',
      defaultJob: 'Huduma na Vifaa',
    },
  };

  const t = localizedLabels[lang] || localizedLabels.en;
  const labels = {
    docNumber: t.docNumber,
    issueDate: t.issueDate,
    dueOrValid: document.docType === 'invoice' ? t.dueDate : t.validUntil,
    billTo: document.docType === 'invoice' ? t.billTo : t.preparedFor,
    project: t.project,
    itemDesc: t.itemDesc,
    qty: t.qty,
    unitPrice: t.unitPrice,
    total: t.total,
    subtotal: t.subtotal,
    discount: t.discount,
    tax: `${t.taxLabel} (${document.taxRate}%)`,
    grandTotal: t.grandTotal,
    paymentTitle: t.paymentTitle,
    notesTitle: t.notesTitle,
    preparedBy: t.preparedBy,
    thankYou: t.thankYou,
    defaultClient: t.defaultClient,
    defaultJob: t.defaultJob,
  };

  const hasPaymentMethods = Boolean(
    business.lipaNamba ||
      business.mpesa ||
      business.mixxByYas ||
      business.airtelMoney ||
      business.bankAccountNumber ||
      business.bankName
  );

  const hasBusinessProfile = Boolean(business.businessName || business.phone);

  const whatsappUrl = buildWhatsAppUrl(document.clientPhone, document.whatsappMessage);

  async function handleCopyMessage() {
    try {
      await navigator.clipboard.writeText(document.whatsappMessage);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore if clipboard unavailable
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      {/* Non-Printable Action Toolbar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-sm shadow-slate-900/5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToEdit}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Edit</span>
          </button>

          {!hasBusinessProfile && (
            <button
              type="button"
              onClick={onGoToSettings}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-950 text-amber-900 dark:text-amber-200 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
            >
              <Building2 className="w-4 h-4" />
              <span>Add Business Logo &amp; Pay Details</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyMessage}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Copy Text</span>
              </>
            )}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors shadow-sm"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Share to WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#0F172A] to-[#1E293B] dark:from-indigo-600 dark:to-blue-600 hover:brightness-110 text-white text-sm font-semibold inline-flex items-center gap-2 transition-all shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Printable A4 Business Document Sheet (Always crisp white paper + dark navy ink for print fidelity) */}
      <div
        dir={isRtl ? 'rtl' : 'ltr'}
        className="print-only-container bg-white text-slate-900 border border-slate-200/80 dark:border-slate-700 rounded-2xl shadow-lg shadow-slate-900/10 overflow-hidden"
      >
        {/* Top Navy & Indigo Accent Strip */}
        <div className="h-2.5 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#312E81]" />

        <div className="p-6 sm:p-10 md:p-12 space-y-8">
          {/* Header: Business Info + Document Title */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-7 border-b border-slate-200">
            <div className="flex items-start gap-4">
              {business.logoDataUrl ? (
                <img
                  src={business.logoDataUrl}
                  alt={business.businessName || 'Business Logo'}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 sm:w-20 sm:h-20 object-contain rounded-xl border border-slate-100 bg-white p-1 shrink-0"
                />
              ) : (
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#0F172A] text-white font-display font-bold text-xl flex items-center justify-center shrink-0">
                  {(business.businessName || 'TQ')
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join('') || 'TQ'}
                </div>
              )}

              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A]">
                  {business.businessName || 'Your Business Name'}
                </h2>
                {business.phone && (
                  <p className="text-sm text-slate-600 mt-1 font-mono">{business.phone}</p>
                )}
                {business.emailOrLocation && (
                  <p className="text-sm text-slate-500 mt-0.5">{business.emailOrLocation}</p>
                )}
              </div>
            </div>

            <div className="sm:text-right">
              <div className="inline-block font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[#0F172A]">
                {docHeading}
              </div>
              <div className="mt-2.5 space-y-1 text-xs sm:text-sm text-slate-600">
                <p>
                  <span className="text-slate-400">{labels.docNumber}: </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {document.docNumber}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400">{labels.issueDate}: </span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {document.issueDate}
                  </span>
                </p>
                <p>
                  <span className="text-slate-400">{labels.dueOrValid}: </span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {document.validOrDueDate}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Client & Project Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50 rounded-xl p-4 sm:p-5 border border-slate-100">
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-1">{labels.billTo}</p>
              <p className="text-base font-bold text-slate-900">
                {document.clientName || labels.defaultClient}
              </p>
              {document.clientPhone && (
                <p className="text-sm text-slate-600 font-mono mt-0.5">{document.clientPhone}</p>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 mb-1">{labels.project}</p>
              <p className="text-sm sm:text-base font-semibold text-[#0F172A]">
                {document.jobTitle || labels.defaultJob}
              </p>
            </div>
          </div>

          {/* Clean Itemized Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#0F172A] text-white text-xs font-semibold">
                  <th className="py-3 pl-4 pr-3 rounded-tl-lg w-[8%]">#</th>
                  <th className="py-3 px-3 w-[44%]">{labels.itemDesc}</th>
                  <th className="py-3 px-3 text-right w-[10%]">{labels.qty}</th>
                  <th className="py-3 px-3 text-right w-[19%]">{labels.unitPrice}</th>
                  <th className="py-3 pl-3 pr-4 text-right rounded-tr-lg w-[19%]">
                    {labels.total}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {document.items.map((item, index) => {
                  const lineTotal = (item.quantity || 0) * (item.unitPrice || 0);
                  return (
                    <tr
                      key={item.id}
                      className={index % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}
                    >
                      <td className="py-3.5 pl-4 pr-3 font-mono tabular-nums text-slate-400 text-xs">
                        {String(index + 1).padStart(2, '0')}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-slate-900">
                        {item.description || '—'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {item.quantity}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                        {formatMoney(item.unitPrice, document.currency)}
                      </td>
                      <td className="py-3.5 pl-3 pr-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {formatMoney(lineTotal, document.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Totals Summary & Payment Details */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pt-2">
            {/* Payment Details & Terms */}
            <div className="md:col-span-7 space-y-5">
              {hasPaymentMethods && (
                <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70">
                  <h3 className="font-display text-xs font-bold text-[#0F172A] mb-2.5">
                    {labels.paymentTitle}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm">
                    {business.lipaNamba && (
                      <div>
                        <span className="text-slate-500">Paybill / Till: </span>
                        <span className="font-mono font-semibold text-slate-900">
                          {business.lipaNamba}
                        </span>
                      </div>
                    )}
                    {business.mpesa && (
                      <div>
                        <span className="text-slate-500">M-Pesa: </span>
                        <span className="font-mono font-semibold text-slate-900">
                          {business.mpesa}
                        </span>
                      </div>
                    )}
                    {business.mixxByYas && (
                      <div>
                        <span className="text-slate-500">Mixx by Yas: </span>
                        <span className="font-mono font-semibold text-slate-900">
                          {business.mixxByYas}
                        </span>
                      </div>
                    )}
                    {business.airtelMoney && (
                      <div>
                        <span className="text-slate-500">Airtel Money: </span>
                        <span className="font-mono font-semibold text-slate-900">
                          {business.airtelMoney}
                        </span>
                      </div>
                    )}
                    {(business.bankName || business.bankAccountNumber) && (
                      <div className="sm:col-span-2 pt-1 border-t border-slate-200/80 mt-1">
                        <span className="text-slate-500">Bank: </span>
                        <span className="font-semibold text-slate-900">
                          {[business.bankName, business.bankAccountName, business.bankAccountNumber]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {document.documentNotes && (
                <div>
                  <h3 className="font-display text-xs font-bold text-slate-500 mb-1">
                    {labels.notesTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                    {document.documentNotes}
                  </p>
                </div>
              )}
            </div>

            {/* Financial Totals */}
            <div className="md:col-span-5">
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>{labels.subtotal}</span>
                    <span className="font-mono tabular-nums font-medium text-slate-900">
                      {formatMoney(subtotal, document.currency)}
                    </span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex items-center justify-between text-slate-600">
                      <span>{labels.discount}</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        -{formatMoney(discountAmount, document.currency)}
                      </span>
                    </div>
                  )}

                  {document.taxRate > 0 && (
                    <div className="flex items-center justify-between text-slate-600">
                      <span>{labels.tax}</span>
                      <span className="font-mono tabular-nums font-medium text-slate-900">
                        {formatMoney(taxAmount, document.currency)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="bg-[#0F172A] text-white px-4 py-3.5 flex items-center justify-between">
                  <span className="font-display text-sm font-bold tracking-wide">
                    {labels.grandTotal}
                  </span>
                  <span className="font-mono tabular-nums text-lg sm:text-xl font-bold">
                    {formatMoney(grandTotal, document.currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Document Footer */}
          <div className="pt-8 mt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-xs text-slate-500">
            <p>{labels.thankYou}</p>
            <div className="sm:text-right">
              <div className="w-44 border-b border-slate-300 mb-1.5 sm:ml-auto" />
              <p className="font-medium text-slate-600">
                {labels.preparedBy}: {business.businessName || 'TimQuote'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
