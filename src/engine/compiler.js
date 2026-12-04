import { mod } from './field.js'
import { CircuitError, exprToString, parseCircuit } from './parser.js'

const ONE = { 0: 1n }

function lcAdd(a, b) {
  const out = { ...a }
  for (const [k, v] of Object.entries(b)) {
    const sum = mod((out[k] ?? 0n) + v)
    if (sum === 0n) delete out[k]
    else out[k] = sum
  }
  return out
}

function lcScale(lc, scalar) {
  const factor = mod(scalar)
  if (factor === 0n) return {}
  const out = {}
  for (const [k, v] of Object.entries(lc)) {
    const coef = mod(v * factor)
    if (coef !== 0n) out[k] = coef
  }
  return out
}

function isConstLc(lc) {
  return Object.keys(lc).every((k) => k === '0')
}

function constCoef(lc) {
  return lc[0] ?? 0n
}

function signalDeps(lc) {
  const deps = []
  for (const k of Object.keys(lc)) {
    const index = Number(k)
    if (index !== 0) deps.push(index)
  }
  return deps
}

function orderAssignments(assignments, inputIndexes) {
  const known = new Set([0, ...inputIndexes])
  const pending = assignments.slice()
  const ordered = []
  while (pending.length > 0) {
    const next = pending.findIndex((asg) =>
      signalDeps(asg.a).concat(signalDeps(asg.b)).every((index) => known.has(index)),
    )
    if (next === -1) {
      throw new CircuitError('circuit has a cyclic assignment or an undefined signal')
    }
    const [asg] = pending.splice(next, 1)
    known.add(asg.target)
    ordered.push(asg)
  }
  return ordered
}

export function compile(source) {
  const stmts = parseCircuit(source)
  const signals = [{ name: 'one', kind: 'const', index: 0, line: null }]
  const byName = new Map()
  let tempCount = 0

  function addSignal(name, kind, line) {
    if (byName.has(name)) throw new CircuitError(`signal '${name}' is already declared`, line)
    const signal = { name, kind, index: signals.length, line }
    signals.push(signal)
    byName.set(name, signal)
    return signal
  }

  for (const stmt of stmts) {
    if (stmt.type === 'decl') {
      if (stmt.name.startsWith('$')) {
        throw new CircuitError('signal names starting with $ are reserved', stmt.line)
      }
      addSignal(stmt.name, stmt.kind, stmt.line)
    }
  }

  const constraints = []
  const assignments = []
  const assigned = new Set()

  function fresh(line) {
    tempCount += 1
    return addSignal(`$t${tempCount}`, 'internal', line).index
  }

  function requireSignal(name, line) {
    const signal = byName.get(name)
    if (!signal) throw new CircuitError(`unknown signal '${name}'`, line)
    return signal
  }

  function recordProduct(a, b, target, line, label) {
    constraints.push({ a, b, c: { [target]: 1n }, label, line })
    assignments.push({ target, a, b })
    assigned.add(target)
  }

  function compileExpr(expr, dest) {
    if (expr.type === 'num') {
      const value = mod(expr.value)
      return { lc: value === 0n ? {} : { 0: value } }
    }
    if (expr.type === 'var') {
      const signal = requireSignal(expr.name, expr.line)
      return { lc: { [signal.index]: 1n } }
    }
    if (expr.type === 'unary') {
      const inner = compileExpr(expr.expr, null)
      return { lc: lcScale(inner.lc, -1n) }
    }
    const left = compileExpr(expr.left, null)
    const right = compileExpr(expr.right, null)
    if (expr.op === '+') return { lc: lcAdd(left.lc, right.lc) }
    if (expr.op === '-') return { lc: lcAdd(left.lc, lcScale(right.lc, -1n)) }
    if (isConstLc(left.lc)) return { lc: lcScale(right.lc, constCoef(left.lc)) }
    if (isConstLc(right.lc)) return { lc: lcScale(left.lc, constCoef(right.lc)) }
    const target = dest ?? fresh(expr.line)
    const name = signals[target].name
    recordProduct(left.lc, right.lc, target, expr.line, `${name} <== ${exprToString(expr)}`)
    return { lc: { [target]: 1n }, wrote: target }
  }

  function compileAssert(stmt) {
    const label = `${exprToString(stmt.left)} === ${exprToString(stmt.right)}`
    const leftMul = stmt.left.type === 'binary' && stmt.left.op === '*'
    const rightMul = stmt.right.type === 'binary' && stmt.right.op === '*'
    if (leftMul && !rightMul) {
      const left = compileExpr(stmt.left.left, null)
      const right = compileExpr(stmt.left.right, null)
      const out = compileExpr(stmt.right, null)
      constraints.push({ a: left.lc, b: right.lc, c: out.lc, label, line: stmt.line })
      return
    }
    if (rightMul && !leftMul) {
      const left = compileExpr(stmt.right.left, null)
      const right = compileExpr(stmt.right.right, null)
      const out = compileExpr(stmt.left, null)
      constraints.push({ a: left.lc, b: right.lc, c: out.lc, label, line: stmt.line })
      return
    }
    const left = compileExpr(stmt.left, null)
    const right = compileExpr(stmt.right, null)
    constraints.push({
      a: lcAdd(left.lc, lcScale(right.lc, -1n)),
      b: { ...ONE },
      c: {},
      label,
      line: stmt.line,
    })
  }

  for (const stmt of stmts) {
    if (stmt.type === 'decl') continue
    if (stmt.type === 'assert') {
      compileAssert(stmt)
      continue
    }
    const signal = requireSignal(stmt.name, stmt.line)
    if (signal.kind === 'public' || signal.kind === 'private' || signal.kind === 'const') {
      throw new CircuitError(`cannot assign to ${signal.kind} signal '${signal.name}'`, stmt.line)
    }
    if (assigned.has(signal.index)) {
      throw new CircuitError(`'${signal.name}' is assigned more than once`, stmt.line)
    }
    const value = compileExpr(stmt.expr, signal.index)
    if (value.wrote === signal.index) continue
    const label = `${signal.name} <== ${exprToString(stmt.expr)}`
    constraints.push({
      a: value.lc,
      b: { ...ONE },
      c: { [signal.index]: 1n },
      label,
      line: stmt.line,
    })
    assignments.push({ target: signal.index, a: value.lc, b: { ...ONE } })
    assigned.add(signal.index)
  }

  for (const signal of signals) {
    if ((signal.kind === 'output' || signal.kind === 'wire') && !assigned.has(signal.index)) {
      throw new CircuitError(`'${signal.name}' is never assigned`, signal.line)
    }
  }

  const inputs = signals.filter((signal) => signal.kind === 'public' || signal.kind === 'private')
  const ordered = orderAssignments(
    assignments,
    inputs.map((signal) => signal.index),
  )

  return {
    source,
    signals,
    constraints,
    assignments: ordered,
  }
}
