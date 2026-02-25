const RATE = 680

export function thbToLak(thb: number) {
  return thb * RATE
}

export function lakToThb(lak: number) {
  return lak / RATE
}

export function formatTHB(n: number) {
  return `฿${n.toLocaleString('th-TH', { minimumFractionDigits: 2 })}`
}

export function formatLAK(n: number) {
  return `LAK ${Math.round(n).toLocaleString('en-US')}`
}