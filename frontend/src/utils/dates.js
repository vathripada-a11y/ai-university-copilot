const parseISODate = (iso) => {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(0, 0, 0, 0);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }
  return date;
};

export const todayISO = () => {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
};

export const isBeforeToday = (iso) => parseISODate(iso) !== null && iso < todayISO();

export const isAfterToday = (iso) => parseISODate(iso) !== null && iso > todayISO();

export const endOfDayLocal = (iso) => {
  const date = parseISODate(iso);
  if (!date) return new Date(Number.NaN);
  date.setHours(23, 59, 59, 0);
  return date;
};
