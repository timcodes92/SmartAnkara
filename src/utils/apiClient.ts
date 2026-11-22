import type { CurrencyCode, DocType, OutputLanguage } from '../types';

export function stripMarkdownCodeFences(raw: string): string {
  let text = raw.trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }
  return text;
}

export function parseJsonWithFenceStrip<T = Record<string, unknown>>(raw: string): T {
  const cleaned = stripMarkdownCodeFences(raw);
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error('Unexpected response format. Please try again.');
  }
}

function getClientEnvKey(): string {
  const env = import.meta.env as Record<string, string | undefined>;
  return (env.VITE_GEMINI_API_KEY || env.GEMINI_API_KEY || '').trim();
}

async function parseApiResponse<T>(response: Response): Promise<{ ok: boolean; isHtml: boolean; data: T | null; errorText?: string }> {
  const text = await response.text();
  const trimmed = text.trim();
  const isHtml =
    trimmed.startsWith('<!') ||
    trimmed.toLowerCase().startsWith('<html') ||
    (response.headers.get('content-type') || '').includes('text/html');

  if (isHtml) {
    return { ok: false, isHtml: true, data: null, errorText: 'Backend endpoint returned HTML instead of JSON.' };
  }

  if (!trimmed) {
    return { ok: false, isHtml: false, data: null, errorText: 'Empty response from server.' };
  }

  try {
    const parsed = parseJsonWithFenceStrip<T>(trimmed);
    return { ok: response.ok, isHtml: false, data: parsed };
  } catch {
    return {
      ok: false,
      isHtml: false,
      data: null,
      errorText: 'Received invalid response format. Please try again.',
    };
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

export async function generateDocumentRequest(params: {
  notes: string;
  docType: DocType;
  currency: CurrencyCode;
  outputLanguage: OutputLanguage;
  businessName: string;
}): Promise<GeneratedDocPayload> {
  const apiRes = await fetch('/api/generate-document', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const parsed = await parseApiResponse<GeneratedDocPayload & { error?: string }>(apiRes);

  if (parsed.ok && parsed.data && !parsed.data.error) {
    return parsed.data;
  }

  // Fallback to direct Gemini 2.5 Flash REST call only if static host served HTML/404 and client key is configured
  const clientKey = getClientEnvKey();
  if ((parsed.isHtml || apiRes.status === 404) && clientKey) {
    const languageLabel = params.outputLanguage === 'sw' ? 'Swahili (Kiswahili)' : 'English';
    const docLabel =
      params.docType === 'invoice'
        ? params.outputLanguage === 'sw'
          ? 'Ankara (Invoice)'
          : 'Invoice'
        : params.outputLanguage === 'sw'
          ? 'Makadirio ya Bei (Quotation)'
          : 'Quotation';

    const prompt = `Convert these rough job notes into a JSON ${docLabel} in ${languageLabel} using currency ${params.currency}.
Return ONLY valid JSON with keys: clientName (string), clientPhone (string), jobTitle (string), items (array of {description, quantity, unitPrice}), documentNotes (string), whatsappMessage (string).
Convert Swahili amounts (elfu=1000, laki=100000, milioni=1000000) accurately.
${params.businessName ? `Business Name: ${params.businessName}\n` : ''}Notes:\n${params.notes.trim()}`;

    const directRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${encodeURIComponent(clientKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    const directParsed = await parseApiResponse<{
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      error?: { message?: string };
    }>(directRes);

    if (!directParsed.ok || !directParsed.data) {
      throw new Error(directParsed.errorText || 'Unable to generate document right now.');
    }
    if (directParsed.data.error?.message) {
      throw new Error(directParsed.data.error.message);
    }

    const modelText =
      directParsed.data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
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

  throw new Error(
    parsed.data?.error ||
      parsed.errorText ||
      'Unable to generate document right now. Please try again.'
  );
}

export async function transcribeAudioRequest(
  audioBase64: string,
  mimeType: string
): Promise<string> {
  const apiRes = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType }),
  });

  const parsed = await parseApiResponse<{ transcript?: string; error?: string }>(apiRes);

  if (parsed.ok && parsed.data?.transcript) {
    return parsed.data.transcript;
  }

  const clientKey = getClientEnvKey();
  if ((parsed.isHtml || apiRes.status === 404) && clientKey) {
    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    const safeMime = mimeType.startsWith('audio/') ? mimeType.split(';')[0] : 'audio/webm';
    const directRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-transcribe:generateContent?key=${encodeURIComponent(clientKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                { inlineData: { mimeType: safeMime, data: cleanBase64 } },
                {
                  text: 'Transcribe this voice note accurately (Swahili, English, or mixed Swahili-English). Output only the clean transcription text.',
                },
              ],
            },
          ],
        }),
      }
    );

    const directParsed = await parseApiResponse<{
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      error?: { message?: string };
    }>(directRes);

    const transcript =
      directParsed.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    if (transcript) return transcript;
  }

  throw new Error(
    parsed.data?.error ||
      parsed.errorText ||
      'Could not transcribe voice note. Please try again or type your notes.'
  );
}
