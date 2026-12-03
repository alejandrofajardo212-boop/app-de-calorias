"use client";

import { useEffect, useState } from "react";
import { Clock, Loader2, Plus, RefreshCw, Sparkles } from "lucide-react";
import type { FoodEntry, Macros, MealType, Suggestion } from "@/lib/types";
import { MEALS, mealLabel, scaleItem, sumItems } from "@/lib/nutrition";
import { LOCAL_IDEAS } from "@/lib/foods";
import { postJSON, useAiStatus } from "@/lib/useAi";
import { useStore } from "@/lib/store";
import { MacroPills } from "./ui";

/** Palabras en tus preferencias → ingredientes que se evitan en las ideas locales. */
const AVOID: [RegExp, RegExp][] = [
  [/pescado|mariscos/i, /salm[oó]n|tilapia|at[uú]n/i],
  [/salm[oó]n/i, /salm[oó]n/i],
  [/at[uú]n/i, /at[uú]n/i],
  [/lactosa|l[aá]cteo|leche/i, /leche|yogur|queso|whey/i],
  [/huevo/i, /huevo|clara/i],
  [/vegetarian|vegan|no como carne|sin carne/i, /pollo|carne|cerdo|salm[oó]n|tilapia|at[uú]n/i],
  [/vegan/i, /huevo|clara|leche|yogur|queso|whey/i],
  [/man[ií]/i, /man[ií]/i],
  [/gluten|cel[ií]ac/i, /pan |pan$|pasta|tortilla de trigo|granola/i],
  [/cerdo/i, /cerdo/i],
];

function avoided(prefs: string) {
  const neg = prefs.toLowerCase();
  return AVOID.filter(([k]) => k.test(neg)).map(([, ing]) => ing);
}

/** Ideas sin IA: escoge las recetas locales que mejor encajan y ajusta porciones. */
function localSuggestions(meal: MealType, budget: Macros, seed: number, prefs = ""): Suggestion[] {
  const bad = avoided(prefs);
  const pool = LOCAL_IDEAS.filter(
    (i) => i.meals.includes(meal) && !i.ingredients.some((ing) => bad.some((re) => re.test(ing.name))),
  );
  const scored = pool
    .map((idea) => {
      const tot = sumItems(idea.ingredients);
      const k = budget.calories > 0 ? Math.min(1.6, Math.max(0.6, budget.calories / tot.calories)) : 1;
      const ingredients = idea.ingredients.map((i) => scaleItem(i, i.grams * k));
      const t = sumItems(ingredients);
      const score =
        Math.abs(t.calories - budget.calories) / Math.max(1, budget.calories) +
        Math.abs(t.protein - budget.protein) / Math.max(1, budget.protein) +
        ((seed * 7 + idea.name.length) % 5) * 0.03;
      return { idea, ingredients, score };
    })
    .sort((a, b) => a.score - b.score);
  const offset = seed % Math.max(1, scored.length - 2);
  const picked = [...scored.slice(offset), ...scored.slice(0, offset)].slice(0, 3);
  return picked.map(({ idea, ingredients }) => ({
    name: idea.name,
    description: idea.description,
    prep_minutes: idea.prep_minutes,
    why: "Porciones ajustadas a lo que te falta en esta comida.",
    ingredients,
  }));
}

export default function Suggestions({
  meal,
  budget,
  dayEntries,
  onPick,
}: {
  meal: MealType;
  budget: Macros;
  dayEntries: FoodEntry[];
  onPick: (s: Suggestion) => void;
}) {
  const ai = useAiStatus();
  const profile = useStore((s) => s.profile);
  const [list, setList] = useState<Suggestion[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [craving, setCraving] = useState("");
  const [seed, setSeed] = useState(0);
  const [usedAi, setUsedAi] = useState(false);

  const load = async (useAi: boolean, s = seed) => {
    setError(null);
    if (!useAi) {
      setList(localSuggestions(meal, budget, s, profile?.preferences));
      setUsedAi(false);
      return;
    }
    setLoading(true);
    try {
      const res = await postJSON<{ suggestions: Suggestion[] }>("/api/suggest", {
        meal: mealLabel(meal),
        budget,
        goal: profile?.goal,
        preferences: profile?.preferences,
        eatenToday: dayEntries.map((e) => e.title),
        craving: craving.trim() || undefined,
        count: 3,
      });
      setList(res.suggestions);
      setUsedAi(true);
    } catch (e) {
      setError((e as Error).message);
      setList(localSuggestions(meal, budget, s, profile?.preferences));
      setUsedAi(false);
    } finally {
      setLoading(false);
    }
  };

  // Al cambiar de comida muestra primero ideas locales (instantáneas)
  useEffect(() => {
    setList(localSuggestions(meal, budget, 0, profile?.preferences));
    setUsedAi(false);
    setSeed(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meal, budget.calories, budget.protein]);

  return (
    <div>
      <div className="rounded-3xl bg-leaf p-5 text-white">
        <div className="text-sm opacity-80">Para tu {mealLabel(meal).toLowerCase()} te tocan</div>
        <div className="text-4xl font-extrabold tabular-nums">
          {budget.calories} <span className="text-lg font-semibold opacity-80">kcal</span>
        </div>
        <div className="mt-1 flex gap-4 text-sm font-semibold">
          <span>P {budget.protein} g</span>
          <span>C {budget.carbs} g</span>
          <span>G {budget.fat} g</span>
        </div>
        {ai?.ai && (
          <div className="mt-4 flex gap-2">
            <input
              className="min-w-0 flex-1 rounded-2xl bg-white/15 px-4 py-2.5 text-sm text-white outline-none placeholder:text-white/60"
              placeholder="¿Se te antoja algo? (opcional)"
              value={craving}
              onChange={(e) => setCraving(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load(true)}
            />
            <button className="btn-lime shrink-0 px-3 py-2.5 text-sm" disabled={loading} onClick={() => load(true)}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              IA
            </button>
          </div>
        )}
      </div>

      {error && <p className="mt-3 rounded-2xl bg-protein/10 p-3 text-sm text-protein">{error}</p>}

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wide text-muted">
          {usedAi ? "Recomendado por IA para ti" : "Ideas fit rápidas"}
        </span>
        <button
          className="flex items-center gap-1 text-sm font-semibold text-leaf"
          disabled={loading}
          onClick={() => {
            const s = seed + 1;
            setSeed(s);
            load(usedAi, s);
          }}
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Otras opciones
        </button>
      </div>

      <div className="mt-2 space-y-3">
        {loading &&
          !list?.length &&
          [0, 1, 2].map((i) => <div key={i} className="card h-36 animate-pulse" />)}
        {list && list.length === 0 && !loading && (
          <p className="card p-4 text-sm text-muted">
            No tengo ideas guardadas que encajen con tus preferencias para esta comida.
            {ai?.ai ? " Toca «IA» arriba y te armo opciones a tu medida." : " Configura la IA para recibir opciones a tu medida."}
          </p>
        )}
        {list?.map((s, idx) => {
          const t = sumItems(s.ingredients);
          return (
            <div key={s.name + idx} className={`card p-4 ${loading ? "opacity-50" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold leading-snug">{s.name}</div>
                  <div className="mt-0.5 text-sm text-muted">{s.description}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-lg font-extrabold tabular-nums">{Math.round(t.calories)}</div>
                  <div className="-mt-1 text-xs text-muted">kcal</div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between">
                <MacroPills p={t.protein} c={t.carbs} f={t.fat} />
                <span className="flex items-center gap-1 text-xs text-muted">
                  <Clock size={12} /> {s.prep_minutes} min
                </span>
              </div>
              <ul className="mt-3 space-y-0.5 border-t border-line pt-2 text-sm">
                {s.ingredients.map((i) => (
                  <li key={i.name} className="flex justify-between">
                    <span>{i.name}</span>
                    <span className="tabular-nums text-muted">{Math.round(i.grams)} g</span>
                  </li>
                ))}
              </ul>
              {usedAi && s.why && <p className="mt-2 text-xs text-leaf">✓ {s.why}</p>}
              <button className="btn-ghost mt-3 w-full py-2.5 text-sm" onClick={() => onPick(s)}>
                <Plus size={16} /> Me lo comí / lo voy a comer
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MealPicker({ value, onChange }: { value: MealType; onChange: (m: MealType) => void }) {
  return (
    <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
      {MEALS.map((m) => (
        <button
          key={m.id}
          className="chip shrink-0 px-3 py-2 text-sm font-semibold"
          data-on={value === m.id}
          onClick={() => onChange(m.id)}
        >
          {m.short}
        </button>
      ))}
    </div>
  );
}
