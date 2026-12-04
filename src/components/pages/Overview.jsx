import { Metric } from '../Metric.jsx'
import { Panel } from '../Panel.jsx'
import { PRIME_LABEL } from '../../engine/field.js'

function tally(compiled, kind) {
  if (!compiled) return '0'
  return String(compiled.signals.filter((signal) => signal.kind === kind).length)
}

export function Overview({ compiled, source, compileError, batchCount }) {
  const stale = compiled && compiled.source !== source
  return (
    <div className="page">
      <Panel title="What this workbench does">
        <p>
          ZKForge compiles a small arithmetic-circuit language to rank-1 constraints,
          evaluates a witness, and checks a polynomial identity in the prime field {PRIME_LABEL}.
          The identity is ordinary algebra: the constraint polynomial is divisible by the
          vanishing polynomial on the constraint domain.
        </p>
        <p>
          That check does not produce a proof. There is no polynomial commitment, no
          zero-knowledge, and no soundness claim. Inputs marked private are witness
          inputs; they stay visible in this app.
        </p>
      </Panel>
      <div className="metrics">
        <Metric label="Public inputs" value={tally(compiled, 'public')} />
        <Metric label="Private inputs" value={tally(compiled, 'private')} />
        <Metric label="Outputs" value={tally(compiled, 'output')} />
        <Metric label="Constraints" value={compiled ? String(compiled.constraints.length) : '0'} />
        <Metric label="Batch instances" value={String(batchCount)} />
      </div>
      <Panel title="Pipeline">
        <ol className="steps">
          <li>Circuit Compiler lowers <code>&lt;==</code> and <code>===</code> into rank-1 constraints.</li>
          <li>Witness Generator fills public and private inputs and evaluates each assignment.</li>
          <li>Polynomial Engine adds, multiplies, divides, and interpolates in the same field.</li>
          <li>Proof Workbench builds A(x), B(x), and C(x), then divides A(x)B(x) − C(x) by T(x).</li>
          <li>Batch Aggregator runs that check on each saved instance.</li>
        </ol>
        {compileError && <p className="message bad">{compileError}</p>}
        {stale && <p className="message warn">Source differs from the last successful compile.</p>}
        {!compiled && !compileError && <p className="muted">No circuit is compiled yet.</p>}
      </Panel>
    </div>
  )
}
