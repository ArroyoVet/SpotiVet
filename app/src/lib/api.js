export const API = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';

export const getJson = path => fetch(`${API}${path}`).then(r => (r.ok ? r.json() : null)).catch(() => null);

export const q = (title, artist) => `title=${encodeURIComponent(title || '')}&artist=${encodeURIComponent(artist || '')}`;
