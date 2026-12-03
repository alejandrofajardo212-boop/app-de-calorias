"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import type { Activity, Goal, Pace, Profile, Sex } from "@/lib/types";
import { ACTIVITY_OPTIONS, GOAL_OPTIONS, PACE_OPTIONS, computeTargets } from "@/lib/nutrition";
import { NumberField } from "./ui";

type Draft = {
  name: string;
  sex: Sex | null;
  age: number | "";
  weightKg: number | "";
  heightCm: number | "";
  activity: Activity | null;
  trainingDays: number;
  goal: Goal | null;
  pace: Pace;
  targetWeightKg: number | "";
  preferences: string;
};

const STEPS = ["Nombre", "Datos", "Medidas", "Actividad", "Objetivo", "Gustos", "Plan"];

export default function Onboarding({
  initial,
  onDone,
  onCancel,
}: {
  initial?: Profile | null;
  onDone: (p: Profile) => void;
  onCancel?: () => void;
}) {
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(() => ({
    name: initial?.name ?? "",
    sex: initial?.sex ?? null,
    age: initial?.age ?? "",
    weightKg: initial?.weightKg ?? "",
    heightCm: initial?.heightCm ?? "",
    activity: initial?.activity ?? null,
    trainingDays: initial?.trainingDays ?? 4,
    goal: initial?.goal ?? null,
    pace: initial?.pace ?? "normal",
    targetWeightKg: initial?.targetWeightKg ?? "",
    preferences: initial?.preferences ?? "",
  }));
  const up = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  const valid = [
    d.name.trim().length > 0,
    !!d.sex && num(d.age, 13, 99),
    num(d.weightKg, 30, 300) && num(d.heightCm, 120, 230),
    !!d.activity,
    !!d.goal,
    true,
    true,
  ][step];

  const profile: Profile | null = useMemo(() => {
    if (!d.sex || !d.activity || !d.goal || d.age === "" || d.weightKg === "" || d.heightCm === "") return null;
    return {
      name: d.name.trim(),
      sex: d.sex,
      age: Number(d.age),
      weightKg: Number(d.weightKg),
      heightCm: Number(d.heightCm),
      activity: d.activity,
      trainingDays: d.trainingDays,
      goal: d.goal,
      pace: d.goal === "maintain" ? "normal" : d.pace,
      targetWeightKg: d.targetWeightKg === "" ? undefined : Number(d.targetWeightKg),
      preferences: d.preferences.trim(),
      createdAt: initial?.createdAt ?? new Date().toISOString(),
    };
  }, [d, initial]);

  const targets = profile ? computeTargets(profile) : null;
  const bmi = profile ? profile.weightKg / (profile.heightCm / 100) ** 2 : 0;

  const next = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else if (profile) onDone(profile);
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-6 pt-[max(1.25rem,env(safe-area-inset-top))]">
      {/* Progreso */}
      <div className="mb-6 flex items-center gap-3">
        {step > 0 ? (
          <button onClick={() => setStep(step - 1)} className="rounded-full bg-paper p-2" aria-label="Atrás">
            <ArrowLeft size={18} />
          </button>
        ) : onCancel ? (
          <button onClick={onCancel} className="rounded-full bg-paper p-2" aria-label="Cancelar">
            <ArrowLeft size={18} />
          </button>
        ) : (
          <div className="h-[34px] w-[34px]" />
        )}
        <div className="flex flex-1 gap-1.5">
          {STEPS.map((s, i) => (
            <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-leaf" : "bg-line"}`} />
          ))}
        </div>
        <span className="w-10 text-right text-xs font-semibold text-muted">
          {step + 1}/{STEPS.length}
        </span>
      </div>

      <div key={step} className="fade-enter flex-1">
        {step === 0 && (
          <>
            {!initial && (
              <div className="mb-8">
                <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-leaf text-2xl">🥗</div>
                <h1 className="text-3xl font-extrabold leading-tight tracking-tight">
                  Bienvenido a <span className="text-leaf">FitPlato</span>
                </h1>
                <p className="mt-2 text-muted">
                  Toma foto a lo que comes, la IA calcula calorías y macros, y te digo qué comer para llegar a tu meta.
                </p>
              </div>
            )}
            <Q title="¿Cómo te llamas?" />
            <input
              className="input text-lg"
              placeholder="Tu nombre"
              autoFocus
              value={d.name}
              onChange={(e) => up("name", e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && valid && next()}
            />
          </>
        )}

        {step === 1 && (
          <>
            <Q title={`Mucho gusto, ${d.name.split(" ")[0]}`} sub="Esto sirve para calcular tu metabolismo basal." />
            <span className="label">Sexo biológico</span>
            <div className="mb-5 grid grid-cols-2 gap-3">
              {(
                [
                  ["male", "Hombre", "🙋‍♂️"],
                  ["female", "Mujer", "🙋‍♀️"],
                ] as const
              ).map(([id, label, e]) => (
                <button key={id} className="chip py-4 text-center" data-on={d.sex === id} onClick={() => up("sex", id)}>
                  <div className="text-2xl">{e}</div>
                  <div className="mt-1 font-semibold">{label}</div>
                </button>
              ))}
            </div>
            <NumberField label="Edad" suffix="años" value={d.age} onChange={(v) => up("age", v)} min={13} max={99} />
          </>
        )}

        {step === 2 && (
          <>
            <Q title="¿Cuánto mides y cuánto pesas?" sub="Pésate en la mañana, en ayunas, para más precisión." />
            <div className="space-y-4">
              <NumberField label="Estatura" suffix="cm" value={d.heightCm} onChange={(v) => up("heightCm", v)} />
              <NumberField label="Peso actual" suffix="kg" step={0.1} value={d.weightKg} onChange={(v) => up("weightKg", v)} />
            </div>
            {bmi > 0 && num(d.weightKg, 30, 300) && num(d.heightCm, 120, 230) && (
              <p className="mt-4 rounded-2xl bg-paper p-4 text-sm text-muted">
                Tu IMC es <b className="text-ink">{bmi.toFixed(1)}</b>. Es solo una referencia: no distingue músculo de grasa.
              </p>
            )}
          </>
        )}

        {step === 3 && (
          <>
            <Q title="¿Qué tan activo es tu día?" sub="Sin contar el gimnasio: el ejercicio lo registras aparte y se suma a tus calorías." />
            <div className="space-y-2.5">
              {ACTIVITY_OPTIONS.map((a) => (
                <button key={a.id} className="chip block w-full" data-on={d.activity === a.id} onClick={() => up("activity", a.id)}>
                  <div className="font-semibold">{a.label}</div>
                  <div className="text-sm text-muted">{a.hint}</div>
                </button>
              ))}
            </div>
            <span className="label mt-6">¿Cuántos días a la semana entrenas?</span>
            <div className="grid grid-cols-8 gap-1.5">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button
                  key={n}
                  className="chip px-0 py-2.5 text-center font-bold"
                  data-on={d.trainingDays === n}
                  onClick={() => up("trainingDays", n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <Q title="¿Cuál es tu objetivo?" />
            <div className="space-y-2.5">
              {GOAL_OPTIONS.map((g) => (
                <button key={g.id} className="chip flex w-full items-center gap-3" data-on={d.goal === g.id} onClick={() => up("goal", g.id)}>
                  <span className="text-2xl">{g.emoji}</span>
                  <span>
                    <span className="block font-semibold">{g.label}</span>
                    <span className="block text-sm text-muted">{g.hint}</span>
                  </span>
                </button>
              ))}
            </div>
            {d.goal && d.goal !== "maintain" && (
              <>
                <span className="label mt-6">Ritmo</span>
                <div className="grid grid-cols-3 gap-2">
                  {PACE_OPTIONS[d.goal].map((p) => (
                    <button key={p.id} className="chip px-2 text-center" data-on={d.pace === p.id} onClick={() => up("pace", p.id)}>
                      <div className="text-sm font-semibold">{p.label}</div>
                      <div className="text-xs text-muted">
                        {p.delta > 0 ? "+" : ""}
                        {p.delta} kcal/día
                      </div>
                    </button>
                  ))}
                </div>
                <div className="mt-5">
                  <NumberField
                    label="Peso meta (opcional)"
                    suffix="kg"
                    step={0.1}
                    value={d.targetWeightKg}
                    onChange={(v) => up("targetWeightKg", v)}
                  />
                </div>
              </>
            )}
          </>
        )}

        {step === 5 && (
          <>
            <Q
              title="¿Algo que deba saber de tu comida?"
              sub="Alergias, cosas que no te gustan, si eres vegetariano, tu presupuesto… La IA lo tendrá en cuenta al recomendarte platos."
            />
            <textarea
              className="input min-h-32 resize-none"
              placeholder="Ej.: No me gusta el pescado, soy intolerante a la lactosa, prefiero comidas rápidas de preparar."
              value={d.preferences}
              onChange={(e) => up("preferences", e.target.value)}
            />
          </>
        )}

        {step === 6 && targets && profile && (
          <>
            <Q title="Tu plan diario" sub="Calculado con la fórmula de Mifflin-St Jeor. Puedes cambiarlo cuando quieras desde tu perfil." />
            <div className="card overflow-hidden">
              <div className="bg-leaf p-5 text-white">
                <div className="text-sm opacity-80">Meta de calorías</div>
                <div className="text-5xl font-extrabold tabular-nums">{targets.calories.toLocaleString("es-CO")}</div>
                <div className="text-sm opacity-80">kcal al día (+ lo que quemes entrenando)</div>
              </div>
              <div className="grid grid-cols-3 divide-x divide-line border-b border-line text-center">
                <Stat label="Proteína" value={`${targets.protein} g`} color="var(--color-protein)" />
                <Stat label="Carbos" value={`${targets.carbs} g`} color="var(--color-carbs)" />
                <Stat label="Grasas" value={`${targets.fat} g`} color="var(--color-fat)" />
              </div>
              <div className="space-y-2 p-5 text-sm">
                <Row k="Metabolismo basal" v={`${targets.bmr} kcal`} />
                <Row k="Gasto diario (sin ejercicio)" v={`${targets.tdee} kcal`} />
                <Row k={profile.goal === "gain" ? "Superávit para ganar músculo" : profile.goal === "lose" ? "Déficit" : "Ajuste"} v={`${targets.goalAdjust > 0 ? "+" : ""}${targets.goalAdjust} kcal`} />
                <Row k="Agua" v={`${(targets.waterMl / 1000).toFixed(1)} L`} />
                <Row k="Fibra" v={`${targets.fiber} g`} />
              </div>
            </div>
            {profile.goal === "gain" && (
              <p className="mt-4 text-sm text-muted">
                💡 Con este superávit deberías ganar unos {((targets.goalAdjust * 30) / 7700).toFixed(1)} kg al mes. Si en 3 semanas
                la báscula no se mueve, sube 150 kcal.
              </p>
            )}
          </>
        )}
      </div>

      <button className="btn-primary mt-8 w-full py-4 text-base" disabled={!valid} onClick={next}>
        {step === STEPS.length - 1 ? (
          <>
            {initial ? "Guardar cambios" : "¡Empezar!"} <Check size={18} />
          </>
        ) : (
          <>
            Continuar <ArrowRight size={18} />
          </>
        )}
      </button>
    </div>
  );
}

function num(v: number | "", min: number, max: number) {
  return v !== "" && !Number.isNaN(v) && v >= min && v <= max;
}

function Q({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
      {sub && <p className="mt-1 text-muted">{sub}</p>}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="p-3">
      <div className="text-lg font-extrabold tabular-nums" style={{ color }}>
        {value}
      </div>
      <div className="text-xs font-medium text-muted">{label}</div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted">{k}</span>
      <span className="font-semibold tabular-nums">{v}</span>
    </div>
  );
}
