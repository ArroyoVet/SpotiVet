import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C, T } from '../lib/theme';
import { usePlayer } from '../lib/player';
import { currentLine, parseLrc } from '../lib/lrc';
import { BlurBackground, SeekBar } from '../components/PlayerChrome';
import { Cover, IconButton } from '../components/SongRow';

export default function Letra() {
  const { current, status, toggle, seekBy, seekTo } = usePlayer();
  const insets = useSafeAreaInsets();
  const list = useRef(null);
  const lines = parseLrc(current?.lyrics);
  const offset = current?.lyricsOffset || 0; // segundos que el video va retrasado respecto a la letra
  const idx = currentLine(lines, status.currentTime - offset);
  // Si el usuario desplaza la letra, se deja de seguir y vuelve sola 3 s después de soltar.
  const [following, setFollowing] = useState(true);
  const resume = useRef(null);
  const pause = () => { clearTimeout(resume.current); setFollowing(false); };
  const resumeSoon = () => { clearTimeout(resume.current); resume.current = setTimeout(() => setFollowing(true), 3000); };
  useEffect(() => () => clearTimeout(resume.current), []);

  // La línea que suena queda centrada.
  useEffect(() => {
    if (following && idx >= 0) list.current?.scrollToIndex({ index: idx, viewPosition: 0.5, animated: true });
  }, [idx, following]);

  if (!current) return null;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <BlurBackground song={current} />
      <View style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12, paddingHorizontal: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconButton name="chevron-down" label="Volver al reproductor" onPress={() => router.back()} />
          <Cover song={current} size={40} />
          <View style={{ flex: 1 }}>
            <T w="semibold" numberOfLines={1}>{current.title}</T>
            <T size={13} color="#D0D0D0" numberOfLines={1}>{current.artist}</T>
          </View>
        </View>

        {current.lyrics === undefined ? <ActivityIndicator color={C.text} style={{ flex: 1 }} />
          : lines.length ? (
            <FlatList ref={list} data={lines} keyExtractor={(_, i) => String(i)} style={{ flex: 1 }}
              contentContainerStyle={{ paddingVertical: 200 }} showsVerticalScrollIndicator={false}
              onScrollBeginDrag={pause} onScrollEndDrag={resumeSoon} onMomentumScrollEnd={resumeSoon}
              onScrollToIndexFailed={({ index }) => setTimeout(() => list.current?.scrollToIndex({ index, viewPosition: 0.5 }), 100)}
              renderItem={({ item, index }) => (
                <Pressable onPress={() => { setFollowing(true); seekTo(item.time + offset); }} accessibilityRole="button" accessibilityHint="Salta a esta parte de la canción" style={{ paddingVertical: 9 }}>
                  <T w="bold" size={index === idx ? 30 : 24}
                    color={index === idx ? '#FFFFFF' : index < idx ? 'rgba(242,242,242,0.45)' : 'rgba(242,242,242,0.7)'}
                    style={{ lineHeight: index === idx ? 36 : 30, letterSpacing: -0.3 }}>
                    {item.text || '…'}
                  </T>
                </Pressable>
              )} />
          ) : current.lyrics ? (
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingVertical: 24 }}>
              <T size={13} color={C.dim} style={{ marginBottom: 12 }}>Esta letra no está sincronizada</T>
              <T w="semibold" size={20} style={{ lineHeight: 30 }}>{current.lyrics}</T>
            </ScrollView>
          ) : <T color={C.dim} style={{ flex: 1, paddingTop: 40 }}>No se encontró la letra de esta canción.</T>}

        <SeekBar />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 24, marginTop: 4 }}>
          <IconButton name="play-back" label="Retroceder 10 segundos" onPress={() => seekBy(-10)} />
          <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={status.playing ? 'Pausar' : 'Reproducir'}
            style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name={status.playing ? 'pause' : 'play'} size={26} color={C.bg} />
          </Pressable>
          <IconButton name="play-forward" label="Adelantar 10 segundos" onPress={() => seekBy(10)} />
        </View>
      </View>
    </View>
  );
}
