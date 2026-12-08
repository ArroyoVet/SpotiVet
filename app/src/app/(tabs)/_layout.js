import { forwardRef } from 'react';
import { Pressable, View } from 'react-native';
import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, T } from '../../lib/theme';
import { MiniPlayer } from '../../components/MiniPlayer';

const TABS = [
  { name: 'index', href: '/', label: 'Inicio', icon: 'home' },
  { name: 'buscar', href: '/buscar', label: 'Buscar', icon: 'search' },
  { name: 'biblioteca', href: '/biblioteca', label: 'Biblioteca', icon: 'library' },
  { name: 'vet', href: '/vet', label: 'Vet', icon: 'paw' },
];

const TabButton = forwardRef(({ isFocused, label, icon, ...props }, ref) => (
  <Pressable ref={ref} {...props} accessibilityRole="tab" accessibilityState={{ selected: isFocused }}
    style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 8 }}>
    <Ionicons name={isFocused ? icon : `${icon}-outline`} size={24} color={isFocused ? C.text : C.faint} />
    <T size={11} w={isFocused ? 'semibold' : 'medium'} color={isFocused ? C.text : C.faint}>{label}</T>
  </Pressable>
));

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs>
      <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: insets.top }}>
        <TabSlot />
      </View>
      <MiniPlayer />
      <TabList style={{ flexDirection: 'row', backgroundColor: C.bg, paddingBottom: insets.bottom }}>
        {TABS.map(t => (
          <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
            <TabButton label={t.label} icon={t.icon} />
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}
