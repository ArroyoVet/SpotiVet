# SpotiVet

## Backend (raíz)
```
npm install
npm start          # puerto 3000 (o $PORT)
npm test           # pruebas del análisis de afinación
```
Rutas: `/search?q=`, `/audio/:id`, `/cover?title=&artist=`, `/lyrics?title=&artist=`, `/tuning/:id`.

- Descarga `yt-dlp` solo al arrancar. YouTube bloquea IPs de servidores: pon un `cookies.txt` exportado de tu navegador junto a `index.js` (o en `COOKIES_PATH`). **Nunca lo subas al repo.**
- `/tuning/:id` analiza 90 s de audio y devuelve `{ referenceHz, tuning: '432' | '440' | 'otra' }`.

## App (`app/`, Expo SDK 58)
```
cd app
npm install
EXPO_PUBLIC_API_URL=https://tu-backend npx expo start
```
- Búsqueda, cover oficial (iTunes), letra sincronizada (LRCLIB), descarga offline.
- Modo vet: elige especie → pop-up con afinación recomendada y estudio citado; las canciones se ordenan por afinación analizada.
