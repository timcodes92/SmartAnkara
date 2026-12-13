import { useState } from 'react';
import {
  Plus,
  Trash2,
  Printer,
  Copy,
  Check,
  MessageCircle,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_LANGUAGES,
  type BusinessSettings,
  type CurrencyCode,
  type DocType,
  type LineItem,
  type OutputLanguage,
  type QuoteDocument,
} from '../types';
import {
  buildSyncedWhatsAppMessage,
  buildWhatsAppUrl,
  calculateTotals,
  createNewItemId,
  formatMoney,
} from '../utils/formatters';

interface EditDocumentScreenProps {
  document: QuoteDocument;
  business: BusinessSettings;
  onChangeDocument: (updated: QuoteDocument) => void;
  onGoToPreview: () => void;
  onBackToCreate: () => void;
}

export function EditDocumentScreen({
  document,
  business,
  onChangeDocument,
  onGoToPreview,
  onBackToCreate,
}: EditDocumentScreenProps) {
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  const { subtotal, discountAmount, taxAmount, grandTotal } = calculateTotals(
    document.items,
    document.taxRate,
    document.discount
  );

  function updateField<K extends keyof QuoteDocument>(field: K, value: QuoteDocument[K]) {
    onChangeDocument({ ...document, [field]: value });
  }

  function updateItem(id: string, patch: Partial<LineItem>) {
    const updatedItems = document.items.map((item) =>
      item.id === id ? { ...item, ...patch } : item
    );
    onChangeDocument({ ...document, items: updatedItems });
  }

  function addItem() {
    const newItem: LineItem = {
      id: createNewItemId(),
      description: '',
      quantity: 1,
      unitPrice: 0,
    };
    onChangeDocument({ ...document, items: [...document.items, newItem] });
  }

  function removeItem(id: string) {
    if (document.items.length <= 1) {
      updateItem(id, { description: '', quantity: 1, unitPrice: 0 });
      return;
    }
    onChangeDocument({
      ...document,
      items: document.items.filter((item) => item.id !== id),
    });
  }

  function handleSyncWhatsAppMessage() {
    const refreshed = buildSyncedWhatsAppMessage(document, business);
    updateField('whatsappMessage', refreshed);
  }

  async function handleCopyWhatsApp() {
    try {
      await navigator.clipboard.writeText(document.whatsappMessage);
      setCopiedWhatsApp(true);
      window.setTimeout(() => setCopiedWhatsApp(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  const whatsappUrl = buildWhatsAppUrl(document.clientPhone, document.whatsappMessage);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToCreate}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
            aria-label="Back to Create"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-white">
              Review &amp; Edit {document.docType === 'invoice' ? 'Invoice' : 'Quotation'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Adjust quantities, unit prices, or client details before printing or sharing.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onGoToPreview}
          className="min-h-[48px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#312E81] dark:from-indigo-600 dark:to-blue-600 text-white font-semibold text-sm hover:brightness-110 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 shadow-md shadow-indigo-950/15 whitespace-nowrap shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>Preview &amp; Save PDF</span>
        </button>
      </div>

      {/* Document Details & Client Metadata */}
      <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-sm shadow-slate-900/5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Document Type
            </label>
            <select
              value={document.docType}
              onChange={(e) => updateField('docType', e.target.value as DocType)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 text-sm font-medium text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            >
              <option value="quotation">Quotation (عرض سعر · 报价单)</option>
              <option value="invoice">Invoice (فاتورة · 发票)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Currency &amp; Language
            </label>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={document.currency}
                onChange={(e) => updateField('currency', e.target.value as CurrencyCode)}
                aria-label="Currency"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 dark:[color-scheme:dark] px-2.5 text-sm font-mono font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              >
                {SUPPORTED_CURRENCIES.map((curr) => (
                  <option key={curr.code} value={curr.code}>
                    {curr.code} ({curr.symbol})
                  </option>
                ))}
              </select>
              <select
                value={document.outputLanguage}
                onChange={(e) => updateField('outputLanguage', e.target.value as OutputLanguage)}
                aria-label="Language"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 dark:[color-scheme:dark] px-2.5 text-sm font-medium text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Document Number
            </label>
            <input
              type="text"
              value={document.docNumber}
              onChange={(e) => updateField('docNumber', e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              {document.docType === 'invoice' ? 'Due Date' : 'Valid Until'}
            </label>
            <input
              type="date"
              value={document.validOrDueDate}
              onChange={(e) => updateField('validOrDueDate', e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Client Name
            </label>
            <input
              type="text"
              value={document.clientName}
              onChange={(e) => updateField('clientName', e.target.value)}
              placeholder="e.g. Alex Morgan / Horizon Ltd"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Client Phone (WhatsApp)
            </label>
            <input
              type="tel"
              value={document.clientPhone}
              onChange={(e) => updateField('clientPhone', e.target.value)}
              placeholder="e.g. +1 555 234 5678"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 text-sm font-mono text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Job / Project Title
            </label>
            <input
              type="text"
              value={document.jobTitle}
              onChange={(e) => updateField('jobTitle', e.target.value)}
              placeholder="e.g. Two-Room Electrical Wiring & Sockets"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Itemized Line Items Table */}
      <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm shadow-slate-900/5">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
            Itemized Breakdown
          </h2>
          <button
            type="button"
            onClick={addItem}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[#0F172A] dark:text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Item</span>
          </button>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 pl-6 pr-3 w-[48%]">Item Description</th>
                <th className="py-3 px-3 w-[12%] text-right">Qty</th>
                <th className="py-3 px-3 w-[18%] text-right">Unit Price ({document.currency})</th>
                <th className="py-3 px-3 w-[16%] text-right">Total</th>
                <th className="py-3 pl-2 pr-5 w-[6%]"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {document.items.map((item) => {
                const lineTotal = (item.quantity || 0) * (item.unitPrice || 0);
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 pl-6 pr-3">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateItem(item.id, { description: e.target.value })}
                        placeholder="Describe material or service..."
                        className="w-full min-h-[40px] rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-slate-700 focus:border-indigo-500 bg-transparent focus:bg-white dark:focus:bg-slate-800 px-2.5 text-sm text-slate-900 dark:text-white focus:outline-none"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(item.id, {
                            quantity: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(item.id, {
                            unitPrice: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-sm font-semibold text-[#0F172A] dark:text-white">
                      {formatMoney(lineTotal, document.currency)}
                    </td>
                    <td className="py-2.5 pl-2 pr-5 text-right">
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label="Remove item"
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Editable Card Rows */}
        <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
          {document.items.map((item, idx) => {
            const lineTotal = (item.quantity || 0) * (item.unitPrice || 0);
            return (
              <div key={item.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-400 tabular-nums pt-2">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(item.id, { description: e.target.value })}
                    placeholder="Item or service description..."
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3 text-sm font-medium text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove item"
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 items-end">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Qty
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(item.id, {
                          quantity: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Unit Price
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={item.unitPrice}
                      onChange={(e) =>
                        updateItem(item.id, {
                          unitPrice: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="text-right pb-2">
                    <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Total
                    </span>
                    <span className="font-mono tabular-nums text-sm font-bold text-[#0F172A] dark:text-white">
                      {formatMoney(lineTotal, document.currency)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Totals & Tax/Discount Controls */}
        <div className="bg-slate-50 dark:bg-slate-800/60 border-t border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-6 space-y-3">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400">
                Payment Terms / Document Notes
              </label>
              <textarea
                rows={3}
                value={document.documentNotes}
                onChange={(e) => updateField('documentNotes', e.target.value)}
                placeholder="e.g. 50% deposit before work starts. Quotation valid for 14 days."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              />
            </div>

            <div className="md:col-span-6 space-y-3 md:pl-8">
              <div className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                  {formatMoney(subtotal, document.currency)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-300">
                <label htmlFor="discount-input" className="shrink-0">
                  Discount ({document.currency})
                </label>
                <input
                  id="discount-input"
                  type="number"
                  min={0}
                  step="any"
                  value={document.discount}
                  onChange={(e) =>
                    updateField('discount', Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-32 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono tabular-nums text-right text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between gap-4 text-sm text-slate-600 dark:text-slate-300">
                <label htmlFor="tax-rate-select" className="shrink-0">
                  VAT / Tax (%)
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="tax-rate-select"
                    value={document.taxRate}
                    onChange={(e) => updateField('taxRate', Number(e.target.value))}
                    className="min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value={0}>0% (No VAT)</option>
                    <option value={16}>16% VAT</option>
                    <option value={18}>18% VAT</option>
                  </select>
                  <span className="font-mono tabular-nums text-sm text-slate-700 dark:text-slate-200 min-w-[80px] text-right">
                    {formatMoney(taxAmount, document.currency)}
                  </span>
                </div>
              </div>

              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Discount Applied</span>
                  <span className="font-mono tabular-nums">
                    -{formatMoney(discountAmount, document.currency)}
                  </span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="font-display text-base font-bold text-[#0F172A] dark:text-white">
                  Grand Total
                </span>
                <span className="font-mono tabular-nums text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-indigo-300">
                  {formatMoney(grandTotal, document.currency)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Polite Ready-to-Send WhatsApp Message Panel */}
      <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-sm shadow-slate-900/5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
              WhatsApp Summary Message
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Polite, ready-to-send message summarizing this{' '}
              {document.docType === 'invoice' ? 'invoice' : 'quotation'} for your client.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSyncWhatsAppMessage}
            className="min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sync Latest Totals</span>
          </button>
        </div>

        <textarea
          rows={6}
          value={document.whatsappMessage}
          onChange={(e) => updateField('whatsappMessage', e.target.value)}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 py-3 text-sm text-slate-900 dark:text-white leading-relaxed focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
        />

        <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyWhatsApp}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {copiedWhatsApp ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied Message</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Message</span>
                </>
              )}
            </button>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Share to WhatsApp</span>
            </a>
          </div>

          <button
            type="button"
            onClick={onGoToPreview}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#0F172A] to-[#1E293B] dark:from-indigo-600 dark:to-blue-600 hover:brightness-110 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Open Printable Preview</span>
          </button>
        </div>
      </div>
    </div>
  );
}
