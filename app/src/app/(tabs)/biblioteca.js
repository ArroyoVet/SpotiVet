import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { C, F, T } from '../../lib/theme';
import { songsByIds, useLibrary } from '../../lib/library';
import { Cover, IconButton } from '../../components/SongRow';

function Row({ thumb, title, subtitle, onPress, onLongPress }) {
  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} accessibilityRole="button" accessibilityHint={onLongPress ? 'Mantén presionado para renombrar o borrar' : undefined}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 8 }}>
      {thumb}
      <View><T w="semibold" size={16}>{title}</T><T size={13} color={C.dim}>{subtitle}</T></View>
    </Pressable>
  );
}

const Tile = ({ icon, color, bg }) => (
  <View style={{ width: 64, height: 64, borderRadius: 6, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
    <Ionicons name={icon} size={28} color={color} />
  </View>
);

// Portada de lista: las 4 primeras canciones en cuadrícula.
function Mosaic({ songs }) {
  return (
    <View style={{ width: 64, height: 64, borderRadius: 6, overflow: 'hidden', flexDirection: 'row', flexWrap: 'wrap', backgroundColor: C.chip }}>
      {songs.slice(0, 4).map(s => <Cover key={s.id} song={s} size={32} radius={0} />)}
    </View>
  );
}

export default function Biblioteca() {
  const library = useLibrary();
  const { lib } = library;
  const [editing, setEditing] = useState(null); // { id?, name }
  const downloads = Object.values(lib.songs).filter(s => s.audioUri);

  const save = () => {
    const name = editing.name.trim();
    if (name) editing.id ? library.renamePlaylist(editing.id, name) : library.createPlaylist(name);
    setEditing(null);
  };
  const options = p => Alert.alert(p.name, undefined, [
    { text: 'Renombrar', onPress: () => setEditing({ id: p.id, name: p.name }) },
    { text: 'Borrar lista', style: 'destructive', onPress: () => library.deletePlaylist(p.id) },
    { text: 'Cancelar', style: 'cancel' },
  ]);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 8, paddingTop: 10 }}>
        <T w="bold" size={24} style={{ letterSpacing: -0.4 }}>Biblioteca</T>
        <IconButton name="add" label="Nueva lista de reproducción" onPress={() => setEditing({ name: '' })} />
      </View>
      <Row thumb={<Tile icon="heart" color={C.accent} bg="#1F2B27" />} title="Me gusta" subtitle={`${lib.likes.length} canciones`} onPress={() => router.push('/lista/likes')} />
      <Row thumb={<Tile icon="arrow-down" color={C.text} bg={C.chip} />} title="Descargadas" subtitle={`${downloads.length} canciones sin internet`} onPress={() => router.push('/lista/downloads')} />
      <T w="semibold" color={C.dim} style={{ paddingHorizontal: 20, marginTop: 16, marginBottom: 4 }}>Tus listas</T>
      {!lib.playlists.length && <T color={C.dim} style={{ paddingHorizontal: 20 }}>Crea una lista con el botón + o desde el menú de cualquier canción.</T>}
      {lib.playlists.map(p => (
        <Row key={p.id} thumb={<Mosaic songs={songsByIds(lib, p.songIds)} />} title={p.name} subtitle={`${p.songIds.length} canciones`}
          onPress={() => router.push(`/lista/${p.id}`)} onLongPress={() => options(p)} />
      ))}

      <Modal visible={!!editing} transparent animationType="fade" onRequestClose={() => setEditing(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 20, gap: 16 }}>
            <T w="bold" size={18}>{editing?.id ? 'Renombrar lista' : 'Nueva lista'}</T>
            <TextInput autoFocus value={editing?.name} onChangeText={name => setEditing(e => ({ ...e, name }))} onSubmitEditing={save}
              placeholder="Nombre de la lista" placeholderTextColor={C.faint} accessibilityLabel="Nombre de la lista"
              style={{ height: 44, borderRadius: 8, backgroundColor: C.chip, color: C.text, paddingHorizontal: 12, fontFamily: F.regular, fontSize: 16 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
              <Pressable onPress={() => setEditing(null)} accessibilityRole="button" style={{ height: 44, paddingHorizontal: 16, justifyContent: 'center' }}><T>Cancelar</T></Pressable>
              <Pressable onPress={save} accessibilityRole="button" style={{ height: 44, paddingHorizontal: 20, justifyContent: 'center', borderRadius: 22, backgroundColor: C.text }}>
                <T w="semibold" color={C.bg}>{editing?.id ? 'Guardar' : 'Crear'}</T>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
