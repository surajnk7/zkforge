import { useState } from 'react'
import { formatDegree, formatPoly } from '../../engine/format.js'
import { checkIdentity } from '../../engine/qap.js'
import { generateWitness, readInputs } from '../../engine/witness.js'
import { Panel } from '../Panel.jsx'

function signatureOf(compiled, source, inputs) {
  const names = (compiled?.signals ?? [])
    .filter((signal) => signal.kind === 'public' || signal.kind === 'private')
    .map((signal) => `${signal.name}=${inputs[signal.name] ?? ''}`)
    .join(';')
  return `${source}\n${compiled?.source ?? ''}\n${names}`
}

export function ProofPage({ compiled, source, inputs }) {
  const [run, setRun] = useState(null)
  const signature = signatureOf(compiled, source, inputs)
  const active = run?.signature === signature ? run : null
  const report = active?.report ?? null
  const error = active?.error ?? null
  const stale = compiled && compiled.source !== source

  function runCheck() {
    if (!compiled) {
      setRun({ signature, report: null, error: 'Compile a circuit first.' })
      return
    }
    try {
      const witness = generateWitness(compiled, readInputs(compiled, inputs))
      setRun({
        signature,
        report: { witness, identity: checkIdentity(compiled, witness.values) },
        error: null,
      })
    } catch (err) {
      setRun({ signature, report: null, error: err.message })
    }
  }

  return (
    <div className="page">
      <p className="banner">
        This page checks whether T(x) divides A(x)B(x) − C(x) for the current witness.
        The polynomials are interpolated in the open field. The result is not a
        zero-knowledge proof, not a commitment, and not evidence that the inputs are hidden.
      </p>
      <Panel
        title="Identity check"
        actions={
          <button type="button" className="primary" onClick={runCheck}>
            Run identity check
          </button>
        }
      >
        {!compiled && <p className="muted">Compile a circuit first. Inputs are shared with Witness Generator.</p>}
        {compiled && (
          <p className="muted">
            Uses the public and private values currently entered on Witness Generator.
            {stale ? ' Source differs from the last successful compile.' : ''}
          </p>
        )}
        {error && <p className="message bad">{error}</p>}
        {report && (
          <p className={report.witness.ok && report.identity.ok ? 'message ok' : 'message bad'}>
            {report.identity.empty
              ? 'There are no constraints, so the identity holds vacuously.'
              : report.witness.ok && report.identity.ok
                ? 'The witness satisfies every constraint, and the remainder is zero.'
                : 'The identity does not hold for this witness.'}
          </p>
        )}
      </Panel>
      {report && !report.identity.empty && (
        <>
          <Panel title="Polynomials">
            <div className="table-wrap">
              <table>
                <tbody>
                  <tr>
                    <th>deg A, B, C</th>
                    <td>
                      {formatDegree(report.identity.degrees.A)}, {formatDegree(report.identity.degrees.B)},{' '}
                      {formatDegree(report.identity.degrees.C)}
                    </td>
                  </tr>
                  <tr>
                    <th>deg P, T, H</th>
                    <td>
                      {formatDegree(report.identity.degrees.P)}, {formatDegree(report.identity.degrees.T)},{' '}
                      {formatDegree(report.identity.degrees.H)}
                    </td>
                  </tr>
                  <tr>
                    <th>A(x)</th>
                    <td>{formatPoly(report.identity.A)}</td>
                  </tr>
                  <tr>
                    <th>B(x)</th>
                    <td>{formatPoly(report.identity.B)}</td>
                  </tr>
                  <tr>
                    <th>C(x)</th>
                    <td>{formatPoly(report.identity.C)}</td>
                  </tr>
                  <tr>
                    <th>T(x)</th>
                    <td>{formatPoly(report.identity.T)}</td>
                  </tr>
                  <tr>
                    <th>H(x)</th>
                    <td>{formatPoly(report.identity.H)}</td>
                  </tr>
                  <tr>
                    <th>Remainder</th>
                    <td>{formatPoly(report.identity.remainder)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Panel>
          <Panel title="Domain points">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>x</th>
                    <th>A(x)</th>
                    <th>B(x)</th>
                    <th>C(x)</th>
                    <th>A(x)·B(x) = C(x)</th>
                  </tr>
                </thead>
                <tbody>
                  {report.identity.points.map((point) => (
                    <tr key={point.x.toString()}>
                      <td>{point.x.toString()}</td>
                      <td>{point.a.toString()}</td>
                      <td>{point.b.toString()}</td>
                      <td>{point.c.toString()}</td>
                      <td className={point.ok ? 'ok' : 'bad'}>{point.ok ? 'holds' : 'fails'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  )
}
