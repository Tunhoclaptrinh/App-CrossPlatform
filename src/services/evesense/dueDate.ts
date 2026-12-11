/**
 * Finds a date or time written in a note ("mai 7h tối", "ngày 5/12") so a
 * reminder can preselect it. Returns undefined unless it lies in the future.
 */
const WEEKDAYS: Record<string, number> = {
  hai: 1, '2': 1, ba: 2, '3': 2, tư: 3, '4': 3, năm: 4, '5': 4, sáu: 5, '6': 5, bảy: 6, '7': 6,
};

const PERIOD_HOURS: Record<string, number> = { sáng: 8, trưa: 12, chiều: 15, tối: 20 };

function dayAt(now: Date, offset: number) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
}

function calendarDay(year: number, month: number, day: number) {
  const date = new Date(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : undefined;
}

function findDay(text: string, now: Date): Date | undefined {
  const numeric =
    / (\d{1,2})\/(\d{1,2})(?:\/(\d{4}))? /.exec(text) ??
    / ngày (\d{1,2}) tháng (\d{1,2})(?: năm (\d{4}))? /.exec(text);
  if (numeric)
    return calendarDay(Number(numeric[3] ?? now.getFullYear()), Number(numeric[2]), Number(numeric[1]));
  if (/ (ngày kia|ngày mốt) /.test(text)) return dayAt(now, 2);
  // A bare "mai" only counts at the start or before a time: it is also a name.
  if (
    / (ngày mai|ngay mai|sáng mai|trưa mai|chiều mai|tối mai|tomorrow) /.test(text) ||
    /^ mai | mai (?=lúc |\d)/.test(text)
  )
    return dayAt(now, 1);
  if (/ (hôm nay|hom nay|sáng nay|trưa nay|chiều nay|tối nay|toi nay|today|tonight) /.test(text))
    return dayAt(now, 0);
  const weekday = / (?:thứ (hai|ba|tư|năm|sáu|bảy|[2-7])|(chủ nhật)) /.exec(text);
  if (weekday) {
    const target = weekday[2] ? 0 : WEEKDAYS[weekday[1]];
    return dayAt(now, (target - now.getDay() + 7) % 7 || 7);
  }
  return undefined;
}

function findTime(text: string): { hour: number; minute: number } | undefined {
  const match =
    / (\d{1,2}) ?(?:h|giờ) ?(\d{2}|rưỡi)? /.exec(text) ??
    / (\d{1,2}):(\d{2}) /.exec(text) ??
    / (\d{1,2})() ?(?:am|pm) /.exec(text);
  if (!match) return undefined;
  let hour = Number(match[1]);
  const minute = match[2] === 'rưỡi' ? 30 : Number(match[2] || 0);
  if (hour < 12 && / (chiều|tối|tonight)\b| ?pm /.test(text)) hour += 12;
  return hour < 24 && minute < 60 ? { hour, minute } : undefined;
}

export function parseDueDate(input: string, now = new Date()): Date | undefined {
  const text = ` ${input.normalize('NFC').toLowerCase().replace(/[,.;!?()"\n]/g, ' ').replace(/ +/g, ' ')} `;
  const day = findDay(text, now);
  const time = findTime(text);
  if (!day && !time) return undefined;
  const period = / (sáng|trưa|chiều|tối)\b/.exec(text)?.[1] ?? (/ tonight /.test(text) ? 'tối' : '');
  const result = new Date(day ?? dayAt(now, 0));
  result.setHours(time?.hour ?? PERIOD_HOURS[period] ?? 9, time?.minute ?? 0, 0, 0);
  // A bare time that already passed today means tomorrow.
  if (!day && result.getTime() <= now.getTime()) result.setDate(result.getDate() + 1);
  return result.getTime() > now.getTime() ? result : undefined;
}
