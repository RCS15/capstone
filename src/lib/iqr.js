// Deteksi outlier metode IQR: di luar [Q1 - 1.5*IQR, Q3 + 1.5*IQR].
const median = (a) => { const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };

export function quartiles(values) {
  const s = [...values].sort((x, y) => x - y);
  const h = Math.floor(s.length / 2);
  const q1 = median(s.slice(0, h));
  const q3 = median(s.slice(s.length % 2 ? h + 1 : h));
  const iqr = q3 - q1;
  return { q1, q3, iqr, low: q1 - 1.5 * iqr, high: q3 + 1.5 * iqr };
}

export const isOutlier = (v, q) => v < q.low || v > q.high;
