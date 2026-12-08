import { createContext, useContext, useEffect, useState } from 'react';
import { Directory, File, Paths } from 'expo-file-system';
import { API } from './api';
import { migrate } from './migrate';

const file = new File(Paths.document, 'library.json');
const Ctx = createContext(null);

// Datos que guardamos de una canción (sin campos de la UI).
const pick = s => ({ id: s.id, title: s.title, artist: s.artist, thumbnail: s.thumbnail });

export function LibraryProvider({ children }) {
  const [lib, setLib] = useState(() => migrate(file.exists ? JSON.parse(file.textSync()) : null));
  useEffect(() => { file.write(JSON.stringify(lib)); }, [lib]);

  const saveSong = (id, data) => setLib(l => ({ ...l, songs: { ...l.songs, [id]: { ...l.songs[id], ...data, id } } }));
  const editPlaylists = fn => setLib(l => ({ ...l, playlists: fn(l.playlists) }));

  const api = {
    lib,
    saveSong,
    song: s => ({ ...s, ...lib.songs[s.id] }),
    isLiked: id => lib.likes.includes(id),
    toggleLike: s => {
      saveSong(s.id, pick(s));
      setLib(l => ({ ...l, likes: l.likes.includes(s.id) ? l.likes.filter(x => x !== s.id) : [s.id, ...l.likes] }));
    },
    pushRecent: id => setLib(l => ({ ...l, recent: [id, ...l.recent.filter(x => x !== id)].slice(0, 20) })),
    setSetting: (key, value) => setLib(l => ({ ...l, settings: { ...l.settings, [key]: value } })),
    createPlaylist: name => {
      const id = String(Date.now());
      editPlaylists(ps => [...ps, { id, name, songIds: [] }]);
      return id;
    },
    renamePlaylist: (id, name) => editPlaylists(ps => ps.map(p => (p.id === id ? { ...p, name } : p))),
    deletePlaylist: id => editPlaylists(ps => ps.filter(p => p.id !== id)),
    addToPlaylist: (pid, s) => {
      saveSong(s.id, pick(s));
      editPlaylists(ps => ps.map(p => (p.id === pid && !p.songIds.includes(s.id) ? { ...p, songIds: [...p.songIds, s.id] } : p)));
    },
    removeFromPlaylist: (pid, sid) => editPlaylists(ps => ps.map(p => (p.id === pid ? { ...p, songIds: p.songIds.filter(x => x !== sid) } : p))),
    download: async s => {
      const dir = new Directory(Paths.document, 'songs');
      if (!dir.exists) dir.create();
      const audio = await File.downloadFileAsync(`${API}/audio/${s.id}`, new File(dir, `${s.id}.m4a`), { idempotent: true });
      const cover = s.cover ? await File.downloadFileAsync(s.cover, new File(dir, `${s.id}.jpg`), { idempotent: true }).catch(() => null) : null;
      saveSong(s.id, { ...pick(s), audioUri: audio.uri, coverUri: cover?.uri });
    },
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const useLibrary = () => useContext(Ctx);

// Lista de canciones de la biblioteca por ids, en ese orden.
export const songsByIds = (lib, ids) => ids.map(id => lib.songs[id]).filter(Boolean);
