import { FlatList, Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C, T } from '../../lib/theme';
import { songsByIds, useLibrary } from '../../lib/library';
import { usePlayer } from '../../lib/player';
import { IconButton, SongRow } from '../../components/SongRow';
import { MiniPlayer } from '../../components/MiniPlayer';

export default function Lista() {
  const { id } = useLocalSearchParams();
  const library = useLibrary();
  const { lib } = library;
  const { playQueue } = usePlayer();
  const insets = useSafeAreaInsets();
  const playlist = lib.playlists.find(p => p.id === id);
  const name = id === 'likes' ? 'Me gusta' : id === 'downloads' ? 'Descargadas' : playlist?.name ?? 'Lista';
  const songs = id === 'likes' ? songsByIds(lib, lib.likes)
    : id === 'downloads' ? Object.values(lib.songs).filter(s => s.audioUri)
    : songsByIds(lib, playlist?.songIds ?? []);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <IconButton name="chevron-back" label="Volver" onPress={() => router.back()} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12 }}>
        <View style={{ flex: 1 }}>
          <T w="bold" size={26} style={{ letterSpacing: -0.4 }}>{name}</T>
          <T color={C.dim}>{songs.length} canciones</T>
        </View>
        {songs.length > 0 && (
          <Pressable onPress={() => playQueue(songs, 0)} accessibilityRole="button" accessibilityLabel="Reproducir todo"
            style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="play" size={26} color={C.bg} />
          </Pressable>
        )}
      </View>
      <FlatList data={songs} keyExtractor={s => s.id} style={{ flex: 1 }}
        ListEmptyComponent={<T color={C.dim} style={{ padding: 20 }}>Añade canciones desde el menú de cualquier canción.</T>}
        renderItem={({ item, index }) => (
          <SongRow song={item} onPress={() => playQueue(songs, index)}
            onRemove={playlist ? () => library.removeFromPlaylist(playlist.id, item.id) : undefined} />
        )} />
      <MiniPlayer />
    </View>
  );
}
