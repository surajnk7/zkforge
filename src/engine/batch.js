import { add } from './field.js'
import { checkIdentity } from './qap.js'
import { CircuitError } from './parser.js'
import { generateWitness, readInputs } from './witness.js'

export function captureInstance(name, compiled, source, inputText) {
  if (!compiled) throw new CircuitError('Compile a circuit first.')
  if (compiled.source !== source) {
    throw new CircuitError('Source changed after the last compile.')
  }
  const label = name.trim()
  if (!label) throw new CircuitError('Enter a name for this instance.')
  return {
    id: crypto.randomUUID(),
    name: label,
    compiled,
    inputs: readInputs(compiled, inputText),
  }
}

export function verifyBatch(items) {
  let checksum = 0n
  let summed = 0
  const reports = items.map((item) => {
    try {
      const witness = generateWitness(item.compiled, item.inputs)
      const identity = checkIdentity(item.compiled, witness.values)
      for (const signal of item.compiled.signals) {
        if (signal.kind === 'public' || signal.kind === 'output') {
          checksum = add(checksum, witness.values[signal.index])
          summed += 1
        }
      }
      return {
        id: item.id,
        name: item.name,
        constraints: item.compiled.constraints.length,
        witnessOk: witness.ok,
        identityOk: identity.ok,
        ok: witness.ok && identity.ok,
        failed: witness.checks.filter((check) => !check.ok).map((check) => check.index),
        outputs: item.compiled.signals
          .filter((signal) => signal.kind === 'output')
          .map((signal) => ({
            name: signal.name,
            value: witness.values[signal.index].toString(),
          })),
        error: null,
      }
    } catch (error) {
      return {
        id: item.id,
        name: item.name,
        constraints: item.compiled.constraints.length,
        witnessOk: false,
        identityOk: false,
        ok: false,
        failed: [],
        outputs: [],
        error: error.message,
      }
    }
  })

  return {
    empty: reports.length === 0,
    ok: reports.length > 0 && reports.every((report) => report.ok),
    checksum: checksum.toString(),
    summed,
    reports,
  }
}
