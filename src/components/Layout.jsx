import { PRIME_LABEL } from '../engine/field.js'
import { Sidebar } from './Sidebar.jsx'

const TITLES = {
  overview: 'Overview',
  compiler: 'Circuit Compiler',
  witness: 'Witness Generator',
  polynomial: 'Polynomial Engine',
  proof: 'Proof Workbench',
  batch: 'Batch Aggregator',
}

export function Layout({ page, onNavigate, children }) {
  return (
    <div className="app">
      <Sidebar page={page} onNavigate={onNavigate} />
      <div className="main">
        <header className="topbar">
          <h1>{TITLES[page]}</h1>
          <span className="pill">prime {PRIME_LABEL}</span>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  )
}
