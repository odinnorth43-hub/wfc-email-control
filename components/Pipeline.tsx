'use client'

export default function Pipeline() {
  return (
    <div style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
      <div style={{ fontSize: 40, marginBottom: 16 }}>🔁</div>
      <div style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', marginBottom: 8 }}>Pipeline</div>
      <div style={{ fontSize: 13, color: '#475569', textAlign: 'center', maxWidth: 260 }}>
        Campaign pipeline tracking coming soon.<br />
        Use the Prospects tab to manage individual statuses.
      </div>
    </div>
  )
}
