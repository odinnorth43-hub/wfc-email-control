'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase, Prospect, ProspectStatus, STATUS_COLORS, STATUS_LABELS } from '@/lib/supabase'

const PAGE_SIZE = 25

export default function Prospects() {
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ProspectStatus | 'all'>('all')
  const [countryFilter, setCountryFilter] = useState<string>('all')
  const [page, setPage] = useState(0)
  const [total, setTotal] = useState(0)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [editing, setEditing] = useState<Record<string, { status: ProspectStatus; notes: string }>>({})
  const [saving, setSaving] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    let q = supabase.from('prospects').select('*', { count: 'exact' })
    if (statusFilter !== 'all') q = q.eq('status', statusFilter)
    if (countryFilter !== 'all') q = q.eq('country', countryFilter)
    if (search) q = q.or(`business_name.ilike.%${search}%,email.ilike.%${search}%,city.ilike.%${search}%`)
    q = q.order('created_at', { ascending: false }).range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)
    const { data, count } = await q
    setProspects(data || [])
    setTotal(count || 0)
    setLoading(false)
  }, [search, statusFilter, countryFilter, page])

  useEffect(() => { load() }, [load])

  function toggleExpand(id: string, p: Prospect) {
    if (expanded === id) {
      setExpanded(null)
    } else {
      setExpanded(id)
      setEditing(prev => ({ ...prev, [id]: { status: p.status, notes: p.notes || '' } }))
    }
  }

  async function save(id: string) {
    setSaving(id)
    const e = editing[id]
    await supabase.from('prospects').update({ status: e.status, notes: e.notes, updated_at: new Date().toISOString() }).eq('id', id)
    setSaving(null)
    setExpanded(null)
    load()
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div style={{ padding: 16 }}>
      {/* Search & Filters */}
      <div style={{ marginBottom: 14 }}>
        <input
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(0) }}
          placeholder="Search name, email, city..."
          style={inputStyle}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value as ProspectStatus | 'all'); setPage(0) }} style={{ ...selectStyle, flex: 1 }}>
            <option value="all">All Status</option>
            {(['new', 'contacted', 'replied', 'call_booked', 'closed', 'lost'] as ProspectStatus[]).map(s => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
          <select value={countryFilter} onChange={e => { setCountryFilter(e.target.value); setPage(0) }} style={{ ...selectStyle, flex: 1 }}>
            <option value="all">All Countries</option>
            <option value="Canada">Canada</option>
            <option value="USA">USA</option>
          </select>
        </div>
      </div>

      {/* Count */}
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>{total} prospect{total !== 1 ? 's' : ''}</div>

      {/* List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div>
      ) : prospects.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>No prospects found</div>
      ) : (
        prospects.map(p => (
          <div key={p.id} style={{
            backgroundColor: '#0d1526',
            borderRadius: 12,
            marginBottom: 8,
            border: '1px solid #1a2340',
            overflow: 'hidden',
          }}>
            {/* Card Header */}
            <div onClick={() => toggleExpand(p.id, p)} style={{ padding: '12px 14px', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9', marginBottom: 2 }}>{p.business_name}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{p.email}</div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{p.city}{p.province ? `, ${p.province}` : ''} · {p.country}</div>
                  {p.notes && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4, fontStyle: 'italic' }}>{p.notes}</div>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4, flexShrink: 0, marginLeft: 8 }}>
                  <span style={{
                    fontSize: 10,
                    padding: '3px 8px',
                    borderRadius: 6,
                    fontWeight: 700,
                    ...statusStyle(p.status),
                  }}>{STATUS_LABELS[p.status]}</span>
                  <span style={{ color: '#4a5568', fontSize: 14 }}>{expanded === p.id ? '▲' : '▼'}</span>
                </div>
              </div>
            </div>

            {/* Expanded Edit */}
            {expanded === p.id && editing[p.id] && (
              <div style={{ padding: '0 14px 14px', borderTop: '1px solid #1a2340' }}>
                <div style={{ paddingTop: 12 }}>
                  <label style={labelStyle}>Update Status</label>
                  <select
                    value={editing[p.id].status}
                    onChange={e => setEditing(prev => ({ ...prev, [p.id]: { ...prev[p.id], status: e.target.value as ProspectStatus } }))}
                    style={selectStyle}
                  >
                    {(['new', 'contacted', 'replied', 'call_booked', 'closed', 'lost'] as ProspectStatus[]).map(s => (
                      <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                  <label style={{ ...labelStyle, marginTop: 10 }}>Notes</label>
                  <textarea
                    value={editing[p.id].notes}
                    onChange={e => setEditing(prev => ({ ...prev, [p.id]: { ...prev[p.id], notes: e.target.value } }))}
                    rows={3}
                    style={{ ...inputStyle, resize: 'none' }}
                    placeholder="Add a note..."
                  />
                  <button
                    onClick={() => save(p.id)}
                    disabled={saving === p.id}
                    style={btnStyle}
                  >
                    {saving === p.id ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 16 }}>
          <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} style={pageBtnStyle(page > 0)}>← Prev</button>
          <span style={{ color: '#64748b', fontSize: 13, alignSelf: 'center' }}>{page + 1} / {totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} style={pageBtnStyle(page < totalPages - 1)}>Next →</button>
        </div>
      )}
    </div>
  )
}

function statusStyle(status: ProspectStatus): React.CSSProperties {
  const map: Record<ProspectStatus, React.CSSProperties> = {
    new: { backgroundColor: '#47556922', color: '#94a3b8' },
    contacted: { backgroundColor: '#3b82f622', color: '#60a5fa' },
    replied: { backgroundColor: '#eab30822', color: '#fbbf24' },
    call_booked: { backgroundColor: '#a855f722', color: '#c084fc' },
    closed: { backgroundColor: '#22C55E22', color: '#4ade80' },
    lost: { backgroundColor: '#ef444422', color: '#f87171' },
  }
  return map[status] || {}
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  backgroundColor: '#0d1526',
  border: '1px solid #1a2340',
  borderRadius: 8,
  color: '#f1f5f9',
  fontSize: 14,
  outline: 'none',
}

const selectStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  backgroundColor: '#0d1526',
  border: '1px solid #1a2340',
  borderRadius: 8,
  color: '#f1f5f9',
  fontSize: 14,
  outline: 'none',
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  color: '#64748b',
  marginBottom: 4,
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
}

const btnStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px',
  marginTop: 10,
  backgroundColor: '#22C55E',
  color: '#000',
  border: 'none',
  borderRadius: 8,
  fontWeight: 700,
  fontSize: 14,
  cursor: 'pointer',
}

function pageBtnStyle(active: boolean): React.CSSProperties {
  return {
    padding: '8px 14px',
    borderRadius: 8,
    border: '1px solid #1a2340',
    backgroundColor: active ? '#1a2340' : '#0d1526',
    color: active ? '#f1f5f9' : '#4a5568',
    cursor: active ? 'pointer' : 'not-allowed',
    fontSize: 13,
  }
}
