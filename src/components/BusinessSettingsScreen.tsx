import { useRef, useState } from 'react';
import { Upload, Trash2, Check, Building2, CreditCard } from 'lucide-react';
import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_LANGUAGES,
  type BusinessSettings,
  type CurrencyCode,
  type OutputLanguage,
} from '../types';
import { resizeLogoToDataUrl } from '../utils/formatters';

interface BusinessSettingsScreenProps {
  settings: BusinessSettings;
  onSaveSettings: (updated: BusinessSettings) => void;
}

export function BusinessSettingsScreen({
  settings,
  onSaveSettings,
}: BusinessSettingsScreenProps) {
  const [form, setForm] = useState<BusinessSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function update<K extends keyof BusinessSettings>(key: K, value: BusinessSettings[K]) {
    const next = { ...form, [key]: value };
    setForm(next);
    onSaveSettings(next);
  }

  async function handleLogoSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    setLogoError(null);
    try {
      const dataUrl = await resizeLogoToDataUrl(file);
      update('logoDataUrl', dataUrl);
    } catch {
      setLogoError('Could not process that image. Please choose a PNG or JPG file.');
    }
  }

  function handleSaveClick(e: React.FormEvent) {
    e.preventDefault();
    onSaveSettings(form);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white">
          My Business Settings
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-300">
          Saved locally on this device. Your business details, logo, and payment channels appear automatically on every quotation and invoice.
        </p>
      </div>

      <form onSubmit={handleSaveClick} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Business Identity & Logo */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm shadow-slate-900/5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <Building2 className="w-5 h-5 text-[#0F172A] dark:text-indigo-400" />
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                Business Identity
              </h2>
            </div>

            {/* Logo Upload */}
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Business Logo
              </label>
              <div className="flex items-center gap-4">
                {form.logoDataUrl ? (
                  <img
                    src={form.logoDataUrl}
                    alt="Business Logo Preview"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-xl object-contain border border-slate-200 dark:border-slate-700 bg-white p-1 shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#0F172A] to-[#312E81] text-white font-display font-bold text-lg flex items-center justify-center shrink-0">
                    {(form.businessName || 'TQ')
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((w) => w[0]?.toUpperCase())
                      .join('') || 'TQ'}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoSelect}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{form.logoDataUrl ? 'Change Logo' : 'Upload Logo'}</span>
                  </button>
                  {form.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => update('logoDataUrl', '')}
                      className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 inline-flex items-center gap-1 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
              {logoError && (
                <p className="mt-2 text-xs text-red-600 dark:text-red-400">{logoError}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="biz-name"
                className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Business Name
              </label>
              <input
                id="biz-name"
                type="text"
                value={form.businessName}
                onChange={(e) => update('businessName', e.target.value)}
                placeholder="e.g. Apex Electrical & AC Services"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="biz-phone"
                className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Business Phone Number
              </label>
              <input
                id="biz-phone"
                type="tel"
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="e.g. +1 555 234 5678"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              />
            </div>

            <div>
              <label
                htmlFor="biz-loc"
                className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
              >
                Location / Email (Optional)
              </label>
              <input
                id="biz-loc"
                type="text"
                value={form.emailOrLocation}
                onChange={(e) => update('emailOrLocation', e.target.value)}
                placeholder="e.g. Suite 4B, Central Plaza · info@apextech.com"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Default Currency
                </label>
                <select
                  value={form.defaultCurrency}
                  onChange={(e) => update('defaultCurrency', e.target.value as CurrencyCode)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 dark:[color-scheme:dark] px-3 text-sm font-mono font-semibold text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  {SUPPORTED_CURRENCIES.map((curr) => (
                    <option key={curr.code} value={curr.code}>
                      {curr.code} — {curr.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Default Language
                </label>
                <select
                  value={form.defaultLanguage}
                  onChange={(e) => update('defaultLanguage', e.target.value as OutputLanguage)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 dark:[color-scheme:dark] px-3 text-sm font-medium text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label} ({lang.nativeLabel})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Payment Details */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-white/95 dark:bg-slate-900/95 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm shadow-slate-900/5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
              <CreditCard className="w-5 h-5 text-[#0F172A] dark:text-indigo-400" />
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0F172A] dark:text-white">
                Payment Details
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pay-lipa"
                  className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
                >
                  Paybill / Till Number
                </label>
                <input
                  id="pay-lipa"
                  type="text"
                  value={form.lipaNamba}
                  onChange={(e) => update('lipaNamba', e.target.value)}
                  placeholder="e.g. 5432109 (Apex Services)"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="pay-mpesa"
                  className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
                >
                  M-Pesa
                </label>
                <input
                  id="pay-mpesa"
                  type="text"
                  value={form.mpesa}
                  onChange={(e) => update('mpesa', e.target.value)}
                  placeholder="e.g. 0700 112 233 (Alex)"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="pay-mixx"
                  className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
                >
                  Mixx by Yas
                </label>
                <input
                  id="pay-mixx"
                  type="text"
                  value={form.mixxByYas}
                  onChange={(e) => update('mixxByYas', e.target.value)}
                  placeholder="e.g. 0700 556 677"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="pay-airtel"
                  className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
                >
                  Airtel Money
                </label>
                <input
                  id="pay-airtel"
                  type="text"
                  value={form.airtelMoney}
                  onChange={(e) => update('airtelMoney', e.target.value)}
                  placeholder="e.g. 0700 889 900"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Bank Account (Optional)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={form.bankName}
                  onChange={(e) => update('bankName', e.target.value)}
                  placeholder="Bank Name (e.g. Global Trust Bank)"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:border-indigo-500"
                />
                <input
                  type="text"
                  value={form.bankAccountNumber}
                  onChange={(e) => update('bankAccountNumber', e.target.value)}
                  placeholder="Account Number"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm font-mono text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <input
                type="text"
                value={form.bankAccountName}
                onChange={(e) => update('bankAccountName', e.target.value)}
                placeholder="Account Holder Name"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#0F172A] to-[#1E293B] dark:from-indigo-600 dark:to-blue-600 hover:brightness-110 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>Saved Locally</span>
                  </>
                ) : (
                  <span>Save Business Settings</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
