// Keep only tool IDs for this tab, never document names or contents.
export function recentTools(opened?: string): string[] {
  const key = 'mindholt.pdf.recentTools';
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || '[]');
    const ids: string[] = Array.isArray(saved) ? saved.filter(id => typeof id === 'string') : [];
    if (!opened) return ids;
    const next = [opened, ...ids.filter(id => id !== opened)].slice(0, 12);
    sessionStorage.setItem(key, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}
