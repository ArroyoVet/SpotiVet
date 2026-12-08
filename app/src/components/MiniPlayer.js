import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { C, T } from '../lib/theme';
import { usePlayer } from '../lib/player';
import { Cover, IconButton } from './SongRow';

export function MiniPlayer() {
  const { current, status, toggle, next } = usePlayer();
  if (!current) return null;
  const progress = status.duration ? status.currentTime / status.duration : 0;
  return (
    <View style={{ backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 12, paddingVertical: 8 }}>
        <Pressable onPress={() => router.push('/player')} accessibilityRole="button" accessibilityLabel="Abrir reproductor"
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Cover song={current} size={44} />
          <View style={{ flex: 1 }}>
            <T w="semibold" size={14} numberOfLines={1}>{current.title}</T>
            <T size={12} color={C.dim} numberOfLines={1}>{current.artist}</T>
          </View>
        </Pressable>
        <IconButton name={status.playing ? 'pause' : 'play'} label={status.playing ? 'Pausar' : 'Reproducir'} onPress={toggle} />
        <IconButton name="play-skip-forward" label="Siguiente" onPress={next} />
      </View>
      <View style={{ height: 2, backgroundColor: C.line }}>
        <View style={{ height: 2, width: `${progress * 100}%`, backgroundColor: C.text }} />
      </View>
    </View>
  );
}
