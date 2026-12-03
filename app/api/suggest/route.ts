import { NextResponse } from "next/server";
import { SUGGEST_SCHEMA, askJSON, cleanItems, errorMessage, hasKey } from "@/lib/ai";
import type { Suggestion } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const SYSTEM = `Eres un nutricionista deportivo colombiano. Propones comidas reales, sabrosas y fáciles de preparar con ingredientes que se consiguen en un supermercado o plaza de mercado de Colombia.

Reglas:
- Cada sugerencia debe acercarse lo más posible a las calorías y proteína objetivo de esa comida (±10 %).
- Prioriza proteína suficiente; usa carbohidratos de calidad y grasas buenas.
- Da porciones en gramos para cada ingrediente, con sus macros. Los totales deben cuadrar: kcal ≈ P×4 + C×4 + G×9.
- Varía las opciones entre sí (no tres veces pollo con arroz) y no repitas lo que ya comió hoy.
- Respeta preferencias, alergias y restricciones.
- "why" explica en una frase por qué encaja con su objetivo y lo que le falta hoy.
- Todo en español.`;

const EXAMPLE = `{"suggestions":[{"name":"Nombre del plato","description":"Una frase de cómo se prepara","prep_minutes":15,"why":"Por qué le sirve hoy","ingredients":[{"name":"Pechuga de pollo","grams":150,"calories":248,"protein":46,"carbs":0,"fat":5,"fiber":0}]}]}`;

export async function POST(req: Request) {
  if (!hasKey()) {
    return NextResponse.json({ error: "Falta configurar la IA (GEMINI_API_KEY)." }, { status: 503 });
  }
  try {
    const b = (await req.json()) as {
      meal: string;
      budget: { calories: number; protein: number; carbs: number; fat: number };
      goal: string;
      preferences?: string;
      eatenToday?: string[];
      craving?: string;
      count?: number;
    };
    const goalText = b.goal === "gain" ? "ganar masa muscular" : b.goal === "lose" ? "perder grasa" : "mantenerse";
    const text = `Propón ${Math.min(5, b.count ?? 3)} opciones para: ${String(b.meal).slice(0, 40)}.
Objetivo de la persona: ${goalText}.
Meta para esta comida: ~${Math.round(b.budget.calories)} kcal, ${Math.round(b.budget.protein)} g proteína, ${Math.round(b.budget.carbs)} g carbohidratos, ${Math.round(b.budget.fat)} g grasa.
${b.preferences ? `Preferencias / restricciones: ${String(b.preferences).slice(0, 400)}` : ""}
${b.eatenToday?.length ? `Ya comió hoy: ${b.eatenToday.join("; ").slice(0, 500)}` : ""}
${b.craving ? `Se le antoja: ${String(b.craving).slice(0, 120)}` : ""}`;

    const r = await askJSON<{ suggestions: Suggestion[] }>({
      system: SYSTEM,
      text,
      schema: SUGGEST_SCHEMA,
      example: EXAMPLE,
      maxTokens: 4000,
    });
    const suggestions: Suggestion[] = (Array.isArray(r?.suggestions) ? r.suggestions : [])
      .map((s) => ({
        name: String(s?.name ?? "Opción").slice(0, 80),
        description: String(s?.description ?? "").slice(0, 200),
        prep_minutes: Math.max(1, Math.round(Number(s?.prep_minutes) || 15)),
        why: String(s?.why ?? "").slice(0, 200),
        ingredients: cleanItems(s?.ingredients),
      }))
      .filter((s) => s.ingredients.length);
    if (!suggestions.length) throw new Error("La IA no devolvió opciones. Intenta de nuevo.");
    return NextResponse.json({ suggestions });
  } catch (e) {
    const { message, status } = errorMessage(e);
    return NextResponse.json({ error: message }, { status });
  }
}
