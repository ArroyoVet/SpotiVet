# SpotiVet

## Backend (raíz)
```
npm install
npm start          # puerto 3000 (o $PORT)
npm test           # pruebas del análisis de afinación
```
Rutas: `/search?q=`, `/audio/:id` (con rangos), `/cover?title=&artist=`, `/lyrics?title=&artist=`, `/analysis/:id?title=&artist=`.

- Descarga `yt-dlp` solo al arrancar. YouTube bloquea IPs de servidores: pon un `cookies.txt` exportado de tu navegador junto a `index.js` (o en `COOKIES_PATH`). **Nunca lo subas al repo.**
- `/analysis/:id` devuelve `{ referenceHz, tuning, mood }`. El mood (Feliz, Triste, Relajada o Energética) se estima del audio: ritmo, energía y tonalidad mayor o menor. El audio y los análisis se guardan en `cache/` (o `CACHE_DIR`).

## App (`app/`, Expo SDK 58)
Pestañas: Inicio (moods), Buscar, Biblioteca (Me gusta, Descargadas, listas) y Vet. Reproductor a pantalla completa, letra sincronizada y fondo borroso del cover (se activa o desactiva desde el reproductor).

El segundo plano y los controles de la pantalla de bloqueo **no funcionan en Expo Go**: hace falta una versión de prueba instalada en el teléfono.
```
cd app
npm install
npx eas-cli@latest build --profile development --platform android   # instala el APK que genera en tu teléfono
EXPO_PUBLIC_API_URL=https://tu-backend npx expo start --dev-client
```
Pruebas: `node --test app/src/lib/*.test.mjs`.
