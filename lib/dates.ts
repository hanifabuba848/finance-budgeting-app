/** First day of month as YYYY-MM-01 */
export function monthStartFromDate(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function addMonths(ymd: string, delta: number): string {
  const [y, mo] = ymd.split('-').map(Number);
  const d = new Date(y, (mo ?? 1) - 1 + delta, 1);
  return monthStartFromDate(d);
}

export function monthLabel(ymd: string): string {
  const [y, mo] = ymd.split('-').map(Number);
  const d = new Date(y, (mo ?? 1) - 1, 1);
  return d.toLocaleString(undefined, { month: 'long', year: 'numeric' });
}
