import { useState } from 'react';
import { Alert, Image, Modal, Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, F, T } from '../lib/theme';
import { useLibrary } from '../lib/library';

export const art = s => s?.coverUri || s?.cover || s?.thumbnail;

export function Cover({ song, size, radius = 4 }) {
  return <Image source={art(song) ? { uri: art(song) } : undefined} style={{ width: size, height: size, borderRadius: radius, backgroundColor: C.chip }} />;
}

export function IconButton({ name, label, onPress, size = 22, color = C.text }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} accessibilityRole="button" hitSlop={6}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={name} size={size} color={color} />
    </Pressable>
  );
}

// Fila de canción: tocar reproduce; corazón = me gusta; menú = listas, descargar, quitar.
export function SongRow({ song: raw, onPress, onRemove }) {
  const library = useLibrary();
  const song = library.song(raw);
  const liked = library.isLiked(song.id);
  const [menu, setMenu] = useState(false);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 20, paddingRight: 4, paddingVertical: 6 }}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Reproducir ${song.title}`}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Cover song={song} size={52} />
        <View style={{ flex: 1 }}>
          <T w="medium" numberOfLines={1}>{song.title}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {song.audioUri ? <Ionicons name="arrow-down-circle" size={14} color={C.accent} accessibilityLabel="Descargada" /> : null}
            <T size={13} color={C.dim} numberOfLines={1} style={{ flex: 1 }}>{song.artist}</T>
          </View>
          {song.mood ? <T size={12} color={C.faint}>{song.mood}</T> : null}
        </View>
      </Pressable>
      <IconButton name={liked ? 'heart' : 'heart-outline'} label={liked ? 'Quitar de Me gusta' : 'Me gusta'} size={20}
        color={liked ? C.accent : C.dim} onPress={() => library.toggleLike(song)} />
      <IconButton name="ellipsis-vertical" label="Más opciones" size={18} color={C.dim} onPress={() => setMenu(true)} />

      <SongMenu song={song} visible={menu} onClose={() => setMenu(false)} onRemove={onRemove} />
    </View>
  );
}

export function SongMenu({ song, visible, onClose, onRemove }) {
  const library = useLibrary();
  const [newName, setNewName] = useState('');
  const download = async () => {
    onClose();
    try { await library.download(song); } catch (e) { Alert.alert('No se pudo descargar', 'Revisa la conexión con el servidor e inténtalo de nuevo.'); }
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => onClose()}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={() => onClose()} accessibilityLabel="Cerrar menú" />
        <View style={{ backgroundColor: C.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, paddingBottom: 36, gap: 4 }}>
          <T w="bold" size={18} numberOfLines={1}>{song.title}</T>
          {!song.audioUri && <MenuItem icon="arrow-down-circle-outline" label="Descargar" onPress={download} />}
          {onRemove && <MenuItem icon="remove-circle-outline" label="Quitar de esta lista" onPress={() => { onClose(); onRemove(); }} />}
          <T size={13} color={C.dim} style={{ marginTop: 12 }}>Añadir a una lista</T>
          {library.lib.playlists.map(p => (
            <MenuItem key={p.id} icon="list-outline" label={p.name} onPress={() => { library.addToPlaylist(p.id, song); onClose(); }} />
          ))}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <TextInput value={newName} onChangeText={setNewName} placeholder="Nueva lista" placeholderTextColor={C.faint}
              accessibilityLabel="Nombre de la nueva lista"
              style={{ flex: 1, height: 44, borderRadius: 8, backgroundColor: C.chip, color: C.text, paddingHorizontal: 12, fontFamily: F.regular }} />
            <IconButton name="add" label="Crear lista y añadir" onPress={() => {
              if (!newName.trim()) return;
              library.addToPlaylist(library.createPlaylist(newName.trim()), song);
              setNewName(''); onClose();
            }} />
          </View>
        </View>
      </Modal>
  );
}

export function MenuItem({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, height: 48 }}>
      <Ionicons name={icon} size={22} color={C.text} />
      <T>{label}</T>
    </Pressable>
  );
}
