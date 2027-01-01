export function getDateRange(
  startDate: string | Date,
  endDate?: string | Date,
) {
  const format = (date: string | Date) =>
    new Date(date).toLocaleString('en', {
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    });

  return `${format(startDate)} - ${endDate ? format(endDate) : 'Present'}`;
}
