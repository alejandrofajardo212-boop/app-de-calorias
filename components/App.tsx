"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, ChartColumn, House, Sparkles, User } from "lucide-react";
import type { FoodEntry, MealType, Suggestion } from "@/lib/types";
import { computeTargets, dayTargets, mealBudget, mealForNow, mealLabel } from "@/lib/nutrition";
import { todayKey } from "@/lib/date";
import { uid, useStore } from "@/lib/store";
import Onboarding from "./Onboarding";
import Today from "./Today";
import AddFood from "./AddFood";
import ExerciseSheet from "./Exercise";
import Suggestions, { MealPicker } from "./Suggestions";
import Progress from "./Progress";
import ProfileView from "./ProfileView";
import { Sheet } from "./ui";

type Tab = "today" | "ideas" | "progress" | "profile";

interface AddState {
  open: boolean;
  meal: MealType;
  mode: "photo" | "text" | "search";
  editing: FoodEntry | null;
  preset: {
    title: string;
    items: FoodEntry["items"];
    source: FoodEntry["source"];
    tip?: string;
  } | null;
}

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setHydrated(true));
    if (useStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, []);

  const profile = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);
  const allEntries = useStore((s) => s.entries);
  const allExercises = useStore((s) => s.exercises);

  const [tab, setTab] = useState<Tab>("today");
  const [date, setDate] = useState(todayKey());
  const [editingProfile, setEditingProfile] = useState(false);
  const [add, setAdd] = useState<AddState>({ open: false, meal: "breakfast", mode: "photo", editing: null, preset: null });
  const [exerciseOpen, setExerciseOpen] = useState(false);
  const [ideasMeal, setIdeasMeal] = useState<MealType | null>(null);
  const [ideasTabMeal, setIdeasTabMeal] = useState<MealType>(mealForNow());

  // Si pasa la medianoche con la app abierta y estabas viendo "hoy", salta al nuevo día
  const lastToday = useRef(todayKey());
  useEffect(() => {
    const check = () => {
      const k = todayKey();
      if (k !== lastToday.current) {
        setDate((d) => (d === lastToday.current ? k : d));
        lastToday.current = k;
      }
    };
    const t = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  const baseTargets = useMemo(() => (profile ? computeTargets(profile) : null), [profile]);
  const entries = useMemo(() => allEntries.filter((e) => e.date === date), [allEntries, date]);
  const targets = useMemo(() => {
    if (!baseTargets) return null;
    const ex = allExercises.filter((e) => e.date === date);
    return dayTargets(
      baseTargets,
      ex.reduce((a, e) => a + e.calories, 0),
      ex.reduce((a, e) => a + e.minutes, 0),
    );
  }, [baseTargets, allExercises, date]);

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-line border-t-leaf" />
      </div>
    );
  }

  if (!profile || editingProfile) {
    return (
      <Onboarding
        initial={profile}
        onCancel={profile ? () => setEditingProfile(false) : undefined}
        onDone={(p) => {
          setProfile(p);
          setEditingProfile(false);
        }}
      />
    );
  }

  const openAdd = (meal: MealType, mode: AddState["mode"]) =>
    setAdd({ open: true, meal, mode, editing: null, preset: null });

  const pickSuggestion = (meal: MealType, s: Suggestion) => {
    setIdeasMeal(null);
    setAdd({
      open: true,
      meal,
      mode: "search",
      editing: null,
      preset: {
        title: s.name,
        items: s.ingredients.map((i) => ({ ...i, id: uid() })),
        source: "suggestion",
        tip: s.why,
      },
    });
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md px-4 pb-32 pt-[max(1rem,env(safe-area-inset-top))]">
      {tab === "today" && targets && (
        <Today
          date={date}
          setDate={setDate}
          targets={targets}
          onAddFood={openAdd}
          onEditEntry={(e) => setAdd({ open: true, meal: e.meal, mode: "photo", editing: e, preset: null })}
          onIdeas={(m) => setIdeasMeal(m)}
          onExercise={() => setExerciseOpen(true)}
        />
      )}

      {tab === "ideas" && targets && (
        <div className="space-y-4">
          <div className="pt-1">
            <h1 className="text-2xl font-extrabold tracking-tight">¿Qué como?</h1>
            <p className="text-sm text-muted">Platos ajustados a lo que te falta hoy.</p>
          </div>
          <MealPicker value={ideasTabMeal} onChange={setIdeasTabMeal} />
          <Suggestions
            meal={ideasTabMeal}
            budget={mealBudget(ideasTabMeal, targets, entries)}
            dayEntries={entries}
            onPick={(s) => pickSuggestion(ideasTabMeal, s)}
          />
        </div>
      )}

      {tab === "progress" && baseTargets && <Progress baseTargets={baseTargets} />}
      {tab === "profile" && <ProfileView onEdit={() => setEditingProfile(true)} />}

      {/* Navegación inferior */}
      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-md px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="relative flex items-center justify-between rounded-[1.75rem] bg-ink px-2 py-2 text-white shadow-xl">
          <NavBtn icon={House} label="Hoy" active={tab === "today"} onClick={() => setTab("today")} />
          <NavBtn icon={Sparkles} label="Ideas" active={tab === "ideas"} onClick={() => setTab("ideas")} />
          <div className="w-16" />
          <NavBtn icon={ChartColumn} label="Progreso" active={tab === "progress"} onClick={() => setTab("progress")} />
          <NavBtn icon={User} label="Perfil" active={tab === "profile"} onClick={() => setTab("profile")} />
          <button
            onClick={() => {
              if (tab !== "today") {
                setTab("today");
                setDate(todayKey());
              }
              openAdd(mealForNow(), "photo");
            }}
            className="absolute left-1/2 top-0 flex h-16 w-16 -translate-x-1/2 -translate-y-5 items-center justify-center rounded-full border-4 border-cream bg-lime text-leaf-dark shadow-lg transition active:scale-95"
            aria-label="Tomar foto de comida"
          >
            <Camera size={26} strokeWidth={2.2} />
          </button>
        </div>
      </nav>

      <AddFood
        open={add.open}
        onClose={() => setAdd((a) => ({ ...a, open: false }))}
        date={date}
        meal={add.meal}
        initialMode={add.mode}
        editing={add.editing}
        preset={add.preset}
      />

      <ExerciseSheet open={exerciseOpen} onClose={() => setExerciseOpen(false)} date={date} />

      <Sheet open={!!ideasMeal} onClose={() => setIdeasMeal(null)} title={ideasMeal ? `Ideas para ${mealLabel(ideasMeal).toLowerCase()}` : ""}>
        {ideasMeal && targets && (
          <Suggestions
            meal={ideasMeal}
            budget={mealBudget(ideasMeal, targets, entries)}
            dayEntries={entries}
            onPick={(s) => pickSuggestion(ideasMeal, s)}
          />
        )}
      </Sheet>
    </div>
  );
}

function NavBtn({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: React.ComponentType<{ size?: number }>;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-16 flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition ${
        active ? "text-lime" : "text-white/55 hover:text-white"
      }`}
    >
      <Icon size={20} />
      {label}
    </button>
  );
}
