import { useState } from 'react'
import { EXAMPLES } from '../../engine/examples.js'
import { formatConstraint } from '../../engine/format.js'
import { Panel } from '../Panel.jsx'

const SYNTAX = `public <name>     public input, supplied with the witness
private <name>    private input, supplied with the witness
output <name>     computed value, assigned once
wire <name>       named intermediate, assigned once

<name> <== <expr>   assign and constrain
<expr> === <expr>   equality constraint

expr   integers, signal names, +  -  *, parentheses
# or // comments
Integers are reduced modulo 65537.`

export function CompilerPage({ source, setSource, compiled, compileError, onCompile, onLoadExample }) {
  const [exampleId, setExampleId] = useState(EXAMPLES[0].id)
  const stale = compiled && compiled.source !== source
  const signals = compiled?.signals ?? []
  const constraints = compiled?.constraints ?? []

  return (
    <div className="page">
      <div className="split">
        <Panel
          title="Source"
          actions={
            <button type="button" className="primary" onClick={onCompile}>
              Compile
            </button>
          }
        >
          <div className="row">
            <label className="field grow">
              <span>Example</span>
              <select value={exampleId} onChange={(event) => setExampleId(event.target.value)}>
                {EXAMPLES.map((example) => (
                  <option key={example.id} value={example.id}>
                    {example.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="ghost" onClick={() => onLoadExample(exampleId)}>
              Load example
            </button>
          </div>
          <textarea
            value={source}
            onChange={(event) => setSource(event.target.value)}
            spellCheck={false}
            aria-label="Circuit source"
          />
          {compileError && <p className="message bad">{compileError}</p>}
          {stale && (
            <p className="message warn">Showing the last successful compile. Compile again to refresh it.</p>
          )}
        </Panel>
        <Panel title="Signals">
          {signals.length === 0 ? (
            <p className="muted">Compile a circuit to list signals.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Index</th>
                    <th>Name</th>
                    <th>Kind</th>
                  </tr>
                </thead>
                <tbody>
                  {signals.map((signal) => (
                    <tr key={signal.index}>
                      <td>{signal.index}</td>
                      <td>{signal.name}</td>
                      <td>{signal.kind}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
      <Panel title="Rank-1 constraints">
        {!compiled && <p className="muted">Compile a circuit to see constraints.</p>}
        {compiled && constraints.length === 0 && <p className="muted">This circuit has no constraints.</p>}
        {compiled && constraints.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Line</th>
                  <th>Source</th>
                  <th>Equation</th>
                </tr>
              </thead>
              <tbody>
                {constraints.map((constraint, index) => (
                  <tr key={index}>
                    <td>{index}</td>
                    <td>{constraint.line ?? ''}</td>
                    <td>{constraint.label}</td>
                    <td>{formatConstraint(constraint, signals)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel title="Language">
        <pre className="mono-block">{SYNTAX}</pre>
      </Panel>
    </div>
  )
}
