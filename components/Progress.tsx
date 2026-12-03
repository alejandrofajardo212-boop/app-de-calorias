"use client";

import { useMemo, useState } from "react";
import { Scale, TrendingDown, TrendingUp } from "lucide-react";
import type { Targets } from "@/lib/types";
import { addDays, parseKey, shortDay, todayKey } from "@/lib/date";
import { computeTargets, dayTargets, sumEntries } from "@/lib/nutrition";
import { useStore } from "@/lib/store";

export default function Progress({ baseTargets }: { baseTargets: Targets }) {
  const profile = useStore((s) => s.profile)!;
  const entries = useStore((s) => s.entries);
  const exercises = useStore((s) => s.exercises);
  const weights = useStore((s) => s.weights);
  const water = useStore((s) => s.water);
  const logWeight = useStore((s) => s.logWeight);
  const [w, setW] = useState<number | "">("");

  const today = todayKey();
  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(today, i - 6);
      const ex = exercises.filter((e) => e.date === d);
      const t = dayTargets(
        baseTargets,
        ex.reduce((a, e) => a + e.calories, 0),
        ex.reduce((a, e) => a + e.minutes, 0),
      );
      const c = sumEntries(entries.filter((e) => e.date === d));
      return { d, target: t.calories, kcal: c.calories, protein: c.protein, proteinTarget: t.protein, water: water[d] ?? 0, waterT: t.waterMl };
    });
  }, [entries, exercises, water, baseTargets, today]);

  const logged = days.filter((d) => d.kcal > 0);
  const avgKcal = logged.length ? Math.round(logged.reduce((a, d) => a + d.kcal, 0) / logged.length) : 0;
  const avgProt = logged.length ? Math.round(logged.reduce((a, d) => a + d.protein, 0) / logged.length) : 0;
  const hitDays = logged.filter((d) => Math.abs(d.kcal - d.target) / d.target <= 0.1).length;
  const maxK = Math.max(...days.map((d) => Math.max(d.kcal, d.target)), 1);

  // Racha de días registrando comida
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = addDays(today, -i);
    if (entries.some((e) => e.date === d)) streak++;
    else if (i > 0) break;
  }

  const first = weights[0]?.kg ?? profile.weightKg;
  const last = weights[weights.length - 1]?.kg ?? profile.weightKg;
  const diff = Math.round((last - first) * 10) / 10;
  const t = computeTargets(profile);

  return (
    <div className="space-y-4">
      <h1 className="pt-1 text-2xl font-extrabold tracking-tight">Tu progreso</h1>

      <div className="grid grid-cols-3 gap-3">
        <Tile big={`${streak}`} label={streak === 1 ? "día de racha" : "días de racha"} emoji="🔥" />
        <Tile big={`${hitDays}/7`} label="días en meta" emoji="🎯" />
        <Tile big={`${avgProt} g`} label="proteína prom." emoji="🥩" />
      </div>

      {/* Calorías 7 días */}
      <section className="card p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-bold">Calorías · últimos 7 días</h2>
          <span className="text-sm text-muted">prom. {avgKcal.toLocaleString("es-CO")}</span>
        </div>
        <div className="relative mt-6 flex h-36 items-end gap-2">
          {days.map((d) => {
            const h = (d.kcal / maxK) * 100;
            const th = (d.target / maxK) * 100;
            const ok = d.kcal > 0 && Math.abs(d.kcal - d.target) / d.target <= 0.1;
            return (
              <div key={d.d} className="relative h-full flex-1">
                <div className="absolute -left-1 -right-1 border-t-2 border-dashed border-leaf/35" style={{ bottom: `${th}%` }} />
                <div
                  className={`absolute bottom-0 left-0 right-0 rounded-t-lg transition-all ${ok ? "bg-leaf" : d.kcal > d.target ? "bg-protein/80" : "bg-carbs/80"}`}
                  style={{ height: `${h}%`, minHeight: d.kcal ? 4 : 0 }}
                />
                {d.kcal > 0 && (
                  <div className="absolute left-0 right-0 text-center text-[10px] font-semibold tabular-nums text-muted" style={{ bottom: `calc(${h}% + 2px)` }}>
                    {Math.round(d.kcal)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex gap-2">
          {days.map((d) => (
            <div key={d.d} className={`flex-1 text-center text-xs capitalize ${d.d === today ? "font-bold text-ink" : "text-muted"}`}>
              {shortDay(d.d)}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted">
          <Legend c="bg-leaf" t="En meta (±10 %)" />
          <span className="flex items-center gap-1.5"><span className="w-3 border-t-2 border-dashed border-leaf/50" /> Meta</span>
          <Legend c="bg-carbs/80" t="Por debajo" />
          <Legend c="bg-protein/80" t="Por encima" />
        </div>
      </section>

      {/* Peso */}
      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-bold">Peso</h2>
          <span className={`flex items-center gap-1 text-sm font-bold ${diff === 0 ? "text-muted" : (diff > 0) === (profile.goal === "gain") ? "text-leaf" : "text-protein"}`}>
            {diff > 0 ? <TrendingUp size={16} /> : diff < 0 ? <TrendingDown size={16} /> : null}
            {diff > 0 ? "+" : ""}
            {diff} kg
          </span>
        </div>
        <div className="mt-1 text-4xl font-extrabold tabular-nums">
          {last} <span className="text-lg text-muted">kg</span>
        </div>
        {profile.targetWeightKg && (
          <div className="text-sm text-muted">
            Meta: {profile.targetWeightKg} kg · faltan {Math.abs(Math.round((profile.targetWeightKg - last) * 10) / 10)} kg
          </div>
        )}
        <WeightChart data={weights} />
        <div className="mt-4 flex gap-2">
          <div className="relative flex-1">
            <input
              type="number"
              inputMode="decimal"
              step={0.1}
              className="input"
              placeholder="Peso de hoy"
              value={w}
              onChange={(e) => setW(e.target.value === "" ? "" : Number(e.target.value))}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">kg</span>
          </div>
          <button
            className="btn-primary"
            disabled={w === "" || w < 30 || w > 300}
            onClick={() => {
              logWeight(Number(w));
              setW("");
            }}
          >
            <Scale size={16} /> Registrar
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          Al registrar peso se recalculan tus metas (hoy: {t.calories} kcal, {t.protein} g proteína). Pésate 1–2 veces por semana, en ayunas.
        </p>
      </section>

      {/* Agua */}
      <section className="card p-5">
        <h2 className="font-bold">Agua · últimos 7 días</h2>
        <div className="mt-3 grid grid-cols-7 gap-2 text-center">
          {days.map((d) => {
            const pct = Math.min(1, d.water / d.waterT);
            return (
              <div key={d.d}>
                <div className="relative mx-auto h-16 w-full overflow-hidden rounded-xl bg-water/10">
                  <div className="absolute bottom-0 left-0 right-0 bg-water transition-all" style={{ height: `${pct * 100}%` }} />
                </div>
                <div className="mt-1 text-xs capitalize text-muted">{shortDay(d.d)}</div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Tile({ big, label, emoji }: { big: string; label: string; emoji: string }) {
  return (
    <div className="card p-3 text-center">
      <div className="text-lg">{emoji}</div>
      <div className="text-xl font-extrabold tabular-nums">{big}</div>
      <div className="text-[11px] font-medium leading-tight text-muted">{label}</div>
    </div>
  );
}

function Legend({ c, t }: { c: string; t: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded ${c}`} /> {t}
    </span>
  );
}

function WeightChart({ data }: { data: { date: string; kg: number }[] }) {
  if (data.length < 2) {
    return <p className="mt-3 rounded-2xl bg-cream p-3 text-sm text-muted">Registra tu peso otro día para ver la gráfica.</p>;
  }
  const pts = data.slice(-20);
  const W = 320;
  const H = 110;
  const min = Math.min(...pts.map((p) => p.kg)) - 0.5;
  const max = Math.max(...pts.map((p) => p.kg)) + 0.5;
  const t0 = parseKey(pts[0].date).getTime();
  const t1 = parseKey(pts[pts.length - 1].date).getTime() || t0 + 1;
  const x = (d: string) => 8 + ((parseKey(d).getTime() - t0) / Math.max(1, t1 - t0)) * (W - 16);
  const y = (kg: number) => 8 + (1 - (kg - min) / (max - min)) * (H - 16);
  const path = pts.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.kg).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full">
      <path d={`${path} L${x(pts[pts.length - 1].date)},${H} L${x(pts[0].date)},${H} Z`} fill="var(--color-lime-soft)" />
      <path d={path} fill="none" stroke="var(--color-leaf)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p) => (
        <circle key={p.date} cx={x(p.date)} cy={y(p.kg)} r={3.5} fill="var(--color-paper)" stroke="var(--color-leaf)" strokeWidth={2} />
      ))}
    </svg>
  );
}
