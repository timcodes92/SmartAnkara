import { useEffect, useRef, useState } from 'react';
import {
  FileEdit,
  Mic,
  Printer,
  Building2,
  Plus,
  ShieldCheck,
  Download,
  Crown,
  Sun,
  Moon,
  MoreVertical,
} from 'lucide-react';
import type { ActiveScreen } from '../types';
import type { ProLicense } from '../utils/licensing';

interface TopNavProps {
  activeScreen: ActiveScreen;
  hasDocument: boolean;
  proLicense: ProLicense | null;
  showInstallButton: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenUpgrade: () => void;
  onInstallClick: () => void;
  onNavigate: (screen: ActiveScreen) => void;
  onStartNew: () => void;
}

export function TopNav({
  activeScreen,
  hasDocument,
  proLicense,
  showInstallButton,
  isDark,
  onToggleTheme,
  onOpenUpgrade,
  onInstallClick,
  onNavigate,
  onStartNew,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const navItems: { id: ActiveScreen; label: string; mobileLabel: string; disabled?: boolean }[] = [
    { id: 'create', label: 'Create', mobileLabel: 'Create' },
    { id: 'edit', label: 'Edit Items', mobileLabel: 'Edit', disabled: !hasDocument },
    { id: 'preview', label: 'Preview & PDF', mobileLabel: 'Preview', disabled: !hasDocument },
    { id: 'settings', label: 'Business Profile', mobileLabel: 'Business' },
  ];

  return (
    <>
      {/* Deep Navy & Indigo Fintech Top Header */}
      <header className="no-print sticky top-0 z-30 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#1E1B4B] text-white border-b border-white/10 shadow-md shadow-slate-950/15">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-lg py-1"
          >
            <span className="hidden sm:flex w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white font-display font-extrabold text-xs items-center justify-center tracking-tight shrink-0 shadow-sm shadow-indigo-500/30">
              TQ
            </span>
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-white whitespace-nowrap shrink-0">
              TimQuote
            </span>
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium">
            {navItems.map((item) => {
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  onClick={() => onNavigate(item.id)}
                  className={`py-2 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    isActive
                      ? 'border-indigo-400 text-white font-semibold'
                      : item.disabled
                      ? 'border-transparent text-slate-400/40 cursor-not-allowed'
                      : 'border-transparent text-slate-300 hover:text-white hover:border-white/30'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + 3-Dots Action Menu (Mobile & PC, all screens) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/10 hover:bg-white/20 text-slate-100 transition-colors shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            </button>

            <div className="relative" ref={menuContainerRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Open menu"
                title="Menu"
                className={`w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-xl border transition-colors shrink-0 ${
                  menuOpen
                    ? 'border-indigo-400/60 bg-white/20 text-white'
                    : 'border-white/15 bg-white/10 hover:bg-white/20 text-slate-100'
                }`}
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label="Actions menu"
                  className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/90 shadow-2xl shadow-slate-950/25 p-2 space-y-1.5 z-50"
                >
                  {proLicense ? (
                    <div
                      title={`Valid until ${proLicense.expiryDate}`}
                      className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300"
                    >
                      <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">
                          Pro Member: {proLicense.customerName}
                        </p>
                        <p className="text-[11px] opacity-80 truncate">
                          Valid until {proLicense.expiryDate}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenUpgrade();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 text-slate-950 font-bold text-xs sm:text-sm hover:brightness-105 active:scale-[0.99] transition-all shadow-sm shadow-amber-500/20 text-left"
                    >
                      <Crown className="w-4 h-4 shrink-0 fill-slate-950/15" />
                      <span>Upgrade to Pro</span>
                    </button>
                  )}

                  {showInstallButton && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onInstallClick();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[42px] rounded-xl text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs sm:text-sm transition-colors text-left"
                    >
                      <Download className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>Install App</span>
                    </button>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onStartNew();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 min-h-[42px] rounded-xl text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs sm:text-sm transition-colors text-left"
                  >
                    <Plus className="w-4 h-4 text-slate-900 dark:text-white shrink-0" />
                    <span>New Quote</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tablet/Mobile Pro Member Header Strip */}
        {proLicense && (
          <div className="md:hidden bg-slate-950/50 border-t border-white/10 px-4 py-1 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-emerald-300">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">Pro Member: {proLicense.customerName}</span>
          </div>
        )}
      </header>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
      >
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => {
            const isActive = activeScreen === item.id;
            const Icon =
              item.id === 'create'
                ? Mic
                : item.id === 'edit'
                ? FileEdit
                : item.id === 'preview'
                ? Printer
                : Building2;

            return (
              <button
                key={item.id}
                type="button"
                disabled={item.disabled}
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center min-h-[44px] px-1 transition-colors ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                    : item.disabled
                    ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.25]' : 'stroke-[1.75]'}`} />
                <span className="text-[11px] leading-tight mt-1 whitespace-nowrap truncate max-w-full">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
