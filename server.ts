import "dotenv/config";
import express from "express";
import fs from "fs";
import { createServer as createHttpServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function getAiClient() {
  const apiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("SERVER_CONFIG_MISSING");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function stripMarkdownCodeFences(raw: string): string {
  let text = raw.trim();
  if (text.startsWith("```")) {
    text = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  }
  return text;
}

function parseJsonSafe<T = Record<string, unknown>>(raw: string): T {
  const stripped = stripMarkdownCodeFences(raw);
  try {
    return JSON.parse(stripped) as T;
  } catch {
    const firstBrace = stripped.indexOf("{");
    const lastBrace = stripped.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(stripped.slice(firstBrace, lastBrace + 1)) as T;
    }
    throw new Error("INVALID_MODEL_JSON");
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "25mb" }));

  // Health endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Transcribe spoken Swahili / English / mixed voice note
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

      const ai = getAiClient();
      const safeMime =
        typeof mimeType === "string" && mimeType.startsWith("audio/")
          ? mimeType.split(";")[0]
          : "audio/webm";

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: cleanBase64,
              },
            },
            {
              text: "Transcribe this voice note accurately. The speaker may speak Swahili, English, or mixed Swahili-English (including East African technical terms, quantities, and prices). Preserve numbers, currencies, item names, and client names faithfully. Output only the clean transcription text.",
            },
          ],
        },
      });

      const transcript = (response.text ?? "").trim();
      if (!transcript) {
        return res.status(422).json({
          error: "Could not detect clear speech in the recording. Please try again or type your notes.",
        });
      }

      return res.json({ transcript });
    } catch (err: unknown) {
      console.error("Transcription error:", err);
      const message =
        err instanceof Error && err.message === "SERVER_CONFIG_MISSING"
          ? "Voice processing service is not configured yet."
          : "Unable to transcribe audio right now. Please try again or type your job notes.";
      return res.status(500).json({ error: message });
    }
  });

  // Convert rough job notes into structured Quotation or Invoice + WhatsApp summary
  app.post("/api/generate-document", async (req, res) => {
    try {
      const {
        notes,
        docType = "quotation",
        currency = "TZS",
        outputLanguage = "en",
        businessName = "",
      } = req.body as {
        notes?: string;
        docType?: "quotation" | "invoice";
        currency?: "TZS" | "USD" | "KES";
        outputLanguage?: "en" | "sw";
        businessName?: string;
      };

      if (!notes || typeof notes !== "string" || notes.trim().length < 2) {
        return res.status(400).json({
          error: "Please record a voice note or enter job notes first.",
        });
      }

      const ai = getAiClient();

      const languageLabel = outputLanguage === "sw" ? "Swahili (Kiswahili)" : "English";
      const docLabel =
        docType === "invoice"
          ? outputLanguage === "sw"
            ? "Ankara (Invoice)"
            : "Invoice"
          : outputLanguage === "sw"
            ? "Makadirio ya Bei (Quotation)"
            : "Quotation";

      const systemInstruction = `You are a senior billing and estimating assistant for East African technicians, artisans, freelancers, and small business owners.
Your job is to convert rough spoken or typed job notes (which may be in Swahili, English, or mixed Swahili-English/Sheng) into a clean, professional, itemized ${docLabel}.

Rules:
1. All generated text fields (jobTitle, item descriptions, documentNotes, whatsappMessage) MUST be written in clear, polite, professional ${languageLabel}.
2. Convert Swahili/colloquial East African number expressions accurately into numeric values:
   - "elfu" = thousand (e.g., "elfu hamsini" = 50000, "elfu kumi na tano" = 15000, "50k" = 50000)
   - "laki" = hundred thousand (e.g., "laki moja" = 100000, "laki moja na nusu" = 150000, "laki mbili" = 200000)
   - "milioni" = million (e.g., "milioni moja" = 1000000)
3. Separate labor/workmanship ("ufundi", "labour", "installation", "transport/usafiri") into its own clear line item when mentioned.
4. For each item:
   - "description": crisp, professional item or service name in ${languageLabel}
   - "quantity": numeric quantity (default to 1 if unspecified)
   - "unitPrice": numeric price PER SINGLE UNIT in ${currency}. Note: if the speaker says "sockets 6 kila moja 8,500" then quantity=6, unitPrice=8500. If the speaker says "sockets 6 zote 51,000" (total for all 6), calculate unitPrice = 8500 so quantity * unitPrice = 51000! If no price was mentioned at all for an item, set unitPrice to 0 so the user can fill it in.
5. Extract "clientName" and "clientPhone" if mentioned in the notes; otherwise return empty strings "".
6. Write a concise, polite "documentNotes" (payment terms or quote validity in ${languageLabel}, e.g., 14 days validity for quotes or payment upon completion for invoices).
7. Write a polite, ready-to-send "whatsappMessage" in ${languageLabel} summarizing the ${docLabel}, listing the main scope briefly, stating the grand total clearly in ${currency}, and signing off warmly${businessName ? ` on behalf of ${businessName}` : ""}. Use clean WhatsApp formatting (*bold* for title and total) and keep it natural and respectful (e.g. "Habari..." / "Hello...").`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Currency: ${currency}\nDocument Type: ${docType}\nOutput Language: ${languageLabel}\nRough Job Notes:\n"""\n${notes.trim()}\n"""`,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              clientName: {
                type: Type.STRING,
                description: "Client full name or company if mentioned, otherwise empty string.",
              },
              clientPhone: {
                type: Type.STRING,
                description: "Client phone number if mentioned, otherwise empty string.",
              },
              jobTitle: {
                type: Type.STRING,
                description: "Short professional summary title of the job/project.",
              },
              items: {
                type: Type.ARRAY,
                description: "Itemized list of materials, parts, and labor.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    description: { type: Type.STRING },
                    quantity: { type: Type.NUMBER },
                    unitPrice: { type: Type.NUMBER },
                  },
                  required: ["description", "quantity", "unitPrice"],
                },
              },
              documentNotes: {
                type: Type.STRING,
                description: "Polite terms, validity, or payment note for the bottom of the document.",
              },
              whatsappMessage: {
                type: Type.STRING,
                description: "Polite ready-to-send WhatsApp message summarizing the quote or invoice.",
              },
            },
            required: [
              "clientName",
              "clientPhone",
              "jobTitle",
              "items",
              "documentNotes",
              "whatsappMessage",
            ],
          },
        },
      });

      const rawText = response.text ?? "{}";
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
        items: safeItems.length > 0 ? safeItems : [{ description: notes.trim().slice(0, 80), quantity: 1, unitPrice: 0 }],
        documentNotes: String(parsed.documentNotes || "").trim(),
        whatsappMessage: String(parsed.whatsappMessage || "").trim(),
      });
    } catch (err: unknown) {
      console.error("Generate document error:", err);
      const message =
        err instanceof Error && err.message === "SERVER_CONFIG_MISSING"
          ? "Document generation service is not configured yet."
          : "Unable to generate itemized document right now. Please try again.";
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
