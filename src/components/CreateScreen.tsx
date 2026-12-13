import { useEffect, useRef, useState } from 'react';
import {
  Mic,
  Square,
  FileText,
  ArrowRight,
  Loader2,
  Trash2,
  Upload,
  Clock,
  AlertCircle,
  Crown,
  Sun,
  Moon,
} from 'lucide-react';
import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_LANGUAGES,
  type CurrencyCode,
  type DocType,
  type OutputLanguage,
  type QuoteDocument,
} from '../types';
import { formatMoney, calculateTotals } from '../utils/formatters';
import { transcribeAudioRequest } from '../utils/apiClient';

interface CreateScreenProps {
  docType: DocType;
  currency: CurrencyCode;
  outputLanguage: OutputLanguage;
  notes: string;
  isGenerating: boolean;
  errorMessage: string | null;
  recentDocuments: QuoteDocument[];
  freeUsesRemaining: number | null;
  isDark: boolean;
  onSetDarkMode: (dark: boolean) => void;
  onChangeDocType: (type: DocType) => void;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onChangeOutputLanguage: (lang: OutputLanguage) => void;
  onChangeNotes: (notes: string) => void;
  onGenerate: () => void;
  onOpenRecent: (doc: QuoteDocument) => void;
  onDeleteRecent: (id: string) => void;
  onClearError: () => void;
  onOpenUpgrade: () => void;
}

const SAMPLE_NOTES: { label: string; docType: DocType; text: string }[] = [
  {
    label: 'Electrical Wiring (English)',
    docType: 'quotation',
    text: 'Quote for Northgate Apartments (Alex Morgan, +1 555 220 3300). Two-room electrical rewiring: 2 cable rolls at 65,000 each, 6 double wall sockets at 8,500 each, 1 main breaker switch 35,000, and installation labor 150,000.',
  },
  {
    label: 'Plumbing Repair (English)',
    docType: 'invoice',
    text: 'Invoice for Oakwood Bistro. Kitchen and bathroom pipe repair: 4 PVC pipes at 12,000 each, 2 chrome water taps at 25,000 each, 1 pipe sealant 8,000, transport fee 15,000, plumbing labor 80,000.',
  },
  {
    label: 'Web & Design (English)',
    docType: 'quotation',
    text: 'Quote for Skyline Studios. Brand logo refresh $180, responsive 5-page company website $450, domain and hosting setup 1 year $65.',
  },
];

export function CreateScreen({
  docType,
  currency,
  outputLanguage,
  notes,
  isGenerating,
  errorMessage,
  recentDocuments,
  freeUsesRemaining,
  isDark,
  onSetDarkMode,
  onChangeDocType,
  onChangeCurrency,
  onChangeOutputLanguage,
  onChangeNotes,
  onGenerate,
  onOpenRecent,
  onDeleteRecent,
  onClearError,
  onOpenUpgrade,
}: CreateScreenProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>([0.15, 0.2, 0.15, 0.25, 0.15, 0.2, 0.15]);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      cleanupRecordingResources();
    };
  }, []);

  function cleanupRecordingResources() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }

  async function transcribeAudioBlob(blob: Blob) {
    setIsTranscribing(true);
    setMicError(null);
    onClearError();
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read audio recording'));
        reader.readAsDataURL(blob);
      });

      const transcript = await transcribeAudioRequest(
        base64,
        blob.type || 'audio/webm'
      );
      if (transcript) {
        onChangeNotes(notes.trim() ? `${notes.trim()}\n${transcript}` : transcript);
      }
    } catch (err: unknown) {
      setMicError(
        err instanceof Error
          ? err.message
          : 'Unable to transcribe audio. Please type or paste your notes below.'
      );
    } finally {
      setIsTranscribing(false);
    }
  }

  async function startRecording() {
    setMicError(null);
    onClearError();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(
        'Microphone recording is not supported in this browser. You can type or upload an audio clip instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const recordedMime = recorder.mimeType || supportedMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: recordedMime });
        cleanupRecordingResources();
        if (blob.size > 0) {
          void transcribeAudioBlob(blob);
        }
      };

      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const audioCtx = new AudioContextClass();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 32;
        source.connect(analyser);
        const buffer = new Uint8Array(analyser.frequencyBinCount);

        const updateLevels = () => {
          analyser.getByteFrequencyData(buffer);
          const bars = [0, 1, 2, 3, 4, 5, 6].map((idx) => {
            const val = buffer[idx % buffer.length] || 0;
            return Math.max(0.18, Math.min(1, val / 180));
          });
          setAudioLevels(bars);
          rafRef.current = window.requestAnimationFrame(updateLevels);
        };
        rafRef.current = window.requestAnimationFrame(updateLevels);
      } catch {
        // Fallback if Web Audio visualizer is blocked
      }

      recorder.start(250);
      setRecordingSeconds(0);
      setIsRecording(true);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupRecordingResources();
      setMicError(
        'Microphone permission was denied or unavailable. Please allow mic access or type your notes.'
      );
    }
  }

  function stopRecording() {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupRecordingResources();
    }
    setIsRecording(false);
  }

  function handleAudioUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    void transcribeAudioBlob(file);
  }

  const formattedTimer = `${String(Math.floor(recordingSeconds / 60)).padStart(2, '0')}:${String(
    recordingSeconds % 60
  ).padStart(2, '0')}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Eye-Catching Upgrade to Pro Dashboard Banner (only when on free tier) */}
      {freeUsesRemaining !== null && (
        <div className="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#1E1B4B] text-white p-4 sm:p-5 shadow-lg shadow-slate-900/15 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-display font-bold text-sm sm:text-base text-white">
                TimQuote Pro · Unlimited Quotes &amp; Invoices
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300">
              {freeUsesRemaining > 0
                ? `${freeUsesRemaining} of 2 free documents left · Unlock unlimited access for TZS 10,000 / month.`
                : 'You have used your 2 free documents · Upgrade now for unlimited quotes, invoices & print-ready PDFs.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenUpgrade}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 text-slate-950 font-bold text-xs sm:text-sm hover:brightness-105 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 shadow-md shadow-amber-500/25"
          >
            <Crown className="w-4 h-4 shrink-0" />
            <span>Upgrade to Pro</span>
          </button>
        </div>
      )}

      {/* Page Title & Quick Context */}
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-white text-balance">
          Create a Professional Quote or Invoice
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl">
          Speak or type your job notes in any language. TimQuote turns them into itemized quotations, invoices, and print-ready PDFs.
        </p>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Primary Column: Document Type + Glowing Voice Recorder + Job Notes */}
        <div className="lg:col-span-7 space-y-5">
          {/* Document Type Segmented Switch */}
          <div className="bg-white/95 dark:bg-slate-900/95 border border-pink-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm shadow-slate-900/5">
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
              Document Type
            </label>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-pink-50/70 dark:bg-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => onChangeDocType('quotation')}
                className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all leading-tight ${
                  docType === 'quotation'
                    ? 'bg-gradient-to-r from-[#0F172A] to-[#1E293B] dark:from-indigo-600 dark:to-blue-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                Quotation (عرض سعر · 报价单)
              </button>
              <button
                type="button"
                onClick={() => onChangeDocType('invoice')}
                className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all leading-tight ${
                  docType === 'invoice'
                    ? 'bg-gradient-to-r from-[#0F172A] to-[#1E293B] dark:from-indigo-600 dark:to-blue-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                Invoice (فاتورة · 发票)
              </button>
            </div>
          </div>

          {/* Glowing Voice Note Recorder Card */}
          <div className="bg-white/95 dark:bg-slate-900/95 border border-pink-100 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-sm shadow-slate-900/5">
            <div className="flex flex-col items-center text-center">
              <div className="relative inline-flex items-center justify-center my-2">
                {!isTranscribing && (
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 rounded-full pointer-events-none ${
                      isRecording
                        ? 'bg-red-500/35 mic-pulse-ring-fast'
                        : 'bg-indigo-500/25 dark:bg-indigo-400/25 mic-pulse-ring'
                    }`}
                  />
                )}
                {!isTranscribing && (
                  <span
                    aria-hidden="true"
                    className={`absolute -inset-2 rounded-full pointer-events-none blur-md transition-opacity ${
                      isRecording
                        ? 'bg-red-500/35'
                        : 'bg-indigo-500/20 dark:bg-indigo-400/25'
                    }`}
                  />
                )}

                <button
                  type="button"
                  disabled={isTranscribing}
                  onClick={isRecording ? stopRecording : startRecording}
                  aria-label={isRecording ? 'Stop recording voice note' : 'Record voice note'}
                  className={`relative z-10 w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/40 active:scale-[0.97] ${
                    isTranscribing
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-wait'
                      : isRecording
                      ? 'bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-xl shadow-red-600/35 ring-4 ring-red-200 dark:ring-red-900/60'
                      : 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#312E81] text-white hover:brightness-110 shadow-xl shadow-indigo-950/30 ring-4 ring-indigo-100 dark:ring-indigo-950/80'
                  }`}
                >
                  {isTranscribing ? (
                    <Loader2 className="w-9 h-9 animate-spin" />
                  ) : isRecording ? (
                    <Square className="w-8 h-8 fill-current" />
                  ) : (
                    <Mic className="w-10 h-10" />
                  )}
                </button>
              </div>

              <div className="mt-4">
                {isTranscribing ? (
                  <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                    Transcribing your voice note...
                  </p>
                ) : isRecording ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-center gap-3">
                      <span className="font-mono tabular-nums text-base font-semibold text-red-600 dark:text-red-400">
                        {formattedTimer}
                      </span>
                      <div className="flex items-end gap-1 h-5" aria-hidden="true">
                        {audioLevels.map((lvl, i) => (
                          <span
                            key={i}
                            className="w-1 bg-red-500 rounded-full transition-transform duration-75"
                            style={{
                              height: '100%',
                              transform: `scaleY(${lvl})`,
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Listening... Tap the red button to stop
                    </p>
                  </div>
                ) : (
                  <>
                    <p className="text-base font-semibold text-[#0F172A] dark:text-white">
                      Tap to Record Voice Note
                    </p>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Speak naturally in any language
                    </p>
                  </>
                )}
              </div>

              {/* Optional Audio File Upload */}
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 w-full flex items-center justify-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isRecording || isTranscribing}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload recorded audio file</span>
                </button>
              </div>

              {micError && (
                <div className="mt-3 w-full flex items-start gap-2 text-left bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 text-amber-900 dark:text-amber-200 rounded-xl p-3 text-xs sm:text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-400" />
                  <span>{micError}</span>
                </div>
              )}
            </div>
          </div>

          {/* Rough Notes Input Card */}
          <div className="bg-white/95 dark:bg-slate-900/95 border border-pink-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm shadow-slate-900/5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="job-notes-input"
                className="text-sm font-semibold text-[#0F172A] dark:text-white"
              >
                Rough Job Notes
              </label>
              {notes.trim() && (
                <button
                  type="button"
                  onClick={() => onChangeNotes('')}
                  className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 px-2 py-1 rounded transition-colors"
                >
                  Clear text
                </button>
              )}
            </div>

            <textarea
              id="job-notes-input"
              rows={5}
              value={notes}
              onChange={(e) => {
                onChangeNotes(e.target.value);
                if (errorMessage) onClearError();
              }}
              placeholder="Example: Kitchen and bathroom plumbing repair for Horizon Apartments (Alex Morgan). 4 PVC pipes at 12,000 each, 2 water taps at 25,000 each, labor 80,000..."
              className="w-full rounded-xl border border-pink-100 dark:border-slate-700 bg-pink-50/35 dark:bg-slate-800/80 px-3.5 py-3 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-colors resize-y"
            />

            {/* Quick Example Fillers */}
            <div className="mt-3">
              <span className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Try a sample job note:
              </span>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_NOTES.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      onChangeDocType(sample.docType);
                      onChangeNotes(sample.text);
                      if (sample.docType === 'quotation' && sample.text.includes('$')) {
                        onChangeCurrency('USD');
                      } else {
                        onChangeCurrency('TZS');
                      }
                      onClearError();
                    }}
                    className="px-3 py-1.5 min-h-[36px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 rounded-xl transition-colors text-left"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Options, Generate Action & Recent Documents */}
        <div className="lg:col-span-5 space-y-5">
          {/* Output Configuration */}
          <div className="bg-white/95 dark:bg-slate-900/95 border border-pink-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-5 shadow-sm shadow-slate-900/5">
            {/* Currency Selector (11 Currencies covering all 10 major languages) */}
            <div>
              <label
                htmlFor="currency-select"
                className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2"
              >
                Currency
              </label>
              <select
                id="currency-select"
                value={currency}
                onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
                className="w-full min-h-[46px] rounded-xl border border-pink-100 dark:border-slate-700 bg-pink-50/50 dark:bg-slate-950 dark:[color-scheme:dark] px-3.5 text-sm font-semibold text-[#0F172A] dark:text-white focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-colors"
              >
                {SUPPORTED_CURRENCIES.map((curr) => (
                  <option
                    key={curr.code}
                    value={curr.code}
                    className="bg-white text-slate-900 dark:bg-slate-950 dark:text-white"
                  >
                    {curr.code} — {curr.name} ({curr.symbol})
                  </option>
                ))}
              </select>
            </div>

            {/* Output Language Selector (10 Major Languages) & Quick Theme Toggle */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="output-language-select"
                  className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2"
                >
                  Output Language
                </label>
                <select
                  id="output-language-select"
                  value={outputLanguage}
                  onChange={(e) => onChangeOutputLanguage(e.target.value as OutputLanguage)}
                  className="w-full min-h-[46px] rounded-xl border border-pink-100 dark:border-slate-700 bg-pink-50/50 dark:bg-slate-950 dark:[color-scheme:dark] px-3.5 text-sm font-semibold text-[#0F172A] dark:text-white focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-indigo-500 transition-colors"
                >
                  {SUPPORTED_LANGUAGES.map((lang) => (
                    <option
                      key={lang.code}
                      value={lang.code}
                      className="bg-white text-slate-900 dark:bg-slate-950 dark:text-white"
                    >
                      {lang.label} ({lang.nativeLabel})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                  Background Mode
                </span>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-pink-50/70 dark:bg-slate-950 rounded-xl border border-pink-100/80 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onSetDarkMode(false)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                      !isDark
                        ? 'bg-white text-[#0F172A] shadow-sm border border-pink-200/80'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5 text-pink-500" />
                    <span>White</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetDarkMode(true)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
                      isDark
                        ? 'bg-slate-800 text-white shadow-sm border border-slate-700'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Dark</span>
                  </button>
                </div>
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-start gap-2 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-200 rounded-xl p-3 text-xs sm:text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Primary Generate CTA */}
            <button
              type="button"
              disabled={
                isGenerating ||
                isRecording ||
                isTranscribing ||
                (!notes.trim() && (freeUsesRemaining === null || freeUsesRemaining > 0))
              }
              onClick={onGenerate}
              className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#312E81] dark:from-indigo-600 dark:to-blue-600 text-white font-semibold text-sm sm:text-base hover:brightness-110 disabled:from-slate-200 disabled:to-slate-200 dark:disabled:from-slate-800 dark:disabled:to-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed active:scale-[0.99] transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-950/15"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-amber-300" />
                  <span className="animate-pulse">Inaandaa makadirio yako...</span>
                </>
              ) : (
                <>
                  <span>
                    {docType === 'invoice'
                      ? 'Generate Invoice (فاتورة · 发票)'
                      : 'Generate Quotation (عرض سعر · 报价单)'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {isGenerating && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-center justify-center gap-2.5 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-800/80 px-4 py-3 text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-indigo-200"
              >
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span className="animate-pulse">Inaandaa makadirio yako...</span>
              </div>
            )}

            {freeUsesRemaining !== null && (
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                <span>
                  {freeUsesRemaining > 0
                    ? `${freeUsesRemaining} of 2 free quotes/invoices left`
                    : 'Free limit reached (2 of 2 used)'}
                </span>
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="font-semibold text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
                >
                  Upgrade to Pro
                </button>
              </div>
            )}
          </div>

          {/* Recent Saved Drafts */}
          <div className="bg-white/95 dark:bg-slate-900/95 border border-pink-100 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-sm shadow-slate-900/5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <span>Recent Documents</span>
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {recentDocuments.length} saved
              </span>
            </div>

            {recentDocuments.length === 0 ? (
              <div className="text-center py-6 px-3 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <FileText className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  Your generated quotes and invoices will appear here for quick access.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentDocuments.slice(0, 5).map((doc) => {
                  const { grandTotal } = calculateTotals(doc.items, doc.taxRate, doc.discount);
                  return (
                    <div
                      key={doc.id}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenRecent(doc)}
                        className="min-w-0 flex-1 text-left group"
                      >
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                          {doc.clientName || doc.jobTitle || doc.docNumber}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {doc.docType === 'invoice' ? 'Invoice' : 'Quotation'} · {doc.docNumber} ·{' '}
                          <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200">
                            {formatMoney(grandTotal, doc.currency)}
                          </span>
                        </p>
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${doc.docNumber}`}
                        onClick={() => onDeleteRecent(doc.id)}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
