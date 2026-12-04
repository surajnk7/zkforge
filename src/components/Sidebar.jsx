const ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'compiler', label: 'Circuit Compiler' },
  { id: 'witness', label: 'Witness Generator' },
  { id: 'polynomial', label: 'Polynomial Engine' },
  { id: 'proof', label: 'Proof Workbench' },
  { id: 'batch', label: 'Batch Aggregator' },
]

export function Sidebar({ page, onNavigate }) {
  return (
    <nav className="sidebar">
      <div className="brand">
        <span className="brand-mark">ZK</span>
        <div>
          <strong>ZKForge</strong>
          <em>circuit workbench</em>
        </div>
      </div>
      {ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          className={page === item.id ? 'nav active' : 'nav'}
          aria-current={page === item.id ? 'page' : undefined}
          onClick={() => onNavigate(item.id)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  )
}
