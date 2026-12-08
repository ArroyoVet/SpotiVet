import { Text } from 'react-native';

export const C = {
  bg: '#000000',
  text: '#F2F2F2',
  dim: '#A3A3A3',
  faint: '#8C8C8C',
  surface: '#1F1F1F',
  chip: '#262626',
  line: '#2E2E2E',
  accent: '#9BD5C0',
  warn: '#E0C27A',
};

export const F = {
  regular: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
};

// Los que el servidor puede deducir del audio (ritmo, energía, mayor/menor).
export const MOODS = ['Relajada', 'Feliz', 'Triste', 'Energética'];

// Texto con la fuente y el color de la app.
export function T({ w = 'regular', size = 15, color = C.text, style, ...props }) {
  return <Text style={[{ fontFamily: F[w], fontSize: size, color }, style]} {...props} />;
}
