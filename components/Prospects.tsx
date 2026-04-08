'use client'

import { useEffect, useState, useMemo } from 'react'
import { supabase, Prospect, ProspectStatus, VisitStatus, STATUS_LABELS, STATUS_COLORS, VISIT_STATUS_LABELS, VISIT_STATUS_COLORS, Competitor } from '@/lib/supabase'

const PAGE_SIZE = 25

function StatusBadge({ status }: { status: ProspectStatus }) {
  return (
    <span style={{
      fontSize: 10, padding: '2px 8px', borderRadius: 20, fontWeight: 600,
      backgroundColor: `${STATUS_COLORS[status]}22`, color: STATUS_COLORS[status],
    }}>
      {STATUS_LABELS[status]}
    </span>
  )
}

function VisitBadge({ status }: { status: VisitStatus }) {
  return (
    <span style={{
      fontSize: 10, padding: '2px 8px', borderRadius: 20, fontWeight: 600,
      backgroundColor: `${VISIT_STATUS_COLORS[status]}22`, color: VISIT_STATUS_COLORS[status],
    }}>
      {VISIT_STATUS_LABELS[status]}
    </span>
  )
}

function CompetitorGap({ p }: { p: Prospect }) {
  const comps = p.competitors || []
  if (comps.length === 0 || p.google_reviews == null) return null
  const topComp = comps.reduce((a, b) => a.google_reviews > b.google_reviews ? a : b)
  const gap = (p.google_reviews || 0) - topComp.google_reviews
  const isHot = comps.some(c => c.google_reviews > (p.google_reviews || 0))
  return (
    <div style={{ fontSize: 11, color: gap < 0 ? '#ef4444' : '#22C55E', marginTop: 3 }}>
      {gap < 0 ? `📊 Behind ${topComp.name} by ${Math.abs(gap)} reviews` : `📊 Ahead of ${topComp.name} by ${gap} reviews`}
      {isHot && <span style={{ marginLeft: 6, backgroundColor: '#f9731622', color: '#f97316', padding: '1px 6px', borderRadius: 10, fontSize: 10, fontWeight: 700 }}>🔥 HOT</span>}
    </div>
  )
}

export default function Prospects() {
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterMuni, setFilterMuni] = useState<string>('all')
  const [filterVisit, setFilterVisit] = useState<string>('all')
  const [filterSalesman, setFilterSalesman] = useState<string>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [editNotes, setEditNotes] = useState<Record<string, string>>({})
  const [updating, setUpdating] = useState<string | null>(null)

  const load = async () => {
    const { data } = await supabase.from('prospects').select('*').order('created_at', { ascending: false })
    if (data) setProspects(data as Prospect[])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const municipalities = useMemo(() => {
    const s = new Set(prospects.map(p => p.municipality || p.city).filter(Boolean))
    return Array.from(s).sort()
  }, [prospects])

  const salesmen = useMemo(() => {
    const s = new Set(prospects.map(p => p.assigned_salesman).filter(Boolean))
    return Array.from(s).sort()
  }, [prospects])

  const filtered = useMemo(() => {
    return prospects.filter(p => {
      const q = search.toLowerCase()
      if (q && !p.business_name.toLowerCase().includes(q) && !p.email.toLowerCase().includes(q) && !(p.city || '').toLowerCase().includes(q) && !(p.municipality || '').toLowerCase().includes(q)) return false
      if (filterStatus !== 'all' && p.status !== filterStatus) return false
      const muni = p.municipality || p.city
      if (filterMuni !== 'all' && muni !== filterMuni) return false
      if (filterVisit !== 'all') {
        if (filterVisit === 'unvisited' && p.visit_status) return false
        if (filterVisit !== 'unvisited' && p.visit_status !== filterVisit) return false
      }
      if (filterSalesman !== 'all' && p.assigned_salesman !== filterSalesman) return false
      return true
    })
  }, [prospects, search, filterStatus, filterMuni, filterVisit, filterSalesman])

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE)
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE)

  const updateStatus = async (id: string, status: ProspectStatus) => {
    setUpdating(id)
    await supabase.from('prospects').update({ status }).eq('id', id)
    await load()
    setUpdating(null)
  }

  const updateVisitStatus = async (id: string, visit_status: VisitStatus) => {
    setUpdating(id)
    await supabase.from('prospects').update({ visit_status, visited_at: new Date().toISOString() }).eq('id', id)
    await load()
    setUpdating(null)
  }

  const saveNotes = async (id: string) => {
    setUpdating(id)
    await supabase.from('prospects').update({ visit_notes: editNotes[id] }).eq('id', id)
    await load()
    setUpdating(null)
  }

  const selectStyle = {
    backgroundColor: '#0d1526',
    border: '1px solid #1a2340',
    color: '#94a3b8',
    borderRadius: 8,
    padding: '6px 10px',
    fontSize: 12,
    width: '100%',
  }

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
      <div style={{ color: '#22C55E', fontSize: 14 }}>Loading...</div>
    </div>
  )

  return (
    <div style={{ padding: '16px' }}>
      {/* Search */}
      <input
        type="text"
        placeholder="Search name, email, city..."
        value={search}
        onChange={e => { setSearch(e.target.value); setPage(0) }}
        style={{ width: '100%', backgroundColor: '#0d1526', border: '1px solid #1a2340', color: '#e2e8f0', borderRadius: 10, padding: '10px 14px', fontSize: 14, marginBottom: 10, boxSizing: 'border-box' }}
      />

      {/* Filters */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14 }}>
        <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(0) }} style={selectStyle}>
          <option value="all">All Statuses</option>
          {(['new', 'contacted', 'replied', 'call_booked', 'closed', 'lost'] as ProspectStatus[]).map(s => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
        <select value={filterMuni} onChange={e => { setFilterMuni(e.target.value); setPage(0) }} style={selectStyle}>
          <option value="all">All Territories</option>
          {municipalities.map(m => <option key={m} value={m as string}>{m}</option>)}
        </select>
        <select value={filterVisit} onChange={e => { setFilterVisit(e.target.value); setPage(0) }} style={selectStyle}>
          <option value="all">All Visit Status</option>
          <option value="unvisited">Not Visited</option>
          {(['accepted', 'very_interested', 'not_interested', 'will_be_in_touch', 'contact_future'] as VisitStatus[]).map(s => (
            <option key={s} value={s}>{VISIT_STATUS_LABELS[s]}</option>
          ))}
        </select>
        <select value={filterSalesman} onChange={e => { setFilterSalesman(e.target.value); setPage(0) }} style={selectStyle}>
          <option value="all">All Salesmen</option>
          {salesmen.map(s => <option key={s as string} value={s as string}>{s}</option>)}
        </select>
      </div>

      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{filtered.length} prospects{filtered.length !== prospects.length ? ` (filtered from ${prospects.length})` : ''}</div>

      {/* Cards */}
      {paginated.map(p => {
        const isExpanded = expandedId === p.id
        const isHot = (p.competitors || []).some(c => c.google_reviews > (p.google_reviews || 0))
        return (
          <div key={p.id} style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 14, marginBottom: 12, border: `1px solid ${isHot ? '#f9731644' : '#1a2340'}` }}>
            <div onClick={() => setExpandedId(isExpanded ? null : p.id)} style={{ cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1, marginRight: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0' }}>{p.business_name}</span>
                    {isHot && <span style={{ fontSize: 9, padding: '2px 6px', borderRadius: 10, backgroundColor: '#f9731622', color: '#f97316', fontWeight: 700 }}>🔥 HOT</span>}
                  </div>
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                    {p.city}{p.province ? `, ${p.province}` : ''}
                    {p.municipality && p.municipality !== p.city ? ` · ${p.municipality}` : ''}
                  </div>
                  {p.google_reviews != null && (
                    <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>⭐ {p.google_reviews} reviews</div>
                  )}
                  <CompetitorGap p={p} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <StatusBadge status={p.status} />
                  {p.visit_status && <VisitBadge status={p.visit_status} />}
                </div>
              </div>
            </div>

            {isExpanded && (
              <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid #1a2340' }}>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>{p.email}</div>
                {p.assigned_salesman && (
                  <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 10 }}>Salesman: <span style={{ color: '#22C55E' }}>{p.assigned_salesman}</span></div>
                )}

                {/* Status dropdown */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Email Pipeline Status</div>
                  <select
                    value={p.status}
                    onChange={e => updateStatus(p.id, e.target.value as ProspectStatus)}
                    disabled={updating === p.id}
                    style={{ ...selectStyle, width: 'auto' }}
                  >
                    {(['new', 'contacted', 'replied', 'call_booked', 'closed', 'lost'] as ProspectStatus[]).map(s => (
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                </div>

                {/* Visit outcome buttons */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>Visit Outcome</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {(['accepted', 'very_interested', 'not_interested', 'will_be_in_touch', 'contact_future'] as VisitStatus[]).map(vs => (
                      <button key={vs} onClick={() => updateVisitStatus(p.id, vs)} disabled={updating === p.id} style={{
                        fontSize: 11, padding: '5px 10px', borderRadius: 20,
                        border: `1px solid ${p.visit_status === vs ? VISIT_STATUS_COLORS[vs] : '#1a2340'}`,
                        backgroundColor: p.visit_status === vs ? `${VISIT_STATUS_COLORS[vs]}22` : 'transparent',
                        color: p.visit_status === vs ? VISIT_STATUS_COLORS[vs] : '#64748b',
                        cursor: 'pointer',
                      }}>
                        {VISIT_STATUS_LABELS[vs]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>Visit Notes</div>
                  <textarea
                    value={editNotes[p.id] ?? (p.visit_notes || '')}
                    onChange={e => setEditNotes(n => ({ ...n, [p.id]: e.target.value }))}
                    placeholder="Add visit notes..."
                    rows={3}
                    style={{ width: '100%', backgroundColor: '#131d35', border: '1px solid #1a2340', color: '#e2e8f0', borderRadius: 8, padding: '8px 10px', fontSize: 12, resize: 'vertical', boxSizing: 'border-box' }}
                  />
                  <button onClick={() => saveNotes(p.id)} disabled={updating === p.id} style={{
                    marginTop: 6, fontSize: 12, padding: '6px 14px', borderRadius: 8,
                    backgroundColor: '#22C55E', color: '#000', border: 'none', cursor: 'pointer', fontWeight: 600,
                  }}>
                    Save Notes
                  </button>
                </div>

                {/* Competitors */}
                {(p.competitors || []).length > 0 && (
                  <div>
                    <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>Competitors</div>
                    {(p.competitors || []).map((c: Competitor, i: number) => {
                      const gap = (p.google_reviews || 0) - c.google_reviews
                      return (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: '1px solid #1a2340' }}>
                          <span style={{ fontSize: 12, color: '#cbd5e1' }}>{c.name}</span>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ fontSize: 12, color: '#94a3b8' }}>⭐ {c.google_reviews}</span>
                            <span style={{ fontSize: 11, marginLeft: 8, color: gap < 0 ? '#ef4444' : '#22C55E' }}>
                              {gap < 0 ? `${gap}` : `+${gap}`}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} style={{ background: 'none', border: '1px solid #1a2340', color: '#94a3b8', borderRadius: 8, padding: '6px 12px', cursor: 'pointer' }}>←</button>
          <span style={{ fontSize: 13, color: '#94a3b8' }}>{page + 1} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1} style={{ background: 'none', border: '1px solid #1a2340', color: '#94a3b8', borderRadius: 8, padding: '6px 12px', cursor: 'pointer' }}>→</button>
        </div>
      )}
    </div>
  )
}
