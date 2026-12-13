import { useState } from 'react';
import { X, Lock, KeyRound, Copy, Check, LogOut, AlertCircle } from 'lucide-react';
import { ADMIN_PASSWORD, generateActivationCode } from '../utils/licensing';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminPanelModal({ isOpen, onClose }: AdminPanelModalProps) {
  const [password, setPassword] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [generated, setGenerated] = useState<{
    code: string;
    customerName: string;
    customerPhone: string;
    expiryDate: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!isOpen) return null;

  function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.trim() === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setAuthError(null);
      setPassword('');
    } else {
      setAuthError('Incorrect admin password.');
    }
  }

  function handleGenerateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) return;
    const result = generateActivationCode(customerName, customerPhone);
    setGenerated(result);
    setCopiedCode(false);
  }

  async function handleCopyCode() {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  function handleClose() {
    setPassword('');
    setAuthError(null);
    onClose();
  }

  function handleLock() {
    setIsAuthenticated(false);
    setPassword('');
    setAuthError(null);
    setGenerated(null);
    setCustomerName('');
    setCustomerPhone('');
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
      className="no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden my-auto">
        <div className="bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#1E1B4B] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <KeyRound className="w-5 h-5 text-amber-400 shrink-0" />
            ) : (
              <Lock className="w-5 h-5 text-white shrink-0" />
            )}
            <h2 id="admin-panel-title" className="font-display text-lg font-bold">
              {isAuthenticated ? 'Generate Customer Code' : 'TimQuote Admin Access'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close admin panel"
            className="min-w-[40px] min-h-[40px] -mr-1.5 inline-flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {!isAuthenticated ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
                >
                  Admin Password
                </label>
                <input
                  id="admin-password-input"
                  type="password"
                  autoFocus
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Enter admin password"
                  className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>

              {authError && (
                <div className="flex items-center gap-2 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 rounded-xl p-3 text-xs sm:text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-indigo-600 dark:hover:bg-indigo-500 text-white text-sm font-semibold transition-colors"
              >
                Login to Admin
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <form onSubmit={handleGenerateSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-customer-name"
                    className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
                  >
                    Customer Name
                  </label>
                  <input
                    id="admin-customer-name"
                    type="text"
                    autoFocus
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Alex Morgan"
                    className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-customer-phone"
                    className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5"
                  >
                    Customer Phone Number
                  </label>
                  <input
                    id="admin-customer-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="e.g. +1 555 220 3300"
                    className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 px-3.5 text-sm font-mono text-slate-900 dark:text-white placeholder:font-sans focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!customerName.trim() || !customerPhone.trim()}
                  className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-indigo-600 dark:hover:bg-indigo-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 text-white text-sm font-semibold transition-colors"
                >
                  Generate
                </button>
              </form>

              {generated && (
                <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <div>
                      <span className="block">
                        Customer:{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {generated.customerName}
                        </strong>
                      </span>
                      <span className="block font-mono mt-0.5">
                        Phone:{' '}
                        <strong className="text-slate-900 dark:text-white">
                          {generated.customerPhone}
                        </strong>
                      </span>
                    </div>
                    <span className="font-mono tabular-nums">
                      Valid until {generated.expiryDate}
                    </span>
                  </div>

                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-3 font-mono text-xs sm:text-sm text-[#0F172A] dark:text-amber-300 font-semibold break-all select-all">
                    {generated.code}
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        <span>Code Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy Activation Code</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={handleLock}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Lock Admin</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
