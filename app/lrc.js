// "[01:02.34] texto" -> [{ time: 62.34, text: 'texto' }]. Sin marcas de tiempo devuelve [] (letra plana).
export function parseLrc(lrc = '') {
  const lines = [];
  for (const raw of lrc.split('\n')) {
    const tags = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    const text = raw.replace(/\[[^\]]*\]/g, '').trim();
    for (const t of tags) lines.push({ time: +t[1] * 60 + +t[2], text });
  }
  return lines.sort((a, b) => a.time - b.time);
}

export function currentLine(lines, seconds) {
  let i = -1;
  while (i + 1 < lines.length && lines[i + 1].time <= seconds) i++;
  return i;
}
