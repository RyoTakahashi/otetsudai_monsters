/** ローカル時刻での YYYY-MM-DD */
export function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** 2つの日付キーの差（日数）。b - a */
export function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  const ta = Date.UTC(ay, am - 1, ad);
  const tb = Date.UTC(by, bm - 1, bd);
  return Math.round((tb - ta) / 86_400_000);
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

/** その週の月曜日（YYYY-MM-DD） */
export function weekStart(key: string): string {
  const dow = (parseDateKey(key).getDay() + 6) % 7; // 月=0 … 日=6
  return addDays(key, -dow);
}

/** 日付から季節（3〜5月春、6〜8月夏、9〜11月秋、12〜2月冬） */
export function seasonOf(key: string): 'spring' | 'summer' | 'autumn' | 'winter' {
  const m = Number(key.slice(5, 7));
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}
