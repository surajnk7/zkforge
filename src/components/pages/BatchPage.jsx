import { useState } from 'react'
import { captureInstance, verifyBatch } from '../../engine/batch.js'
import { Panel } from '../Panel.jsx'

function batchSignature(batch) {
  return batch
    .map((item) => {
      const values = Object.entries(item.inputs)
        .map(([key, value]) => `${key}=${value.toString()}`)
        .join(',')
      return `${item.id}|${item.name}|${values}`
    })
    .join('||')
}

export function BatchPage({ batch, compiled, source, inputs, onAdd, onRemove, onRename }) {
  const [name, setName] = useState(`instance-${batch.length + 1}`)
  const [error, setError] = useState(null)
  const [run, setRun] = useState(null)
  const signature = batchSignature(batch)
  const report = run?.signature === signature ? run.report : null

  function add() {
    try {
      onAdd(captureInstance(name, compiled, source, inputs))
      setName(`instance-${batch.length + 2}`)
      setError(null)
    } catch (err) {
      setError(err.message)
    }
  }

  function verify() {
    setRun({ signature, report: verifyBatch(batch) })
    setError(null)
  }

  return (
    <div className="page">
      <p className="banner">
        Each instance is checked on its own: the witness must meet every rank-1
        constraint, and the vanishing polynomial must divide A(x)B(x) − C(x).
        The batch passes only when every instance does. The field sum below is
        the sum of public inputs and outputs. It is not a hash or a commitment.
      </p>
      <Panel
        title="Current circuit"
        actions={
          <button type="button" className="primary" onClick={add}>
            Add instance
          </button>
        }
      >
        <div className="row">
          <label className="field grow">
            <span>Instance name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} spellCheck={false} />
          </label>
        </div>
        <p className="muted">
          Saves the last compile together with the integers currently entered for its inputs.
        </p>
        {error && <p className="message bad">{error}</p>}
      </Panel>
      <Panel
        title="Instances"
        actions={
          <button type="button" className="primary" onClick={verify}>
            Verify batch
          </button>
        }
      >
        {batch.length === 0 && <p className="muted">No instances saved.</p>}
        {batch.length > 0 && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Constraints</th>
                  <th>Inputs</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {batch.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <input
                        value={item.name}
                        onChange={(event) => onRename(item.id, event.target.value)}
                        aria-label={`Name for ${item.name}`}
                        spellCheck={false}
                      />
                    </td>
                    <td>{item.compiled.constraints.length}</td>
                    <td>
                      {item.compiled.signals
                        .filter((signal) => signal.kind === 'public' || signal.kind === 'private')
                        .map((signal) => `${signal.name}=${item.inputs[signal.name].toString()}`)
                        .join(', ')}
                    </td>
                    <td>
                      <button type="button" className="ghost" onClick={() => onRemove(item.id)}>
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <Panel title="Aggregate">
        {!report && <p className="muted">Verify the batch to evaluate every saved instance.</p>}
        {report?.empty && <p className="muted">Add an instance before verifying.</p>}
        {report && !report.empty && (
          <>
            <p className={report.ok ? 'message ok' : 'message bad'}>
              {report.ok ? 'Every instance passed both checks.' : 'At least one instance failed.'}
            </p>
            <p className="muted">
              Field sum of public inputs and outputs: {report.checksum} ({report.summed} signals).
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Witness</th>
                    <th>Identity</th>
                    <th>Outputs</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {report.reports.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td className={item.witnessOk ? 'ok' : 'bad'}>{item.witnessOk ? 'holds' : 'fails'}</td>
                      <td className={item.identityOk ? 'ok' : 'bad'}>{item.identityOk ? 'divides' : 'does not divide'}</td>
                      <td>{item.outputs.map((output) => `${output.name}=${output.value}`).join(', ')}</td>
                      <td>
                        {item.error
                          ? item.error
                          : item.failed.length > 0
                            ? `failed constraints ${item.failed.join(', ')}`
                            : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Panel>
    </div>
  )
}
