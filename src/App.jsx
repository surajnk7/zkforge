import { useState } from 'react'
import { Layout } from './components/Layout.jsx'
import { BatchPage } from './components/pages/BatchPage.jsx'
import { CompilerPage } from './components/pages/CompilerPage.jsx'
import { Overview } from './components/pages/Overview.jsx'
import { PolynomialPage } from './components/pages/PolynomialPage.jsx'
import { ProofPage } from './components/pages/ProofPage.jsx'
import { WitnessPage } from './components/pages/WitnessPage.jsx'
import { compile } from './engine/compiler.js'
import { EXAMPLES } from './engine/examples.js'

function inputState(compiled, preset = {}) {
  const inputs = {}
  for (const signal of compiled.signals) {
    if (signal.kind === 'public' || signal.kind === 'private') {
      inputs[signal.name] = preset[signal.name] ?? ''
    }
  }
  return inputs
}

const INITIAL = EXAMPLES[0]
const INITIAL_COMPILED = compile(INITIAL.source)

export default function App() {
  const [page, setPage] = useState('overview')
  const [source, setSource] = useState(INITIAL.source)
  const [compiled, setCompiled] = useState(INITIAL_COMPILED)
  const [compileError, setCompileError] = useState(null)
  const [inputs, setInputs] = useState(() => inputState(INITIAL_COMPILED, INITIAL.inputs))
  const [batch, setBatch] = useState([])

  function onCompile() {
    try {
      const result = compile(source)
      setCompiled(result)
      setCompileError(null)
      setInputs((prev) => inputState(result, prev))
    } catch (error) {
      setCompileError(error.message)
    }
  }

  function onLoadExample(id) {
    const example = EXAMPLES.find((item) => item.id === id)
    if (!example) return
    setSource(example.source)
    try {
      const result = compile(example.source)
      setCompiled(result)
      setCompileError(null)
      setInputs(inputState(result, example.inputs))
    } catch (error) {
      setCompiled(null)
      setCompileError(error.message)
    }
  }

  return (
    <Layout page={page} onNavigate={setPage}>
      {page === 'overview' && (
        <Overview
          compiled={compiled}
          source={source}
          compileError={compileError}
          batchCount={batch.length}
        />
      )}
      {page === 'compiler' && (
        <CompilerPage
          source={source}
          setSource={setSource}
          compiled={compiled}
          compileError={compileError}
          onCompile={onCompile}
          onLoadExample={onLoadExample}
        />
      )}
      {page === 'witness' && (
        <WitnessPage
          compiled={compiled}
          source={source}
          inputs={inputs}
          onInput={(name, value) => setInputs((prev) => ({ ...prev, [name]: value }))}
        />
      )}
      {page === 'polynomial' && <PolynomialPage />}
      {page === 'proof' && <ProofPage compiled={compiled} source={source} inputs={inputs} />}
      {page === 'batch' && (
        <BatchPage
          batch={batch}
          compiled={compiled}
          source={source}
          inputs={inputs}
          onAdd={(item) => setBatch((prev) => [...prev, item])}
          onRemove={(id) => setBatch((prev) => prev.filter((item) => item.id !== id))}
          onRename={(id, name) =>
            setBatch((prev) => prev.map((item) => (item.id === id ? { ...item, name } : item)))
          }
        />
      )}
    </Layout>
  )
}
