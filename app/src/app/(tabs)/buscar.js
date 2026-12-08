import { useState } from 'react';
import { ActivityIndicator, FlatList, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F, T } from '../../lib/theme';
import { getJson } from '../../lib/api';
import { songsByIds, useLibrary } from '../../lib/library';
import { usePlayer } from '../../lib/player';
import { ChipRow } from '../../components/Chip';
import { SongRow } from '../../components/SongRow';

const FILTERS = ['Canciones', 'Descargadas', 'Me gusta'];

export default function Buscar() {
  const { lib } = useLibrary();
  const { playQueue } = usePlayer();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('Canciones');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const search = async () => {
    if (!query.trim()) return;
    setLoading(true); setError(false);
    const r = await getJson(`/search?q=${encodeURIComponent(query)}`);
    setResults(r || []); setError(!r); setLoading(false);
  };

  const match = s => `${s.title} ${s.artist}`.toLowerCase().includes(query.toLowerCase());
  const list = filter === 'Descargadas' ? Object.values(lib.songs).filter(s => s.audioUri && match(s))
    : filter === 'Me gusta' ? songsByIds(lib, lib.likes).filter(match)
    : results;

  return (
    <View style={{ flex: 1 }}>
      <T w="bold" size={24} style={{ paddingHorizontal: 20, paddingTop: 16, letterSpacing: -0.4 }}>Buscar</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, marginHorizontal: 20, marginTop: 12, paddingHorizontal: 14, borderRadius: 8, backgroundColor: C.chip }}>
        <Ionicons name="search" size={18} color={C.dim} />
        <TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} returnKeyType="search"
          placeholder="Canción o artista" placeholderTextColor={C.faint} accessibilityLabel="Buscar canciones"
          style={{ flex: 1, color: C.text, fontFamily: F.regular, fontSize: 16 }} />
        {loading && <ActivityIndicator color={C.text} />}
      </View>
      <ChipRow items={FILTERS} selected={filter} onSelect={f => setFilter(f || 'Canciones')} />
      {error && <T color={C.warn} style={{ paddingHorizontal: 20 }}>No se pudo conectar con el servidor. Revisa la conexión y vuelve a buscar.</T>}
      <FlatList data={list} keyExtractor={s => s.id}
        renderItem={({ item, index }) => <SongRow song={item} onPress={() => playQueue(list, index)} />}
        ListEmptyComponent={!loading && filter !== 'Canciones' ? <T color={C.dim} style={{ padding: 20 }}>No hay canciones aquí todavía.</T> : null} />
    </View>
  );
}
