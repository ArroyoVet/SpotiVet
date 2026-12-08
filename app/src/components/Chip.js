import { Pressable, ScrollView } from 'react-native';
import { C, T } from '../lib/theme';

export function Chip({ label, selected, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected }}
      style={{ height: 36, paddingHorizontal: 14, borderRadius: 8, justifyContent: 'center', backgroundColor: selected ? C.text : C.chip }}>
      <T w="medium" size={14} color={selected ? C.bg : C.text}>{label}</T>
    </Pressable>
  );
}

export function ChipRow({ items, selected, onSelect }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 8 }}>
      {items.map(it => <Chip key={it} label={it} selected={it === selected} onPress={() => onSelect(it === selected ? null : it)} />)}
    </ScrollView>
  );
}
