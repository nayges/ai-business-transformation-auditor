export const money = (v: number | null | undefined) =>
  v === null || v === undefined || Number.isNaN(v) ? 'n/a' : v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

export const compactMoney = (v: number) =>
  v.toLocaleString('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 })

export const num = (v: number | null | undefined, digits = 0) =>
  v === null || v === undefined ? 'n/a' : v.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: digits })

export const months = (v: number | null | undefined) => (v === null || v === undefined ? 'Not reached' : `${v.toFixed(1)} mo`)

export const pct = (v: number | null | undefined) => (v === null || v === undefined ? 'n/a' : `${Math.round(v).toLocaleString('en-US')}%`)

export const label = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export const riskColor: Record<string, string> = {
  Low: 'bg-emerald-100 text-emerald-800',
  Medium: 'bg-amber-100 text-amber-800',
  High: 'bg-rose-100 text-rose-800',
}
