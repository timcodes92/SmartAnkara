import { useEffect, useRef, useState } from 'react';
import { TopNav } from './components/TopNav';
import { CreateScreen } from './components/CreateScreen';
import { EditDocumentScreen } from './components/EditDocumentScreen';
import { PreviewExportScreen } from './components/PreviewExportScreen';
import { BusinessSettingsScreen } from './components/BusinessSettingsScreen';
import { UpgradeProModal } from './components/UpgradeProModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { InstallAppModal } from './components/InstallAppModal';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  DEFAULT_BUSINESS_SETTINGS,
  type ActiveScreen,
  type BusinessSettings,
  type CurrencyCode,
  type DocType,
  type OutputLanguage,
  type QuoteDocument,
} from './types';
import {
  createNewItemId,
  generateDocNumber,
  getFutureIso,
  getTodayIso,
} from './utils/formatters';
import { getTranslations } from './i18n/translations';
import { generateDocumentRequest } from './utils/apiClient';
import {
  FREE_USAGE_LIMIT,
  isProLicenseActive,
  loadProLicense,
  loadUsageCount,
  saveProLicense,
  saveUsageCount,
  type ProLicense,
} from './utils/licensing';

const BUSINESS_STORAGE_KEY = 'smartankara_business_v1';
const DOCUMENTS_STORAGE_KEY = 'smartankara_documents_v1';
const THEME_STORAGE_KEY = 'timquote_theme_v1';
const LANG_STORAGE_KEY = 'timquote_lang_v1';

function loadBusinessSettings(): BusinessSettings {
  try {
    const raw = localStorage.getItem(BUSINESS_STORAGE_KEY);
    if (!raw) return DEFAULT_BUSINESS_SETTINGS;
    return { ...DEFAULT_BUSINESS_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_BUSINESS_SETTINGS;
  }
}

function loadRecentDocuments(): QuoteDocument[] {
  try {
    const raw = localStorage.getItem(DOCUMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadInitialDarkMode(): boolean {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return false;
  } catch {
    return false;
  }
}

function loadInitialLanguage(fallback: OutputLanguage): OutputLanguage {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY) as OutputLanguage | null;
    if (saved) return saved;
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

export default function App() {
  const [businessSettings, setBusinessSettings] = useState<BusinessSettings>(loadBusinessSettings);
  const [recentDocuments, setRecentDocuments] = useState<QuoteDocument[]>(loadRecentDocuments);
  const [isDark, setIsDark] = useState<boolean>(loadInitialDarkMode);

  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('create');
  const [docType, setDocType] = useState<DocType>('quotation');
  const [currency, setCurrency] = useState<CurrencyCode>(businessSettings.defaultCurrency || 'TZS');
  const [outputLanguage, setOutputLanguage] = useState<OutputLanguage>(() =>
    loadInitialLanguage(businessSettings.defaultLanguage || 'en')
  );
  const t = getTranslations(outputLanguage);
  const [rawNotes, setRawNotes] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeDocument, setActiveDocument] = useState<QuoteDocument | null>(null);
  const [usageCount, setUsageCount] = useState<number>(loadUsageCount);
  const [proLicense, setProLicense] = useState<ProLicense | null>(loadProLicense);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const { isInstalled, triggerInstall } = usePWAInstall();
  const footerTapTimestampsRef = useRef<number[]>([]);

  function handleFooterCopyrightTap() {
    const now = Date.now();
    const recentTaps = footerTapTimestampsRef.current.filter((ts) => now - ts <= 3000);
    recentTaps.push(now);
    if (recentTaps.length >= 5) {
      footerTapTimestampsRef.current = [];
      setShowAdminModal(true);
    } else {
      footerTapTimestampsRef.current = recentTaps;
    }
  }

  const proActive = isProLicenseActive(proLicense);
  const freeUsesRemaining = proActive ? null : Math.max(0, FREE_USAGE_LIMIT - usageCount);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = outputLanguage;
    root.dir = outputLanguage === 'ar' ? 'rtl' : 'ltr';
    root.dataset.appLang = outputLanguage;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, outputLanguage);
    } catch {
      // Ignore storage errors
    }
  }, [outputLanguage]);

  useEffect(() => {
    try {
      localStorage.setItem(BUSINESS_STORAGE_KEY, JSON.stringify(businessSettings));
    } catch {
      // Ignore storage quota errors
    }
  }, [businessSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(DOCUMENTS_STORAGE_KEY, JSON.stringify(recentDocuments.slice(0, 15)));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentDocuments]);

  function upsertRecentDocument(doc: QuoteDocument) {
    setRecentDocuments((prev) => {
      const filtered = prev.filter((item) => item.id !== doc.id);
      return [doc, ...filtered].slice(0, 15);
    });
  }

  async function handleGenerateDocument() {
    if (!proActive && usageCount >= FREE_USAGE_LIMIT) {
      setShowUpgradeModal(true);
      return;
    }

    if (!rawNotes.trim()) {
      setErrorMessage(t.create.errorEnterNotes);
      return;
    }

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const data = await generateDocumentRequest({
        notes: rawNotes,
        docType,
        currency,
        outputLanguage,
        businessName: businessSettings.businessName,
      });

      const items = Array.isArray(data.items)
        ? data.items.map((item: { description?: string; quantity?: number; unitPrice?: number }) => ({
            id: createNewItemId(),
            description: String(item.description || 'Service / Material'),
            quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1,
            unitPrice: Number(item.unitPrice) >= 0 ? Number(item.unitPrice) : 0,
          }))
        : [];

      const created: QuoteDocument = {
        id: `doc_${Date.now()}`,
        docType,
        docNumber: generateDocNumber(docType, outputLanguage),
        issueDate: getTodayIso(),
        validOrDueDate: getFutureIso(docType === 'quotation' ? 14 : 7),
        currency,
        outputLanguage,
        clientName: String(data.clientName || ''),
        clientPhone: String(data.clientPhone || ''),
        jobTitle: String(data.jobTitle || ''),
        items:
          items.length > 0
            ? items
            : [{ id: createNewItemId(), description: rawNotes.trim(), quantity: 1, unitPrice: 0 }],
        taxRate: 0,
        discount: 0,
        documentNotes: String(data.documentNotes || ''),
        whatsappMessage: String(data.whatsappMessage || ''),
        rawNotes,
        createdAt: new Date().toISOString(),
      };

      setActiveDocument(created);
      upsertRecentDocument(created);
      setActiveScreen('edit');
      if (!proActive) {
        const nextCount = usageCount + 1;
        setUsageCount(nextCount);
        saveUsageCount(nextCount);
        if (nextCount >= FREE_USAGE_LIMIT) {
          setShowUpgradeModal(true);
        }
      }
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to generate document right now. Please try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  }

  function handleUpdateActiveDocument(updated: QuoteDocument) {
    setActiveDocument(updated);
    upsertRecentDocument(updated);
    if (updated.outputLanguage && updated.outputLanguage !== outputLanguage) {
      setOutputLanguage(updated.outputLanguage);
    }
  }

  function handleSaveBusinessSettings(updated: BusinessSettings) {
    setBusinessSettings(updated);
    if (updated.defaultLanguage && updated.defaultLanguage !== outputLanguage) {
      setOutputLanguage(updated.defaultLanguage);
    }
  }

  function handleStartNew() {
    setRawNotes('');
    setErrorMessage(null);
    setCurrency(businessSettings.defaultCurrency || 'TZS');
    setActiveScreen('create');
  }

  function handleOpenRecent(doc: QuoteDocument) {
    setActiveDocument(doc);
    if (doc.outputLanguage && doc.outputLanguage !== outputLanguage) {
      setOutputLanguage(doc.outputLanguage);
    }
    setActiveScreen('edit');
  }

  function handleDeleteRecent(id: string) {
    setRecentDocuments((prev) => prev.filter((d) => d.id !== id));
    if (activeDocument?.id === id) {
      setActiveDocument(null);
    }
  }

  function handleProUnlocked(license: ProLicense) {
    saveProLicense(license);
    setProLicense(license);
    setShowUpgradeModal(false);
  }

  async function handleInstallClick() {
    const outcome = await triggerInstall();
    if (outcome === 'unavailable') {
      setShowInstallModal(true);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#FFF5F8] via-[#FDF2F8] to-[#FCE7F3] dark:from-[#050811] dark:via-[#090F1D] dark:to-[#0F172A] text-slate-900 dark:text-slate-100 pb-20 lg:pb-6 transition-colors">
      <TopNav
        activeScreen={activeScreen}
        hasDocument={Boolean(activeDocument)}
        proLicense={proActive ? proLicense : null}
        showInstallButton={!isInstalled}
        isDark={isDark}
        lang={outputLanguage}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onOpenUpgrade={() => setShowUpgradeModal(true)}
        onInstallClick={handleInstallClick}
        onNavigate={(screen) => {
          if ((screen === 'edit' || screen === 'preview') && !activeDocument) return;
          setActiveScreen(screen);
        }}
        onStartNew={handleStartNew}
      />

      <main className="flex-1">
        {activeScreen === 'create' && (
          <CreateScreen
            docType={docType}
            currency={currency}
            outputLanguage={outputLanguage}
            notes={rawNotes}
            isGenerating={isGenerating}
            errorMessage={errorMessage}
            recentDocuments={recentDocuments}
            freeUsesRemaining={freeUsesRemaining}
            isDark={isDark}
            onSetDarkMode={setIsDark}
            onChangeDocType={setDocType}
            onChangeCurrency={setCurrency}
            onChangeOutputLanguage={setOutputLanguage}
            onChangeNotes={setRawNotes}
            onGenerate={handleGenerateDocument}
            onOpenRecent={handleOpenRecent}
            onDeleteRecent={handleDeleteRecent}
            onClearError={() => setErrorMessage(null)}
            onOpenUpgrade={() => setShowUpgradeModal(true)}
          />
        )}

        {activeScreen === 'edit' && activeDocument && (
          <EditDocumentScreen
            document={activeDocument}
            business={businessSettings}
            lang={outputLanguage}
            onChangeDocument={handleUpdateActiveDocument}
            onGoToPreview={() => setActiveScreen('preview')}
            onBackToCreate={() => setActiveScreen('create')}
          />
        )}

        {activeScreen === 'preview' && activeDocument && (
          <PreviewExportScreen
            document={activeDocument}
            business={businessSettings}
            onBackToEdit={() => setActiveScreen('edit')}
            onGoToSettings={() => setActiveScreen('settings')}
          />
        )}

        {activeScreen === 'settings' && (
          <BusinessSettingsScreen
            settings={businessSettings}
            lang={outputLanguage}
            onSaveSettings={handleSaveBusinessSettings}
          />
        )}
      </main>

      <footer className="no-print border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-center text-xs text-slate-400 dark:text-slate-500">
          <span
            onClick={handleFooterCopyrightTap}
            className="select-none cursor-default"
          >
            {t.footer.rights}
          </span>
        </div>
      </footer>

      <UpgradeProModal
        isOpen={showUpgradeModal}
        isLimitReached={!proActive && usageCount >= FREE_USAGE_LIMIT}
        onClose={() => setShowUpgradeModal(false)}
        onUnlocked={handleProUnlocked}
      />

      <AdminPanelModal
        isOpen={showAdminModal}
        onClose={() => setShowAdminModal(false)}
      />

      <InstallAppModal
        isOpen={showInstallModal}
        lang={outputLanguage}
        onClose={() => setShowInstallModal(false)}
      />
    </div>
  );
}
