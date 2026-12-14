import { displayDate } from './regulations';

export const datePresets = [
  { key: 'week', label: '近7天' },
  { key: 'last30', label: '近30天' },
  { key: 'month', label: '本月' },
  { key: 'previousMonth', label: '上月' },
  { key: 'year', label: '今年至今' },
] as const;

function formatDay(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export function dateRange(selection: string[]) {
  if (selection.length === 2) return selection;
  const today = new Date();
  const start = new Date(today);
  const label = datePresets.find(({ key }) => key === selection[0]);
  if (!label) return [];
  if (label.key === 'week') start.setDate(today.getDate() - 6);
  if (label.key === 'last30') start.setDate(today.getDate() - 29);
  if (label.key === 'month' || label.key === 'previousMonth') {
    start.setMonth(today.getMonth() - (label.key === 'previousMonth' ? 1 : 0), 1);
    const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0);
    return [formatDay(start), formatDay(lastDay)];
  }
  if (label.key === 'year') start.setMonth(0, 1);
  return [formatDay(start), formatDay(today)];
}

export function inRange(date: string | undefined, range: string[]) {
  if (range.length !== 2) return true;
  if (!date) return false;
  const normalized = displayDate(date);
  return normalized.length === 10
    && normalized.slice(0, range[0].length) >= range[0]
    && normalized.slice(0, range[1].length) <= range[1];
}

