import { useState } from 'react';
import { X, MessageCircle, KeyRound, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import { verifyActivationCode, type ProLicense } from '../utils/licensing';

interface UpgradeProModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUnlocked: (license: ProLicense) => void;
}

export function UpgradeProModal({
  isOpen,
  onClose,
  onUnlocked,
}: UpgradeProModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successName, setSuccessName] = useState<string | null>(null);

  if (!isOpen) return null;

  const whatsappPaymentMsg = encodeURIComponent(
    'Habari Christina, nimelipia TZS 10,000 kwa SmartAnkara Pro (0615509606). Naomba Activation Code yangu.'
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
      className="no-print fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden my-auto">
        {/* Top Navy Header */}
        <div className="bg-[#0F2942] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-white shrink-0" />
            <h2 id="upgrade-pro-title" className="font-display text-lg font-bold truncate">
              Upgrade to SmartAnkara Pro
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade dialog"
            className="min-w-[40px] min-h-[40px] -mr-1.5 inline-flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <p className="text-sm text-slate-600 leading-relaxed">
            You have used your 2 free quotes/invoices. Upgrade to Pro for unlimited quotations, invoices, PDF exports, and WhatsApp sharing.
          </p>

          {/* Price & Payment Details */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200">
              <span className="text-xs font-semibold text-slate-500">Subscription Price</span>
              <span className="font-display font-bold text-lg text-[#0F2942] tabular-nums">
                TZS 10,000 / Month
              </span>
            </div>

            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Simu / Lipa Namba:</span>
                <span className="font-mono font-bold text-slate-900 select-all">
                  0615509606
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Jina:</span>
                <span className="font-semibold text-slate-900">Christina Kayela</span>
              </div>
            </div>
          </div>

          {/* WhatsApp Transaction Proof Button */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-sm text-center"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Tuma Muamala via WhatsApp number above</span>
          </a>

          {/* Activation Code Unlock Box */}
          <form onSubmit={handleUnlockSubmit} className="pt-4 border-t border-slate-200 space-y-3">
            <div>
              <label
                htmlFor="activation-code-input"
                className="block text-xs font-semibold text-[#0F2942] mb-1.5"
              >
                Activation Code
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
                  placeholder="Enter your activation code (e.g. SA-...)"
                  className="w-full min-h-[46px] rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]/20 focus:border-[#0F2942]"
                />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 rounded-xl p-3 text-xs sm:text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            {successName && (
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl p-3 text-xs sm:text-sm font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>SmartAnkara Pro unlocked for {successName} (30 days).</span>
              </div>
            )}

            <button
              type="submit"
              disabled={Boolean(successName)}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F2942] hover:bg-[#173B5E] text-white text-sm font-semibold transition-colors shadow-sm"
            >
              Unlock App
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
