import { PRIME } from './field.js'
import { trim } from './polynomial.js'

function centered(value) {
  return value > PRIME / 2n ? { neg: true, mag: PRIME - value } : { neg: false, mag: value }
}

export function formatLc(lc, signals) {
  const keys = Object.keys(lc)
    .map(Number)
    .filter((key) => lc[key] !== 0n)
    .sort((a, b) => a - b)
  if (keys.length === 0) return '0'
  let text = ''
  keys.forEach((key, index) => {
    const { neg, mag } = centered(lc[key])
    const signal = signals[key]
    const body = signal.kind === 'const'
      ? mag.toString()
      : mag === 1n
        ? signal.name
        : `${mag}·${signal.name}`
    if (index === 0) text += neg ? `-${body}` : body
    else text += neg ? ` - ${body}` : ` + ${body}`
  })
  return text
}

export function formatConstraint(constraint, signals) {
  return `(${formatLc(constraint.a, signals)}) · (${formatLc(constraint.b, signals)}) = ${formatLc(constraint.c, signals)}`
}

export function formatPoly(coeffs) {
  const p = trim(coeffs)
  if (p.length === 1 && p[0] === 0n) return '0'
  const parts = []
  for (let i = p.length - 1; i >= 0; i--) {
    if (p[i] === 0n) continue
    const { neg, mag } = centered(p[i])
    let term
    if (i === 0) term = mag.toString()
    else {
      const pow = i === 1 ? 'x' : `x^${i}`
      term = mag === 1n ? pow : `${mag}·${pow}`
    }
    if (parts.length === 0) parts.push(neg ? `-${term}` : term)
    else parts.push(neg ? `- ${term}` : `+ ${term}`)
  }
  return parts.join(' ')
}

export function formatDegree(value) {
  return value === null || value === undefined ? 'zero' : String(value)
}
