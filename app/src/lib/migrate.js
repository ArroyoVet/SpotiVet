// library.json v1 era un objeto { [id]: canción }. La v2 lo guarda en `songs` y agrega el resto.
export function migrate(raw) {
  if (raw?.version === 2) return raw;
  return {
    version: 2,
    songs: raw && typeof raw === 'object' ? raw : {},
    likes: [],
    playlists: [],
    recent: [],
    settings: { blurBackground: true },
  };
}
