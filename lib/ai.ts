import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * Proveedor de IA:
 *  - GEMINI_API_KEY    → Google Gemini (tiene plan gratuito, ideal para probar)
 *  - ANTHROPIC_API_KEY → Claude (de pago, más preciso)
 * Si están las dos, se usa Gemini salvo que AI_PROVIDER=anthropic.
 */
export type Provider = "gemini" | "anthropic" | null;

export function provider(): Provider {
  const g = Boolean(process.env.GEMINI_API_KEY), a = Boolean(process.env.ANTHROPIC_API_KEY);
  if (process.env.AI_PROVIDER === "anthropic" && a) return "anthropic";
  if (g) return "gemini";
  if (a) return "anthropic";
  return null;
}
export const hasKey = () => provider() !== null;

const CLAUDE_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
// Modelos con plan gratuito, en orden de preferencia. Si uno no existe o se agotó la cuota, prueba el siguiente.
const GEMINI_MODELS = (process.env.GEMINI_MODEL || "gemini-3.6-flash,gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export function modelName() {
  const p = provider();
  return p === "gemini" ? GEMINI_MODELS[0] : p === "anthropic" ? CLAUDE_MODEL : "";
}

const num = { type: "number" } as const;

export const ITEM_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["name", "grams", "calories", "protein", "carbs", "fat", "fiber"],
  properties: {
    name: { type: "string", description: "Nombre del alimento en español" },
    grams: { ...num, description: "Peso estimado de la porción en gramos" },
    calories: { ...num, description: "kcal de esa porción" },
    protein: { ...num, description: "gramos de proteína" },
    carbs: { ...num, description: "gramos de carbohidratos" },
    fat: { ...num, description: "gramos de grasa" },
    fiber: { ...num, description: "gramos de fibra" },
  },
} as const;

export const ANALYSIS_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["dish_name", "confidence", "items", "assumptions", "tip"],
  properties: {
    dish_name: { type: "string" },
    confidence: { type: "string", enum: ["alta", "media", "baja"] },
    items: { type: "array", items: ITEM_SCHEMA },
    assumptions: { type: "string" },
    tip: { type: "string" },
  },
} as const;

export const SUGGEST_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["suggestions"],
  properties: {
    suggestions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "description", "prep_minutes", "why", "ingredients"],
        properties: {
          name: { type: "string" },
          description: { type: "string" },
          prep_minutes: num,
          why: { type: "string" },
          ingredients: { type: "array", items: ITEM_SCHEMA },
        },
      },
    },
  },
} as const;

export interface AskOpts {
  system: string;
  text: string;
  image?: { mediaType: string; data: string }; // base64 sin prefijo
  schema: Record<string, unknown>;
  /** Ejemplo del JSON esperado (se le muestra a Gemini) */
  example: string;
  maxTokens?: number;
}

export class AIError extends Error {
  constructor(message: string, public status = 500) {
    super(message);
  }
}

/** Pide a la IA una respuesta en JSON. */
export async function askJSON<T>(o: AskOpts): Promise<T> {
  const p = provider();
  if (p === "gemini") return askGemini<T>(o);
  if (p === "anthropic") return askClaude<T>(o);
  throw new AIError("Falta configurar GEMINI_API_KEY (gratis) o ANTHROPIC_API_KEY.", 503);
}

/* ---------- Claude ---------- */
let client: Anthropic | null = null;
async function askClaude<T>(o: AskOpts): Promise<T> {
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const content: Anthropic.ContentBlockParam[] = [];
  if (o.image) {
    content.push({ type: "image", source: { type: "base64", media_type: o.image.mediaType as "image/jpeg", data: o.image.data } });
  }
  content.push({ type: "text", text: o.text });
  try {
    const res = await client.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: o.maxTokens ?? 2500,
      system: o.system,
      messages: [{ role: "user", content }],
      output_config: { format: { type: "json_schema", schema: o.schema } },
    });
    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return parseJSON<T>(text);
  } catch (e) {
    if (e instanceof Anthropic.APIError) {
      if (e.status === 401) throw new AIError("La clave de Claude no es válida.", 401);
      if (e.status === 429) throw new AIError("Demasiadas solicitudes seguidas. Espera un momento.", 429);
      throw new AIError(`Error de la IA (${e.status}).`, 502);
    }
    throw e;
  }
}

/* ---------- Gemini ---------- */
// Recuerda el último modelo que funcionó para no gastar llamadas en uno que no existe
let geminiStart = 0;
async function askGemini<T>(o: AskOpts): Promise<T> {
  const parts: unknown[] = [];
  if (o.image) parts.push({ inline_data: { mime_type: o.image.mediaType, data: o.image.data } });
  parts.push({
    text: `${o.text}\n\nResponde SOLO con un objeto JSON válido, sin texto adicional ni bloques de código, con esta forma exacta:\n${o.example}`,
  });
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: o.system }] },
    contents: [{ role: "user", parts }],
    generationConfig: { responseMimeType: "application/json", temperature: 0.4, maxOutputTokens: o.maxTokens ?? 4000 },
  });

  let last: AIError | null = null;
  const order = GEMINI_MODELS.slice(geminiStart).concat(GEMINI_MODELS.slice(0, geminiStart));
  for (const model of order) {
    // Hasta 2 intentos por modelo si Google responde "saturado" (5xx)
    for (let attempt = 0; attempt < 2; attempt++) {
      let res: Response;
      try {
        res = await fetch(`${process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com"}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
          body,
          signal: AbortSignal.timeout(45_000),
        });
      } catch (err) {
        console.error(`[gemini] ${model} sin respuesta:`, (err as Error).message);
        last = new AIError("Gemini tardó demasiado en responder. Intenta de nuevo.", 504);
        break;
      }
      if (res.ok) {
        geminiStart = GEMINI_MODELS.indexOf(model);
        const data = (await res.json()) as {
          candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
          promptFeedback?: { blockReason?: string };
        };
        if (data.promptFeedback?.blockReason) throw new AIError("La IA no pudo analizar esa imagen. Prueba con otra.", 422);
        const text = (data.candidates?.[0]?.content?.parts ?? [])
          .filter((p) => !p.thought)
          .map((p) => p.text ?? "")
          .join("");
        if (!text.trim()) {
          last = new AIError("La IA no devolvió respuesta. Intenta de nuevo.", 502);
          break;
        }
        return parseJSON<T>(text);
      }
      const errText = (await res.text().catch(() => "")).slice(0, 300);
      console.error(`[gemini] ${model} HTTP ${res.status}: ${errText}`);
      if (res.status === 400 && /API key not valid|API_KEY_INVALID/i.test(errText)) {
        throw new AIError("La clave de Gemini no es válida. Revisa GEMINI_API_KEY en Render.", 401);
      }
      if (res.status === 403) throw new AIError("La clave de Gemini no tiene permiso. Revisa GEMINI_API_KEY en Render.", 403);
      if (res.status >= 500) {
        last = new AIError("Gemini está saturado en este momento. Intenta de nuevo en unos segundos.", 503);
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 1200));
          continue;
        }
        break;
      }
      if (res.status === 429) {
        last = new AIError("Se acabó la cuota gratuita de Gemini por ahora. Intenta en un rato o mañana.", 429);
        break;
      }
      if (res.status === 404 || res.status === 400) {
        last = new AIError("Modelo de Gemini no disponible.", 502);
        break;
      }
      throw new AIError(`Error de Gemini (${res.status}). Intenta de nuevo.`, 502);
    }
  }
  throw last ?? new AIError("No hay modelo de Gemini disponible.", 502);
}

function parseJSON<T>(text: string): T {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(t) as T;
  } catch {
    const a = t.indexOf("{"), b = t.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1)) as T;
    throw new AIError("La IA respondió algo que no pude leer. Intenta de nuevo.", 502);
  }
}

/** Limpia los números que devuelve la IA. */
export function cleanItems(arr: unknown) {
  if (!Array.isArray(arr)) return [];
  const n = (v: unknown, d = 0) => (Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : d);
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return arr
    .map((i: Record<string, unknown>) => ({
      name: String(i?.name ?? "Alimento").slice(0, 60),
      grams: Math.max(1, Math.round(n(i?.grams, 100))),
      calories: Math.round(n(i?.calories)),
      protein: r1(n(i?.protein)),
      carbs: r1(n(i?.carbs)),
      fat: r1(n(i?.fat)),
      fiber: r1(n(i?.fiber)),
    }))
    .filter((i) => i.name);
}

export function errorMessage(e: unknown) {
  if (e instanceof AIError) return { message: e.message, status: e.status };
  return { message: e instanceof Error ? e.message : "Error desconocido", status: 500 };
}
