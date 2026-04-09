'use client'

import { useEffect, useState, useMemo } from 'react'
import { supabase, Prospect, ProspectStatus, VisitStatus, STATUS_LABELS, STATUS_COLORS, VISIT_STATUS_LABELS, VISIT_STATUS_COLORS } from '@/lib/supabase'

const PAGE_SIZE = 25

const VISIT_BUTTONS: { key: VisitStatus; label: string; color: string }[] = [
  { key: 'accepted', label: '✅ Accepted', color: '#22C55E' },
  { key: 'very_interested', label: '🔥 Very Interested', color: '#f97316' },
  { key: 'not_interested', label: '⏸️ Not Interested', color: '#64748b' },
  { key: 'will_be_in_touch', label: '🔄 Will Be In Touch', color: '#3b82f6' },
  { key: 'contact_future', label: '📅 Contact Future', color: '#a855f7' },
]

export default function Prospects() {
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterPostal, setFilterPostal] = useState('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [editNotes, setEditNotes] = useState<Record<string, string>>({})
  const [updating, setUpdating] = useState<string | null>(null)

  const load = async () => {
    const { data } = await supabase.from('prospects').select('*').order('city').order('postal_code').order('business_name')
    if (data) setProspects(data as Prospect[])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const postalCodes = useMemo(() => {
    const s = new Set(prospects.map(p => p.postal_code).filter(Boolean))
    return Array.from(s).sort() as string[]
  }, [prospects])

  const filtered = useMemo(() => {
    return prospects.filter(p => {
      const q = search.toLowerCase()
      if (q && !p.business_name.toLowerCase().includes(q) &&
          !(p.email || '').toLowerCase().includes(q) &&
          !(p.city || '').toLowerCase().includes(q) &&
          !(p.postal_code || '').toLowerCase().includes(q) &&
          !(p.phone || '').toLowerCase().includes(q)) return false
      if (filterStatus !== 'all' && p.status !== filterStatus) return false
      if (filterPostal !== 'all' && p.postal_code !== filterPostal) return false
      return true
    })
  }, [prospects, search, filterStatus, filterPostal])

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)

  const updateStatus = async (id: string, status: ProspectStatus) => {
    setUpdating(id)
    await supabase.from('prospects').update({ status }).eq('id', id)
    setProspects(prev => prev.map(p => p.id === id ? { ...p, status } : p))
    setUpdating(null)
  }

  const updateVisitStatus = async (id: string, visit_status: VisitStatus) => {
    setUpdating(id)
    await supabase.from('prospects').update({ visit_status, visited_at: new Date().toISOString() }).eq('id', id)
    setProspects(prev => prev.map(p => p.id === id ? { ...p, visit_status } : p))
    setUpdating(null)
  }

  const saveNotes = async (id: string) => {
    setUpdating(id)
    await supabase.from('prospects').update({ visit_notes: editNotes[id] }).eq('id', id)
    setProspects(prev => prev.map(p => p.id === id ? { ...p, visit_notes: editNotes[id] } : p))
    setUpdating(null)
  }

  const input = (extra = {}) => ({
    backgroundColor: '#0d1526', border: '1px solid #1a2340', color: '#e2e8f0',
    borderRadius: 8, padding: '9px 12px', fontSize: 13, width: '100%',
    boxSizing: 'border-box' as const, ...extra
  })

  const select = { ...input(), color: '#94a3b8', cursor: 'pointer' }

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div style={{ color: '#22C55E' }}>Loading...</div></div>

  return (
    <div style={{ padding: 16 }}>

      {/* Search */}
      <input type="text" placeholder="Search name, phone, postal code..." value={search}
        onChange={e => { setSearch(e.target.value); setPage(0) }} style={input({ marginBottom: 10 })} />

      {/* Filters */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(0) }} style={select}>
          <option value="all">All Statuses</option>
          {(['new','contacted','replied','call_booked','closed','lost'] as ProspectStatus[]).map(s =>
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          )}
        </select>
        <select value={filterPostal} onChange={e => { setFilterPostal(e.target.value); setPage(0) }} style={select}>
          <option value="all">All Postal Codes</option>
          {postalCodes.map(pc => <option key={pc} value={pc}>{pc}</option>)}
        </select>
      </div>

      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>
        {filtered.length} restaurants{filterPostal !== 'all' ? ` in ${filterPostal}` : ''}
      </div>

      {/* Cards */}
      {paginated.map(p => {
        const isExpanded = expandedId === p.id
        const competitor = (p.competitors || [])[0]
        const gap = competitor ? (p.google_reviews || 0) - competitor.google_reviews : null

        return (
          <div key={p.id} style={{ backgroundColor: '#0d1526', borderRadius: 12, marginBottom: 10, border: '1px solid #1a2340', overflow: 'hidden' }}>

            {/* Main card — always visible */}
            <div onClick={() => setExpandedId(isExpanded ? null : p.id)} style={{ padding: '12px 14px', cursor: 'pointer' }}>

              {/* Top row: name + status */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0', flex: 1 }}>{p.business_name}</div>
                <span style={{
                  fontSize: 10, padding: '2px 8px', borderRadius: 20, fontWeight: 600, whiteSpace: 'nowrap',
                  backgroundColor: `${STATUS_COLORS[p.status]}22`, color: STATUS_COLORS[p.status]
                }}>{STATUS_LABELS[p.status]}</span>
              </div>

              {/* Address */}
              {p.address && (
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>📍 {p.address}</div>
              )}

              {/* Phone + Email row */}
              <div style={{ display: 'flex', gap: 16, marginTop: 5, flexWrap: 'wrap' }}>
                {p.phone && <div style={{ fontSize: 12, color: '#94a3b8' }}>📞 {p.phone}</div>}
                {p.email && <div style={{ fontSize: 12, color: '#94a3b8' }}>✉️ {p.email}</div>}
                {!p.email && <div style={{ fontSize: 12, color: '#334155' }}>✉️ No email</div>}
              </div>

              {/* Postal code + reviews row */}
              <div style={{ display: 'flex', gap: 12, marginTop: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                {p.postal_code && (
                  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 6, backgroundColor: '#1a2340', color: '#64748b', fontWeight: 600 }}>
                    {p.postal_code}
                  </span>
                )}
                {p.google_reviews != null && p.google_reviews > 0 && (
                  <span style={{ fontSize: 11, color: '#64748b' }}>⭐ {p.google_reviews} reviews</span>
                )}
                {gap !== null && gap < 0 && (
                  <span style={{ fontSize: 11, color: '#ef4444' }}>↓ {Math.abs(gap)} behind {competitor?.name}</span>
                )}
                {p.visit_status && (
                  <span style={{
                    fontSize: 10, padding: '2px 8px', borderRadius: 20, fontWeight: 600,
                    backgroundColor: '#1a2340', color: '#94a3b8'
                  }}>{VISIT_STATUS_LABELS[p.visit_status]}</span>
                )}
              </div>
            </div>

            {/* Expanded section */}
            {isExpanded && (
              <div style={{ padding: '0 14px 14px', borderTop: '1px solid #1a2340' }}>

                {/* Website */}
                {p.website && (
                  <div style={{ paddingTop: 10, marginBottom: 10 }}>
                    <a href={p.website} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#3b82f6' }}>🌐 {p.website}</a>
                  </div>
                )}

                {/* Update email pipeline status */}
                <div style={{ marginBottom: 12, paddingTop: p.website ? 0 : 10 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>Email Status</div>
                  <select value={p.status} onChange={e => updateStatus(p.id, e.target.value as ProspectStatus)}
                    disabled={updating === p.id} style={{ ...select, width: 'auto', fontSize: 12 }}>
                    {(['new','contacted','replied','call_booked','closed','lost'] as ProspectStatus[]).map(s =>
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    )}
                  </select>
                </div>

                {/* Visit outcome */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>Visit Outcome</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {VISIT_BUTTONS.map(({ key, label, color }) => (
                      <button key={key} onClick={() => updateVisitStatus(p.id, key)} disabled={updating === p.id} style={{
                        fontSize: 11, padding: '5px 10px', borderRadius: 20, cursor: 'pointer',
                        border: `1px solid ${p.visit_status === key ? color : '#1a2340'}`,
                        backgroundColor: p.visit_status === key ? `${color}22` : 'transparent',
                        color: p.visit_status === key ? color : '#64748b',
                      }}>{label}</button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>Notes</div>
                  <textarea value={editNotes[p.id] ?? (p.visit_notes || '')}
                    onChange={e => setEditNotes(n => ({ ...n, [p.id]: e.target.value }))}
                    placeholder="Add notes..." rows={3}
                    style={{ width: '100%', backgroundColor: '#131d35', border: '1px solid #1a2340', color: '#e2e8f0', borderRadius: 8, padding: '8px 10px', fontSize: 12, resize: 'vertical', boxSizing: 'border-box' }} />
                  <button onClick={() => saveNotes(p.id)} disabled={updating === p.id} style={{
                    marginTop: 6, fontSize: 12, padding: '6px 16px', borderRadius: 8,
                    backgroundColor: '#22C55E', color: '#000', border: 'none', cursor: 'pointer', fontWeight: 700
                  }}>Save</button>
                </div>
              </div>
            )}
          </div>
        )
      })}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
            style={{ background: 'none', border: '1px solid #1a2340', color: '#94a3b8', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 14 }}>←</button>
          <span style={{ fontSize: 13, color: '#94a3b8' }}>{page + 1} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1}
            style={{ background: 'none', border: '1px solid #1a2340', color: '#94a3b8', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: 14 }}>→</button>
        </div>
      )}
    </div>
  )
}
