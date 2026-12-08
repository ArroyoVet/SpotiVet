import { useEffect, useState } from 'react';
import {
  ActivityIndicator, FlatList, Image, Linking, Modal, Pressable, ScrollView,
  StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import { parseLrc, currentLine } from './lrc';
import { SPECIES } from './species';

const API = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
const GREEN = '#1DB954';

// Biblioteca local: { [id]: { id, title, artist, cover, lyrics, tuning, referenceHz, audioUri, coverUri } }
const libFile = new File(Paths.document, 'library.json');
const loadLibrary = () => (libFile.exists ? JSON.parse(libFile.textSync()) : {});
const saveLibrary = lib => libFile.write(JSON.stringify(lib));
const getJson = url => fetch(url).then(r => (r.ok ? r.json() : null)).catch(() => null);

export default function App() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [library, setLibrary] = useState(loadLibrary);
  const [song, setSong] = useState(null);
  const [vetMode, setVetMode] = useState(false);
  const [species, setSpecies] = useState(null);
  const [busy, setBusy] = useState({});
  const player = useAudioPlayer();
  const status = useAudioPlayerStatus(player);

  useEffect(() => { setAudioModeAsync({ playsInSilentMode: true }); }, []);

  const update = (id, data) => setLibrary(lib => {
    const next = { ...lib, [id]: { ...lib[id], ...data } };
    saveLibrary(next);
    return next;
  });

  const search = async () => {
    setBusy(b => ({ ...b, search: true }));
    setResults((await getJson(`${API}/search?q=${encodeURIComponent(query)}`)) || []);
    setBusy(b => ({ ...b, search: false }));
  };

  const play = async item => {
    const saved = library[item.id] || {};
    setSong({ ...item, ...saved });
    player.replace({ uri: saved.audioUri || `${API}/audio/${item.id}` });
    player.play();
    if (saved.lyrics !== undefined && saved.cover) return; // ya tenemos cover y letra (offline)
    const q = `title=${encodeURIComponent(item.title)}&artist=${encodeURIComponent(item.artist)}`;
    const [meta, lyr] = await Promise.all([getJson(`${API}/cover?${q}`), getJson(`${API}/lyrics?${q}`)]);
    const extra = { cover: meta?.cover || item.thumbnail, lyrics: lyr?.lyrics || '' };
    setSong(s => (s?.id === item.id ? { ...s, ...extra } : s));
    if (library[item.id]) update(item.id, extra);
  };

  const download = async () => {
    const s = song;
    setBusy(b => ({ ...b, [s.id]: 'descargando' }));
    try {
      const dir = new Directory(Paths.document, 'songs');
      if (!dir.exists) dir.create();
      const audio = await File.downloadFileAsync(`${API}/audio/${s.id}`, new File(dir, `${s.id}.m4a`), { idempotent: true });
      const cover = s.cover ? await File.downloadFileAsync(s.cover, new File(dir, `${s.id}.jpg`), { idempotent: true }) : null;
      update(s.id, { id: s.id, title: s.title, artist: s.artist, cover: s.cover, lyrics: s.lyrics, audioUri: audio.uri, coverUri: cover?.uri });
    } catch (e) {
      alert('No se pudo descargar: ' + e.message);
    }
    setBusy(b => ({ ...b, [s.id]: null }));
  };

  const analyze = async item => {
    setBusy(b => ({ ...b, [item.id]: 'analizando' }));
    const r = await getJson(`${API}/tuning/${item.id}`);
    if (r) update(item.id, { id: item.id, title: item.title, artist: item.artist, ...r });
    else alert('No se pudo analizar la canción');
    setBusy(b => ({ ...b, [item.id]: null }));
  };

  const downloaded = Object.values(library).filter(s => s.audioUri);
  // Modo vet: todo lo conocido (biblioteca + resultados), agrupado por afinación.
  const songs = vetMode
    ? [...Object.values(library), ...results.filter(r => !library[r.id])]
    : query ? results : downloaded;
  const recommended = species?.hz.replace(' Hz', '');
  const order = t => (t === recommended ? 0 : t === '432' ? 1 : t === '440' ? 2 : t ? 3 : 4);
  const list = vetMode ? [...songs].sort((a, b) => order(library[a.id]?.tuning) - order(library[b.id]?.tuning)) : songs;

  const lines = parseLrc(song?.lyrics);
  const idx = currentLine(lines, status.currentTime);

  return (
    <View style={styles.app}>
      <StatusBar style="light" />
      <View style={styles.row}>
        <Text style={styles.logo}>🐾 SpotiVet</Text>
        <Text style={styles.dim}>Modo vet</Text>
        <Switch value={vetMode} onValueChange={setVetMode} trackColor={{ true: GREEN }} />
      </View>

      <View style={styles.row}>
        <TextInput style={styles.input} placeholder="Buscar canción" placeholderTextColor="#777"
          value={query} onChangeText={setQuery} onSubmitEditing={search} returnKeyType="search" />
        {busy.search && <ActivityIndicator color={GREEN} />}
      </View>

      {vetMode && (
        <ScrollView horizontal style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, padding: 8 }}>
          {SPECIES.map(sp => (
            <Pressable key={sp.id} onPress={() => setSpecies(sp)}
              style={[styles.chip, species?.id === sp.id && { borderColor: GREEN }]}>
              <Text style={styles.text}>{sp.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {!query && !vetMode && <Text style={styles.dim}>Descargadas ({downloaded.length})</Text>}
      <FlatList data={list} keyExtractor={s => s.id} style={{ flex: 1 }} renderItem={({ item }) => {
        const saved = library[item.id] || {};
        return (
          <Pressable style={styles.item} onPress={() => play(item)}>
            <Image source={{ uri: saved.coverUri || item.thumbnail || saved.cover }} style={styles.thumb} />
            <View style={{ flex: 1 }}>
              <Text style={styles.text} numberOfLines={1}>{item.title}</Text>
              <Text style={styles.dim} numberOfLines={1}>{item.artist}{saved.audioUri ? ' · ⬇ offline' : ''}</Text>
            </View>
            {vetMode && (busy[item.id] ? <ActivityIndicator color={GREEN} />
              : saved.tuning
                ? <Text style={[styles.badge, saved.tuning === recommended && { backgroundColor: GREEN, color: '#000' }]}>
                    {saved.tuning === 'otra' ? `${saved.referenceHz} Hz` : `${saved.tuning} Hz`}
                  </Text>
                : <Pressable onPress={() => analyze(item)}><Text style={styles.badge}>Analizar</Text></Pressable>)}
          </Pressable>
        );
      }} />

      {song && (
        <View style={styles.player}>
          <View style={styles.row}>
            <Image source={{ uri: song.coverUri || song.cover || song.thumbnail }} style={styles.cover} />
            <View style={{ flex: 1 }}>
              <Text style={styles.text} numberOfLines={1}>{song.title}</Text>
              <Text style={styles.dim} numberOfLines={1}>{song.artist}</Text>
            </View>
            <Pressable onPress={() => (status.playing ? player.pause() : player.play())} accessibilityLabel={status.playing ? 'Pausar' : 'Reproducir'}>
              <Text style={styles.btn}>{status.playing ? '⏸' : '▶'}</Text>
            </Pressable>
            {!library[song.id]?.audioUri && (busy[song.id] === 'descargando'
              ? <ActivityIndicator color={GREEN} />
              : <Pressable onPress={download} accessibilityLabel="Descargar"><Text style={styles.btn}>⬇</Text></Pressable>)}
          </View>
          <View style={styles.lyrics}>
            {lines.length
              ? lines.slice(Math.max(0, idx - 1), Math.max(0, idx - 1) + 4).map((l, i) => (
                  <Text key={i} style={[styles.dim, lines.indexOf(l) === idx && styles.now]}>{l.text || '♪'}</Text>))
              : <Text style={styles.dim}>{song.lyrics ? song.lyrics.slice(0, 200) : 'Sin letra sincronizada'}</Text>}
          </View>
        </View>
      )}

      <Modal visible={!!species && vetMode} transparent animationType="fade" onRequestClose={() => setSpecies(null)}>
        <Pressable style={styles.backdrop} onPress={() => setSpecies(null)}>
          <Pressable style={styles.modal}>
            <Text style={styles.logo}>{species?.name}</Text>
            <Text style={styles.text}>Afinación recomendada: <Text style={{ color: GREEN }}>{species?.hz}</Text></Text>
            {species?.note && <Text style={[styles.dim, { marginTop: 6 }]}>{species.note}</Text>}
            {species?.studies.map(st => (
              <View key={st.doi} style={{ marginTop: 12 }}>
                <Text style={styles.text}>{st.finding}</Text>
                <Text style={styles.warn}>Evidencia indirecta: {st.closeness}</Text>
                <Pressable onPress={() => Linking.openURL(`https://doi.org/${st.doi}`)}>
                  <Text style={styles.link}>{st.cite} · doi:{st.doi}</Text>
                </Pressable>
              </View>
            ))}
            <Pressable onPress={() => setSpecies(null)}><Text style={[styles.btn, { alignSelf: 'flex-end' }]}>Cerrar</Text></Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: '#121212', paddingTop: 48 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 6 },
  logo: { color: GREEN, fontSize: 22, fontWeight: 'bold', flex: 1 },
  input: { flex: 1, backgroundColor: '#1E1E1E', color: '#fff', borderRadius: 20, paddingHorizontal: 16, height: 40 },
  chip: { borderWidth: 1, borderColor: '#333', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, paddingHorizontal: 12 },
  thumb: { width: 48, height: 48, borderRadius: 4, backgroundColor: '#222' },
  text: { color: '#fff' },
  dim: { color: '#B3B3B3', paddingHorizontal: 12 },
  now: { color: GREEN, fontWeight: 'bold', fontSize: 16 },
  badge: { color: '#fff', borderWidth: 1, borderColor: GREEN, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2, fontSize: 12 },
  player: { backgroundColor: '#1E1E1E', paddingVertical: 8 },
  cover: { width: 56, height: 56, borderRadius: 4 },
  btn: { color: GREEN, fontSize: 26, padding: 6 },
  lyrics: { minHeight: 84, justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: '#000a', justifyContent: 'center', padding: 20 },
  modal: { backgroundColor: '#1E1E1E', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: GREEN },
  warn: { color: '#E0B000', fontSize: 12, marginTop: 4 },
  link: { color: GREEN, textDecorationLine: 'underline', fontSize: 12, marginTop: 4 },
});
