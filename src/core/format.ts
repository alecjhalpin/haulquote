export const money = (n: number, cents = false): string => {
  const neg = n < 0 && Math.abs(n) >= (cents ? 0.005 : 0.5);
  const abs = Math.abs(n).toFixed(cents ? 2 : 0);
  const [whole = '0', frac] = abs.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '−' : ''}$${grouped}${frac ? `.${frac}` : ''}`;
};

/** Whole dollars when it is whole, cents when it is not. For anything a customer pays. */
export const exactMoney = (n: number): string => money(n, Math.abs(n - Math.round(n)) > 0.004);

export const lbsOf = (n: number, cap: number): string => `${lbs(n).replace(' lb', '')} of ${lbs(cap)}`;

export const pct = (n: number): string => `${Math.round(n * 100)}%`;

export const lbs = (n: number): string => {
  const r = n >= 1000 ? Math.round(n / 50) * 50 : Math.round(n / 5) * 5;
  return `${String(r).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} lb`;
};

const tenth = (n: number) => Math.round(n * 10) / 10;
export const yards = (n: number): string => `${tenth(n)} yd³`;
/** "7.3 of 14.5 yd³" */
export const yardsOf = (n: number, cap: number): string => `${tenth(n)} of ${yards(cap)}`;

const EIGHTHS = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];

/** How haulers say it: "½ truck", "1¼ trucks", "Full truck". */
export function truckShare(fill: number): string {
  if (fill <= 0.001) return 'Empty truck';
  const e = Math.max(1, Math.round(fill * 8));
  if (e === 8) return 'Full truck';
  const whole = Math.floor(e / 8);
  const part = EIGHTHS[e % 8] ?? '';
  if (whole === 0) return `${part} truck`;
  return `${whole}${part} trucks`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const shortDate = (ms: number): string => {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
};
export const longDate = (ms: number): string => `${shortDate(ms)}, ${new Date(ms).getFullYear()}`;
export const monthName = (ms: number): string => {
  const d = new Date(ms);
  return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const jobNumber = (n: number): string => `#${String(n).padStart(4, '0')}`;

export function formatPhone(raw: string): string {
  const d = raw.replace(/\D/g, '');
  const ten = d.length === 11 && d.startsWith('1') ? d.slice(1) : d;
  return ten.length === 10 ? `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}` : raw.trim();
}
