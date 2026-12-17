# Dashboard de disponibilidad de tiendas

Aplicación React/Vite para visualizar datos históricos de disponibilidad procesados desde CSV.

## Desarrollo local

1. Instala dependencias: `npm install`
2. Procesa los CSV disponibles en `data/raw/`: `npm run preprocess`
3. Copia `.env.example` a `.env` y configura `GROQ_API_KEY` si quieres usar el chatbot.
4. Ejecuta `npx netlify dev -f "$PWD/netlify/functions" -c "npm run dev"`.

Los directorios `data/raw/` y `data/processed/` están ignorados por Git.

## Datos

Los CSV originales no se versionan ni se publican. `scripts/preprocess.js` genera `aggregates.json` y `records.json`; las funciones serverless leen esos archivos procesados.

## Netlify

Configura `GROQ_API_KEY` en las variables de entorno del sitio. Despliega los datos procesados desde el equipo local según el flujo acordado por el proyecto; no se deben publicar CSV originales ni datos privados.
