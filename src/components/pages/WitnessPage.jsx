import { useState } from 'react'
import { generateWitness, readInputs } from '../../engine/witness.js'
import { Panel } from '../Panel.jsx'

function signatureOf(compiled, source, inputs) {
  const names = (compiled?.signals ?? [])
    .filter((signal) => signal.kind === 'public' || signal.kind === 'private')
    .map((signal) => `${signal.name}=${inputs[signal.name] ?? ''}`)
    .join(';')
  return `${source}\n${compiled?.source ?? ''}\n${names}`
}

export function WitnessPage({ compiled, source, inputs, onInput }) {
  const [run, setRun] = useState(null)
  const signature = signatureOf(compiled, source, inputs)
  const active = run?.signature === signature ? run : null
  const result = active?.result ?? null
  const error = active?.error ?? null
  const stale = compiled && compiled.source !== source

  function runWitness() {
    if (!compiled) {
      setRun({ signature, result: null, error: 'Compile a circuit first.' })
      return
    }
    try {
      const parsed = readInputs(compiled, inputs)
      setRun({ signature, result: generateWitness(compiled, parsed), error: null })
    } catch (err) {
      setRun({ signature, result: null, error: err.message })
    }
  }

  const inputSignals = (compiled?.signals ?? []).filter(
    (signal) => signal.kind === 'public' || signal.kind === 'private',
  )

  return (
    <div className="page">
      <Panel
        title="Inputs"
        actions={
          <button type="button" className="primary" onClick={runWitness}>
            Generate witness
          </button>
        }
      >
        {!compiled && <p className="muted">Compile a circuit first.</p>}
        {compiled && inputSignals.length === 0 && <p className="muted">This circuit has no inputs.</p>}
        {inputSignals.length > 0 && (
          <div className="fields">
            {inputSignals.map((signal) => (
              <label key={signal.name} className="field">
                <span>
                  {signal.name} <em>{signal.kind}</em>
                </span>
                <input
                  value={inputs[signal.name] ?? ''}
                  onChange={(event) => onInput(signal.name, event.target.value)}
                  inputMode="numeric"
                  spellCheck={false}
                />
              </label>
            ))}
          </div>
        )}
        {stale && <p className="message warn">Source differs from the last successful compile.</p>}
        {error && <p className="message bad">{error}</p>}
      </Panel>
      <Panel title="Witness vector">
        {!result && <p className="muted">Generate a witness to fill every signal.</p>}
        {result && (
          <>
            <p className={result.ok ? 'message ok' : 'message bad'}>
              {result.ok ? 'Every constraint holds for this witness.' : 'One or more constraints failed.'}
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Index</th>
                    <th>Name</th>
                    <th>Kind</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {compiled.signals.map((signal) => (
                    <tr key={signal.index}>
                      <td>{signal.index}</td>
                      <td>{signal.name}</td>
                      <td>{signal.kind}</td>
                      <td>{result.values[signal.index].toString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>
      <Panel title="Constraint check">
        {!result && <p className="muted">The check runs with the witness.</p>}
        {result && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Constraint</th>
                  <th>A</th>
                  <th>B</th>
                  <th>A·B</th>
                  <th>C</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {result.checks.map((check) => (
                  <tr key={check.index}>
                    <td>{check.index}</td>
                    <td>{check.label}</td>
                    <td>{check.a.toString()}</td>
                    <td>{check.b.toString()}</td>
                    <td>{check.product.toString()}</td>
                    <td>{check.c.toString()}</td>
                    <td className={check.ok ? 'ok' : 'bad'}>{check.ok ? 'holds' : 'fails'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  )
}
