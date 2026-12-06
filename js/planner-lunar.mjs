import { LUNAR_YEAR_CODES } from './planner-lunar-data.mjs?v=20261207-lunar';

export const FIRST_LUNAR_YEAR = 1900;
export const LAST_LUNAR_YEAR = 2101;
export const LUNAR_MONTH_NAMES = ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'];
const numbers = '一二三四五六七八九';
export const LUNAR_DAY_NAMES = [
  ...[...numbers].map((n) => '初' + n), '初十', ...[...numbers].map((n) => '十' + n),
  '二十', ...[...numbers].map((n) => '廿' + n), '三十',
];

const dayMs = 86400000;
let start = Date.UTC(1900, 0, 31) / dayMs;
const calendar = LUNAR_YEAR_CODES.map((code) => {
  let month = 0;
  return [...code].map((char) => {
    const leap = char === 'a' || char === 'b';
    if (!leap) month++;
    const days = char === '1' || char === 'b' ? 30 : 29;
    const entry = {month, leap, start, days};
    start += days;
    return entry;
  });
});

export function lunarToSolar(year, month, day, leap = false, recurring = false) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day) || day < 1 || day > 30) return null;
  const months = calendar[year - FIRST_LUNAR_YEAR];
  const exact = months?.find((entry) => entry.month === month && entry.leap === leap);
  const target = exact || (recurring && months?.find((entry) => entry.month === month && !entry.leap));
  if (!target || (!recurring && day > target.days)) return null;
  return new Date((target.start + Math.min(day, target.days) - 1) * dayMs).toISOString().slice(0, 10);
}

export function nextLunarDate(item, today) {
  const firstYear = Math.max(FIRST_LUNAR_YEAR, Number(today.slice(0, 4)) - 1);
  for (let year = firstYear; year <= LAST_LUNAR_YEAR; year++) {
    const date = lunarToSolar(year, item.lunar_month, item.lunar_day, item.lunar_leap, true);
    if (date && date >= today) return date;
  }
  return null;
}

export function lunarDateLabel(item) {
  const year = item.lunar_year ? `${item.lunar_year}年` : '';
  return `农历${year}${item.lunar_leap ? '闰' : ''}${LUNAR_MONTH_NAMES[item.lunar_month - 1]}${LUNAR_DAY_NAMES[item.lunar_day - 1]}`;
}
