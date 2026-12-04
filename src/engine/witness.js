import { add, mul, parseFieldElement } from './field.js'
import { CircuitError } from './parser.js'

function evalLc(lc, values) {
  let sum = 0n
  for (const [key, coef] of Object.entries(lc)) {
    const value = values[Number(key)]
    if (value === null || value === undefined) {
      throw new CircuitError('witness is missing a signal used by a constraint')
    }
    sum = add(sum, mul(coef, value))
  }
  return sum
}

export function readInputs(compiled, textValues) {
  const values = {}
  for (const signal of compiled.signals) {
    if (signal.kind !== 'public' && signal.kind !== 'private') continue
    const raw = textValues[signal.name] ?? ''
    if (String(raw).trim() === '') {
      throw new CircuitError(`missing integer for '${signal.name}'`)
    }
    try {
      values[signal.name] = parseFieldElement(raw)
    } catch {
      throw new CircuitError(`'${signal.name}' must be an integer`)
    }
  }
  return values
}

export function generateWitness(compiled, inputs) {
  const values = Array(compiled.signals.length).fill(null)
  values[0] = 1n
  for (const signal of compiled.signals) {
    if (signal.kind !== 'public' && signal.kind !== 'private') continue
    if (inputs[signal.name] === undefined) {
      throw new CircuitError(`missing integer for '${signal.name}'`)
    }
    values[signal.index] = typeof inputs[signal.name] === 'bigint'
      ? inputs[signal.name]
      : parseFieldElement(inputs[signal.name])
  }

  for (const assignment of compiled.assignments) {
    values[assignment.target] = mul(evalLc(assignment.a, values), evalLc(assignment.b, values))
  }

  const checks = compiled.constraints.map((constraint, index) => {
    const a = evalLc(constraint.a, values)
    const b = evalLc(constraint.b, values)
    const c = evalLc(constraint.c, values)
    const product = mul(a, b)
    return {
      index,
      label: constraint.label,
      line: constraint.line,
      a,
      b,
      c,
      product,
      ok: product === c,
    }
  })

  return {
    values,
    checks,
    ok: checks.every((check) => check.ok),
  }
}
