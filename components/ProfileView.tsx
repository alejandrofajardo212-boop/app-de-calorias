"use client";

import { useRef } from "react";
import { Download, Pencil, RotateCcw, Upload } from "lucide-react";
import { ACTIVITY_OPTIONS, GOAL_OPTIONS, computeTargets } from "@/lib/nutrition";
import { useStore } from "@/lib/store";
import { useAiStatus } from "@/lib/useAi";

export default function ProfileView({ onEdit }: { onEdit: () => void }) {
  const state = useStore();
  const profile = state.profile!;
  const t = computeTargets(profile);
  const ai = useAiStatus();
  const fileRef = useRef<HTMLInputElement>(null);

  const exportData = () => {
    const { profile, entries, exercises, water, weights, exerciseAsked } = useStore.getState();
    const blob = new Blob([JSON.stringify({ profile, entries, exercises, water, weights, exerciseAsked }, null, 1)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `fitplato-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (f?: File) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!data.profile) throw new Error();
      if (confirm("Esto reemplaza todos tus datos actuales por los del respaldo. ¿Continuar?")) state.importData(data);
    } catch {
      alert("Ese archivo no es un respaldo válido de FitPlato.");
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="pt-1 text-2xl font-extrabold tracking-tight">Perfil</h1>

      <section className="card p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-leaf text-2xl font-extrabold text-lime">
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <div className="text-lg font-bold">{profile.name}</div>
            <div className="text-sm text-muted">
              {profile.age} años · {profile.heightCm} cm · {profile.weightKg} kg
            </div>
          </div>
          <button className="btn-ghost px-3 py-2 text-sm" onClick={onEdit}>
            <Pencil size={14} /> Editar
          </button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
          <Info k="Objetivo" v={GOAL_OPTIONS.find((g) => g.id === profile.goal)!.label} />
          <Info k="Actividad" v={ACTIVITY_OPTIONS.find((a) => a.id === profile.activity)!.label} />
          <Info k="Entrenas" v={`${profile.trainingDays} días/semana`} />
          <Info k="Peso meta" v={profile.targetWeightKg ? `${profile.targetWeightKg} kg` : "—"} />
        </div>
        {profile.preferences && <p className="mt-3 rounded-2xl bg-cream p-3 text-sm text-muted">🍽️ {profile.preferences}</p>}
      </section>

      <section className="card p-5">
        <h2 className="font-bold">Tus metas diarias</h2>
        <div className="mt-3 space-y-2 text-sm">
          <Row k="Calorías" v={`${t.calories} kcal`} strong />
          <Row k="Proteína" v={`${t.protein} g (${Math.round((t.protein / profile.weightKg) * 10) / 10} g/kg)`} />
          <Row k="Carbohidratos" v={`${t.carbs} g`} />
          <Row k="Grasas" v={`${t.fat} g`} />
          <Row k="Fibra" v={`${t.fiber} g`} />
          <Row k="Agua" v={`${(t.waterMl / 1000).toFixed(1)} L`} />
        </div>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-semibold text-leaf">¿Cómo se calcula?</summary>
          <div className="mt-2 space-y-1 text-muted">
            <p>
              <b>Metabolismo basal</b> (Mifflin-St Jeor): {t.bmr} kcal.
            </p>
            <p>
              <b>Gasto diario sin ejercicio</b>: {t.bmr} × factor de actividad = {t.tdee} kcal.
            </p>
            <p>
              <b>Ajuste por objetivo</b>: {t.goalAdjust > 0 ? "+" : ""}
              {t.goalAdjust} kcal.
            </p>
            <p>
              <b>Proteína</b>: {profile.goal === "gain" ? "2.0" : profile.goal === "lose" ? "2.2" : "1.8"} g por kg. <b>Grasa</b>: ~25 % de
              las calorías. <b>Carbohidratos</b>: el resto.
            </p>
            <p>Cuando registras ejercicio, esas calorías se suman a la meta del día (sobre todo en carbohidratos).</p>
          </div>
        </details>
      </section>

      <section className="card p-5">
        <h2 className="font-bold">Inteligencia artificial</h2>
        <p className="mt-1 text-sm text-muted">
          {ai === null
            ? "Revisando…"
            : ai.ai
              ? `Activa ✓ · ${ai.provider === "gemini" ? "Google Gemini (gratis)" : "Claude"} · ${ai.model}`
              : "No configurada. Agrega GEMINI_API_KEY (gratis) en las variables de entorno y reinicia (mira el README)."}
        </p>
      </section>

      <section className="card divide-y divide-line">
        <button className="flex w-full items-center gap-3 p-4 text-left font-semibold" onClick={exportData}>
          <Download size={18} className="text-leaf" /> Descargar respaldo de mis datos
        </button>
        <button className="flex w-full items-center gap-3 p-4 text-left font-semibold" onClick={() => fileRef.current?.click()}>
          <Upload size={18} className="text-leaf" /> Restaurar desde respaldo
        </button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => importData(e.target.files?.[0])} />
        <button
          className="flex w-full items-center gap-3 p-4 text-left font-semibold text-protein"
          onClick={() => confirm("¿Borrar TODOS tus datos? No se puede deshacer.") && state.reset()}
        >
          <RotateCcw size={18} /> Borrar todo y empezar de cero
        </button>
      </section>

      <p className="pb-2 text-center text-xs text-muted">
        Tus datos se guardan solo en este dispositivo. FitPlato da estimaciones; no reemplaza a un nutricionista.
      </p>
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div className="rounded-2xl bg-cream p-3">
      <div className="text-xs text-muted">{k}</div>
      <div className="font-semibold">{v}</div>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted">{k}</span>
      <span className={`tabular-nums ${strong ? "font-extrabold" : "font-semibold"}`}>{v}</span>
    </div>
  );
}
