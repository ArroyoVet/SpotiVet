import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { C, MOODS, T } from '../../lib/theme';
import { songsByIds, useLibrary } from '../../lib/library';
import { usePlayer } from '../../lib/player';
import { ChipRow } from '../../components/Chip';
import { Cover, SongRow } from '../../components/SongRow';

export default function Inicio() {
  const { lib } = useLibrary();
  const { playQueue } = usePlayer();
  const [mood, setMood] = useState(null);
  const all = Object.values(lib.songs);
  // Una entrada por canción aunque se haya escuchado desde videos distintos.
  const seen = new Set();
  const recent = songsByIds(lib, lib.recent).filter(s => {
    const key = `${s.officialTitle || s.title}|${s.officialArtist || s.artist}`.toLowerCase();
    return !seen.has(key) && seen.add(key);
  }).slice(0, 6);
  // Sin mood elegido, se muestra el primero que tenga canciones.
  const shown = mood || MOODS.find(m => all.some(s => s.mood === m));
  const moodSongs = all.filter(s => s.mood === shown);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
      <T w="bold" size={24} style={{ paddingHorizontal: 20, paddingTop: 16, letterSpacing: -0.4 }}>SpotiVet</T>
      <ChipRow items={MOODS} selected={mood} onSelect={setMood} />

      {!all.length && (
        <Pressable onPress={() => router.push('/buscar')} accessibilityRole="button" style={{ margin: 20, padding: 20, borderRadius: 12, backgroundColor: C.surface }}>
          <T w="semibold" size={17}>Busca tu primera canción</T>
          <T color={C.dim} style={{ marginTop: 4 }}>Cada canción que escuches se clasifica sola por mood.</T>
        </Pressable>
      )}

      {mood && !moodSongs.length && (
        <T color={C.dim} style={{ paddingHorizontal: 20, paddingVertical: 12 }}>Todavía no hay canciones con el mood {mood}. Aparecen aquí al escucharlas.</T>
      )}

      {shown && moodSongs.length > 0 && (
        <View style={{ marginTop: 12 }}>
          <T w="bold" size={20} style={{ paddingHorizontal: 20 }}>{shown}</T>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, padding: 20, paddingTop: 12 }}>
            {moodSongs.map((s, i) => (
              <Pressable key={s.id} onPress={() => playQueue(moodSongs, i)} accessibilityRole="button" accessibilityLabel={`Reproducir ${s.title}`} style={{ width: 140 }}>
                <Cover song={s} size={140} radius={6} />
                <T w="medium" size={14} numberOfLines={1} style={{ marginTop: 8 }}>{s.title}</T>
                <T size={12} color={C.dim} numberOfLines={1}>{s.artist}</T>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {recent.length > 0 && (
        <View>
          <T w="bold" size={20} style={{ paddingHorizontal: 20, marginBottom: 8 }}>Escuchado hace poco</T>
          {recent.map((s, i) => <SongRow key={s.id} song={s} onPress={() => playQueue(recent, i)} />)}
        </View>
      )}
    </ScrollView>
  );
}
