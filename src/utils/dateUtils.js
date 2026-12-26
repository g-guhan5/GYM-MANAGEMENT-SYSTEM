/**
 * Date helpers using local YYYY-MM-DD strings to avoid timezone drift.
 */

export function getTodayYMD() {
  const now = new Date();
  return formatDateYMD(now);
}

export function formatDateYMD(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addDaysYMD(startYmd, days) {
  const base = startYmd ? new Date(`${startYmd}T00:00:00`) : new Date();
  base.setDate(base.getDate() + Number(days || 0));
  return formatDateYMD(base);
}

/**
 * Returns integer day difference: (targetYmd - todayYmd) in days.
 * 0 = today, positive = future, negative = past.
 */
export function getDaysFromToday(targetYmd) {
  if (!targetYmd) return null;
  const clean = String(targetYmd).slice(0, 10);
  const target = new Date(`${clean}T00:00:00`);
  const today = new Date(`${getTodayYMD()}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDisplayDate(ymd) {
  if (!ymd) return '-';
  const clean = String(ymd).slice(0, 10);
  const d = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(d.getTime())) return String(ymd);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getCurrentYearMonth() {
  return getTodayYMD().slice(0, 7); // YYYY-MM
}

