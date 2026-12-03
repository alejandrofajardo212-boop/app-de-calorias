import type {
  Activity,
  ExerciseEntry,
  FoodEntry,
  FoodItem,
  Goal,
  Intensity,
  Macros,
  MealType,
  Pace,
  Profile,
  Targets,
} from "./types";

/* ---------- Textos ---------- */

export const MEALS: { id: MealType; label: string; short: string; share: number; time: string }[] = [
  { id: "breakfast", label: "Desayuno", short: "Desayuno", share: 0.25, time: "6–9 a. m." },
  { id: "snack_am", label: "Snack de media mañana", short: "Snack AM", share: 0.1, time: "10–11 a. m." },
  { id: "lunch", label: "Almuerzo", short: "Almuerzo", share: 0.35, time: "12–2 p. m." },
  { id: "snack_pm", label: "Snack de media tarde", short: "Snack PM", share: 0.1, time: "4–5 p. m." },
  { id: "dinner", label: "Cena", short: "Cena", share: 0.2, time: "7–9 p. m." },
];

export const mealLabel = (m: MealType) => MEALS.find((x) => x.id === m)!.label;

export const ACTIVITY_OPTIONS: { id: Activity; label: string; hint: string; factor: number }[] = [
  { id: "sedentary", label: "Sedentaria", hint: "Oficina o estudio, casi todo el día sentado", factor: 1.2 },
  { id: "light", label: "Ligera", hint: "Caminas algo, de pie a ratos", factor: 1.3 },
  { id: "active", label: "Activa", hint: "Trabajo de pie o caminas mucho", factor: 1.45 },
  { id: "very_active", label: "Muy activa", hint: "Trabajo físico pesado", factor: 1.6 },
];

export const GOAL_OPTIONS: { id: Goal; label: string; hint: string; emoji: string }[] = [
  { id: "gain", label: "Ganar masa muscular", hint: "Superávit controlado + proteína alta", emoji: "💪" },
  { id: "lose", label: "Perder grasa", hint: "Déficit moderado sin perder músculo", emoji: "🔥" },
  { id: "maintain", label: "Mantenerme", hint: "Comer lo que gasto y recomponer", emoji: "⚖️" },
];

export const PACE_OPTIONS: Record<Goal, { id: Pace; label: string; delta: number }[]> = {
  gain: [
    { id: "slow", label: "Lento (limpio)", delta: 250 },
    { id: "normal", label: "Normal", delta: 350 },
    { id: "fast", label: "Rápido", delta: 500 },
  ],
  lose: [
    { id: "slow", label: "Suave", delta: -300 },
    { id: "normal", label: "Normal", delta: -500 },
    { id: "fast", label: "Agresivo", delta: -700 },
  ],
  maintain: [
    { id: "slow", label: "Mantener", delta: 0 },
    { id: "normal", label: "Mantener", delta: 0 },
    { id: "fast", label: "Mantener", delta: 0 },
  ],
};

/* ---------- Metas ---------- */

/** Metabolismo basal: fórmula de Mifflin-St Jeor */
export function bmr(p: Pick<Profile, "sex" | "weightKg" | "heightCm" | "age">) {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === "male" ? base + 5 : base - 161;
}

/**
 * Metas diarias. El factor de actividad NO incluye el gimnasio:
 * el ejercicio que registras cada día se suma aparte (como hace Fitia).
 */
export function computeTargets(p: Profile): Targets {
  const b = bmr(p);
  const factor = ACTIVITY_OPTIONS.find((a) => a.id === p.activity)?.factor ?? 1.2;
  const tdee = b * factor;
  const goalAdjust = PACE_OPTIONS[p.goal].find((x) => x.id === p.pace)?.delta ?? 0;
  const floor = p.sex === "male" ? 1500 : 1200;
  const calories = Math.max(floor, Math.round(tdee + goalAdjust));

  const proteinPerKg = p.goal === "gain" ? 2.0 : p.goal === "lose" ? 2.2 : 1.8;
  const protein = Math.round(p.weightKg * proteinPerKg);
  const fat = Math.round(Math.max(p.weightKg * 0.8, (calories * 0.25) / 9));
  const carbs = Math.max(50, Math.round((calories - protein * 4 - fat * 9) / 4));
  const fiber = Math.round((calories / 1000) * 14);
  const waterMl = Math.round((p.weightKg * 35) / 50) * 50;

  return { calories, protein, carbs, fat, fiber, waterMl, bmr: Math.round(b), tdee: Math.round(tdee), goalAdjust };
}

/** Metas del día sumando lo quemado en ejercicio (sobre todo en carbohidratos). */
export function dayTargets(base: Targets, exerciseKcal: number, exerciseMinutes: number): Targets {
  const extra = Math.round(exerciseKcal);
  return {
    ...base,
    calories: base.calories + extra,
    carbs: base.carbs + Math.round((extra * 0.75) / 4),
    fat: base.fat + Math.round((extra * 0.25) / 9),
    waterMl: base.waterMl + Math.round((exerciseMinutes / 60) * 500),
  };
}

/* ---------- Sumas ---------- */

export const ZERO: Macros = { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 };

export function sumItems(items: Array<Macros>): Macros {
  return items.reduce(
    (acc, i) => ({
      calories: acc.calories + (i.calories || 0),
      protein: acc.protein + (i.protein || 0),
      carbs: acc.carbs + (i.carbs || 0),
      fat: acc.fat + (i.fat || 0),
      fiber: acc.fiber + (i.fiber || 0),
    }),
    { ...ZERO },
  );
}

export const sumEntries = (entries: FoodEntry[]) => sumItems(entries.flatMap((e) => e.items));

export function scaleItem<T extends Omit<FoodItem, "id"> | FoodItem>(item: T, newGrams: number): T {
  const f = item.grams > 0 ? newGrams / item.grams : 1;
  return {
    ...item,
    grams: Math.round(newGrams),
    calories: Math.round(item.calories * f),
    protein: round1(item.protein * f),
    carbs: round1(item.carbs * f),
    fat: round1(item.fat * f),
    fiber: round1(item.fiber * f),
  };
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

/* ---------- Ejercicio ---------- */

export const EXERCISES: { id: string; label: string; emoji: string; met: Record<Intensity, number> }[] = [
  { id: "gym", label: "Pesas / gimnasio", emoji: "🏋️", met: { low: 3.5, medium: 5, high: 6 } },
  { id: "run", label: "Correr", emoji: "🏃", met: { low: 7, medium: 9.8, high: 11.5 } },
  { id: "walk", label: "Caminar", emoji: "🚶", met: { low: 2.8, medium: 3.5, high: 4.3 } },
  { id: "bike", label: "Bicicleta", emoji: "🚴", met: { low: 5, medium: 7, high: 10 } },
  { id: "soccer", label: "Fútbol", emoji: "⚽", met: { low: 6, medium: 7, high: 10 } },
  { id: "swim", label: "Natación", emoji: "🏊", met: { low: 5.8, medium: 8, high: 9.8 } },
  { id: "hiit", label: "HIIT / funcional", emoji: "⚡", met: { low: 6, medium: 8, high: 10 } },
  { id: "yoga", label: "Yoga / estiramiento", emoji: "🧘", met: { low: 2.5, medium: 3, high: 4 } },
  { id: "dance", label: "Baile", emoji: "💃", met: { low: 4.5, medium: 5.5, high: 7.3 } },
  { id: "other", label: "Otro deporte", emoji: "🏅", met: { low: 4, medium: 5, high: 7 } },
];

export const INTENSITY_LABEL: Record<Intensity, string> = { low: "Suave", medium: "Moderada", high: "Intensa" };

/** Calorías netas quemadas (descontando lo que gastarías en reposo). */
export function exerciseCalories(exId: string, intensity: Intensity, minutes: number, weightKg: number) {
  const ex = EXERCISES.find((e) => e.id === exId) ?? EXERCISES[EXERCISES.length - 1];
  const met = ex.met[intensity];
  return Math.round((met - 1) * weightKg * (minutes / 60));
}

export const sumExercise = (list: ExerciseEntry[]) => ({
  calories: list.reduce((a, e) => a + e.calories, 0),
  minutes: list.reduce((a, e) => a + e.minutes, 0),
});

/* ---------- Recomendación por comida ---------- */

/**
 * Lo que "le toca" a una comida: reparte lo que falta del día entre las comidas
 * que todavía no has registrado, según su peso (desayuno 25 %, almuerzo 35 %…).
 */
export function mealBudget(meal: MealType, targets: Macros, eaten: FoodEntry[]): Macros {
  const consumed = sumEntries(eaten);
  const remaining: Macros = {
    calories: Math.max(0, targets.calories - consumed.calories),
    protein: Math.max(0, targets.protein - consumed.protein),
    carbs: Math.max(0, targets.carbs - consumed.carbs),
    fat: Math.max(0, targets.fat - consumed.fat),
    fiber: Math.max(0, targets.fiber - consumed.fiber),
  };
  const logged = new Set(eaten.map((e) => e.meal));
  const pending = MEALS.filter((m) => !logged.has(m.id) || m.id === meal);
  const total = pending.reduce((a, m) => a + m.share, 0) || 1;
  const share = (MEALS.find((m) => m.id === meal)!.share) / total;
  return {
    calories: Math.round(remaining.calories * share),
    protein: Math.round(remaining.protein * share),
    carbs: Math.round(remaining.carbs * share),
    fat: Math.round(remaining.fat * share),
    fiber: Math.round(remaining.fiber * share),
  };
}

/** Comida que corresponde según la hora actual. */
export function mealForNow(d = new Date()): MealType {
  const h = d.getHours() + d.getMinutes() / 60;
  if (h < 9.5) return "breakfast";
  if (h < 11.5) return "snack_am";
  if (h < 15) return "lunch";
  if (h < 18) return "snack_pm";
  return "dinner";
}

/** Consejo corto del "coach" según cómo va el día. */
export function coachTip(targets: Targets, consumed: Macros, waterMl: number, hour = new Date().getHours()): string {
  const pctCal = consumed.calories / targets.calories;
  const protLeft = Math.round(targets.protein - consumed.protein);
  if (consumed.calories === 0) {
    return hour < 11
      ? "Arranca el día con un desayuno que tenga proteína: huevos, yogur griego o queso."
      : "Aún no registras comidas hoy. Toma una foto de lo próximo que comas.";
  }
  if (pctCal > 1.05) return "Ya pasaste tu meta de calorías. Si tienes hambre, elige verduras o proteína magra.";
  if (protLeft > 40 && hour >= 15)
    return `Te faltan ${protLeft} g de proteína. En la cena prioriza pollo, pescado, atún, huevos o carne magra.`;
  if (waterMl < targets.waterMl * 0.4 && hour >= 13) return "Vas atrasado con el agua. Tómate un vaso ahora 💧";
  if (protLeft <= 0) return "¡Meta de proteína cumplida! Completa las calorías con carbohidratos de calidad.";
  if (pctCal > 0.85) return "Casi llegas a tu meta. Una última comida ligera y listo.";
  return `Vas en ${Math.round(pctCal * 100)} % de tus calorías y te faltan ${Math.max(0, protLeft)} g de proteína.`;
}
