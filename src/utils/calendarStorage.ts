import { CALENDAR_STORAGE_KEY } from '../constants/listingRules';

export type DayStatus = 'available' | 'booked' | 'blocked';

export function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCalendarData(): Record<string, Record<string, DayStatus>> {
  try {
    const raw = localStorage.getItem(CALENDAR_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Record<string, DayStatus>>) : {};
  } catch {
    return {};
  }
}

export function setCalendarData(data: Record<string, Record<string, DayStatus>>): void {
  localStorage.setItem(CALENDAR_STORAGE_KEY, JSON.stringify(data));
}

/** Returns day status; new listings and unspecified days default to available. */
export function getDayStatus(listingKey: string, dateKey: string): DayStatus {
  const data = getCalendarData();
  const listing = data[listingKey];
  const raw = listing?.[dateKey];
  if (raw === 'available' || raw === 'booked' || raw === 'blocked') return raw;
  return 'available';
}

export function setDayStatus(listingKey: string, dateKey: string, status: DayStatus): void {
  const data = getCalendarData();
  if (!data[listingKey]) data[listingKey] = {};
  data[listingKey][dateKey] = status;
  setCalendarData(data);
}

export function getDaysInMonth(year: number, month: number): Date[] {
  const last = new Date(year, month + 1, 0);
  const count = last.getDate();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(year, month, i + 1);
    d.setHours(0, 0, 0, 0);
    return d;
  });
}
