const pad = (n) => String(n).padStart(2, '0')

/** Local calendar date as YYYY-MM-DD (toISOString would shift the day in Sri Lanka). */
export const toISODate = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const todayISO = () => toISODate(new Date())

export const addDays = (iso, days) => {
  const [y, m, d] = iso.split('-').map(Number)
  return toISODate(new Date(y, m - 1, d + days))
}

export const daysBetween = (from, to) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86400000)

export const formatNumber = (value, maximumFractionDigits = 0) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits }).format(value)

// A missing amount is one this person is not allowed to see.
export const formatMoney = (value) => (Number.isFinite(value) ? `${value < 0 ? '-' : ''}Rs. ${formatNumber(Math.abs(value))}` : '—')

export const formatMoneyShort = (value) =>
  `Rs. ${new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`
