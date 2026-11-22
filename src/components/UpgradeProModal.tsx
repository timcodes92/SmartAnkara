import { useState } from 'react';
import {
  X,
  MessageCircle,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Crown,
  Lock,
} from 'lucide-react';
import { verifyActivationCode, type ProLicense } from '../utils/licensing';

interface UpgradeProModalProps {
  isOpen: boolean;
  isLimitReached?: boolean;
  onClose: () => void;
  onUnlocked: (license: ProLicense) => void;
}

export function UpgradeProModal({
  isOpen,
  isLimitReached = false,
  onClose,
  onUnlocked,
}: UpgradeProModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successName, setSuccessName] = useState<string | null>(null);

  if (!isOpen) return null;

  const whatsappPaymentMsg = encodeURIComponent(
    'Habari Christina, nimelipia TZS 10,000 kwa TimQuote Pro (0615509606). Naomba Activation Code yangu.'
  );
  const whatsappUrl = `https://wa.me/255615509606?text=${whatsappPaymentMsg}`;

  function handleUnlockSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!codeInput.trim()) {
      setError('Please enter your Activation Code.');
      return;
    }

    const result = verifyActivationCode(codeInput);
    if (!result.valid) {
      setError(result.error);
      return;
    }

    setSuccessName(result.license.customerName);
    window.setTimeout(() => {
      onUnlocked(result.license);
      setCodeInput('');
      setSuccessName(null);
      setError(null);
    }, 900);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-pro-title"
      className="no-print fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        className={`bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden my-auto ${
          isLimitReached
            ? 'border-2 border-amber-400 dark:border-amber-500 shadow-amber-500/20'
            : 'border border-slate-200 dark:border-slate-800'
        }`}
      >
        {/* Bold Gold / Amber Warning Header with Crown & Lock Icon */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-slate-950 px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center shrink-0 shadow-md relative">
              <Crown className="w-5 h-5" />
              <Lock className="w-3 h-3 text-white absolute -bottom-1 -right-1 bg-amber-600 rounded-full p-0.5 box-content" />
            </span>
            <div className="min-w-0">
              <h2 id="upgrade-pro-title" className="font-display text-base sm:text-lg font-extrabold leading-tight">
                {isLimitReached
                  ? 'Free Limit Reached — Upgrade to Pro'
                  : 'Upgrade to TimQuote Pro'}
              </h2>
              <p className="text-[11px] font-bold text-slate-900/80 uppercase tracking-wide mt-0.5">
                TimQuote Pro · TZS 10,000 / Mwezi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade dialog"
            className="min-w-[40px] min-h-[40px] -mr-1.5 inline-flex items-center justify-center rounded-xl text-slate-950/80 hover:text-slate-950 hover:bg-slate-950/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {/* Bold Warning Notice */}
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700/80 p-3.5 flex items-start gap-2.5">
            <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-semibold text-amber-950 dark:text-amber-100 leading-relaxed">
              {isLimitReached
                ? 'Umefikia kikomo cha majaribio 2 ya bure! Lipia TZS 10,000/mwezi kufungua matumizi yasiyo na kikomo.'
                : 'Lipia TZS 10,000/mwezi kufungua matumizi yasiyo na kikomo, PDF safi na WhatsApp sharing.'}
            </p>
          </div>

          {/* Payment Details */}
          <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-700">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Malipo ya Mwezi
              </span>
              <span className="font-display font-extrabold text-lg text-[#0F172A] dark:text-amber-400 tabular-nums">
                TZS 10,000 / Mwezi
              </span>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Simu / Lipa Namba:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white select-all text-base">
                  0615509606
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400">Jina:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  Christina Kayela
                </span>
              </div>
            </div>
          </div>

          {/* WhatsApp Transaction Proof Button */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-md shadow-emerald-600/20 text-center"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Tuma Muamala WhatsApp</span>
          </a>

          {/* Enter Activation Code Unlock Box */}
          <form
            onSubmit={handleUnlockSubmit}
            className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div>
              <label
                htmlFor="activation-code-input"
                className="block text-xs font-bold text-[#0F172A] dark:text-slate-200 mb-1.5"
              >
                Enter Activation Code
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="activation-code-input"
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter Activation Code (e.g. SA-...)"
                  className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 pl-10 pr-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:font-sans placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 rounded-xl p-3 text-xs sm:text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                <span>{error}</span>
              </div>
            )}

            {successName && (
              <div className="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200 rounded-xl p-3 text-xs sm:text-sm font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>TimQuote Pro unlocked for {successName} (30 days).</span>
              </div>
            )}

            <button
              type="submit"
              disabled={Boolean(successName)}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0F172A] to-[#1E293B] hover:from-[#1E293B] hover:to-[#312E81] dark:from-amber-400 dark:to-amber-500 dark:text-slate-950 text-white text-sm font-bold transition-all shadow-sm"
            >
              Unlock App
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
