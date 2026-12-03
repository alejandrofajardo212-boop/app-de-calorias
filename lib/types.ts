export type Sex = "male" | "female";
export type Goal = "gain" | "lose" | "maintain";
export type Pace = "slow" | "normal" | "fast";
export type Activity = "sedentary" | "light" | "active" | "very_active";
export type MealType = "breakfast" | "snack_am" | "lunch" | "snack_pm" | "dinner";
export type Intensity = "low" | "medium" | "high";

export interface Profile {
  name: string;
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activity: Activity;
  goal: Goal;
  pace: Pace;
  targetWeightKg?: number;
  trainingDays: number;
  preferences: string;
  createdAt: string;
}

export interface Macros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface Targets extends Macros {
  waterMl: number;
  bmr: number;
  tdee: number;
  goalAdjust: number;
}

export interface FoodItem extends Macros {
  id: string;
  name: string;
  grams: number;
}

export interface FoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  meal: MealType;
  title: string;
  items: FoodItem[];
  photo?: string; // miniatura en dataURL
  source: "photo" | "text" | "manual" | "suggestion";
  tip?: string;
  createdAt: string;
}

export interface ExerciseEntry {
  id: string;
  date: string;
  name: string;
  minutes: number;
  intensity: Intensity;
  calories: number;
  createdAt: string;
}

export interface WeightEntry {
  date: string;
  kg: number;
}

/** Respuesta de la IA al analizar una foto o descripción */
export interface AnalysisResult {
  dish_name: string;
  confidence: "alta" | "media" | "baja";
  items: Array<Omit<FoodItem, "id">>;
  assumptions: string;
  tip: string;
}

export interface Suggestion {
  name: string;
  description: string;
  prep_minutes: number;
  why: string;
  ingredients: Array<Omit<FoodItem, "id">>;
}
