import { useEffect, useState } from 'react';
import { TopNav } from './components/TopNav';
import { CreateScreen } from './components/CreateScreen';
import { EditDocumentScreen } from './components/EditDocumentScreen';
import { PreviewExportScreen } from './components/PreviewExportScreen';
import { BusinessSettingsScreen } from './components/BusinessSettingsScreen';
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

const BUSINESS_STORAGE_KEY = 'smartankara_business_v1';
const DOCUMENTS_STORAGE_KEY = 'smartankara_documents_v1';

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

export default function App() {
  const [businessSettings, setBusinessSettings] = useState<BusinessSettings>(loadBusinessSettings);
  const [recentDocuments, setRecentDocuments] = useState<QuoteDocument[]>(loadRecentDocuments);

  const [activeScreen, setActiveScreen] = useState<ActiveScreen>('create');
  const [docType, setDocType] = useState<DocType>('quotation');
  const [currency, setCurrency] = useState<CurrencyCode>(businessSettings.defaultCurrency || 'TZS');
  const [outputLanguage, setOutputLanguage] = useState<OutputLanguage>(
    businessSettings.defaultLanguage || 'en'
  );
  const [rawNotes, setRawNotes] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [activeDocument, setActiveDocument] = useState<QuoteDocument | null>(null);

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
    if (!rawNotes.trim()) {
      setErrorMessage('Please record a voice note or type your rough job notes first.');
      return;
    }

    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/generate-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: rawNotes,
          docType,
          currency,
          outputLanguage,
          businessName: businessSettings.businessName,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not build document. Please try again.');
      }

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
  }

  function handleStartNew() {
    setRawNotes('');
    setErrorMessage(null);
    setCurrency(businessSettings.defaultCurrency || 'TZS');
    setOutputLanguage(businessSettings.defaultLanguage || 'en');
    setActiveScreen('create');
  }

  function handleOpenRecent(doc: QuoteDocument) {
    setActiveDocument(doc);
    setActiveScreen('edit');
  }

  function handleDeleteRecent(id: string) {
    setRecentDocuments((prev) => prev.filter((d) => d.id !== id));
    if (activeDocument?.id === id) {
      setActiveDocument(null);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 pb-20 md:pb-8">
      <TopNav
        activeScreen={activeScreen}
        hasDocument={Boolean(activeDocument)}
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
            onChangeDocType={setDocType}
            onChangeCurrency={setCurrency}
            onChangeOutputLanguage={setOutputLanguage}
            onChangeNotes={setRawNotes}
            onGenerate={handleGenerateDocument}
            onOpenRecent={handleOpenRecent}
            onDeleteRecent={handleDeleteRecent}
            onClearError={() => setErrorMessage(null)}
          />
        )}

        {activeScreen === 'edit' && activeDocument && (
          <EditDocumentScreen
            document={activeDocument}
            business={businessSettings}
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
            onSaveSettings={setBusinessSettings}
          />
        )}
      </main>
    </div>
  );
}
