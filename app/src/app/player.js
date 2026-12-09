import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Modal, Pressable, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C, T } from '../lib/theme';
import { usePlayer } from '../lib/player';
import { useLibrary } from '../lib/library';
import { BlurBackground, SeekBar } from '../components/PlayerChrome';
import { Cover, IconButton, MenuItem, SongMenu, art } from '../components/SongRow';

export default function Player() {
  const { current, queue, status, toggle, next, prev, seekBy, skipTo, shuffle, toggleShuffle, repeat, cycleRepeat, sleep, setSleep } = usePlayer();
  const library = useLibrary();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [downloading, setDownloading] = useState(false);
  const [panel, setPanel] = useState(null); // 'queue' | 'menu' | 'sleep'
  if (!current) return null;
  const size = width - 48;
  const liked = library.isLiked(current.id);
  const blur = library.lib.settings.blurBackground;

  const download = async () => {
    setDownloading(true);
    try { await library.download(current); } catch (e) { Alert.alert('No se pudo descargar', 'Revisa la conexión con el servidor e inténtalo de nuevo.'); }
    setDownloading(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <BlurBackground song={current} />
      <View style={{ flex: 1, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 12, paddingHorizontal: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconButton name="chevron-down" label="Cerrar reproductor" onPress={() => router.back()} />
          <IconButton name={blur ? 'contrast' : 'contrast-outline'} label={blur ? 'Quitar fondo borroso' : 'Usar fondo borroso del cover'}
            onPress={() => library.setSetting('blurBackground', !blur)} />
        </View>

        <Image source={art(current) ? { uri: art(current) } : undefined} accessibilityLabel={`Cover de ${current.title}`}
          style={{ width: size, height: size, borderRadius: 8, marginTop: 16, marginBottom: 24, backgroundColor: C.chip }} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ flex: 1 }}>
            <T w="bold" size={24} numberOfLines={1} style={{ letterSpacing: -0.3 }}>{current.title}</T>
            <T size={16} color="#D0D0D0" numberOfLines={1}>{current.artist}</T>
          </View>
          <IconButton name={liked ? 'heart' : 'heart-outline'} label={liked ? 'Quitar de Me gusta' : 'Me gusta'} size={26}
            color={liked ? C.accent : C.text} onPress={() => library.toggleLike(current)} />
          {current.audioUri ? <IconButton name="checkmark-circle" label="Descargada" color={C.accent} />
            : downloading ? <ActivityIndicator color={C.text} style={{ width: 44 }} />
            : <IconButton name="arrow-down-circle-outline" label="Descargar" size={26} onPress={download} />}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 10, minHeight: 24 }}>
          {current.mood ? <Tag>{current.mood}</Tag> : null}
          {current.tuning && current.tuning !== 'desconocida' ? <Tag>Afinada en {current.tuning === 'otra' ? current.referenceHz : current.tuning} Hz</Tag> : null}
        </View>

        <View style={{ marginTop: 18 }}><SeekBar /></View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <IconButton name="play-back" label="Retroceder 10 segundos" size={26} onPress={() => seekBy(-10)} />
          <IconButton name="play-skip-back" label="Anterior" size={28} onPress={prev} />
          <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={status.playing ? 'Pausar' : 'Reproducir'}
            style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' }}>
            {status.isBuffering && !status.playing ? <ActivityIndicator color={C.bg} />
              : <Ionicons name={status.playing ? 'pause' : 'play'} size={32} color={C.bg} />}
          </Pressable>
          <IconButton name="play-skip-forward" label="Siguiente" size={28} onPress={next} />
          <IconButton name="play-forward" label="Adelantar 10 segundos" size={26} onPress={() => seekBy(10)} />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <IconButton name="shuffle" label={shuffle ? 'Desactivar aleatorio' : 'Activar aleatorio'} size={24}
            color={shuffle ? C.accent : C.dim} onPress={toggleShuffle} />
          <Pressable onPress={() => setPanel('sleep')} accessibilityRole="button" accessibilityLabel="Temporizador de apagado"
            style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 }}>
            <Ionicons name="moon-outline" size={20} color={sleep ? C.accent : C.dim} />
            {sleep ? <T size={13} color={C.accent}>{sleep === 'end' ? 'Al terminar' : `${Math.max(1, Math.ceil((sleep - Date.now()) / 60000))} min`}</T> : null}
          </Pressable>
          <Pressable onPress={cycleRepeat} accessibilityRole="button" hitSlop={6}
            accessibilityLabel={{ none: 'Repetir: desactivado', all: 'Repetir: toda la lista', single: 'Repetir: esta canción' }[repeat]}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="repeat" size={24} color={repeat === 'none' ? C.dim : C.accent} />
            {repeat === 'single' && <T w="bold" size={10} color={C.accent} style={{ position: 'absolute', top: 6, right: 6 }}>1</T>}
          </Pressable>
        </View>

        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: 'row' }}>
          <BottomTab label="A continuación" onPress={() => setPanel('queue')} />
          <BottomTab label="Letra" onPress={() => router.push('/letra')} />
          <BottomTab label="Añadir a lista" onPress={() => setPanel('menu')} />
        </View>
        <SongMenu song={current} visible={panel === 'menu'} onClose={() => setPanel(null)} />
        <Modal visible={panel === 'sleep'} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={() => setPanel(null)} accessibilityLabel="Cerrar" />
          <View style={{ backgroundColor: C.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 20, paddingBottom: 36, gap: 4 }}>
            <T w="bold" size={18}>Pausar la música</T>
            {[15, 30, 45, 60].map(m => (
              <MenuItem key={m} icon="time-outline" label={`En ${m} minutos`} onPress={() => { setSleep(Date.now() + m * 60000); setPanel(null); }} />
            ))}
            <MenuItem icon="musical-note-outline" label="Al terminar esta canción" onPress={() => { setSleep('end'); setPanel(null); }} />
            {sleep ? <MenuItem icon="close-circle-outline" label="Desactivar temporizador" onPress={() => { setSleep(null); setPanel(null); }} /> : null}
          </View>
        </Modal>
        <Modal visible={panel === 'queue'} transparent animationType="slide" onRequestClose={() => setPanel(null)}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={() => setPanel(null)} accessibilityLabel="Cerrar" />
          <View style={{ maxHeight: '60%', backgroundColor: C.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingTop: 16, paddingBottom: 32 }}>
            <T w="bold" size={18} style={{ paddingHorizontal: 20, marginBottom: 8 }}>A continuación</T>
            <FlatList data={queue} keyExtractor={(s, i) => `${s.id}-${i}`} initialScrollIndex={Math.max(0, status.currentIndex)}
              getItemLayout={(_, i) => ({ length: 64, offset: 64 * i, index: i })}
              renderItem={({ item, index }) => (
                <Pressable onPress={() => { skipTo(index); setPanel(null); }} accessibilityRole="button"
                  style={{ height: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20 }}>
                  <Cover song={library.song(item)} size={44} />
                  <View style={{ flex: 1 }}>
                    <T w={index === status.currentIndex ? 'bold' : 'medium'} color={index === status.currentIndex ? C.accent : C.text} numberOfLines={1}>{item.title}</T>
                    <T size={13} color={C.dim} numberOfLines={1}>{item.artist}</T>
                  </View>
                </Pressable>
              )} />
          </View>
        </Modal>
      </View>
    </View>
  );
}

function BottomTab({ label, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <T w="semibold" size={14} color="#D0D0D0">{label}</T>
    </Pressable>
  );
}

function Tag({ children }) {
  return (
    <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.12)' }}>
      <T size={12}>{children}</T>
    </View>
  );
}
