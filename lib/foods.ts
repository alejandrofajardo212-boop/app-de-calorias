import type { MealType, Suggestion } from "./types";

/**
 * Base de alimentos local (valores aproximados por 100 g, cocidos cuando aplica).
 * Sirve para registrar a mano sin necesitar la IA.
 */
export interface LocalFood {
  name: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
  fib: number;
  portion: number; // gramos de una porción típica
  portionLabel: string;
}

export const FOODS: LocalFood[] = [
  // Proteínas
  { name: "Pechuga de pollo a la plancha", kcal: 165, p: 31, c: 0, f: 3.6, fib: 0, portion: 150, portionLabel: "1 filete" },
  { name: "Muslo de pollo sin piel", kcal: 209, p: 26, c: 0, f: 10.9, fib: 0, portion: 120, portionLabel: "1 muslo" },
  { name: "Huevo entero", kcal: 143, p: 12.6, c: 0.7, f: 9.5, fib: 0, portion: 50, portionLabel: "1 huevo" },
  { name: "Clara de huevo", kcal: 52, p: 10.9, c: 0.7, f: 0.2, fib: 0, portion: 33, portionLabel: "1 clara" },
  { name: "Carne de res magra (asada)", kcal: 217, p: 26, c: 0, f: 12, fib: 0, portion: 150, portionLabel: "1 porción" },
  { name: "Carne molida 90/10", kcal: 217, p: 26, c: 0, f: 11.7, fib: 0, portion: 120, portionLabel: "1 porción" },
  { name: "Lomo de cerdo", kcal: 196, p: 27, c: 0, f: 9, fib: 0, portion: 150, portionLabel: "1 porción" },
  { name: "Tilapia", kcal: 128, p: 26, c: 0, f: 2.7, fib: 0, portion: 150, portionLabel: "1 filete" },
  { name: "Salmón", kcal: 208, p: 20, c: 0, f: 13, fib: 0, portion: 150, portionLabel: "1 filete" },
  { name: "Atún en agua (lata)", kcal: 116, p: 25.5, c: 0, f: 0.8, fib: 0, portion: 120, portionLabel: "1 lata escurrida" },
  { name: "Proteína whey (polvo)", kcal: 400, p: 80, c: 8, f: 6, fib: 0, portion: 30, portionLabel: "1 scoop" },
  { name: "Yogur griego natural", kcal: 97, p: 9, c: 3.9, f: 5, fib: 0, portion: 170, portionLabel: "1 vaso" },
  { name: "Yogur griego 0 %", kcal: 59, p: 10, c: 3.6, f: 0.4, fib: 0, portion: 170, portionLabel: "1 vaso" },
  { name: "Queso campesino", kcal: 264, p: 18, c: 3, f: 20, fib: 0, portion: 40, portionLabel: "1 tajada" },
  { name: "Queso cottage", kcal: 98, p: 11, c: 3.4, f: 4.3, fib: 0, portion: 100, portionLabel: "½ taza" },
  { name: "Leche entera", kcal: 61, p: 3.2, c: 4.8, f: 3.3, fib: 0, portion: 240, portionLabel: "1 vaso" },
  { name: "Leche deslactosada descremada", kcal: 35, p: 3.4, c: 5, f: 0.1, fib: 0, portion: 240, portionLabel: "1 vaso" },
  { name: "Fríjoles cocidos", kcal: 127, p: 8.7, c: 22.8, f: 0.5, fib: 6.4, portion: 150, portionLabel: "1 taza" },
  { name: "Lentejas cocidas", kcal: 116, p: 9, c: 20, f: 0.4, fib: 7.9, portion: 150, portionLabel: "1 taza" },
  { name: "Garbanzos cocidos", kcal: 164, p: 8.9, c: 27.4, f: 2.6, fib: 7.6, portion: 150, portionLabel: "1 taza" },
  { name: "Tofu firme", kcal: 144, p: 17, c: 3, f: 9, fib: 2, portion: 120, portionLabel: "1 porción" },
  // Carbohidratos
  { name: "Arroz blanco cocido", kcal: 130, p: 2.7, c: 28, f: 0.3, fib: 0.4, portion: 150, portionLabel: "1 taza" },
  { name: "Arroz integral cocido", kcal: 123, p: 2.7, c: 25.6, f: 1, fib: 1.6, portion: 150, portionLabel: "1 taza" },
  { name: "Arepa de maíz blanca", kcal: 220, p: 4.5, c: 45, f: 2.5, fib: 3, portion: 90, portionLabel: "1 arepa mediana" },
  { name: "Papa cocida", kcal: 87, p: 1.9, c: 20, f: 0.1, fib: 1.8, portion: 150, portionLabel: "1 papa mediana" },
  { name: "Papa criolla", kcal: 95, p: 2, c: 21, f: 0.2, fib: 2, portion: 100, portionLabel: "5 unidades" },
  { name: "Plátano maduro cocido/asado", kcal: 122, p: 1.3, c: 32, f: 0.4, fib: 2.3, portion: 120, portionLabel: "½ plátano" },
  { name: "Patacón (frito)", kcal: 290, p: 1.5, c: 40, f: 14, fib: 2.5, portion: 60, portionLabel: "2 patacones" },
  { name: "Yuca cocida", kcal: 160, p: 1.4, c: 38, f: 0.3, fib: 1.8, portion: 150, portionLabel: "1 trozo" },
  { name: "Avena en hojuelas (cruda)", kcal: 379, p: 13, c: 68, f: 6.5, fib: 10, portion: 40, portionLabel: "½ taza" },
  { name: "Pan integral", kcal: 247, p: 13, c: 41, f: 3.4, fib: 7, portion: 60, portionLabel: "2 tajadas" },
  { name: "Pan blanco / tajado", kcal: 265, p: 9, c: 49, f: 3.2, fib: 2.7, portion: 50, portionLabel: "2 tajadas" },
  { name: "Pasta cocida", kcal: 158, p: 5.8, c: 31, f: 0.9, fib: 1.8, portion: 180, portionLabel: "1 plato" },
  { name: "Batata / camote", kcal: 90, p: 2, c: 20.7, f: 0.2, fib: 3.3, portion: 150, portionLabel: "1 mediana" },
  { name: "Tortilla de trigo", kcal: 312, p: 8.3, c: 52, f: 8, fib: 3, portion: 45, portionLabel: "1 tortilla" },
  { name: "Granola", kcal: 471, p: 10, c: 64, f: 20, fib: 7, portion: 40, portionLabel: "½ taza" },
  // Frutas
  { name: "Banano", kcal: 89, p: 1.1, c: 22.8, f: 0.3, fib: 2.6, portion: 120, portionLabel: "1 banano" },
  { name: "Manzana", kcal: 52, p: 0.3, c: 13.8, f: 0.2, fib: 2.4, portion: 180, portionLabel: "1 manzana" },
  { name: "Fresas", kcal: 32, p: 0.7, c: 7.7, f: 0.3, fib: 2, portion: 150, portionLabel: "1 taza" },
  { name: "Papaya", kcal: 43, p: 0.5, c: 10.8, f: 0.3, fib: 1.7, portion: 200, portionLabel: "1 taza" },
  { name: "Mango", kcal: 60, p: 0.8, c: 15, f: 0.4, fib: 1.6, portion: 200, portionLabel: "1 mango pequeño" },
  { name: "Piña", kcal: 50, p: 0.5, c: 13, f: 0.1, fib: 1.4, portion: 165, portionLabel: "1 taza" },
  { name: "Aguacate", kcal: 160, p: 2, c: 8.5, f: 14.7, fib: 6.7, portion: 50, portionLabel: "¼ aguacate" },
  // Verduras
  { name: "Ensalada verde mixta", kcal: 20, p: 1.4, c: 3.5, f: 0.2, fib: 1.8, portion: 100, portionLabel: "1 plato" },
  { name: "Brócoli cocido", kcal: 35, p: 2.4, c: 7.2, f: 0.4, fib: 3.3, portion: 100, portionLabel: "1 taza" },
  { name: "Tomate", kcal: 18, p: 0.9, c: 3.9, f: 0.2, fib: 1.2, portion: 120, portionLabel: "1 tomate" },
  { name: "Zanahoria", kcal: 41, p: 0.9, c: 9.6, f: 0.2, fib: 2.8, portion: 80, portionLabel: "1 zanahoria" },
  { name: "Ahuyama cocida", kcal: 20, p: 0.7, c: 4.9, f: 0.1, fib: 1.1, portion: 150, portionLabel: "1 porción" },
  // Grasas y otros
  { name: "Aceite de oliva", kcal: 884, p: 0, c: 0, f: 100, fib: 0, portion: 10, portionLabel: "1 cucharada" },
  { name: "Mantequilla de maní", kcal: 588, p: 25, c: 20, f: 50, fib: 6, portion: 16, portionLabel: "1 cucharada" },
  { name: "Almendras", kcal: 579, p: 21, c: 22, f: 50, fib: 12.5, portion: 28, portionLabel: "1 puñado" },
  { name: "Maní", kcal: 567, p: 26, c: 16, f: 49, fib: 8.5, portion: 28, portionLabel: "1 puñado" },
  { name: "Chocolate oscuro 70 %", kcal: 598, p: 7.8, c: 46, f: 43, fib: 11, portion: 20, portionLabel: "2 cuadros" },
  { name: "Café con leche", kcal: 40, p: 2, c: 4, f: 1.6, fib: 0, portion: 240, portionLabel: "1 pocillo" },
  { name: "Gaseosa", kcal: 42, p: 0, c: 10.6, f: 0, fib: 0, portion: 350, portionLabel: "1 lata" },
  { name: "Jugo de naranja natural", kcal: 45, p: 0.7, c: 10.4, f: 0.2, fib: 0.2, portion: 250, portionLabel: "1 vaso" },
  { name: "Empanada frita", kcal: 290, p: 7, c: 30, f: 16, fib: 1.5, portion: 90, portionLabel: "1 empanada" },
  { name: "Pandebono", kcal: 340, p: 10, c: 38, f: 16, fib: 0.5, portion: 60, portionLabel: "1 pandebono" },
];

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

export function searchFoods(q: string): LocalFood[] {
  const n = norm(q.trim());
  if (!n) return FOODS.slice(0, 12);
  return FOODS.filter((f) => norm(f.name).includes(n)).slice(0, 20);
}

export function foodToItem(f: LocalFood, grams: number) {
  const k = grams / 100;
  return {
    name: f.name,
    grams,
    calories: Math.round(f.kcal * k),
    protein: Math.round(f.p * k * 10) / 10,
    carbs: Math.round(f.c * k * 10) / 10,
    fat: Math.round(f.f * k * 10) / 10,
    fiber: Math.round(f.fib * k * 10) / 10,
  };
}

/* ---------- Ideas de comidas sin IA ---------- */

const it = (name: string, grams: number) => {
  const f = FOODS.find((x) => x.name === name);
  if (!f) throw new Error("Alimento no encontrado: " + name);
  return foodToItem(f, grams);
};

type Idea = Omit<Suggestion, "why"> & { meals: MealType[] };

export const LOCAL_IDEAS: Idea[] = [
  {
    name: "Huevos pericos con arepa y aguacate",
    description: "Clásico colombiano: huevos revueltos con tomate y cebolla, arepa asada y aguacate.",
    prep_minutes: 10,
    meals: ["breakfast", "dinner"],
    ingredients: [it("Huevo entero", 150), it("Tomate", 60), it("Arepa de maíz blanca", 90), it("Aguacate", 40)],
  },
  {
    name: "Avena proteica con banano",
    description: "Avena cocida en leche descremada con un scoop de whey y banano en rodajas.",
    prep_minutes: 7,
    meals: ["breakfast", "snack_pm"],
    ingredients: [
      it("Avena en hojuelas (cruda)", 50),
      it("Leche deslactosada descremada", 240),
      it("Proteína whey (polvo)", 30),
      it("Banano", 100),
    ],
  },
  {
    name: "Calentado fit",
    description: "Arroz con fríjoles salteados, huevo frito en poco aceite y queso campesino.",
    prep_minutes: 12,
    meals: ["breakfast"],
    ingredients: [
      it("Arroz blanco cocido", 100),
      it("Fríjoles cocidos", 100),
      it("Huevo entero", 100),
      it("Queso campesino", 30),
    ],
  },
  {
    name: "Tostadas integrales con huevo y queso cottage",
    description: "Pan integral tostado con queso cottage, huevo duro y fresas de acompañamiento.",
    prep_minutes: 8,
    meals: ["breakfast", "snack_pm"],
    ingredients: [it("Pan integral", 60), it("Queso cottage", 100), it("Huevo entero", 100), it("Fresas", 100)],
  },
  {
    name: "Yogur griego con fruta y granola",
    description: "Vaso de yogur griego 0 % con fresas y un poco de granola.",
    prep_minutes: 3,
    meals: ["snack_am", "snack_pm", "breakfast"],
    ingredients: [it("Yogur griego 0 %", 170), it("Fresas", 100), it("Granola", 25)],
  },
  {
    name: "Batido de proteína con banano y maní",
    description: "Whey, banano, mantequilla de maní y leche descremada en la licuadora.",
    prep_minutes: 3,
    meals: ["snack_am", "snack_pm"],
    ingredients: [
      it("Proteína whey (polvo)", 30),
      it("Banano", 120),
      it("Mantequilla de maní", 16),
      it("Leche deslactosada descremada", 250),
    ],
  },
  {
    name: "Manzana con almendras y queso",
    description: "Snack rápido para llevar: fruta, grasas buenas y algo de proteína.",
    prep_minutes: 1,
    meals: ["snack_am", "snack_pm"],
    ingredients: [it("Manzana", 180), it("Almendras", 20), it("Queso campesino", 40)],
  },
  {
    name: "Sándwich de atún integral",
    description: "Atún en agua con tomate y aguacate en pan integral.",
    prep_minutes: 5,
    meals: ["snack_pm", "dinner", "snack_am"],
    ingredients: [it("Pan integral", 60), it("Atún en agua (lata)", 100), it("Tomate", 50), it("Aguacate", 30)],
  },
  {
    name: "Pollo a la plancha con arroz, fríjoles y ensalada",
    description: "El almuerzo fit por excelencia: proteína magra, carbohidrato y legumbre.",
    prep_minutes: 20,
    meals: ["lunch"],
    ingredients: [
      it("Pechuga de pollo a la plancha", 170),
      it("Arroz blanco cocido", 150),
      it("Fríjoles cocidos", 100),
      it("Ensalada verde mixta", 100),
      it("Aceite de oliva", 5),
    ],
  },
  {
    name: "Carne asada con papa criolla y ensalada",
    description: "Carne magra a la plancha, papa criolla al horno y ensalada fresca.",
    prep_minutes: 25,
    meals: ["lunch", "dinner"],
    ingredients: [
      it("Carne de res magra (asada)", 160),
      it("Papa criolla", 180),
      it("Ensalada verde mixta", 120),
      it("Aguacate", 40),
    ],
  },
  {
    name: "Salmón con batata y brócoli",
    description: "Omega 3, carbohidrato de calidad y verdura. Ideal post-entreno.",
    prep_minutes: 25,
    meals: ["lunch", "dinner"],
    ingredients: [it("Salmón", 150), it("Batata / camote", 180), it("Brócoli cocido", 120)],
  },
  {
    name: "Pasta con carne molida magra",
    description: "Boloñesa casera con carne 90/10 y tomate. Buena para volumen.",
    prep_minutes: 25,
    meals: ["lunch", "dinner"],
    ingredients: [it("Pasta cocida", 200), it("Carne molida 90/10", 130), it("Tomate", 120), it("Aceite de oliva", 5)],
  },
  {
    name: "Bowl de lentejas con arroz y huevo",
    description: "Lentejas guisadas, arroz integral, huevo y maduro asado.",
    prep_minutes: 20,
    meals: ["lunch"],
    ingredients: [
      it("Lentejas cocidas", 180),
      it("Arroz integral cocido", 120),
      it("Huevo entero", 50),
      it("Plátano maduro cocido/asado", 80),
    ],
  },
  {
    name: "Tilapia al horno con yuca y ensalada",
    description: "Pescado blanco muy magro con yuca cocida y ensalada.",
    prep_minutes: 25,
    meals: ["lunch", "dinner"],
    ingredients: [it("Tilapia", 180), it("Yuca cocida", 130), it("Ensalada verde mixta", 120), it("Aceite de oliva", 5)],
  },
  {
    name: "Tortilla de claras con espinaca y pan integral",
    description: "Cena ligera y alta en proteína.",
    prep_minutes: 10,
    meals: ["dinner", "breakfast"],
    ingredients: [
      it("Clara de huevo", 165),
      it("Huevo entero", 50),
      it("Pan integral", 60),
      it("Ensalada verde mixta", 80),
    ],
  },
  {
    name: "Wrap de pollo",
    description: "Tortilla de trigo con pollo desmechado, aguacate y verduras.",
    prep_minutes: 10,
    meals: ["dinner", "lunch"],
    ingredients: [
      it("Tortilla de trigo", 45),
      it("Pechuga de pollo a la plancha", 120),
      it("Aguacate", 40),
      it("Ensalada verde mixta", 60),
    ],
  },
];
