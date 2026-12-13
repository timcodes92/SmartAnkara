import "dotenv/config";
import express from "express";
import fs from "fs";
import { createServer as createHttpServer } from "http";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getServerApiKey(): string {
  const apiKey = (process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in environment variables.");
  }
  return apiKey;
}

function stripMarkdownCodeFences(raw: string): string {
  return raw
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
}

function parseJsonSafe<T = Record<string, unknown>>(raw: string): T {
  const stripped = stripMarkdownCodeFences(raw);
  try {
    return JSON.parse(stripped) as T;
  } catch (err) {
    const firstBrace = stripped.indexOf("{");
    const lastBrace = stripped.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw err instanceof Error ? err : new Error(String(err));
  }
}

interface GeminiRestResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  error?: { code?: number; message?: string; status?: string };
}

async function callGeminiRest(
  apiKey: string,
  model: string,
  body: Record<string, unknown>
): Promise<{ status: number; data: GeminiRestResponse }> {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "aistudio-build",
      },
      body: JSON.stringify(body),
    }
  );

  const rawText = await res.text();
  let data: GeminiRestResponse = {};
  try {
    data = parseJsonSafe<GeminiRestResponse>(rawText);
  } catch (err) {
    throw new Error(err instanceof Error ? err.message : rawText || `HTTP ${res.status}`);
  }

  return { status: res.status, data };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  // Health endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Transcribe voice note in any language via direct Gemini REST API
  app.post("/api/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body as {
        audioBase64?: string;
        mimeType?: string;
      };

      if (!audioBase64 || typeof audioBase64 !== "string") {
        return res.status(400).json({ error: "No audio recording was provided." });
      }

      const cleanBase64 = audioBase64.includes(",")
        ? audioBase64.split(",")[1]
        : audioBase64;

      const apiKey = getServerApiKey();
      const safeMime =
        typeof mimeType === "string" && mimeType.startsWith("audio/")
          ? mimeType.split(";")[0]
          : "audio/webm";

      const parts = [
        {
          inlineData: {
            mimeType: safeMime,
            data: cleanBase64,
          },
        },
        {
          text: "Transcribe this voice note accurately in any spoken language or mix of languages (English, Arabic, Chinese, French, Spanish, Portuguese, Hindi, German, Japanese, Swahili, etc.). Preserve numbers, currencies, items, and client names. Output only the clean transcription text.",
        },
      ];

      let result = await callGeminiRest(apiKey, "gemini-2.5-flash", {
        contents: [{ role: "user", parts }],
        generationConfig: {
          thinkingConfig: { thinkingBudget: 0 },
        },
      });

      if (result.status === 404 || result.data.error?.status === "NOT_FOUND") {
        result = await callGeminiRest(apiKey, "gemini-3.5-transcribe", {
          contents: [{ role: "user", parts }],
        });
      }

      if (result.data.error?.message) {
        return res.status(result.status || 500).json({ error: result.data.error.message });
      }
      if (result.status < 200 || result.status >= 300) {
        return res.status(result.status).json({ error: `Transcription failed with status ${result.status}` });
      }

      const transcript = (result.data.candidates?.[0]?.content?.parts?.[0]?.text ?? "").trim();
      if (!transcript) {
        return res.status(422).json({
          error: "Could not detect clear speech in the recording. Please try again or type your notes.",
        });
      }

      return res.json({ transcript });
    } catch (err: unknown) {
      console.error("Transcription error:", err);
      const message = err instanceof Error ? err.message : String(err);
      return res.status(500).json({ error: message });
    }
  });

  // Convert rough job notes into structured Quotation or Invoice via direct Gemini REST API
  app.post("/api/generate-document", async (req, res) => {
    try {
      const {
        notes,
        docType = "quotation",
        currency: rawCurrency = "TZS",
        outputLanguage = "en",
        businessName = "",
      } = req.body as {
        notes?: string;
        docType?: "quotation" | "invoice";
        currency?: string;
        outputLanguage?: string;
        businessName?: string;
      };

      const allowedCurrencies = new Set([
        "TZS",
        "KES",
        "USD",
        "EUR",
        "GBP",
        "SAR",
        "AED",
        "CNY",
        "JPY",
        "INR",
        "BRL",
      ]);
      const normalizedCurrency = String(rawCurrency || "TZS").toUpperCase();
      const currency = allowedCurrencies.has(normalizedCurrency) ? normalizedCurrency : "TZS";

      if (!notes || typeof notes !== "string" || notes.trim().length < 2) {
        return res.status(400).json({
          error: "Please record a voice note or enter job notes first.",
        });
      }

      const apiKey = getServerApiKey();

      const languageMap: Record<string, string> = {
        en: "English",
        ar: "Arabic (العربية)",
        zh: "Chinese (Simplified Chinese / 中文)",
        fr: "French (Français)",
        es: "Spanish (Español)",
        pt: "Portuguese (Português)",
        hi: "Hindi (हिन्दी)",
        de: "German (Deutsch)",
        ja: "Japanese (日本語)",
        sw: "Swahili (Kiswahili)",
      };
      const languageLabel = languageMap[outputLanguage] || "English";
      const docLabel = docType === "invoice" ? "Invoice" : "Quotation";

      const systemInstruction = `Convert rough job notes from any language into a JSON ${docLabel} written in ${languageLabel} (${currency}).
Convert spoken/colloquial number expressions accurately (e.g. k=1000, thousand, elfu=1000, laki=100000, million=1000000). Separate labor/installation/transport items. unitPrice is per unit (0 if unpriced). Extract clientName & clientPhone or "". Write brief documentNotes and a polite client summary message (*bold* title/total${businessName ? `, from ${businessName}` : ""}) in ${languageLabel}.`;

      const responseSchema = {
        type: "OBJECT",
        properties: {
          clientName: { type: "STRING" },
          clientPhone: { type: "STRING" },
          jobTitle: { type: "STRING" },
          items: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                description: { type: "STRING" },
                quantity: { type: "NUMBER" },
                unitPrice: { type: "NUMBER" },
              },
              required: ["description", "quantity", "unitPrice"],
            },
          },
          documentNotes: { type: "STRING" },
          whatsappMessage: { type: "STRING" },
        },
        required: [
          "clientName",
          "clientPhone",
          "jobTitle",
          "items",
          "documentNotes",
          "whatsappMessage",
        ],
      };

      const userContents = `Currency: ${currency} | Type: ${docType} | Language: ${languageLabel}\nNotes: ${notes.trim()}`;

      let result = await callGeminiRest(apiKey, "gemini-2.5-flash", {
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: userContents }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema,
          thinkingConfig: { thinkingBudget: 0 },
        },
      });

      if (result.status === 404 || result.data.error?.status === "NOT_FOUND") {
        result = await callGeminiRest(apiKey, "gemini-3.1-flash-lite", {
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: "user", parts: [{ text: userContents }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema,
            thinkingConfig: { thinkingLevel: "MINIMAL" },
          },
        });
      }

      if (result.data.error?.message) {
        return res.status(result.status || 500).json({ error: result.data.error.message });
      }
      if (result.status < 200 || result.status >= 300) {
        return res.status(result.status).json({ error: `Document generation failed with status ${result.status}` });
      }

      const rawText = result.data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
      const parsed = parseJsonSafe<{
        clientName?: string;
        clientPhone?: string;
        jobTitle?: string;
        items?: Array<{ description?: string; quantity?: number; unitPrice?: number }>;
        documentNotes?: string;
        whatsappMessage?: string;
      }>(rawText);

      const safeItems = Array.isArray(parsed.items)
        ? parsed.items.map((item) => ({
            description: String(item.description || "Service / Material").trim(),
            quantity: Number.isFinite(Number(item.quantity)) && Number(item.quantity) > 0 ? Number(item.quantity) : 1,
            unitPrice: Number.isFinite(Number(item.unitPrice)) && Number(item.unitPrice) >= 0 ? Number(item.unitPrice) : 0,
          }))
        : [];

      return res.json({
        clientName: String(parsed.clientName || "").trim(),
        clientPhone: String(parsed.clientPhone || "").trim(),
        jobTitle: String(parsed.jobTitle || "").trim(),
        items:
          safeItems.length > 0
            ? safeItems
            : [{ description: notes.trim().slice(0, 80), quantity: 1, unitPrice: 0 }],
        documentNotes: String(parsed.documentNotes || "").trim(),
        whatsappMessage: String(parsed.whatsappMessage || "").trim(),
      });
    } catch (err: unknown) {
      console.error("Generate document error:", err);
      const message = err instanceof Error ? err.message : String(err);
      return res.status(500).json({ error: message });
    }
  });

  const httpServer = createHttpServer(app);

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        port: PORT,
        ws: { server: httpServer },
        hmr:
          process.env.DISABLE_HMR === "true"
            ? false
            : { server: httpServer },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`TimQuote server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
