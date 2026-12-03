"use client";

import { useEffect, useState } from "react";

type Status = { ai: boolean; model: string; provider?: string | null };
let cache: Status | null = null;
let pending: Promise<Status> | null = null;

/** ¿El servidor tiene configurada la clave de la IA? */
export function useAiStatus() {
  const [status, setStatus] = useState(cache);
  useEffect(() => {
    if (cache) return;
    pending ??= fetch("/api/status")
      .then((r) => r.json())
      .catch(() => ({ ai: false, model: "" }));
    pending.then((s) => {
      cache = s;
      setStatus(s);
    });
  }, []);
  return status;
}

export async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({ error: "Respuesta inválida del servidor" }));
  if (!res.ok) throw new Error(data.error || `Error ${res.status}`);
  return data as T;
}
