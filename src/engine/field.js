// Prime field used by every page. 65537 is the Fermat prime 2^16+1.
// Coefficients stay small enough to inspect. This is not a cryptographic field size.
export const PRIME = 65537n
export const PRIME_LABEL = '65537'

export function mod(n) {
  let x = BigInt(n) % PRIME
  if (x < 0n) x += PRIME
  return x
}

export function add(a, b) {
  return mod(BigInt(a) + BigInt(b))
}

export function sub(a, b) {
  return mod(BigInt(a) - BigInt(b))
}

export function mul(a, b) {
  return mod(BigInt(a) * BigInt(b))
}

export function inv(a) {
  let t = 0n
  let newT = 1n
  let r = PRIME
  let newR = mod(a)
  while (newR !== 0n) {
    const q = r / newR
    ;[t, newT] = [newT, t - q * newT]
    ;[r, newR] = [newR, r - q * newR]
  }
  if (r !== 1n) throw new Error('value is not invertible in the field')
  return mod(t)
}

export function parseInteger(text) {
  const s = String(text).trim()
  if (!/^-?\d+$/.test(s)) throw new Error('expected an integer')
  const neg = s.startsWith('-')
  let digits = (neg ? s.slice(1) : s).replace(/^0+(?=\d)/, '')
  const value = BigInt(digits)
  return neg ? -value : value
}

export function parseFieldElement(text) {
  return mod(parseInteger(text))
}
