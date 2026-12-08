import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold } from '@expo-google-fonts/figtree';
import { LibraryProvider } from '../lib/library';
import { PlayerProvider } from '../lib/player';
import { C } from '../lib/theme';

export default function RootLayout() {
  const [loaded] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold });
  if (!loaded) return null;
  return (
    <LibraryProvider>
      <PlayerProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="player" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="letra" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
          <Stack.Screen name="lista/[id]" />
        </Stack>
      </PlayerProvider>
    </LibraryProvider>
  );
}
