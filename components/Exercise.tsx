"use client";

import { useEffect, useState } from "react";
import { Flame } from "lucide-react";
import type { Intensity } from "@/lib/types";
import { EXERCISES, INTENSITY_LABEL, exerciseCalories } from "@/lib/nutrition";
import { useStore } from "@/lib/store";
import { Sheet } from "./ui";

export default function ExerciseSheet({ open, onClose, date }: { open: boolean; onClose: () => void; date: string }) {
  const weight = useStore((s) => s.profile?.weightKg ?? 70);
  const addExercise = useStore((s) => s.addExercise);
  const [ex, setEx] = useState("gym");
  const [minutes, setMinutes] = useState(60);
  const [intensity, setIntensity] = useState<Intensity>("medium");
  const [custom, setCustom] = useState("");

  useEffect(() => {
    if (open) {
      setEx("gym");
      setMinutes(60);
      setIntensity("medium");
      setCustom("");
    }
  }, [open]);

  const kcal = exerciseCalories(ex, intensity, minutes, weight);
  const def = EXERCISES.find((e) => e.id === ex)!;

  return (
    <Sheet open={open} onClose={onClose} title="¿Qué ejercicio hiciste?">
      <div className="grid grid-cols-2 gap-2">
        {EXERCISES.map((e) => (
          <button key={e.id} className="chip flex items-center gap-2 px-3 py-2.5" data-on={ex === e.id} onClick={() => setEx(e.id)}>
            <span className="text-xl">{e.emoji}</span>
            <span className="text-sm font-semibold">{e.label}</span>
          </button>
        ))}
      </div>

      {ex === "other" && (
        <input className="input mt-3" placeholder="¿Cuál deporte?" value={custom} onChange={(e) => setCustom(e.target.value)} />
      )}

      <label className="label mt-5">¿Cuánto tiempo?</label>
      <div className="card p-4">
        <div className="text-center text-3xl font-extrabold tabular-nums">
          {minutes} <span className="text-base font-semibold text-muted">min</span>
        </div>
        <input
          type="range"
          min={5}
          max={180}
          step={5}
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value))}
          className="mt-2 w-full accent-[var(--color-leaf)]"
        />
        <div className="mt-2 grid grid-cols-4 gap-2">
          {[30, 45, 60, 90].map((m) => (
            <button key={m} className="chip whitespace-nowrap px-2 py-1.5 text-center text-sm" data-on={minutes === m} onClick={() => setMinutes(m)}>
              {m} min
            </button>
          ))}
        </div>
      </div>

      <label className="label mt-5">Intensidad</label>
      <div className="grid grid-cols-3 gap-2">
        {(["low", "medium", "high"] as const).map((i) => (
          <button key={i} className="chip text-center text-sm font-semibold" data-on={intensity === i} onClick={() => setIntensity(i)}>
            {INTENSITY_LABEL[i]}
          </button>
        ))}
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-burn/10 p-4">
        <Flame className="text-burn" />
        <div>
          <div className="text-xl font-extrabold tabular-nums">≈ {kcal} kcal quemadas</div>
          <div className="text-sm text-muted">Se suman a tu meta de hoy para que recuperes bien.</div>
        </div>
      </div>

      <button
        className="btn-primary mt-5 w-full"
        disabled={minutes <= 0}
        onClick={() => {
          addExercise({
            date,
            name: ex === "other" && custom.trim() ? custom.trim() : def.label,
            minutes,
            intensity,
            calories: kcal,
          });
          onClose();
        }}
      >
        Registrar ejercicio
      </button>
    </Sheet>
  );
}
