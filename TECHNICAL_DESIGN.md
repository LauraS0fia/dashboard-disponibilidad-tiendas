# TECHNICAL_DESIGN.md: Dashboard de disponibilidad de tiendas (versión 1 hora, Netlify)

## 1. Resumen de arquitectura

**Decisión:** Netlify es la plataforma obligatoria. El backend son Netlify Functions, sin servidor Express.

- **Netlify Hosting** sirve la aplicación React compilada con Vite.
- **Cuatro funciones** exponen la API: indicadores, serie histórica, registros paginados y chat.
- Un script **preprocesa los CSV en el equipo local**. Las funciones nunca leen CSV.
- Los datos procesados viajan **empaquetados con las funciones**, sin base de datos.
- El dashboard no depende del LLM: si este falla, solo falla el chat.

### Evaluación frente a Express

| Opción | A favor | En contra | Decisión |
|---|---|---|---|
| Funciones nativas | Sin dependencias de servidor; cada función carga solo sus datos; límite de peticiones por función | Validación y errores se comparten a mano | **Elegida** |
| Express dentro de una función (con un adaptador) | Enrutado conocido | Dos dependencias más y todos los datos en una sola función | Descartada |
| Servidor Express aparte | Datos siempre en memoria | Requiere otra plataforma | Descartada |

## 2. Stack tecnológico y justificación

| Tecnología | Uso | Por qué |
|---|---|---|
| JavaScript | Todo el proyecto | Un solo lenguaje |
| React | Interfaz | Componentes separados y estado sencillo para los filtros |
| Vite | Build del frontend | Configuración mínima |
| Netlify Hosting | Archivos estáticos | Plataforma obligatoria |
| Netlify Functions | API | Backend sin administrar servidor |
| Netlify CLI | Desarrollo local y despliegue | Ejecuta interfaz y funciones juntas y permite desplegar datos que no están en Git |
| Variables de entorno de Netlify | Clave del LLM | La clave no entra en el repositorio ni en el navegador |
| CSS plano | Estilos | Una página no justifica un framework |
| Chart.js con `react-chartjs-2` | Gráfico histórico | Ligera |
| `csv-parse` | Preprocesamiento | Maneja comillas y separadores; no se incluye en las funciones |
| Groq API, `openai/gpt-oss-20b` | Chat | Plan gratuito y llamadas a herramientas |
| `node:test` | Pruebas | Viene con Node |

**No se usan:** Express, adaptadores serverless, base de datos, Netlify Blobs, librerías de estado, enrutador, SDK del LLM, `cors` ni `dotenv`.

## 3. Diagrama

```mermaid
flowchart LR
    subgraph Local[Equipo local]
        CSV[CSV originales] --> PRE[preprocess.js]
        PRE --> AGG[(aggregates.json)]
        PRE --> REC[(records.json)]
    end

    subgraph Netlify
        WEB[Hosting: React]
        FS[summary]
        FT[timeseries]
        FR[records]
        FC[chat]
        LIB[lib: validación, métricas y chat]
        ENV[Variables de entorno]
    end

    AGG -.empaquetado.-> FS
    AGG -.empaquetado.-> FT
    AGG -.empaquetado.-> FC
    REC -.empaquetado.-> FR

    NAV[Navegador] --> WEB
    NAV --> FS
    NAV --> FT
    NAV --> FR
    NAV --> FC

    FS --> LIB
    FT --> LIB
    FR --> LIB
    FC --> LIB
    ENV -.-> FC
    FC <--> LLM[Groq API]
```

## 4. Estructura de carpetas

```text
project/
├── index.html
├── src/                        # React
│   ├── App.jsx
│   ├── api.js
│   ├── styles.css
│   └── components/
│       ├── DateFilter.jsx
│       ├── KpiCards.jsx
│       ├── AvailabilityChart.jsx
│       ├── RecordsTable.jsx
│       └── ChatPanel.jsx
├── netlify/
│   ├── functions/              # solo puntos de entrada
│   │   ├── summary.mjs
│   │   ├── timeseries.mjs
│   │   ├── records.mjs
│   │   └── chat.mjs
│   └── lib/                    # lógica compartida
│       ├── metrics.js
│       ├── chat.js
│       ├── validation.js
│       └── http.js
├── scripts/
│   └── preprocess.js
├── data/
│   ├── raw/                    # CSV originales, fuera de Git
│   └── processed/
│       ├── aggregates.json
│       └── records.json
├── test/
│   └── metrics.test.js
├── netlify.toml
├── vite.config.js
├── .env.example
├── .gitignore
└── package.json
```

`netlify.toml` define el comando de build (`vite build`), la carpeta publicada (`dist`) y la carpeta de funciones. El build **no** ejecuta el preprocesamiento.

## 5. Flujo de procesamiento y distribución de datos

### Preprocesamiento (local, antes de desplegar)

1. Leer los archivos de `data/raw/` como flujo, fila por fila.
2. Definir en un solo lugar qué columna cumple cada función (tiempo, estado o valor, entidad).
3. Validar filas, normalizar fechas y zona horaria, y eliminar duplicados exactos.
4. Generar `aggregates.json`: valores por intervalo que se puedan **sumar** (conteos, duraciones, mínimos y máximos), no porcentajes ya promediados.
5. Generar `records.json`: registros compactos y ordenados por tiempo, para la tabla.
6. Informar registros leídos, cargados y descartados, y guardar una versión de datos común a ambos archivos.

### Cómo se distribuyen

| Opción | Decisión |
|---|---|
| Importar el JSON desde la función, que queda dentro de su paquete | **Elegida:** la más simple, y los datos no son públicos como archivo |
| Archivos partidos por periodo, incluidos con `included_files` | Plan B si `records.json` es demasiado grande |
| JSON en la carpeta publicada | Descartada: cualquiera podría descargarlo |
| Netlify Blobs o base de datos externa | Descartadas mientras no se demuestre la necesidad |

### Cómo se evita recargar en cada invocación

- El JSON se carga al inicio del módulo y se reutiliza mientras la instancia siga activa.
- Un arranque en frío lo carga de nuevo; por eso debe ser pequeño.
- `summary`, `timeseries` y `chat` solo incluyen `aggregates.json`. Solo `records` incluye los registros.
- No se asume que dos invocaciones compartan memoria.

### Límites de Netlify Functions

| Límite | Valor | Efecto en el diseño |
|---|---|---|
| Ejecución síncrona | 60 s, no configurable | El chat usa como máximo 2 llamadas de 10 s |
| Memoria | 1.024 MB por defecto; ampliarla requiere plan Pro o Enterprise | El JSON ocupa en memoria más que en disco |
| Respuesta | 6 MB sin streaming | Paginar y limitar la serie |
| Tamaño del paquete | La guía de configuración no lo indica; los foros de Netlify mencionan 50 MB comprimido y 250 MB sin comprimir | Mantenerse muy por debajo |

### Decisión según el volumen (umbrales propuestos, no son límites de Netlify)

| Tamaño de `records.json` | Acción |
|---|---|
| Hasta 20 MB | Un solo archivo |
| Entre 20 y 100 MB | Partir por periodo y leer solo los archivos necesarios |
| Más de 100 MB | Mostrar en la tabla filas agregadas e indicarlo; reconsiderar el almacenamiento |

## 6. Modelo de datos conceptual

Los nombres describen funciones, no columnas reales.

| Elemento | Contenido |
|---|---|
| Registro | Instante, estado o valor, entidad y dimensiones (si existen) |
| Agregado | Intervalo, valores sumables y número de registros |
| Metadatos | Periodo cubierto, total, descartes, granularidad, zona horaria y versión de datos |
| Filtro | Fecha inicial y fecha final |
| Indicador | Nombre, valor, unidad y definición |

## 7. Funciones serverless y filtros

Cada función declara su ruta en su configuración.

| Función y ruta | Entrada | Respuesta |
|---|---|---|
| `summary`: `GET /api/summary` | `from`, `to` | 3 indicadores, definiciones y metadatos |
| `timeseries`: `GET /api/timeseries` | `from`, `to` | Serie histórica (máximo aproximado: 500 puntos) |
| `records`: `GET /api/records` | `from`, `to`, `page`, `pageSize` (máximo 100) | Filas, página y total |
| `chat`: `POST /api/chat` | `message` (máximo 500 caracteres), `from`, `to` | `answer`, `operation`, `data`, `period` |

**Filtros:** no tienen una función propia. Cada petición envía `from` y `to`; `validation.js` los valida y `metrics.js` los aplica. Así las cuatro funciones filtran igual. Sin fechas, se usa todo el periodo.

**Errores:** `{ "error": { "code", "message" } }`, con 400 (parámetros inválidos), 429 (límite o cuota), 503 (LLM no disponible) o 500. Un periodo sin datos responde 200 con listas vacías.

## 8. Servicio centralizado de métricas

`netlify/lib/metrics.js` es el único lugar donde se calcula. Recibe los datos como argumento, de modo que cada función le pasa solo su archivo y las pruebas usan datos ficticios.

| Función | Devuelve |
|---|---|
| `getSummary` | Indicadores del periodo |
| `getTimeseries` | Serie agregada |
| `getRecords` | Página de registros |
| `getExtreme` | Intervalo con el valor máximo o mínimo |

Las métricas se definen después de inspeccionar los datos. Si los registros son cambios de estado, un porcentaje de disponibilidad debe basarse en la **duración** de cada estado, no en el número de filas.

## 9. Flujo del chatbot

1. El navegador envía la pregunta y el filtro actual a `/api/chat`.
2. La función llama al LLM con instrucciones, periodo disponible, definiciones y herramientas.
3. El LLM elige `get_summary`, `get_extreme`, `get_timeseries` o `cannot_answer`.
4. La función valida nombre y argumentos. Si no son válidos, no ejecuta nada.
5. `metrics.js` calcula sobre `aggregates.json`.
6. El LLM redacta a partir de ese resultado.
7. La interfaz muestra el texto junto con las cifras y el periodo devueltos por el backend.

**Reglas**

- Si falla la primera llamada, el chat muestra un error y el dashboard sigue funcionando.
- Si falla solo la redacción, se responde con una plantilla y las cifras.
- "Ayer" o "la semana pasada" se interpretan respecto al último dato disponible.
- Sin memoria entre preguntas y sin comparaciones entre dos periodos.

**Cuota de Groq:** la tabla pública indica para este modelo 10 solicitudes por minuto, 100 por día, 8.000 tokens por minuto y 200.000 por día (consultado el 2026-12-17). Con 2 llamadas por pregunta son unas 5 preguntas por minuto y 50 al día como máximo. Hay que confirmarlo en la cuenta propia.

## 10. Seguridad

- `GROQ_API_KEY` se configura en las variables de entorno del sitio en Netlify. No va en `netlify.toml` ni lleva el prefijo `VITE_`.
- `.env`, `data/raw/` y `data/processed/` en `.gitignore` (este último, hasta resolver la decisión de la sección 13).
- `chat` limita las peticiones por IP (propuesta: 5 por minuto) con la opción `rateLimit` de la función. El plan gratuito permite 2 reglas por proyecto. Esto reduce el abuso, pero no protege la cuota diaria.
- Validación de parámetros, método HTTP y tamaño del mensaje.
- Sin SQL, `eval` ni ejecución de código generado por el LLM.
- Al LLM se envían la pregunta, las definiciones y resultados agregados, no los archivos.
- La respuesta se muestra como texto, sin interpretar HTML.
- Los errores no exponen trazas ni claves.
- Los endpoints de datos son públicos: quien tenga el enlace puede recorrer la tabla página a página.

## 11. Estrategia de pruebas

| Prueba | Cómo | Criterio |
|---|---|---|
| Preprocesamiento | Leídos = cargados + descartados | CA-01 |
| Métricas | `node:test` con datos ficticios calculados a mano | CA-02 |
| Filtros | Indicadores, gráfico y tabla muestran el mismo periodo | CA-03 |
| Chat | 5 preguntas con respuesta conocida | CA-04 |
| Fuera de alcance | 2 preguntas imposibles | CA-05 |
| Secretos y datos | Revisar lo versionado y lo publicado | CA-06 |
| LLM caído | Clave inválida en local: el dashboard funciona | Sección 1 |
| Despliegue | En un preview: las 4 rutas responden; medir arranque en frío y tamaño de funciones | Sección 5 |

## 12. Estrategia de despliegue gratuito

1. Crear el sitio en Netlify y configurar `GROQ_API_KEY`.
2. Probar en local con `netlify dev`.
3. Desplegar pronto un **preview** con una función de prueba.
4. Ejecutar el preprocesamiento y desplegar desde el equipo local con Netlify CLI, para incluir los datos que no están en Git.
5. Publicar a producción y probar en una ventana privada.

**Créditos del plan gratuito**

| Concepto | Costo |
|---|---|
| Saldo mensual | 300 créditos, sin posibilidad de comprar más |
| Despliegue a producción exitoso | 15 créditos |
| Preview o despliegue de rama | 0 créditos |
| Cómputo de funciones | 10 créditos por GB-hora |
| Peticiones web | 2 créditos por cada 10.000 |
| Ancho de banda | 20 créditos por GB |

Si se agotan, **Netlify pausa todos los sitios de la cuenta**. Por eso se prueba en local y en previews, y se publica a producción pocas veces (como máximo 20 al mes, sin contar el resto del consumo). Si el repositorio se conecta a Netlify, cada cambio en la rama de producción gasta 15 créditos; conviene no activar esa publicación automática.

## 13. Riesgos y decisiones pendientes

### Riesgos

| Riesgo | Mitigación |
|---|---|
| Los datos exceden el paquete o hacen lento el arranque en frío | Agregados separados y plan B de la sección 5 |
| Funciona en local y falla en Netlify por archivos no incluidos | Preview temprano |
| Se agotan los créditos | Pocas publicaciones a producción |
| Se agota la cuota de Groq | Límite por IP, error claro y dashboard activo |
| El LLM elige mal la herramienta o altera una cifra | Validación y cifras del backend visibles |
| El tiempo no alcanza | Orden: datos, métricas, funciones, dashboard, preview, chat |

### Decisiones pendientes

| Decisión | Cuándo resolverla |
|---|---|
| Columnas, métricas, intervalo y zona horaria | Al inspeccionar los CSV |
| Partición de `records.json` | Tras medir su tamaño |
| **¿Pueden ir los datos procesados a un repositorio público?** Son datos derivados de Rappi | Antes del primer commit. Sin respuesta, no se suben |
