/** Text in „alles bis zum letzten Wort“ und das letzte Wort teilen (für „?“-Knöpfe, die am letzten Wort hängen sollen). */
export function splitLast(text: string): [string, string] {
  const s = text.trimEnd();
  const i = s.lastIndexOf(' ');
  return i < 0 ? ['', s] : [s.slice(0, i + 1), s.slice(i + 1)];
}
