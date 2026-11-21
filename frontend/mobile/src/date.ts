export const formatDateOnly = (value?: string | null): string =>
  value?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? '—';
