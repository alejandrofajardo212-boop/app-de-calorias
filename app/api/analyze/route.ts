import { NextResponse } from "next/server";
import { ANALYSIS_SCHEMA, askJSON, cleanItems, errorMessage, hasKey } from "@/lib/ai";
import type { AnalysisResult } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `Eres un nutricionista deportivo experto en estimar comidas a partir de fotos, con énfasis en comida colombiana y latinoamericana (bandeja paisa, arepas, calentado, sancocho, patacones, ajiaco, empanadas, etc.), además de comida internacional.

Tu tarea: identificar cada alimento del plato y estimar su porción en gramos y su aporte nutricional.

Cómo estimar porciones:
- Usa referencias visuales: un plato llano mide ~26 cm, un tenedor ~19 cm, una cuchara ~15 cm, una mano adulta ~18 cm, un vaso ~250 ml.
- Separa los componentes (ej.: arroz, fríjoles, carne, aguacate, ensalada) como ítems distintos.
- Considera el método de cocción: frito suma aceite (~5–15 g por porción), asado o a la plancha casi no.
- Incluye salsas, aceites, bebidas y aderezos visibles.
- Los valores deben ser coherentes: calorías ≈ proteína×4 + carbohidratos×4 + grasa×9.
- Si la persona escribe una nota (p. ej. "eran 2 huevos" o "con leche deslactosada"), esa nota manda sobre lo que ves.

Responde en español. En "assumptions" explica en una o dos frases lo que supusiste (tamaño, cocción). En "tip" da un consejo corto y concreto según el objetivo de la persona. Si la imagen no es comida, devuelve items vacío, confidence "baja" y explícalo en assumptions.`;

const EXAMPLE = `{"dish_name":"Nombre corto del plato","confidence":"alta|media|baja","items":[{"name":"Arroz blanco","grams":150,"calories":195,"protein":4,"carbs":42,"fat":0.5,"fiber":0.6}],"assumptions":"Lo que supusiste.","tip":"Consejo corto."}`;

export async function POST(req: Request) {
  if (!hasKey()) {
    return NextResponse.json(
      { error: "Falta configurar la IA: agrega GEMINI_API_KEY (gratis) en las variables de entorno. Mira el README." },
      { status: 503 },
    );
  }
  try {
    const body = (await req.json()) as { image?: string; description?: string; meal?: string; goal?: string };
    if (!body.image && !body.description?.trim()) {
      return NextResponse.json({ error: "Envía una foto o una descripción." }, { status: 400 });
    }
    let image: { mediaType: string; data: string } | undefined;
    if (body.image) {
      const m = body.image.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
      if (!m) return NextResponse.json({ error: "Formato de imagen no válido." }, { status: 400 });
      if (m[2].length > 6_000_000) return NextResponse.json({ error: "La imagen es muy pesada." }, { status: 413 });
      image = { mediaType: m[1], data: m[2] };
    }
    const goalText =
      body.goal === "gain" ? "ganar masa muscular" : body.goal === "lose" ? "perder grasa" : "mantener su peso";
    const text = [
      image ? "Analiza esta foto de comida." : "Estima esta comida a partir de la descripción.",
      body.meal ? `Momento del día: ${String(body.meal).slice(0, 40)}.` : "",
      `Objetivo de la persona: ${goalText}.`,
      body.description?.trim() ? `Nota de la persona: "${body.description.trim().slice(0, 600)}"` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const r = await askJSON<AnalysisResult>({ system: SYSTEM, text, image, schema: ANALYSIS_SCHEMA, example: EXAMPLE });
    const result: AnalysisResult = {
      dish_name: String(r?.dish_name ?? "Comida").slice(0, 80),
      confidence: ["alta", "media", "baja"].includes(r?.confidence) ? r.confidence : "media",
      items: cleanItems(r?.items),
      assumptions: String(r?.assumptions ?? "").slice(0, 300),
      tip: String(r?.tip ?? "").slice(0, 300),
    };
    return NextResponse.json(result);
  } catch (e) {
    const { message, status } = errorMessage(e);
    return NextResponse.json({ error: message }, { status });
  }
}
