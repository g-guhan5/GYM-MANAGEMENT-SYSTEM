import { getCurrentYearMonth } from './dateUtils';

const CSV_COLUMNS = [
  'Txn_ID',
  'Member_ID',
  'Name',
  'Phone',
  'Email',
  'Plan_Name',
  'Amount',
  'Join_Date',
  'Expiry_Date',
  'Payment_Status',
  'Payment_Mode',
  'Receipt_URL',
  'Created_At',
  'Notes',
];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Downloads current month's Paid rows as Gym_Revenue_YYYY-MM.csv
 */
export function downloadMonthlyRevenueCsv(members = []) {
  const currentMonth = getCurrentYearMonth();
  const paidThisMonth = members.filter((m) => {
    if (m.Payment_Status !== 'Paid') return false;
    const dateStr = String(m.Join_Date || m.Created_At || '').slice(0, 7);
    return dateStr === currentMonth;
  });

  const headerLine = CSV_COLUMNS.join(',');
  const dataLines = paidThisMonth.map((row) =>
    CSV_COLUMNS.map((col) => escapeCsvCell(row[col])).join(',')
  );

  const csvContent = [headerLine, ...dataLines].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Gym_Revenue_${currentMonth}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return paidThisMonth.length;
}

