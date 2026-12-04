import { mod, mul } from './field.js'
import {
  degree,
  polyAdd,
  polyDiv,
  polyEval,
  polyInterpolate,
  polyMul,
  polyScale,
  polySub,
} from './polynomial.js'

function column(constraints, key, side) {
  return constraints.map((constraint) => constraint[side][key] ?? 0n)
}

// Interpolate each R1CS column and test whether T divides A*B - C.
// This is an algebraic identity check. It is not a proof and it hides nothing.
export function checkIdentity(compiled, witnessValues) {
  const constraints = compiled.constraints
  const m = constraints.length
  if (m === 0) {
    return { ok: true, empty: true, points: [] }
  }

  const domain = Array.from({ length: m }, (_, index) => BigInt(index + 1))
  let A = [0n]
  let B = [0n]
  let C = [0n]
  for (let k = 0; k < compiled.signals.length; k++) {
    const key = String(k)
    const weight = witnessValues[k]
    A = polyAdd(A, polyScale(polyInterpolate(domain, column(constraints, key, 'a')), weight))
    B = polyAdd(B, polyScale(polyInterpolate(domain, column(constraints, key, 'b')), weight))
    C = polyAdd(C, polyScale(polyInterpolate(domain, column(constraints, key, 'c')), weight))
  }

  const P = polySub(polyMul(A, B), C)
  let T = [1n]
  for (const point of domain) T = polyMul(T, [mod(-point), 1n])
  const { q: H, r } = polyDiv(P, T)
  const points = domain.map((x) => {
    const a = polyEval(A, x)
    const b = polyEval(B, x)
    const c = polyEval(C, x)
    return { x, a, b, c, ok: mul(a, b) === c }
  })

  return {
    ok: r.length === 1 && r[0] === 0n,
    empty: false,
    domain,
    A,
    B,
    C,
    P,
    T,
    H,
    remainder: r,
    degrees: {
      A: degree(A),
      B: degree(B),
      C: degree(C),
      P: degree(P),
      T: degree(T),
      H: degree(H),
    },
    points,
  }
}
