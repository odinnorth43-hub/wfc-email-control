'use client'

import { useEffect, useState } from 'react'
import { supabase, Prospect, VisitStatus, VISIT_STATUS_LABELS, VISIT_STATUS_COLORS } from '@/lib/supabase'

interface TerritoryGroup {
  municipality: string
  salesman: string | null
  prospects: Prospect[]
  visited: number
  outcomes: Record<string, number>
}

function LoadingState() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
      <div style={{ color: '#22C55E', fontSize: 14 }}>Loading...</div>
    </div>
  )
}

export default function Territories() {
  const [territories, setTerritories] = useState<TerritoryGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)

  const load = async () => {
    const { data } = await supabase.from('prospects').select('*').order('municipality')
    if (data) {
      const map: Record<string, TerritoryGroup> = {}
      data.forEach((p: Prospect) => {
        const muni = p.municipality || p.city || 'Unknown'
        if (!map[muni]) {
          map[muni] = { municipality: muni, salesman: p.assigned_salesman || null, prospects: [], visited: 0, outcomes: {} }
        }
        map[muni].prospects.push(p)
        if (p.visit_status) {
          map[muni].visited++
          map[muni].outcomes[p.visit_status] = (map[muni].outcomes[p.visit_status] || 0) + 1
        }
      })
      setTerritories(Object.values(map).sort((a, b) => b.prospects.length - a.prospects.length))
    }
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const setVisitStatus = async (prospect: Prospect, status: VisitStatus) => {
    setUpdating(prospect.id)
    await supabase.from('prospects').update({ visit_status: status, visited_at: new Date().toISOString() }).eq('id', prospect.id)
    await load()
    setUpdating(null)
  }

  if (loading) return <LoadingState />

  if (selected) {
    const territory = territories.find(t => t.municipality === selected)
    if (!territory) return null
    return (
      <div style={{ padding: '16px' }}>
        <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', color: '#22C55E', fontSize: 14, cursor: 'pointer', marginBottom: 16, padding: 0 }}>
          ← Back to Territories
        </button>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>{territory.municipality}</div>
        {territory.salesman && (
          <div style={{ fontSize: 13, color: '#94a3b8', marginBottom: 16 }}>Assigned to: <span style={{ color: '#22C55E' }}>{territory.salesman}</span></div>
        )}
        {territory.prospects.map(p => (
          <div key={p.id} style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 14, marginBottom: 12, border: '1px solid #1a2340' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0' }}>{p.business_name}</div>
                {p.google_reviews != null && (
                  <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>⭐ {p.google_reviews} Google reviews</div>
                )}
              </div>
              {p.visit_status && (
                <span style={{ fontSize: 10, padding: '3px 8px', borderRadius: 20, backgroundColor: `${VISIT_STATUS_COLORS[p.visit_status]}22`, color: VISIT_STATUS_COLORS[p.visit_status], fontWeight: 600 }}>
                  {VISIT_STATUS_LABELS[p.visit_status]}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(['accepted', 'very_interested', 'not_interested', 'will_be_in_touch', 'contact_future'] as VisitStatus[]).map(vs => (
                <button key={vs} onClick={() => setVisitStatus(p, vs)} disabled={updating === p.id} style={{
                  fontSize: 11,
                  padding: '4px 10px',
                  borderRadius: 20,
                  border: `1px solid ${p.visit_status === vs ? VISIT_STATUS_COLORS[vs] : '#1a2340'}`,
                  backgroundColor: p.visit_status === vs ? `${VISIT_STATUS_COLORS[vs]}22` : 'transparent',
                  color: p.visit_status === vs ? VISIT_STATUS_COLORS[vs] : '#64748b',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}>
                  {VISIT_STATUS_LABELS[vs]}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div style={{ padding: '16px' }}>
      <div style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', marginBottom: 16 }}>🗺️ Territories</div>
      {territories.length === 0 && (
        <div style={{ textAlign: 'center', color: '#475569', padding: '40px 0', fontSize: 14 }}>
          No territory data yet.<br />
          <span style={{ fontSize: 12, color: '#334155' }}>Run the DB migration to enable this feature.</span>
        </div>
      )}
      {territories.map(t => {
        const pct = t.prospects.length > 0 ? Math.round((t.visited / t.prospects.length) * 100) : 0
        return (
          <div key={t.municipality} onClick={() => setSelected(t.municipality)} style={{
            backgroundColor: '#0d1526',
            borderRadius: 12,
            padding: 16,
            marginBottom: 12,
            border: '1px solid #1a2340',
            cursor: 'pointer',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#e2e8f0' }}>{t.municipality}</div>
                {t.salesman && <div style={{ fontSize: 12, color: '#22C55E', marginTop: 2 }}>{t.salesman}</div>}
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: '#3b82f6' }}>{t.prospects.length}</div>
                <div style={{ fontSize: 10, color: '#64748b' }}>restaurants</div>
              </div>
            </div>

            {/* Visited progress */}
            <div style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 11, color: '#94a3b8' }}>Visited</span>
                <span style={{ fontSize: 11, color: '#22C55E', fontWeight: 600 }}>{t.visited} / {t.prospects.length}</span>
              </div>
              <div style={{ height: 5, backgroundColor: '#1a2340', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, backgroundColor: '#22C55E', borderRadius: 3 }} />
              </div>
            </div>

            {/* Outcome breakdown */}
            {Object.keys(t.outcomes).length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                {Object.entries(t.outcomes).map(([vs, count]) => (
                  <span key={vs} style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    borderRadius: 20,
                    backgroundColor: `${VISIT_STATUS_COLORS[vs as VisitStatus]}22`,
                    color: VISIT_STATUS_COLORS[vs as VisitStatus],
                  }}>
                    {VISIT_STATUS_LABELS[vs as VisitStatus]} ×{count}
                  </span>
                ))}
              </div>
            )}

            <div style={{ fontSize: 11, color: '#334155', marginTop: 8, textAlign: 'right' }}>Tap to drill down →</div>
          </div>
        )
      })}
    </div>
  )
}
