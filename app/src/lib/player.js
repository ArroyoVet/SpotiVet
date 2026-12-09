import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { setAudioModeAsync, useAudioPlaylist, useAudioPlaylistStatus } from 'expo-audio';
import { API, getJson, q } from './api';
import { useLibrary } from './library';

const Ctx = createContext(null);
const LOCK_OPTIONS = { showSeekForward: true, showSeekBackward: true, showNextTrack: true, showPreviousTrack: true };

export function PlayerProvider({ children }) {
  const library = useLibrary();
  const playlist = useAudioPlaylist({ updateInterval: 250 });
  const status = useAudioPlaylistStatus(playlist);
  const [queue, setQueue] = useState([]);
  const lockActive = useRef(false);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
  }, []);

  const base = queue[status.currentIndex];
  const current = base && library.song(base);

  // Al empezar cada canción: recientes, pantalla de bloqueo, cover, letra y análisis.
  useEffect(() => {
    if (!base) return;
    const s = library.song(base);
    library.pushRecent(s.id);
    const meta = { title: s.title, artist: s.artist, artworkUrl: s.cover || s.thumbnail };
    if (lockActive.current) playlist.updateLockScreenMetadata(meta);
    else { playlist.setActiveForLockScreen(true, meta, LOCK_OPTIONS); lockActive.current = true; }
    (async () => {
      let extra = { title: s.title, artist: s.artist, thumbnail: s.thumbnail };
      if (!s.cover || s.lyricsOffset === undefined) {
        const cover = await getJson(`/cover?${q(s.title, s.artist)}`);
        // El nombre oficial (iTunes) encuentra mejor la letra y las etiquetas que el título de YouTube.
        const name = cover ? [cover.title, cover.artist] : [s.title, s.artist];
        const lyr = await getJson(`/lyrics?${q(...name)}&id=${s.id}`);
        extra = { ...extra, cover: cover?.cover || s.thumbnail, officialTitle: name[0], officialArtist: name[1], lyrics: lyr?.lyrics || '', lyricsOffset: lyr?.offset || 0 };
        library.saveSong(s.id, extra);
        if (cover?.cover) playlist.updateLockScreenMetadata({ ...meta, artworkUrl: cover.cover });
      }
      if (!s.mood) {
        const a = await getJson(`/analysis/${s.id}?${q(extra.officialTitle || s.title, extra.officialArtist || s.artist)}`);
        if (a) library.saveSong(s.id, a);
      }
    })();
  }, [base?.id, status.currentIndex]);

  const api = {
    status,
    queue,
    current,
    playQueue: (songs, start = 0) => {
      playlist.clear();
      for (const s of songs) playlist.add({ uri: library.lib.songs[s.id]?.audioUri || `${API}/audio/${s.id}` });
      setQueue(songs);
      playlist.skipTo(start);
      playlist.play();
    },
    toggle: () => (status.playing ? playlist.pause() : playlist.play()),
    next: () => playlist.next(),
    skipTo: i => { playlist.skipTo(i); playlist.play(); },
    prev: () => (status.currentTime > 3 ? playlist.seekTo(0) : playlist.previous()),
    seekTo: sec => playlist.seekTo(Math.max(0, Math.min(sec, status.duration || sec))),
    seekBy: d => playlist.seekTo(Math.max(0, Math.min(status.currentTime + d, status.duration || Infinity))),
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export const usePlayer = () => useContext(Ctx);

export const fmt = sec => `${Math.floor((sec || 0) / 60)}:${String(Math.floor((sec || 0) % 60)).padStart(2, '0')}`;
