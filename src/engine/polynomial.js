import { add, inv, mod, mul, parseInteger, sub } from './field.js'

export function trim(p) {
  const out = p.slice()
  while (out.length > 1 && out[out.length - 1] === 0n) out.pop()
  if (out.length === 0) return [0n]
  return out
}

export function isZero(p) {
  return trim(p).every((c) => c === 0n)
}

export function degree(p) {
  const t = trim(p)
  if (t.length === 1 && t[0] === 0n) return null
  return t.length - 1
}

export function polyEqual(a, b) {
  const A = trim(a)
  const B = trim(b)
  if (A.length !== B.length) return false
  return A.every((c, i) => c === B[i])
}

export function polyAdd(a, b) {
  const n = Math.max(a.length, b.length)
  const out = []
  for (let i = 0; i < n; i++) out.push(add(a[i] ?? 0n, b[i] ?? 0n))
  return trim(out)
}

export function polyScale(p, s) {
  const k = mod(s)
  if (k === 0n) return [0n]
  return trim(p.map((c) => mul(c, k)))
}

export function polySub(a, b) {
  return polyAdd(a, polyScale(b, -1n))
}

export function polyMul(a, b) {
  const A = trim(a)
  const B = trim(b)
  if (isZero(A) || isZero(B)) return [0n]
  const out = Array(A.length + B.length - 1).fill(0n)
  for (let i = 0; i < A.length; i++) {
    for (let j = 0; j < B.length; j++) {
      out[i + j] = add(out[i + j], mul(A[i], B[j]))
    }
  }
  return trim(out)
}

export function polyEval(p, x) {
  const xv = mod(x)
  let y = 0n
  for (let i = p.length - 1; i >= 0; i--) y = add(mul(y, xv), p[i] ?? 0n)
  return y
}

export function polyDiv(dividend, divisor) {
  let r = trim(dividend.map((c) => mod(c)))
  const d = trim(divisor.map((c) => mod(c)))
  if (isZero(d)) throw new Error('division by the zero polynomial')
  if (isZero(r) || r.length - 1 < d.length - 1) return { q: [0n], r }
  const q = Array(r.length).fill(0n)
  const degD = d.length - 1
  const invLead = inv(d[degD])
  while (!isZero(r) && r.length - 1 >= degD) {
    const coef = mul(r[r.length - 1], invLead)
    const shift = r.length - 1 - degD
    q[shift] = coef
    const subtrahend = Array(shift).fill(0n)
    for (const c of d) subtrahend.push(mul(c, coef))
    r = polySub(r, subtrahend)
  }
  return { q: trim(q), r: trim(r) }
}

export function polyInterpolate(xs, ys) {
  if (xs.length !== ys.length) throw new Error('x and y counts differ')
  if (xs.length === 0) throw new Error('no points')
  const seen = new Set()
  for (const x of xs) {
    const key = mod(x).toString()
    if (seen.has(key)) throw new Error('duplicate x coordinate')
    seen.add(key)
  }
  let acc = [0n]
  for (let i = 0; i < xs.length; i++) {
    let basis = [1n]
    let denom = 1n
    for (let j = 0; j < xs.length; j++) {
      if (i === j) continue
      basis = polyMul(basis, [mod(-BigInt(xs[j])), 1n])
      denom = mul(denom, sub(xs[i], xs[j]))
    }
    acc = polyAdd(acc, polyScale(basis, mul(ys[i], inv(denom))))
  }
  return acc
}

export function parseCoefficientList(text) {
  const parts = String(text)
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length === 0) throw new Error('enter at least one coefficient')
  return trim(parts.map((part) => mod(parseInteger(part))))
}

export function parsePoints(text) {
  const lines = String(text)
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  if (lines.length === 0) throw new Error('enter at least one point as x:y')
  const xs = []
  const ys = []
  for (const line of lines) {
    const match = line.match(/^(-?\d+)\s*:\s*(-?\d+)$/)
    if (!match) throw new Error(`could not read point '${line}'`)
    xs.push(parseInteger(match[1]))
    ys.push(parseInteger(match[2]))
  }
  return { xs, ys }
}
