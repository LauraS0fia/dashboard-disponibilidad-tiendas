# rappi · Disponibilidad de tiendas

Tablero de una sola página para leer el histórico de tiendas visibles y consultarlo en lenguaje natural. Los indicadores, el gráfico, la tabla y el chat usan las mismas funciones de cálculo. El modelo solo elige la consulta y redacta; no inventa las cifras.

## Qué muestran los datos

Los CSV no son cambios de estado online/offline. Cada archivo trae una fila ancha de la métrica `synthetic_monitoring_visible_stores`: un conteo de tiendas visibles cada pocos segundos, con la fecha en la cabecera (`GMT-0500`, hora de Bogotá).

| Indicador | Definición |
|---|---|
| Último valor observado | Promedio de las lecturas del último intervalo de 10 minutos del filtro |
| Promedio del periodo | Suma de lecturas dividida por la cantidad de lecturas. No es el promedio de los promedios |
| Máximo observado | Mayor promedio entre los intervalos de 10 minutos |

La zona horaria de la interfaz es `America/Bogota` (UTC−5, sin horario de verano). En los JSON las fechas quedan en UTC.

## Lectura verificada

`npm run preprocess` recorre `data/raw/` fila a fila, descarta duplicados exactos y escribe `data/processed/aggregates.json` y `records.json`. Con los CSV de este equipo la identidad cierra:

| Concepto | Cantidad |
|---|---|
| Archivos | 201, cada uno con una sola fila de datos |
| Celdas leídas | 69.128 |
| Cargas | 67.141 |
| Descartadas | 1.987, todas duplicados exactos de fecha, serie, métrica y valor |
| Intervalos de 10 minutos | 1.130 |
| Periodo | 1 de febrero de 2026, 06:11 a 11 de febrero de 2026, 15:00, hora de Bogotá |

Una celda de control, `18.647` tiendas el 1 de febrero de 2026 a las 06:59 en Bogotá, coincide con el registro procesado `2026-02-01T11:59:40.000Z`.

Los CSV originales y los JSON procesados no se versionan.

## Arquitectura

React y Vite en el navegador. Netlify Functions exponen cuatro rutas y comparten `netlify/lib`:

| Ruta | Uso |
|---|---|
| `GET /api/summary` | Tres indicadores y metadatos. Query `from`, `to` |
| `GET /api/timeseries` | Serie por intervalos de 10 minutos |
| `GET /api/records` | Lecturas paginadas. `page` y `pageSize` (máximo 100) |
| `POST /api/chat` | `{ message, from, to }` → `{ answer, operation, data, period }` |

`scripts/preprocess.js` corre solo en local. Las funciones leen JSON, nunca CSV. `GROQ_API_KEY` vive en el servidor (`.env` en local, variables del sitio en Netlify) y no lleva prefijo `VITE_`.

El chat pide a Groq (`openai/gpt-oss-20b`) que elija `get_summary`, `get_extreme`, `get_timeseries` o `cannot_answer`. El código calcula un resumen corto —no la serie completa— y el modelo redacta a partir de ese resultado. Si la redacción falla, la respuesta sale de una plantilla con las mismas cifras. La interfaz muestra esas cifras junto al texto.

## Desarrollo

Requiere Node 20 o superior.

```bash
npm install
cp .env.example .env
npm run preprocess
npm test
npx netlify dev -f "$PWD/netlify/functions" -c "npm run dev"
```

En `.env`, asigna `GROQ_API_KEY` para habilitar el chat. Sin esa clave el tablero sigue cargando y el chat responde que no está configurado.

`npm test` cubre el promedio ponderado, el filtro compartido entre indicadores y serie, el resumen que usa el chat y el rechazo de herramientas inválidas.

## Despliegue

El build de Netlify es `npm run build` y publica `dist`. No vuelve a procesar los CSV. Para incluir los JSON que no están en Git:

1. Configura `GROQ_API_KEY` en las variables de entorno del sitio.
2. Ejecuta el preprocesamiento en el equipo local.
3. Publica con Netlify CLI desde ese equipo.

No subas `data/raw/`, `data/processed/` ni `.env`.
