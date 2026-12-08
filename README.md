# SpotiVet

## Backend (raíz)
```
npm install
npm start          # puerto 3000 (o $PORT)
npm test           # pruebas del análisis de afinación
```
Rutas: `/search?q=`, `/audio/:id` (con rangos), `/cover?title=&artist=`, `/lyrics?title=&artist=`, `/analysis/:id?title=&artist=`.

- Descarga `yt-dlp` solo al arrancar. YouTube bloquea IPs de servidores: pon un `cookies.txt` exportado de tu navegador junto a `index.js` (o en `COOKIES_PATH`). **Nunca lo subas al repo.**
- `/analysis/:id` devuelve `{ referenceHz, tuning, mood, moodSource }`. El mood usa Last.fm si defines `LASTFM_API_KEY`; si no, lo estima del audio. El audio y los análisis se guardan en `cache/` (o `CACHE_DIR`).

## App (`app/`, Expo SDK 58)
```
cd app
npm install
EXPO_PUBLIC_API_URL=https://tu-backend npx expo start
```
- Búsqueda, cover oficial (iTunes), letra sincronizada (LRCLIB), descarga offline.
- Modo vet: elige especie → pop-up con afinación recomendada y estudio citado; las canciones se ordenan por afinación analizada.
