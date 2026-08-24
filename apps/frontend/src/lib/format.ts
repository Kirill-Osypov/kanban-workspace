// A fixed locale keeps the rendered output stable regardless of the visitor's
// browser settings, which also keeps E2E assertions predictable.
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormat.format(date);
}
