"use client";

import { useMemo } from "react";
import { Camera, ChevronLeft, ChevronRight, Dumbbell, Flame, GlassWater, Minus, Plus, Sparkles, Trash2, Utensils } from "lucide-react";
import type { FoodEntry, MealType, Targets } from "@/lib/types";
import { MEALS, coachTip, mealBudget, sumEntries, sumItems, INTENSITY_LABEL } from "@/lib/nutrition";
import { addDays, greeting, prettyDay, todayKey } from "@/lib/date";
import { useStore } from "@/lib/store";
import { MacroBar, MacroPills, Ring } from "./ui";

const MEAL_EMOJI: Record<MealType, string> = {
  breakfast: "🍳",
  snack_am: "🍎",
  lunch: "🍛",
  snack_pm: "🥤",
  dinner: "🌙",
};

export default function Today({
  date,
  setDate,
  targets,
  onAddFood,
  onEditEntry,
  onIdeas,
  onExercise,
}: {
  date: string;
  setDate: (d: string) => void;
  targets: Targets;
  onAddFood: (meal: MealType, mode: "photo" | "text" | "search") => void;
  onEditEntry: (e: FoodEntry) => void;
  onIdeas: (meal: MealType) => void;
  onExercise: () => void;
}) {
  const profile = useStore((s) => s.profile)!;
  const allEntries = useStore((s) => s.entries);
  const allExercises = useStore((s) => s.exercises);
  const water = useStore((s) => s.water[date] ?? 0);
  const asked = useStore((s) => s.exerciseAsked[date]);
  const addWater = useStore((s) => s.addWater);
  const removeEntry = useStore((s) => s.removeEntry);
  const removeExercise = useStore((s) => s.removeExercise);
  const markAsked = useStore((s) => s.markExerciseAsked);

  const entries = useMemo(() => allEntries.filter((e) => e.date === date), [allEntries, date]);
  const exercises = useMemo(() => allExercises.filter((e) => e.date === date), [allExercises, date]);
  const consumed = sumEntries(entries);
  const burned = exercises.reduce((a, e) => a + e.calories, 0);
  const remaining = Math.round(targets.calories - consumed.calories);
  const isToday = date === todayKey();
  const over = remaining < 0;

  const glasses = Math.ceil(targets.waterMl / 250);
  const filled = Math.floor(water / 250);

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <header className="flex items-center justify-between pt-1">
        <div>
          <div className="text-sm font-medium text-muted">{greeting()},</div>
          <h1 className="text-2xl font-extrabold tracking-tight">{profile.name.split(" ")[0]} 👋</h1>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-paper p-1">
          <button className="rounded-full p-1.5 hover:bg-cream" onClick={() => setDate(addDays(date, -1))} aria-label="Día anterior">
            <ChevronLeft size={18} />
          </button>
          <button className="min-w-16 px-1 text-sm font-bold capitalize" onClick={() => setDate(todayKey())}>
            {prettyDay(date)}
          </button>
          <button
            className="rounded-full p-1.5 hover:bg-cream disabled:opacity-30"
            disabled={isToday}
            onClick={() => setDate(addDays(date, 1))}
            aria-label="Día siguiente"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </header>

      {/* Resumen de calorías */}
      <section className="card p-5">
        <div className="flex items-center justify-between">
          <Side icon={<Utensils size={16} />} label="Consumidas" value={Math.round(consumed.calories)} />
          <Ring
            value={consumed.calories}
            max={targets.calories}
            size={168}
            stroke={14}
            color={over ? "var(--color-protein)" : "var(--color-leaf)"}
          >
            <div className="text-4xl font-extrabold tabular-nums">{Math.abs(remaining).toLocaleString("es-CO")}</div>
            <div className="text-xs font-semibold text-muted">{over ? "kcal de más" : "kcal restantes"}</div>
            <div className="mt-1 text-[11px] text-muted">meta {targets.calories.toLocaleString("es-CO")}</div>
          </Ring>
          <Side icon={<Flame size={16} />} label="Ejercicio" value={burned} accent />
        </div>
        <div className="mt-5 flex gap-4">
          <MacroBar label="Proteína" value={consumed.protein} max={targets.protein} color="var(--color-protein)" />
          <MacroBar label="Carbos" value={consumed.carbs} max={targets.carbs} color="var(--color-carbs)" />
          <MacroBar label="Grasas" value={consumed.fat} max={targets.fat} color="var(--color-fat)" />
        </div>
      </section>

      {/* Coach */}
      {isToday && (
        <div className="flex items-start gap-3 rounded-3xl bg-leaf p-4 text-white">
          <Sparkles size={18} className="mt-0.5 shrink-0 text-lime" />
          <p className="text-sm leading-relaxed">{coachTip(targets, consumed, water)}</p>
        </div>
      )}

      {/* Pregunta de ejercicio */}
      {isToday && !asked && exercises.length === 0 && (
        <div className="card flex items-center gap-3 border-burn/30 bg-burn/5 p-4">
          <div className="text-3xl">🏋️</div>
          <div className="flex-1">
            <div className="font-bold">¿Ya hiciste ejercicio hoy?</div>
            <div className="text-sm text-muted">Te sumo las calorías que quemaste.</div>
            <div className="mt-2 flex gap-2">
              <button className="btn-primary px-3 py-2 text-sm" onClick={onExercise}>
                Sí, registrar
              </button>
              <button className="btn-ghost px-3 py-2 text-sm" onClick={() => markAsked(date)}>
                Hoy descanso
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comidas */}
      {MEALS.map((m) => {
        const list = entries.filter((e) => e.meal === m.id);
        const tot = sumItems(list.flatMap((e) => e.items));
        const budget = mealBudget(m.id, targets, entries);
        return (
          <section key={m.id} className="card overflow-hidden">
            <div className="flex items-center gap-3 p-4 pb-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-xl">{MEAL_EMOJI[m.id]}</div>
              <div className="flex-1">
                <div className="font-bold">{m.label}</div>
                <div className="text-xs text-muted">
                  {list.length ? (
                    <>
                      <b className="text-ink">{Math.round(tot.calories)} kcal</b> · P {Math.round(tot.protein)} g
                    </>
                  ) : (
                    <>Sugerido: ~{budget.calories} kcal · {m.time}</>
                  )}
                </div>
              </div>
              <button
                className="flex h-10 w-10 items-center justify-center rounded-full bg-leaf text-white transition active:scale-95"
                onClick={() => onAddFood(m.id, "photo")}
                aria-label={`Foto para ${m.label}`}
              >
                <Camera size={18} />
              </button>
            </div>

            {list.length > 0 && (
              <div className="divide-y divide-line border-t border-line">
                {list.map((e) => {
                  const t = sumItems(e.items);
                  return (
                    <div key={e.id} className="flex items-center gap-3 px-4 py-3">
                      <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => onEditEntry(e)}>
                        {e.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={e.photo} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cream text-lg">🍽️</div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate font-semibold">{e.title}</div>
                          <MacroPills p={t.protein} c={t.carbs} f={t.fat} />
                        </div>
                      </button>
                      <div className="text-right">
                        <div className="font-bold tabular-nums">{Math.round(t.calories)}</div>
                        <button className="text-muted hover:text-protein" onClick={() => removeEntry(e.id)} aria-label="Eliminar">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex border-t border-line text-sm font-semibold">
              <button className="flex flex-1 items-center justify-center gap-1.5 py-3 text-leaf hover:bg-cream" onClick={() => onAddFood(m.id, "search")}>
                <Plus size={16} /> Agregar
              </button>
              <div className="w-px bg-line" />
              <button className="flex flex-1 items-center justify-center gap-1.5 py-3 text-leaf hover:bg-cream" onClick={() => onIdeas(m.id)}>
                <Sparkles size={16} /> ¿Qué como?
              </button>
            </div>
          </section>
        );
      })}

      {/* Agua */}
      <section className="card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-water/10 text-water">
              <GlassWater size={20} />
            </div>
            <div>
              <div className="font-bold">Agua</div>
              <div className="text-xs text-muted">
                <b className="text-ink tabular-nums">{(water / 1000).toFixed(2).replace(/0$/, "")} L</b> de{" "}
                {(targets.waterMl / 1000).toFixed(1)} L
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="rounded-full bg-cream p-2" onClick={() => addWater(date, -250)} aria-label="Quitar vaso">
              <Minus size={16} />
            </button>
            <button className="flex items-center gap-1 rounded-full bg-water px-3 py-2 text-sm font-bold text-white" onClick={() => addWater(date, 250)}>
              <Plus size={14} /> 250 ml
            </button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Array.from({ length: Math.max(glasses, filled) }).map((_, i) => (
            <button
              key={i}
              onClick={() => addWater(date, (i + 1) * 250 - water)}
              className={`h-8 w-6 rounded-b-lg rounded-t-sm border-2 transition ${
                i < filled ? "border-water bg-water" : "border-water/30 bg-transparent"
              }`}
              aria-label={`${i + 1} vasos`}
            />
          ))}
        </div>
      </section>

      {/* Ejercicio */}
      <section className="card p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-burn/10 text-burn">
              <Dumbbell size={20} />
            </div>
            <div>
              <div className="font-bold">Ejercicio</div>
              <div className="text-xs text-muted">
                {burned > 0 ? (
                  <>
                    <b className="text-ink">+{burned} kcal</b> agregadas a tu meta
                  </>
                ) : (
                  "Lo que quemes se suma a tu meta"
                )}
              </div>
            </div>
          </div>
          <button className="flex items-center gap-1 rounded-full bg-burn px-3 py-2 text-sm font-bold text-white" onClick={onExercise}>
            <Plus size={14} /> Agregar
          </button>
        </div>
        {exercises.length > 0 && (
          <div className="mt-3 divide-y divide-line">
            {exercises.map((x) => (
              <div key={x.id} className="flex items-center justify-between py-2 text-sm">
                <span>
                  <b>{x.name}</b> · {x.minutes} min · {INTENSITY_LABEL[x.intensity].toLowerCase()}
                </span>
                <span className="flex items-center gap-2 font-semibold tabular-nums">
                  {x.calories} kcal
                  <button onClick={() => removeExercise(x.id)} className="text-muted hover:text-protein" aria-label="Eliminar">
                    <Trash2 size={14} />
                  </button>
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="pb-2 text-center text-xs text-muted">
        Fibra {Math.round(consumed.fiber)}/{targets.fiber} g · Los valores de la IA son estimaciones.
      </p>
    </div>
  );
}

function Side({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number; accent?: boolean }) {
  return (
    <div className="w-16 text-center">
      <div className={`mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-full ${accent ? "bg-burn/10 text-burn" : "bg-cream text-leaf"}`}>
        {icon}
      </div>
      <div className="text-lg font-extrabold tabular-nums">{value}</div>
      <div className="text-[11px] font-medium text-muted">{label}</div>
    </div>
  );
}
