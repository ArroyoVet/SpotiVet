# SpotiVet v2: reproductor completo, mood, listas y nuevo diseño

## Para qué
App personal de música (solo para el dueño) con un modo veterinario. La v1 reproduce, descarga y muestra letra, pero se ve como un prototipo, no tiene controles de reproductor real y no organiza la música. La v2 debe sentirse como una app de música propia.

## Objetivos
1. **Reproducción en segundo plano** y **controles en la pantalla de bloqueo** (play/pausa, anterior/siguiente, -10 s/+10 s, cover y título).
2. **Adelantar y retroceder**: barra de progreso arrastrable y botones de -10 s/+10 s, tanto en streaming como en canciones descargadas.
3. **Diseño** según las maquetas aprobadas (https://claude.ai/artifact/W69LpQQiDrGfhThFGvXPXe): fondo negro, texto blanco o gris, sin emojis, iconos de línea, tipografía Figtree, un único acento verde salvia `#9BD5C0`, estilo YouTube Music.
4. **Pestañas**: Inicio, Buscar, Biblioteca, Vet + mini reproductor encima de las pestañas + pantalla completa de reproducción + pantalla de letra.
5. **Fondo borroso del cover** en Reproduciendo y Letra, activable o desactivable desde un botón (se recuerda la elección).
6. **Letra sincronizada a pantalla completa**: avanza sola, con la línea actual centrada y resaltada. Tocar una línea salta a ese momento.
7. **Mood automático**: Feliz, Triste, Relajada, Energética, Romántica, Fiesta, Nostálgica, Concentración, Enojo.
8. **Listas de reproducción** (crear, renombrar, borrar, añadir y quitar canciones) y **Me gusta** (una sola lista, automática).

## No objetivos
- Cuentas de usuario, sincronización entre dispositivos y compartir listas.
- Recomendaciones personalizadas.
- Favoritos separados de "Me gusta".

## Anti-objetivos (aunque funcione, sería un fracaso si…)
- Se ve recargada de colores o con estética genérica de plantilla.
- La letra se desfasa visiblemente de la música.
- Se pierden las descargas, los me gusta o las listas al actualizar la app.

## Restricciones
- Expo SDK 58, `expo-audio` 58. El segundo plano y la pantalla de bloqueo **no funcionan en Expo Go**: requieren una development build (EAS en la nube o `npx expo run:android`).
- Android: sin `setActiveForLockScreen`, el audio se corta ~3 min después de salir de la app.
- YouTube bloquea IPs de servidores sin cookies válidas (sigue igual que en v1).
- Last.fm requiere una clave gratis (`LASTFM_API_KEY` en el servidor).

## Enfoques considerados
**Mood** (el dueño eligió **A**):
- **A. Etiquetas de Last.fm + análisis de audio de respaldo**: gratis y cubre los 9 moods en canciones conocidas. En canciones sin etiquetas solo detecta 4 (feliz, triste, relajada, energética).
- B. Solo audio: sin dependencias externas, pero solo 4 moods.
- C. IA (Claude) leyendo la letra: los 9 moods en cualquier canción con letra, pero con costo y una clave de pago, y falla en instrumentales.

**Adelantar en streaming** (decisión del constructor, ver abajo):
- Elegido: el servidor descarga la canción completa a un caché en disco y la sirve con soporte de rangos HTTP (`res.sendFile` de Express). Esto permite adelantar y retroceder en streaming.
- Descartado: permitir adelantar solo en las canciones descargadas, porque el pedido incluye streaming.

## Diseño

### Servidor (`index.js`)
- `/audio/:id`: si `cache/<id>.m4a` no existe, lo descarga con yt-dlp a un archivo temporal y lo renombra al terminar (para no servir archivos a medias). Luego `res.sendFile` (con rangos). Las descargas en curso del mismo id se comparten (un mapa de promesas). Sigue validando el id con `/^[\w-]{11}$/`.
- `/analysis/:id?title=&artist=`: reemplaza a `/tuning/:id`, que la app actual llama y se actualiza en la app. Hace una sola decodificación con ffmpeg (desde el caché) y devuelve `{ referenceHz, tuning, mood, moodSource: 'lastfm' | 'audio' }`.
  - Mood por Last.fm: `track.getTopTags`. Se mapean las etiquetas a los 9 moods con una tabla fija (p. ej. happy/feel good → Feliz; sad/melancholy → Triste; chill/relax/mellow → Relajada; energetic/upbeat → Energética; love/romantic → Romántica; party/dance → Fiesta; nostalgic/oldies → Nostálgica; study/focus/instrumental → Concentración; angry/aggressive → Enojo). Gana el mood con más peso. Si no hay coincidencias o no hay clave, se usa el respaldo de audio.
  - Mood por audio: tempo (autocorrelación de la envolvente de energía), energía (RMS) y modo mayor/menor (croma + perfiles de Krumhansl). Rápido o enérgico y mayor → Energética o Feliz. Lento y menor → Triste. Lento con poca energía → Relajada.
  - Resultado cacheado en `cache/analysis.json` (no en memoria, para que sobreviva reinicios).
- Tests: mood de audio con señales sintéticas (mayor rápido vs menor lento) y mapeo de etiquetas.

### App (`app/`)
- **Navegación**: Expo Router con pestañas (`src/app/(tabs)/` con index, buscar, biblioteca, vet) + `src/app/player.tsx` (modal a pantalla completa) + `src/app/letra.tsx`. Sigue la guía de `app/AGENTS.md`. Se migra el `App.js` actual.
- **Reproductor**: un único `useAudioPlaylist` en un contexto (`PlayerProvider`) en el layout raíz, que es la cola (siguiente y anterior). `setActiveForLockScreen(true, metadata, { showSeekForward, showSeekBackward, showNextTrack, showPreviousTrack })` y `updateLockScreenMetadata` al cambiar de canción. Plugin `expo-audio` en `app.json` con `enableBackgroundPlayback: true`. `setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' })`.
- **Biblioteca local** (`library.json`, migrando la v1 sin perder datos): `{ songs: { [id]: {...} }, likes: [id], playlists: [{ id, name, songIds }], settings: { blurBackground: true } }`. Si encuentra el formato v1 (un objeto de canciones), lo convierte en `songs`.
- **Análisis**: al reproducir o descargar una canción se pide `/analysis/:id` en segundo plano y se guardan el mood y la afinación en `songs`.
- **Inicio**: botones de mood (filtran canciones conocidas por mood), "Escuchado hace poco" (últimas 20 reproducidas) y una fila del mood seleccionado.
- **Buscar**: resultados con su mood (si se conoce), me gusta y menú (añadir a lista, descargar). Filtros: Canciones, Descargadas, Me gusta.
- **Biblioteca**: Me gusta, Descargadas, listas, y crear una lista.
- **Vet**: igual que en v1 (los mismos estudios de `species.js`) con la nueva estética. El pop-up es una hoja inferior.
- **Letra**: `FlatList` con todas las líneas. `scrollToIndex` centra la línea actual en cada cambio. `updateInterval` del reproductor de 250 ms para que no se desfase. Si no hay LRC, se muestra la letra plana estática.
- **Fondo borroso**: `Image` con `blurRadius` (RN) detrás, con una capa negra al 45 %. Botón en Reproduciendo; se guarda en `settings`.
- **Fuente**: `@expo-google-fonts/figtree`. **Iconos**: `@expo/vector-icons` (Ionicons, variantes `-outline`), que ya viene con Expo.

## Lo que se deja al constructor
- Estructura interna de los componentes, nombres de archivos fuera de las rutas y estilos finos dentro de lo que muestran las maquetas.
- Umbrales exactos de tempo y energía del mood por audio (calibrar con las señales de prueba).
- Límite del caché de audio en el servidor (sugerido: borrar los archivos más viejos si superan ~2 GB).
