import {
  X,
  Smartphone,
  Share,
  PlusSquare,
  MoreVertical,
  Download,
  Monitor,
} from 'lucide-react';

interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function InstallAppModal({ isOpen, onClose }: InstallAppModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-pwa-title"
      className="no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden my-auto">
        {/* Top Navy Header */}
        <div className="bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#1E1B4B] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Smartphone className="w-5 h-5 text-indigo-300 shrink-0" />
            <h2 id="install-pwa-title" className="font-display text-lg font-bold truncate">
              Install TimQuote App
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="min-w-[40px] min-h-[40px] -mr-1.5 inline-flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Add TimQuote to your home screen so it opens full-screen like a native app on your phone or computer.
          </p>

          {/* iPhone (Safari) 2-Step Instructions */}
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              On iPhone / iPad (Safari)
            </h3>
            <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-[#0F172A] dark:text-indigo-400">
                  <Share className="w-4 h-4" />
                </span>
                <span className="pt-0.5">
                  <strong>1.</strong> Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-[#0F172A] dark:text-indigo-400">
                  <PlusSquare className="w-4 h-4" />
                </span>
                <span className="pt-0.5">
                  <strong>2.</strong> Scroll down, tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                </span>
              </li>
            </ol>
          </div>

          {/* Android (Chrome) 2-Step Instructions */}
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
            <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-white">
              On Android (Chrome)
            </h3>
            <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-[#0F172A] dark:text-indigo-400">
                  <MoreVertical className="w-4 h-4" />
                </span>
                <span className="pt-0.5">
                  <strong>1.</strong> Tap the <strong>Menu (⋮)</strong> button in the top-right corner of Chrome.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-[#0F172A] dark:text-indigo-400">
                  <Download className="w-4 h-4" />
                </span>
                <span className="pt-0.5">
                  <strong>2.</strong> Tap <strong>Add to Home screen</strong> or <strong>Install app</strong> to confirm.
                </span>
              </li>
            </ol>
          </div>

          {/* PC Hint */}
          <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 px-1">
            <Monitor className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              On PC (Chrome / Edge): click the install icon in the right side of the browser address bar.
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
