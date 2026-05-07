/** First day of month as YYYY-MM-DD */
export function monthStart(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function parseMonthParam(month?: string): string {
  if (!month || !/^\d{4}-\d{2}-01$/.test(month)) {
    return monthStart();
  }
  return month;
}
