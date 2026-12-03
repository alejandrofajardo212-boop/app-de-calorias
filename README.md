# 🥗 FitPlato

Tu app de nutrición fit, estilo Fitia:

- **Registro inicial**: peso, estatura, edad, sexo, actividad, días de entreno, objetivo (ganar masa muscular, perder grasa o mantener) y tus gustos o alergias.
- **Calcula tu meta diaria** de calorías, proteína, carbohidratos, grasas, fibra y agua (fórmula de Mifflin-St Jeor + superávit/déficit según tu objetivo).
- **Foto de la comida → la IA calcula** qué es, el tamaño de la porción, las calorías y los macros. Puedes ajustar los gramos antes de guardar.
- También puedes **describirla en texto** («2 huevos pericos y una arepa») o **buscarla** en una base de 58 alimentos colombianos y comunes (esta funciona sin IA).
- Día dividido en **Desayuno, Snack AM, Almuerzo, Snack PM y Cena**, con lo sugerido para cada una.
- **«¿Qué como?»**: te recomienda platos con porciones exactas para completar lo que te falta (con IA, o con ideas incluidas si no tienes IA).
- **Ejercicio**: te pregunta si entrenaste, cuánto tiempo y qué tan fuerte, y **suma** esas calorías a tu meta del día.
- **Agua** con vasos de 250 ml, **peso** con gráfica, racha y resumen de los últimos 7 días.
- Se puede **instalar en el celular** como una app (PWA).
- Tus datos se guardan solo en tu dispositivo (IndexedDB). Puedes descargar un respaldo desde *Perfil*.

---

## 🧰 Tecnología (y por qué)

| Parte | Elección | Por qué |
|---|---|---|
| Framework | **Next.js 16 + React + TypeScript** | Una sola base de código para la interfaz y el servidor. El servidor guarda tu clave de IA en secreto. |
| Estilos | **Tailwind CSS 4** | Diseño rápido y coherente, pensado para celular primero. |
| IA de fotos | **Google Gemini (gratis)** o **Claude** (de pago) | Reconocen platos (incluida comida colombiana), estiman porciones y devuelven JSON con los macros. |
| Datos | **Zustand + IndexedDB** | Funciona sin base de datos ni cuentas; aguanta las miniaturas de las fotos. |
| Celular | **PWA** | Se instala desde el navegador, abre la cámara directamente. Sin pasar por Play Store/App Store. |

Si más adelante quieres publicarla en las tiendas, el siguiente paso natural es **React Native con Expo**, reutilizando la lógica de `lib/` y las rutas `/api`.

---

## 🚀 Cómo correrla en tu computador (Windows)

### 1. Instala Node.js
Descarga la versión **LTS** de https://nodejs.org e instálala (siguiente, siguiente…).
Para comprobar, abre **PowerShell** y escribe `node -v`. Debe salir v20 o superior.

### 2. Consigue tu clave de la IA (gratis)
1. Entra a https://aistudio.google.com/apikey con tu cuenta de Google.
2. Toca **Create API key** y cópiala. No pide tarjeta.
3. El plan gratuito de Gemini alcanza de sobra para uso personal. Si algún día se agota, la app te avisa y puedes seguir con «Buscar».

> ¿Quieres más precisión? Puedes usar Claude (de pago) con `ANTHROPIC_API_KEY`. Mira `.env.example`.

### 3. Configura la clave
En la carpeta `FitPlato`, copia `.env.example`, renombra la copia a **`.env.local`** y pega tu clave:

```
GEMINI_API_KEY=tu-clave-de-gemini
```

> Sin clave la app funciona igual, pero solo con la búsqueda manual y las ideas incluidas.

### 4. Arranca la app
**Opción fácil:** doble clic en **`INICIAR.bat`**. La primera vez instala todo (tarda 1–2 minutos) y abre el navegador.

**Opción manual** (PowerShell dentro de la carpeta):

```powershell
npm install
npm run dev
```

Abre http://localhost:3000

---

## 📱 Usarla en el celular

### En tu misma red Wi-Fi (para probar)
1. Arranca la app en el computador (`INICIAR.bat`).
2. En PowerShell escribe `ipconfig` y busca tu **Dirección IPv4** (ej. `192.168.1.15`).
3. En el celular abre `http://192.168.1.15:3000`.
4. Si Windows pregunta por el firewall, dale **Permitir**.

### Publicada en internet (Render, gratis)
La app está conectada al repositorio de GitHub `app-de-calorias` y desplegada en **Render**. Cada vez que se sube un cambio a la rama `main`, Render la vuelve a publicar sola.

Para activar la IA en la versión publicada:
1. Entra a https://dashboard.render.com → servicio **fitplato** → **Environment**.
2. **Add Environment Variable** → Key: `GEMINI_API_KEY` · Value: tu clave → **Save, rebuild and deploy**.

En el celular abre el enlace `https://….onrender.com` → menú del navegador → **Agregar a pantalla de inicio**.

> El plan gratis de Render "duerme" la app tras 15 minutos sin uso; la primera vez que la abras después puede tardar ~1 minuto en cargar. Luego va rápido.

---

## 🗂️ Estructura

```
app/
  api/analyze/route.ts   → foto o texto → alimentos, porciones y macros (IA)
  api/suggest/route.ts   → recomendaciones de platos para lo que te falta (IA)
  api/status/route.ts    → ¿está configurada la IA?
  layout.tsx, page.tsx, manifest.ts, globals.css
components/
  App.tsx          → navegación y hojas
  Onboarding.tsx   → preguntas iniciales y tu plan
  Today.tsx        → pantalla principal del día
  AddFood.tsx      → foto / describir / buscar + revisión de porciones
  Suggestions.tsx  → «¿Qué como?»
  Exercise.tsx     → registro de ejercicio
  Progress.tsx     → peso, calorías y agua de la semana
  ProfileView.tsx  → perfil, metas, respaldo
lib/
  nutrition.ts     → fórmulas (metabolismo, metas, ejercicio, reparto por comida)
  foods.ts         → base de alimentos e ideas sin IA
  store.ts         → datos guardados en el dispositivo
  ai.ts            → conexión con Gemini o Claude
```

## 🧮 Cómo calcula tus metas

- **Metabolismo basal** (Mifflin-St Jeor): hombres `10×kg + 6.25×cm − 5×edad + 5`, mujeres `… − 161`.
- **Gasto diario** = basal × factor de actividad *sin contar el gimnasio* (1.2 a 1.6).
- **Objetivo**: ganar músculo +250/+350/+500 kcal, perder grasa −300/−500/−700 kcal.
- **Proteína**: 2.0 g/kg (ganar), 2.2 g/kg (perder), 1.8 g/kg (mantener). **Grasa** ≈ 25 % de las calorías. **Carbohidratos**: el resto.
- **Ejercicio**: calorías netas = (MET − 1) × kg × horas; se suman a la meta del día.
- **Agua**: 35 ml por kg + 500 ml por cada hora de ejercicio.

Las cifras son estimaciones; no reemplazan a un nutricionista.
