import { useState } from 'react'
import { PRIME_LABEL } from '../../engine/field.js'
import { formatDegree, formatPoly } from '../../engine/format.js'
import {
  degree,
  parseCoefficientList,
  parsePoints,
  polyAdd,
  polyDiv,
  polyEqual,
  polyEval,
  polyInterpolate,
  polyMul,
  polySub,
} from '../../engine/polynomial.js'
import { parseFieldElement } from '../../engine/field.js'
import { Panel } from '../Panel.jsx'

const OPS = [
  { id: 'add', label: 'Add' },
  { id: 'sub', label: 'Subtract' },
  { id: 'mul', label: 'Multiply' },
  { id: 'div', label: 'Divide' },
  { id: 'eval', label: 'Evaluate' },
  { id: 'interpolate', label: 'Interpolate' },
]

export function PolynomialPage() {
  const [op, setOp] = useState('mul')
  const [aText, setAText] = useState('1, 0, 1')
  const [bText, setBText] = useState('-1, 1')
  const [xText, setXText] = useState('3')
  const [pointText, setPointText] = useState('0:1\n1:2\n2:5')
  const [rows, setRows] = useState(null)
  const [error, setError] = useState(null)

  const binary = op === 'add' || op === 'sub' || op === 'mul' || op === 'div'

  function compute() {
    try {
      if (op === 'interpolate') {
        const { xs, ys } = parsePoints(pointText)
        const poly = polyInterpolate(xs, ys)
        const checks = xs.map((x, index) => polyEval(poly, x) === parseFieldElement(ys[index]))
        setRows([
          { label: 'Polynomial', value: formatPoly(poly) },
          { label: 'Degree', value: formatDegree(degree(poly)) },
          {
            label: 'Points',
            value: checks.every(Boolean)
              ? 'Re-evaluation matches every supplied point.'
              : 'Re-evaluation missed a point.',
          },
        ])
      } else if (op === 'eval') {
        const poly = parseCoefficientList(aText)
        const x = parseFieldElement(xText)
        setRows([
          { label: 'Polynomial', value: formatPoly(poly) },
          { label: 'x', value: x.toString() },
          { label: 'Value', value: polyEval(poly, x).toString() },
        ])
      } else {
        const a = parseCoefficientList(aText)
        const b = parseCoefficientList(bText)
        if (op === 'div') {
          const { q, r } = polyDiv(a, b)
          const rebuilt = polyEqual(a, polyAdd(polyMul(b, q), r))
          setRows([
            { label: 'Quotient', value: formatPoly(q) },
            { label: 'Remainder', value: formatPoly(r) },
            { label: 'Degree of quotient', value: formatDegree(degree(q)) },
            {
              label: 'Reconstruction',
              value: rebuilt ? 'a = b·q + r holds.' : 'Reconstruction failed.',
            },
          ])
        } else {
          const poly = op === 'add' ? polyAdd(a, b) : op === 'sub' ? polySub(a, b) : polyMul(a, b)
          setRows([
            { label: 'Result', value: formatPoly(poly) },
            { label: 'Degree', value: formatDegree(degree(poly)) },
          ])
        }
      }
      setError(null)
    } catch (err) {
      setRows(null)
      setError(err.message)
    }
  }

  return (
    <div className="page">
      <Panel
        title="Field arithmetic"
        actions={
          <button type="button" className="primary" onClick={compute}>
            Compute
          </button>
        }
      >
        <p className="muted">
          Coefficients are lowest degree first. 1, 0, 1 means 1 + x^2. Arithmetic is modulo {PRIME_LABEL}.
        </p>
        <div className="fields">
          <label className="field">
            <span>Operation</span>
            <select value={op} onChange={(event) => setOp(event.target.value)}>
              {OPS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          {op !== 'interpolate' && (
            <label className="field grow">
              <span>{binary ? 'Polynomial a' : 'Polynomial'}</span>
              <input value={aText} onChange={(event) => setAText(event.target.value)} spellCheck={false} />
            </label>
          )}
          {binary && (
            <label className="field grow">
              <span>Polynomial b</span>
              <input value={bText} onChange={(event) => setBText(event.target.value)} spellCheck={false} />
            </label>
          )}
          {op === 'eval' && (
            <label className="field">
              <span>x</span>
              <input value={xText} onChange={(event) => setXText(event.target.value)} spellCheck={false} />
            </label>
          )}
        </div>
        {op === 'interpolate' && (
          <label className="field">
            <span>Points, one x:y per line</span>
            <textarea
              className="short"
              value={pointText}
              onChange={(event) => setPointText(event.target.value)}
              spellCheck={false}
              aria-label="Interpolation points"
            />
          </label>
        )}
        {error && <p className="message bad">{error}</p>}
      </Panel>
      <Panel title="Result">
        {!rows && <p className="muted">Choose an operation and compute.</p>}
        {rows && (
          <div className="table-wrap">
            <table>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.label}>
                    <th>{row.label}</th>
                    <td>{row.value}</td>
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
