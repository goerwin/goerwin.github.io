export function getDateRange(
  startDate: string | Date,
  endDate?: string | Date,
  month: 'long' | 'short' = 'long',
) {
  const format = (date: string | Date) =>
    new Date(date).toLocaleString('en', {
      month,
      year: 'numeric',
      timeZone: 'UTC',
    });

  return `${format(startDate)} - ${endDate ? format(endDate) : 'Present'}`;
}
