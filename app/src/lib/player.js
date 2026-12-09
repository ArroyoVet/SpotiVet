import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { setAudioModeAsync, useAudioPlaylist, useAudioPlaylistStatus } from 'expo-audio';
import { API, getJson, q } from './api';
import { useLibrary } from './library';
import { shuffleAround } from './shuffle';

const Ctx = createContext(null);
const LOCK_OPTIONS = { showSeekForward: true, showSeekBackward: true, showNextTrack: true, showPreviousTrack: true };

export function PlayerProvider({ children }) {
  const library = useLibrary();
  const playlist = useAudioPlaylist({ updateInterval: 250 });
  const status = useAudioPlaylistStatus(playlist);
  const [queue, setQueue] = useState([]);
  const lockActive = useRef(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('none'); // 'none' | 'all' | 'single'
  const [sleep, setSleep] = useState(null); // null | 'end' | timestamp en ms
  const original = useRef([]); // orden de la cola antes de mezclar

  useEffect(() => { playlist.loop = repeat; }, [repeat]);

  // Temporizador: pausa a la hora fijada, o justo antes de que termine la canción.
  useEffect(() => {
    if (typeof sleep !== 'number') return;
    const t = setTimeout(() => { playlist.pause(); setSleep(null); }, sleep - Date.now());
    return () => clearTimeout(t);
  }, [sleep]);
  useEffect(() => {
    if (sleep === 'end' && status.duration > 0 && status.duration - status.currentTime < 0.6) { playlist.pause(); setSleep(null); }
  }, [sleep, status.currentTime]);

  const source = s => ({ uri: library.lib.songs[s.id]?.audioUri || `${API}/audio/${s.id}` });
  const load = (songs, start) => {
    playlist.clear();
    for (const s of songs) playlist.add(source(s));
    setQueue(songs);
    playlist.skipTo(start);
    playlist.play();
  };
  // Cambia el orden del resto de la cola sin cortar la canción que suena.
  const reorder = songs => {
    const cur = queue[status.currentIndex];
    for (let i = queue.length - 1; i >= 0; i--) if (i !== status.currentIndex) playlist.remove(i);
    songs.forEach((s, i) => { if (s !== cur) playlist.insert(source(s), i); });
    setQueue(songs);
  };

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
    shuffle,
    repeat,
    sleep,
    setSleep,
    playQueue: (songs, start = 0) => {
      original.current = songs;
      shuffle ? load(shuffleAround(songs, start), 0) : load(songs, start);
    },
    toggleShuffle: () => {
      if (!queue.length) return setShuffle(!shuffle);
      if (shuffle) reorder(original.current.includes(queue[status.currentIndex]) ? original.current : queue);
      else { original.current = queue; reorder(shuffleAround(queue, status.currentIndex)); }
      setShuffle(!shuffle);
    },
    cycleRepeat: () => setRepeat(r => ({ none: 'all', all: 'single', single: 'none' })[r]),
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
