// La canción elegida primero y el resto en orden aleatorio, cada una una sola vez (Fisher-Yates).
export function shuffleAround(songs, start, random = Math.random) {
  const rest = songs.filter((_, i) => i !== start);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return songs[start] ? [songs[start], ...rest] : rest;
}
