import type { CurrencyCode, DocType, OutputLanguage } from '../types';

export function stripMarkdownCodeFences(raw: string): string {
  return raw
    .replace(/```json/gi, '')
    .replace(/```/g, '')
    .trim();
}

export function parseJsonWithFenceStrip<T = Record<string, unknown>>(raw: string): T {
  const cleaned = stripMarkdownCodeFences(raw);
  try {
    return JSON.parse(cleaned) as T;
  } catch (err) {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw err instanceof Error ? err : new Error(String(err));
  }
}

export interface GeneratedDocPayload {
  clientName: string;
  clientPhone: string;
  jobTitle: string;
  items: Array<{ description: string; quantity: number; unitPrice: number }>;
  documentNotes: string;
  whatsappMessage: string;
}

interface GeminiRestResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  error?: { code?: number; message?: string; status?: string };
}

async function fetchGeminiRest(
  apiKey: string,
  model: string,
  body: Record<string, unknown>
): Promise<{ status: number; data: GeminiRestResponse; rawText: string }> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  const rawText = await res.text();
  let data: GeminiRestResponse = {};
  try {
    data = parseJsonWithFenceStrip<GeminiRestResponse>(rawText);
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : rawText || `HTTP ${res.status}`);
  }

  return { status: res.status, data, rawText };
}

async function generateViaDirectRest(
  apiKey: string,
  params: {
    notes: string;
    docType: DocType;
    currency: CurrencyCode;
    outputLanguage: OutputLanguage;
    businessName: string;
  }
): Promise<GeneratedDocPayload> {
  const languageMap: Record<OutputLanguage, string> = {
    en: 'English',
    ar: 'Arabic (العربية)',
    zh: 'Chinese (Simplified Chinese / 中文)',
    fr: 'French (Français)',
    es: 'Spanish (Español)',
    pt: 'Portuguese (Português)',
    hi: 'Hindi (हिन्दी)',
    de: 'German (Deutsch)',
    ja: 'Japanese (日本語)',
    sw: 'Swahili (Kiswahili)',
  };
  const languageLabel = languageMap[params.outputLanguage] || 'English';
  const docLabel = params.docType === 'invoice' ? 'Invoice' : 'Quotation';

  const prompt = `Convert rough job notes from any language into JSON ${docLabel} written in ${languageLabel} (${params.currency}) with keys: clientName, clientPhone, jobTitle, items ([{description, quantity, unitPrice}]), documentNotes, whatsappMessage. Convert spoken/colloquial numbers accurately (k=1000, elfu=1000, laki=100000, million=1000000). Separate labor/installation/transport items. unitPrice is per unit (0 if unpriced).${params.businessName ? ` Business: ${params.businessName}.` : ''}\nNotes: ${params.notes.trim()}`;

  let result = await fetchGeminiRest(apiKey, 'gemini-2.5-flash', {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

  if (result.status === 404 || result.data.error?.status === 'NOT_FOUND') {
    result = await fetchGeminiRest(apiKey, 'gemini-3.1-flash-lite', {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        thinkingConfig: { thinkingLevel: 'MINIMAL' },
      },
    });
  }

  if (result.data.error?.message) {
    throw new Error(result.data.error.message);
  }
  if (result.status < 200 || result.status >= 300) {
    throw new Error(`Request failed with status ${result.status}`);
  }

  const modelText = result.data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const docJson = parseJsonWithFenceStrip<Partial<GeneratedDocPayload>>(modelText);
  const items = Array.isArray(docJson.items)
    ? docJson.items.map((item) => ({
        description: String(item.description || 'Service / Material').trim(),
        quantity: Number(item.quantity) > 0 ? Number(item.quantity) : 1,
        unitPrice: Number(item.unitPrice) >= 0 ? Number(item.unitPrice) : 0,
      }))
    : [];

  return {
    clientName: String(docJson.clientName || '').trim(),
    clientPhone: String(docJson.clientPhone || '').trim(),
    jobTitle: String(docJson.jobTitle || '').trim(),
    items:
      items.length > 0
        ? items
        : [{ description: params.notes.trim().slice(0, 80), quantity: 1, unitPrice: 0 }],
    documentNotes: String(docJson.documentNotes || '').trim(),
    whatsappMessage: String(docJson.whatsappMessage || '').trim(),
  };
}

export async function generateDocumentRequest(params: {
  notes: string;
  docType: DocType;
  currency: CurrencyCode;
  outputLanguage: OutputLanguage;
  businessName: string;
}): Promise<GeneratedDocPayload> {
  const apiKey = (import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY || '').trim();
  if (apiKey) {
    return generateViaDirectRest(apiKey, params);
  }

  const apiRes = await fetch('/api/generate-document', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const text = await apiRes.text();
  const trimmed = text.trim();
  const isHtml =
    trimmed.startsWith('<!') ||
    trimmed.toLowerCase().startsWith('<html') ||
    (apiRes.headers.get('content-type') || '').includes('text/html');

  if (isHtml) {
    throw new Error('API key is missing in VITE_GEMINI_API_KEY / GEMINI_API_KEY and /api returned HTML.');
  }

  const data = parseJsonWithFenceStrip<GeneratedDocPayload & { error?: string }>(trimmed || '{}');
  if (!apiRes.ok || data.error) {
    throw new Error(data.error || `Request failed with status ${apiRes.status}`);
  }

  return data;
}

export async function transcribeAudioRequest(
  audioBase64: string,
  mimeType: string
): Promise<string> {
  const apiKey = (import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY || '').trim();
  if (apiKey) {
    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    const safeMime = mimeType.startsWith('audio/') ? mimeType.split(';')[0] : 'audio/webm';
    let result = await fetchGeminiRest(apiKey, 'gemini-2.5-flash', {
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { mimeType: safeMime, data: cleanBase64 } },
            {
              text: 'Transcribe this voice note accurately in any spoken language or mix of languages (English, Arabic, Chinese, French, Spanish, Portuguese, Hindi, German, Japanese, Swahili, etc.). Output only the clean transcription text.',
            },
          ],
        },
      ],
      generationConfig: {
        thinkingConfig: { thinkingBudget: 0 },
      },
    });

    if (result.status === 404 || result.data.error?.status === 'NOT_FOUND') {
      result = await fetchGeminiRest(apiKey, 'gemini-3.5-transcribe', {
        contents: [
          {
            role: 'user',
            parts: [
              { inlineData: { mimeType: safeMime, data: cleanBase64 } },
              {
                text: 'Transcribe this voice note accurately in any spoken language or mix of languages (English, Arabic, Chinese, French, Spanish, Portuguese, Hindi, German, Japanese, Swahili, etc.). Output only the clean transcription text.',
              },
            ],
          },
        ],
      });
    }

    if (result.data.error?.message) {
      throw new Error(result.data.error.message);
    }

    const transcript = result.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    if (!transcript) {
      throw new Error('Could not detect speech in the audio recording.');
    }
    return transcript;
  }

  const apiRes = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType }),
  });

  const text = await apiRes.text();
  const trimmed = text.trim();
  const isHtml =
    trimmed.startsWith('<!') ||
    trimmed.toLowerCase().startsWith('<html') ||
    (apiRes.headers.get('content-type') || '').includes('text/html');

  if (isHtml) {
    throw new Error('API key is missing in VITE_GEMINI_API_KEY / GEMINI_API_KEY and /api returned HTML.');
  }

  const data = parseJsonWithFenceStrip<{ transcript?: string; error?: string }>(trimmed || '{}');
  if (!apiRes.ok || data.error) {
    throw new Error(data.error || `Request failed with status ${apiRes.status}`);
  }
  if (!data.transcript) {
    throw new Error('No transcription returned.');
  }

  return data.transcript;
}
