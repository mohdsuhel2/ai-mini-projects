/** Indian grouping by default; swap symbol when trip currency grows. */
export function formatMoney(amount: number, currency = 'INR'): string {
  const value = Number.isFinite(amount) ? amount : 0
  if (currency === 'INR') {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    }).format(value)
  }
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(value)
}