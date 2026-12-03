"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Minus, Pencil, Plus, Search, Sparkles, Trash2, Type } from "lucide-react";
import type { AnalysisResult, FoodEntry, FoodItem, MealType } from "@/lib/types";
import { MEALS, mealLabel, round1, scaleItem, sumItems } from "@/lib/nutrition";
import { FOODS, foodToItem, searchFoods, type LocalFood } from "@/lib/foods";
import { resizeImage } from "@/lib/image";
import { postJSON, useAiStatus } from "@/lib/useAi";
import { uid, useStore } from "@/lib/store";
import { MacroPills, Sheet } from "./ui";

type Mode = "photo" | "text" | "search";

interface Draft {
  title: string;
  meal: MealType;
  items: FoodItem[];
  photo?: string;
  source: FoodEntry["source"];
  tip?: string;
  assumptions?: string;
  confidence?: AnalysisResult["confidence"];
}

export default function AddFood({
  open,
  onClose,
  date,
  meal,
  initialMode = "photo",
  editing,
  preset,
}: {
  open: boolean;
  onClose: () => void;
  date: string;
  meal: MealType;
  initialMode?: Mode;
  editing?: FoodEntry | null;
  /** Comida ya armada (p. ej. desde una sugerencia) para revisar y guardar */
  preset?: Omit<Draft, "meal"> | null;
}) {
  const ai = useAiStatus();
  const profile = useStore((s) => s.profile);
  const addEntry = useStore((s) => s.addEntry);
  const updateEntry = useStore((s) => s.updateEntry);

  const [mode, setMode] = useState<Mode>(initialMode);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [image, setImage] = useState<{ full: string; thumb: string } | null>(null);
  const [note, setNote] = useState("");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reinicia al abrir
  useEffect(() => {
    if (!open) return;
    setMode(initialMode);
    setImage(null);
    setNote("");
    setText("");
    setError(null);
    setLoading(false);
    if (editing) {
      setDraft({
        title: editing.title,
        meal: editing.meal,
        items: editing.items,
        photo: editing.photo,
        source: editing.source,
        tip: editing.tip,
      });
    } else if (preset) {
      setDraft({ ...preset, meal });
    } else setDraft(null);
  }, [open, editing, preset, meal, initialMode]);

  const onFile = async (f?: File | null) => {
    if (!f) return;
    setError(null);
    try {
      const [full, thumb] = await Promise.all([resizeImage(f, 1280, 0.82), resizeImage(f, 320, 0.7)]);
      setImage({ full, thumb });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const analyze = async (withImage: boolean) => {
    setLoading(true);
    setError(null);
    try {
      const res = await postJSON<AnalysisResult>("/api/analyze", {
        image: withImage ? image?.full : undefined,
        description: withImage ? note : text,
        meal: mealLabel(meal),
        goal: profile?.goal,
      });
      if (!res.items.length) {
        setError(res.assumptions || "No reconocí comida en la imagen. Intenta con otra foto.");
        return;
      }
      setDraft({
        title: res.dish_name,
        meal,
        items: res.items.map((i) => ({ ...i, id: uid(), calories: Math.round(i.calories) })),
        photo: withImage ? image?.thumb : undefined,
        source: withImage ? "photo" : "text",
        tip: res.tip,
        assumptions: res.assumptions,
        confidence: res.confidence,
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const save = () => {
    if (!draft || !draft.items.length) return;
    const payload = {
      date: editing?.date ?? date,
      meal: draft.meal,
      title: draft.title.trim() || draft.items.map((i) => i.name).join(", "),
      items: draft.items,
      photo: draft.photo,
      source: draft.source,
      tip: draft.tip,
    };
    if (editing) updateEntry(editing.id, payload);
    else addEntry(payload);
    onClose();
  };

  const title = editing ? "Editar comida" : draft ? "Revisa y guarda" : `Agregar a ${mealLabel(meal).toLowerCase()}`;

  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {draft ? (
        <Review
          draft={draft}
          setDraft={setDraft}
          onSave={save}
          onBack={editing || preset ? undefined : () => setDraft(null)}
          isEdit={!!editing}
        />
      ) : (
        <>
          {/* Selector de modo */}
          <div className="mb-4 grid grid-cols-3 gap-1 rounded-2xl bg-paper p-1">
            {(
              [
                ["photo", "Foto", Camera],
                ["text", "Describir", Type],
                ["search", "Buscar", Search],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                onClick={() => setMode(id)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition ${
                  mode === id ? "bg-leaf text-white" : "text-muted"
                }`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>

          {(mode === "photo" || mode === "text") && ai && !ai.ai && (
            <div className="mb-4 rounded-2xl border border-carbs/40 bg-carbs/10 p-3 text-sm">
              <b>La IA no está configurada.</b> Falta la variable <code>GEMINI_API_KEY</code> (gratis, mira el README). Mientras
              tanto usa <b>Buscar</b>.
            </div>
          )}

          {mode === "photo" && (
            <PhotoMode
              image={image}
              onFile={onFile}
              clear={() => setImage(null)}
              note={note}
              setNote={setNote}
              loading={loading}
              onAnalyze={() => analyze(true)}
              disabled={!ai?.ai}
            />
          )}

          {mode === "text" && (
            <div>
              <label className="label">¿Qué comiste?</label>
              <textarea
                className="input min-h-28 resize-none"
                placeholder="Ej.: 2 huevos pericos, una arepa con mantequilla y un café con leche"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <button
                className="btn-primary mt-4 w-full"
                disabled={loading || !text.trim() || !ai?.ai}
                onClick={() => analyze(false)}
              >
                {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
                {loading ? "Calculando…" : "Calcular con IA"}
              </button>
            </div>
          )}

          {mode === "search" && (
            <SearchMode
              onDone={(items) =>
                setDraft({ title: items.map((i) => i.name).join(", "), meal, items, source: "manual" })
              }
            />
          )}

          {error && <p className="mt-4 rounded-2xl bg-protein/10 p-3 text-sm font-medium text-protein">{error}</p>}
        </>
      )}
    </Sheet>
  );
}

/* ---------------- Foto ---------------- */

function PhotoMode({
  image,
  onFile,
  clear,
  note,
  setNote,
  loading,
  onAnalyze,
  disabled,
}: {
  image: { full: string; thumb: string } | null;
  onFile: (f?: File | null) => void;
  clear: () => void;
  note: string;
  setNote: (s: string) => void;
  loading: boolean;
  onAnalyze: () => void;
  disabled: boolean;
}) {
  const cam = useRef<HTMLInputElement>(null);
  const gal = useRef<HTMLInputElement>(null);

  return (
    <div>
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
      <input ref={gal} type="file" accept="image/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />

      {!image ? (
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => cam.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl bg-leaf text-white transition active:scale-[0.98]"
          >
            <Camera size={34} strokeWidth={1.8} />
            <span className="font-semibold">Tomar foto</span>
          </button>
          <button
            onClick={() => gal.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line bg-paper text-ink transition active:scale-[0.98]"
          >
            <ImagePlus size={34} strokeWidth={1.8} />
            <span className="font-semibold">Subir de galería</span>
          </button>
          <p className="col-span-2 text-center text-sm text-muted">
            Tip: toma la foto desde arriba y con todo el plato visible. Un tenedor al lado ayuda a calcular las porciones.
          </p>
        </div>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-3xl bg-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.full} alt="Tu comida" className="max-h-80 w-full object-cover" />
            {loading && (
              <div className="absolute inset-0 bg-leaf/30">
                <div className="scan-line absolute left-0 right-0 h-1 bg-lime shadow-[0_0_24px_6px_var(--color-lime)]" />
                <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-ink/70 px-3 py-2 text-center text-sm font-semibold text-white backdrop-blur">
                  Identificando alimentos y porciones…
                </div>
              </div>
            )}
            {!loading && (
              <button onClick={clear} className="absolute right-3 top-3 rounded-full bg-ink/60 p-2 text-white backdrop-blur" aria-label="Quitar foto">
                <Trash2 size={16} />
              </button>
            )}
          </div>
          <label className="label mt-4">Detalles que la foto no muestra (opcional)</label>
          <input
            className="input"
            placeholder="Ej.: frito en aceite, 2 cucharadas de arroz, leche deslactosada"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button className="btn-primary mt-4 w-full" disabled={loading || disabled} onClick={onAnalyze}>
            {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
            {loading ? "Analizando…" : "Analizar con IA"}
          </button>
        </>
      )}
    </div>
  );
}

/* ---------------- Búsqueda manual ---------------- */

function SearchMode({ onDone }: { onDone: (items: FoodItem[]) => void }) {
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<LocalFood | null>(null);
  const [grams, setGrams] = useState(100);
  const [cart, setCart] = useState<FoodItem[]>([]);
  const results = searchFoods(q);

  if (picked) {
    const item = foodToItem(picked, grams);
    return (
      <div>
        <div className="card p-4">
          <div className="font-bold">{picked.name}</div>
          <div className="mt-1 text-3xl font-extrabold tabular-nums">
            {item.calories} <span className="text-base font-semibold text-muted">kcal</span>
          </div>
          <MacroPills p={item.protein} c={item.carbs} f={item.fat} />
        </div>
        <label className="label mt-4">Cantidad</label>
        <div className="flex items-center gap-2">
          <button className="btn-ghost px-3" onClick={() => setGrams((g) => Math.max(5, g - 10))} aria-label="Menos">
            <Minus size={16} />
          </button>
          <div className="relative flex-1">
            <input
              type="number"
              inputMode="numeric"
              className="input text-center text-lg font-bold"
              value={grams}
              onChange={(e) => setGrams(Math.max(0, Number(e.target.value)))}
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">g</span>
          </div>
          <button className="btn-ghost px-3" onClick={() => setGrams((g) => g + 10)} aria-label="Más">
            <Plus size={16} />
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {[0.5, 1, 1.5, 2].map((m) => (
            <button key={m} className="chip px-3 py-1.5 text-sm" onClick={() => setGrams(Math.round(picked.portion * m))}>
              {m === 1 ? picked.portionLabel : `${m}× ${picked.portionLabel}`}
            </button>
          ))}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={() => setPicked(null)}>
            Volver
          </button>
          <button
            className="btn-primary"
            disabled={grams <= 0}
            onClick={() => {
              setCart((c) => [...c, { ...item, id: uid() }]);
              setPicked(null);
              setQ("");
            }}
          >
            <Plus size={16} /> Agregar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="relative">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input pl-11" placeholder={`Buscar entre ${FOODS.length} alimentos…`} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {cart.length > 0 && (
        <div className="mt-3 rounded-2xl bg-lime-soft p-3">
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-leaf">En este plato</div>
          {cart.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-1 text-sm">
              <span>
                {c.name} · {c.grams} g
              </span>
              <span className="flex items-center gap-2 font-semibold tabular-nums">
                {c.calories} kcal
                <button onClick={() => setCart((x) => x.filter((i) => i.id !== c.id))} aria-label="Quitar">
                  <Trash2 size={14} className="text-muted" />
                </button>
              </span>
            </div>
          ))}
          <button className="btn-primary mt-2 w-full py-2.5" onClick={() => onDone(cart)}>
            Continuar ({sumItems(cart).calories} kcal)
          </button>
        </div>
      )}

      <div className="mt-3 divide-y divide-line overflow-hidden rounded-2xl bg-paper">
        {results.map((f) => (
          <button
            key={f.name}
            className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-cream"
            onClick={() => {
              setPicked(f);
              setGrams(f.portion);
            }}
          >
            <span>
              <span className="block font-semibold">{f.name}</span>
              <span className="text-xs text-muted">
                {f.portionLabel} · {f.portion} g
              </span>
            </span>
            <span className="text-sm font-semibold tabular-nums text-muted">{Math.round((f.kcal * f.portion) / 100)} kcal</span>
          </button>
        ))}
        {results.length === 0 && (
          <p className="p-4 text-sm text-muted">No lo encontré. Prueba con la pestaña «Describir» y la IA lo calcula.</p>
        )}
      </div>
    </div>
  );
}

/* ---------------- Revisión ---------------- */

function Review({
  draft,
  setDraft,
  onSave,
  onBack,
  isEdit,
}: {
  draft: Draft;
  setDraft: (d: Draft) => void;
  onSave: () => void;
  onBack?: () => void;
  isEdit: boolean;
}) {
  const total = sumItems(draft.items);
  const setItems = (items: FoodItem[]) => setDraft({ ...draft, items });
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div>
      <div className="flex gap-3">
        {draft.photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={draft.photo} alt="" className="h-20 w-20 shrink-0 rounded-2xl object-cover" />
        )}
        <div className="min-w-0 flex-1">
          <input
            className="w-full bg-transparent text-lg font-bold outline-none"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <div className="text-3xl font-extrabold tabular-nums">
            {Math.round(total.calories)} <span className="text-base font-semibold text-muted">kcal</span>
          </div>
          <MacroPills p={total.protein} c={total.carbs} f={total.fat} />
        </div>
      </div>

      {draft.confidence && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl bg-paper p-3 text-sm">
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${
              draft.confidence === "alta"
                ? "bg-lime-soft text-leaf"
                : draft.confidence === "media"
                  ? "bg-carbs/15 text-[#9a6a0b]"
                  : "bg-protein/10 text-protein"
            }`}
          >
            Confianza {draft.confidence}
          </span>
          <span className="text-muted">{draft.assumptions}</span>
        </div>
      )}

      {/* Comida del día */}
      <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5">
        {MEALS.map((m) => (
          <button
            key={m.id}
            className="chip shrink-0 px-3 py-2 text-sm font-semibold"
            data-on={draft.meal === m.id}
            onClick={() => setDraft({ ...draft, meal: m.id })}
          >
            {m.short}
          </button>
        ))}
      </div>

      {/* Ítems */}
      <div className="mt-4 text-xs font-bold uppercase tracking-wide text-muted">Ajusta las porciones</div>
      <div className="mt-2 space-y-2">
        {draft.items.map((item) => (
          <div key={item.id} className="card p-3">
            <div className="flex items-start justify-between gap-2">
              {editingId === item.id ? (
                <input
                  autoFocus
                  className="input py-1.5"
                  value={item.name}
                  onBlur={() => setEditingId(null)}
                  onChange={(e) => setItems(draft.items.map((i) => (i.id === item.id ? { ...i, name: e.target.value } : i)))}
                />
              ) : (
                <button className="flex items-center gap-1.5 text-left font-semibold" onClick={() => setEditingId(item.id)}>
                  {item.name} <Pencil size={12} className="text-muted" />
                </button>
              )}
              <button onClick={() => setItems(draft.items.filter((i) => i.id !== item.id))} className="p-1 text-muted" aria-label="Quitar">
                <Trash2 size={16} />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button
                className="rounded-xl bg-cream p-2"
                onClick={() => setItems(draft.items.map((i) => (i.id === item.id ? scaleItem(i, Math.max(5, i.grams * 0.75)) : i)))}
                aria-label="Menos"
              >
                <Minus size={14} />
              </button>
              <div className="relative w-24">
                <input
                  type="number"
                  inputMode="numeric"
                  className="w-full rounded-xl bg-cream py-1.5 pl-3 pr-6 text-center font-bold tabular-nums outline-none"
                  value={item.grams}
                  onChange={(e) => {
                    const g = Math.max(1, Number(e.target.value) || 1);
                    setItems(draft.items.map((i) => (i.id === item.id ? scaleItem(i, g) : i)));
                  }}
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted">g</span>
              </div>
              <button
                className="rounded-xl bg-cream p-2"
                onClick={() => setItems(draft.items.map((i) => (i.id === item.id ? scaleItem(i, i.grams * 1.25) : i)))}
                aria-label="Más"
              >
                <Plus size={14} />
              </button>
              <div className="ml-auto text-right">
                <div className="font-bold tabular-nums">{Math.round(item.calories)} kcal</div>
                <div className="text-xs tabular-nums text-muted">
                  P {round1(item.protein)} · C {round1(item.carbs)} · G {round1(item.fat)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {draft.tip && (
        <div className="mt-4 flex gap-2 rounded-2xl bg-leaf p-4 text-sm text-white">
          <Sparkles size={16} className="mt-0.5 shrink-0 text-lime" />
          <span>{draft.tip}</span>
        </div>
      )}

      <div className="sticky bottom-0 -mx-5 mt-4 grid grid-cols-[auto_1fr] gap-2 bg-cream px-5 pb-1 pt-3">
        {onBack ? (
          <button className="btn-ghost" onClick={onBack}>
            Atrás
          </button>
        ) : (
          <span />
        )}
        <button className="btn-primary" disabled={!draft.items.length} onClick={onSave}>
          {isEdit ? "Guardar cambios" : `Agregar a ${mealLabel(draft.meal).toLowerCase()}`}
        </button>
      </div>
    </div>
  );
}
