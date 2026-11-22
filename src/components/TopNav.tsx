import { FileEdit, Mic, Printer, Building2, Plus, ShieldCheck, Download } from 'lucide-react';
import type { ActiveScreen } from '../types';
import type { ProLicense } from '../utils/licensing';

interface TopNavProps {
  activeScreen: ActiveScreen;
  hasDocument: boolean;
  proLicense: ProLicense | null;
  showInstallButton: boolean;
  onInstallClick: () => void;
  onNavigate: (screen: ActiveScreen) => void;
  onStartNew: () => void;
}

export function TopNav({
  activeScreen,
  hasDocument,
  proLicense,
  showInstallButton,
  onInstallClick,
  onNavigate,
  onStartNew,
}: TopNavProps) {
  const navItems: { id: ActiveScreen; label: string; mobileLabel: string; disabled?: boolean }[] = [
    { id: 'create', label: 'Create', mobileLabel: 'Create' },
    { id: 'edit', label: 'Edit Items', mobileLabel: 'Edit', disabled: !hasDocument },
    { id: 'preview', label: 'Preview & PDF', mobileLabel: 'Preview', disabled: !hasDocument },
    { id: 'settings', label: 'Business Profile', mobileLabel: 'Business' },
  ];

  return (
    <>
      {/* Desktop & Mobile Top Header (3-zone contract) */}
      <header className="no-print sticky top-0 z-30 bg-[#0F2942] text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-6">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-lg py-1"
          >
            <span className="hidden sm:flex w-8 h-8 rounded-lg bg-white text-[#0F2942] font-display font-extrabold text-sm items-center justify-center tracking-tight shrink-0">
              SA
            </span>
            <span className="font-display font-bold text-base sm:text-lg tracking-tight text-white whitespace-nowrap shrink-0">
              SmartAnkara
            </span>
          </button>

          {/* Zone 2: Desktop single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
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
                      ? 'border-white text-white font-semibold'
                      : item.disabled
                      ? 'border-transparent text-slate-400/50 cursor-not-allowed'
                      : 'border-transparent text-slate-300 hover:text-white hover:border-white/40'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Pro status (when active) + Install App + New Quote */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {proLicense && (
              <span
                title={`Pro Member: ${proLicense.customerName} (Valid until ${proLicense.expiryDate})`}
                className="hidden lg:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200 whitespace-nowrap truncate max-w-[180px] mr-1"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
                <span className="truncate">Pro Member: {proLicense.customerName}</span>
              </span>
            )}
            {showInstallButton && (
              <button
                type="button"
                onClick={onInstallClick}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 active:scale-[0.98] text-white text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>Install App</span>
              </button>
            )}
            <button
              type="button"
              onClick={onStartNew}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-2 min-h-[40px] rounded-lg bg-white text-[#0F2942] hover:bg-slate-100 active:scale-[0.98] text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>New Quote</span>
            </button>
          </div>
        </div>

        {/* Tablet/Mobile Pro Member Header Strip */}
        {proLicense && (
          <div className="lg:hidden bg-[#0A1E30] border-t border-white/10 px-4 py-1 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
            <span className="truncate">Pro Member: {proLicense.customerName}</span>
          </div>
        )}
      </header>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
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
                    ? 'text-[#0F2942] font-semibold'
                    : item.disabled
                    ? 'text-slate-300 cursor-not-allowed'
                    : 'text-slate-500 hover:text-[#0F2942]'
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
