import { t, localizedDateLocale, isEnglish } from '@/i18n';
import { DateEvent } from '@/types/domain';

const dayInMilliseconds = 86_400_000;

function getUtcDayNumber(value: Date): number {
  return Date.UTC(value.getFullYear(), value.getMonth(), value.getDate());
}

export function parseDateOnly(value: string): Date {
  return new Date(`${value}T12:00:00`);
}

export function toDateOnly(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDaysTogether(startDate: string, now = new Date()): number {
  const start = parseDateOnly(startDate);
  const today = parseDateOnly(toDateOnly(now));
  return Math.max(1, Math.floor((getUtcDayNumber(today) - getUtcDayNumber(start)) / dayInMilliseconds));
}

export type RelationshipDuration = {
  valueLabel: string;
  unitLabel: string;
  detailLabel: string | null;
};

export function getRelationshipDuration(startDate: string, now = new Date()): RelationshipDuration {
  const days = getDaysTogether(startDate, now);
  const formattedDays = new Intl.NumberFormat(localizedDateLocale()).format(days);
  if (days < 10_000) {
    return { valueLabel: formattedDays, unitLabel: pluralizeDays(days), detailLabel: null };
  }

  const start = parseDateOnly(startDate);
  const today = parseDateOnly(toDateOnly(now));
  let years = today.getFullYear() - start.getFullYear();
  const anniversary = new Date(today.getFullYear(), start.getMonth(), start.getDate(), 12);
  if (anniversary > today) years -= 1;

  return {
    valueLabel: String(Math.max(1, years)),
    unitLabel: pluralizeYears(years),
    detailLabel: `${formattedDays} ${pluralizeDays(days)}`,
  };
}

export function getNextOccurrence(event: DateEvent, now = new Date()): Date {
  const original = parseDateOnly(event.eventDate);
  if (event.recurrence === 'none') {
    return original;
  }

  const today = parseDateOnly(toDateOnly(now));
  const occurrence = new Date(today.getFullYear(), original.getMonth(), original.getDate(), 12);
  if (occurrence < today) {
    occurrence.setFullYear(occurrence.getFullYear() + 1);
  }
  return occurrence;
}

export function getDaysUntil(event: DateEvent, now = new Date()): number {
  const today = parseDateOnly(toDateOnly(now));
  return Math.ceil((getUtcDayNumber(getNextOccurrence(event, now)) - getUtcDayNumber(today)) / dayInMilliseconds);
}

export function sortByNextOccurrence(events: DateEvent[], now = new Date()): DateEvent[] {
  return [...events].sort(
    (left, right) => getNextOccurrence(left, now).getTime() - getNextOccurrence(right, now).getTime(),
  );
}

export function getUpcomingEvents(events: DateEvent[], now = new Date()): DateEvent[] {
  const today = parseDateOnly(toDateOnly(now));
  return sortByNextOccurrence(
    events.filter((event) => event.recurrence === 'yearly' || getNextOccurrence(event, now) >= today),
    now,
  );
}

export function formatEventDate(event: DateEvent, now = new Date()): string {
  return new Intl.DateTimeFormat(localizedDateLocale(), {
    day: 'numeric',
    month: 'long',
    ...(event.recurrence === 'none' ? { year: 'numeric' as const } : {}),
  }).format(event.recurrence === 'none' ? parseDateOnly(event.eventDate) : getNextOccurrence(event, now));
}

export function formatRelationshipDate(value: string): string {
  return new Intl.DateTimeFormat(localizedDateLocale(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseDateOnly(value));
}

export function pluralizeDays(value: number): string {
  if (isEnglish()) return value === 1 ? 'day' : 'days';
  const lastTwoDigits = value % 100;
  const lastDigit = value % 10;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
    return t("дней");
  }
  if (lastDigit === 1) {
    return t("день");
  }
  if (lastDigit >= 2 && lastDigit <= 4) {
    return t("дня");
  }
  return t("дней");
}

export function pluralizeYears(value: number): string {
  if (isEnglish()) return value === 1 ? 'year' : 'years';
  const lastTwoDigits = value % 100;
  const lastDigit = value % 10;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) {
    return t("лет");
  }
  if (lastDigit === 1) {
    return t("год");
  }
  if (lastDigit >= 2 && lastDigit <= 4) {
    return t("года");
  }
  return t("лет");
}
