export const FEELING_LABELS = { clear: 'Steady', unsettled: 'Unsettled', foggy: 'Foggy', stormy: 'Rough' };

const twoDigits = value => String(value).padStart(2, '0');

export function localClockTime(date = new Date()) {
  return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

export function formatClockTime(time, format = '12h') {
  if (!time) return '';
  const match = /^(\d{2}):(\d{2})(:\d{2})?$/.exec(time);
  if (!match) return time;
  const [, hour, minute, seconds = ''] = match;
  const hours = Number(hour);
  if (hours > 23 || Number(minute) > 59 || (seconds && Number(seconds.slice(1)) > 59)) return time;
  if (format === '24h') return time;
  return `${hours % 12 || 12}:${minute}${seconds} ${hours < 12 ? 'AM' : 'PM'}`;
}
