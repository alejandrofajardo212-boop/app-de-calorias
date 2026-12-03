"use client";

import { create } from "zustand";
import { persist, createJSONStorage, type StateStorage } from "zustand/middleware";
import { get, set, del } from "idb-keyval";
import type { ExerciseEntry, FoodEntry, Profile, WeightEntry } from "./types";
import { todayKey } from "./date";

/** Guarda todo en IndexedDB (aguanta fotos, a diferencia de localStorage). */
const idbStorage: StateStorage = {
  getItem: async (name) => (await get(name)) ?? null,
  setItem: async (name, value) => set(name, value),
  removeItem: async (name) => del(name),
};

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

interface State {
  profile: Profile | null;
  entries: FoodEntry[];
  exercises: ExerciseEntry[];
  water: Record<string, number>;
  weights: WeightEntry[];
  /** Días en los que ya respondiste "¿hiciste ejercicio hoy?" */
  exerciseAsked: Record<string, boolean>;

  setProfile: (p: Profile) => void;
  addEntry: (e: Omit<FoodEntry, "id" | "createdAt">) => void;
  updateEntry: (id: string, patch: Partial<FoodEntry>) => void;
  removeEntry: (id: string) => void;
  addExercise: (e: Omit<ExerciseEntry, "id" | "createdAt">) => void;
  removeExercise: (id: string) => void;
  addWater: (date: string, ml: number) => void;
  logWeight: (kg: number, date?: string) => void;
  markExerciseAsked: (date: string) => void;
  importData: (data: Partial<State>) => void;
  reset: () => void;
}

export const useStore = create<State>()(
  persist(
    (setState) => ({
      profile: null,
      entries: [],
      exercises: [],
      water: {},
      weights: [],
      exerciseAsked: {},

      setProfile: (p) =>
        setState((s) => {
          const weights = [...s.weights];
          const today = todayKey();
          const last = weights[weights.length - 1];
          if (!last || last.kg !== p.weightKg) {
            const idx = weights.findIndex((w) => w.date === today);
            if (idx >= 0) weights[idx] = { date: today, kg: p.weightKg };
            else weights.push({ date: today, kg: p.weightKg });
          }
          return { profile: p, weights };
        }),

      addEntry: (e) =>
        setState((s) => ({ entries: [...s.entries, { ...e, id: uid(), createdAt: new Date().toISOString() }] })),
      updateEntry: (id, patch) =>
        setState((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      removeEntry: (id) => setState((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),

      addExercise: (e) =>
        setState((s) => ({
          exercises: [...s.exercises, { ...e, id: uid(), createdAt: new Date().toISOString() }],
          exerciseAsked: { ...s.exerciseAsked, [e.date]: true },
        })),
      removeExercise: (id) => setState((s) => ({ exercises: s.exercises.filter((e) => e.id !== id) })),

      addWater: (date, ml) =>
        setState((s) => ({ water: { ...s.water, [date]: Math.max(0, (s.water[date] ?? 0) + ml) } })),

      logWeight: (kg, date = todayKey()) =>
        setState((s) => {
          const weights = s.weights.filter((w) => w.date !== date);
          weights.push({ date, kg });
          weights.sort((a, b) => a.date.localeCompare(b.date));
          const isLatest = weights[weights.length - 1].date === date;
          return {
            weights,
            profile: s.profile && isLatest ? { ...s.profile, weightKg: kg } : s.profile,
          };
        }),

      markExerciseAsked: (date) => setState((s) => ({ exerciseAsked: { ...s.exerciseAsked, [date]: true } })),

      importData: (data) => setState(() => ({ ...data })),
      reset: () =>
        setState(() => ({ profile: null, entries: [], exercises: [], water: {}, weights: [], exerciseAsked: {} })),
    }),
    {
      name: "fitplato-v1",
      storage: createJSONStorage(() => idbStorage),
      partialize: (s) => ({
        profile: s.profile,
        entries: s.entries,
        exercises: s.exercises,
        water: s.water,
        weights: s.weights,
        exerciseAsked: s.exerciseAsked,
      }),
    },
  ),
);
