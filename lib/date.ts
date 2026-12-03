const pad = (n: number) => String(n).padStart(2, "0");

export const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => dateKey(new Date());

export const parseKey = (k: string) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (k: string, n: number) => {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return dateKey(d);
};

export function prettyDay(k: string) {
  const today = todayKey();
  if (k === today) return "Hoy";
  if (k === addDays(today, -1)) return "Ayer";
  if (k === addDays(today, 1)) return "Mañana";
  return parseKey(k).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "short" });
}

export const shortDay = (k: string) =>
  parseKey(k).toLocaleDateString("es-CO", { weekday: "short" }).replace(".", "").slice(0, 3);

export function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 12) return "Buenos días";
  if (h < 19) return "Buenas tardes";
  return "Buenas noches";
}
