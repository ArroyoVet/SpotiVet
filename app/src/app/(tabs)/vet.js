import { useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import { C, T } from '../../lib/theme';
import { SPECIES } from '../../lib/species';
import { getJson, q } from '../../lib/api';
import { useLibrary } from '../../lib/library';
import { usePlayer } from '../../lib/player';
import { ChipRow } from '../../components/Chip';
import { Cover } from '../../components/SongRow';

const GROUPS = [['432', '432 Hz'], ['440', '440 Hz'], ['otra', 'Otra afinación'], [undefined, 'Sin analizar']];

export default function Vet() {
  const library = useLibrary();
  const { playQueue } = usePlayer();
  const [species, setSpecies] = useState(null);
  const [sheet, setSheet] = useState(false);
  const [busy, setBusy] = useState({});
  const songs = Object.values(library.lib.songs);
  const rec = species?.hz.replace(' Hz', '');
  const groups = GROUPS.map(([tuning, title]) => ({ tuning, title, songs: songs.filter(s => (s.tuning ?? undefined) === tuning || (tuning === 'otra' && s.tuning === 'desconocida')) }))
    .filter(g => g.songs.length)
    .sort((a, b) => (b.tuning === rec) - (a.tuning === rec));

  const analyze = async s => {
    setBusy(b => ({ ...b, [s.id]: true }));
    const a = await getJson(`/analysis/${s.id}?${q(s.officialTitle || s.title, s.officialArtist || s.artist)}`);
    if (a) library.saveSong(s.id, a);
    setBusy(b => ({ ...b, [s.id]: false }));
  };
  const select = name => { const sp = SPECIES.find(x => x.name === name) || null; setSpecies(sp); setSheet(!!sp); };
  const recommended = groups.find(g => g.tuning === rec)?.songs ?? [];

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
      <T w="bold" size={24} style={{ paddingHorizontal: 20, paddingTop: 16, letterSpacing: -0.4 }}>Modo veterinario</T>
      <T color={C.dim} size={14} style={{ paddingHorizontal: 20, marginTop: 4 }}>Elige la especie para ver la afinación recomendada</T>
      <ChipRow items={SPECIES.map(s => s.name)} selected={species?.name} onSelect={select} />

      {!songs.length && <T color={C.dim} style={{ padding: 20 }}>Las canciones que escuches aparecen aquí agrupadas por afinación.</T>}
      {groups.map(g => (
        <View key={g.title} style={{ marginTop: 8 }}>
          <T w="semibold" size={16} color={g.tuning === rec ? C.accent : C.dim} style={{ paddingHorizontal: 20, marginBottom: 4 }}>
            {g.tuning === rec ? `Recomendadas: ${g.title}` : g.title}
          </T>
          {g.songs.map((s, i) => (
            <Pressable key={s.id} onPress={() => playQueue(g.songs, i)} accessibilityRole="button" accessibilityLabel={`Reproducir ${s.title}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 6 }}>
              <Cover song={s} size={48} />
              <View style={{ flex: 1 }}>
                <T w="medium" numberOfLines={1}>{s.title}</T>
                <T size={13} color={C.dim} numberOfLines={1}>{s.artist}</T>
              </View>
              {s.tuning ? <T size={12} color={C.dim}>{s.referenceHz ? `${s.referenceHz} Hz` : ''}</T>
                : busy[s.id] ? <ActivityIndicator color={C.text} />
                : <Pressable onPress={() => analyze(s)} accessibilityRole="button" style={{ height: 44, justifyContent: 'center' }}>
                    <T size={13} w="medium" color={C.accent}>Analizar</T>
                  </Pressable>}
            </Pressable>
          ))}
        </View>
      ))}

      <Modal visible={sheet} transparent animationType="slide" onRequestClose={() => setSheet(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={() => setSheet(false)} accessibilityLabel="Cerrar" />
        <ScrollView style={{ maxHeight: '75%', backgroundColor: C.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
          contentContainerStyle={{ padding: 24, paddingBottom: 36 }}>
          <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: '#4A4A4A', alignSelf: 'center', marginBottom: 16 }} />
          <T w="bold" size={22}>{species?.name}</T>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 12 }}>
            <T w="bold" size={40} style={{ letterSpacing: -1 }}>{species?.hz}</T>
            <T size={14} color={C.dim}>afinación recomendada</T>
          </View>
          {species?.note && <T size={14} color={C.dim} style={{ marginTop: 8 }}>{species.note}</T>}
          {species?.studies.map(st => (
            <View key={st.doi} style={{ marginTop: 14, padding: 14, borderRadius: 10, backgroundColor: '#2A2A2A' }}>
              <T size={14} style={{ lineHeight: 20 }}>{st.finding}</T>
              <T size={13} color={C.warn} style={{ marginTop: 8 }}>Evidencia indirecta: {st.closeness}</T>
              <Pressable onPress={() => Linking.openURL(`https://doi.org/${st.doi}`)} accessibilityRole="link" style={{ marginTop: 8, minHeight: 32, justifyContent: 'center' }}>
                <T size={13} color={C.accent}>{st.cite}</T>
              </Pressable>
            </View>
          ))}
          {recommended.length > 0 && (
            <Pressable onPress={() => { playQueue(recommended, 0); setSheet(false); }} accessibilityRole="button"
              style={{ height: 48, marginTop: 18, borderRadius: 24, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' }}>
              <T w="semibold" color={C.bg}>Reproducir canciones en {species?.hz}</T>
            </Pressable>
          )}
        </ScrollView>
      </Modal>
    </ScrollView>
  );
}
