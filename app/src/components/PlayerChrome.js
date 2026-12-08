import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { C, T } from '../lib/theme';
import { fmt, usePlayer } from '../lib/player';
import { useLibrary } from '../lib/library';
import { art } from './SongRow';

// Fondo con el cover borroso (si está activado en ajustes) y una capa oscura para leer el texto.
export function BlurBackground({ song }) {
  const { lib } = useLibrary();
  if (!lib.settings.blurBackground || !art(song)) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Image source={{ uri: art(song) }} blurRadius={60} style={[StyleSheet.absoluteFill, { transform: [{ scale: 1.3 }] }]} />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.45)' }]} />
    </View>
  );
}

// Barra de progreso: tocar o arrastrar salta a ese momento.
export function SeekBar() {
  const { status, seekTo } = usePlayer();
  const [width, setWidth] = useState(1);
  const [drag, setDrag] = useState(null);
  const duration = status.duration || 0;
  const pos = drag ?? status.currentTime;
  const ratio = duration ? Math.min(1, pos / duration) : 0;
  const at = e => Math.max(0, Math.min(1, e.nativeEvent.locationX / width)) * duration;
  return (
    <View>
      <View onLayout={e => setWidth(e.nativeEvent.layout.width)} hitSlop={{ top: 16, bottom: 16 }}
        accessible accessibilityRole="adjustable" accessibilityLabel="Posición de la canción" accessibilityValue={{ text: `${fmt(pos)} de ${fmt(duration)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e => seekTo(status.currentTime + (e.nativeEvent.actionName === 'increment' ? 10 : -10))}
        onStartShouldSetResponder={() => !!duration} onMoveShouldSetResponder={() => !!duration}
        onResponderGrant={e => setDrag(at(e))} onResponderMove={e => setDrag(at(e))}
        onResponderRelease={e => { seekTo(at(e)); setDrag(null); }} onResponderTerminate={() => setDrag(null)}
        style={{ height: 24, justifyContent: 'center' }}>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.25)' }}>
          <View style={{ height: 4, borderRadius: 2, width: `${ratio * 100}%`, backgroundColor: C.text }} />
        </View>
        <View style={{ position: 'absolute', left: `${ratio * 100}%`, width: 14, height: 14, marginLeft: -7, borderRadius: 7, backgroundColor: C.text }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T size={12} color="#D0D0D0">{fmt(pos)}</T>
        <T size={12} color="#D0D0D0">{fmt(duration)}</T>
      </View>
    </View>
  );
}
