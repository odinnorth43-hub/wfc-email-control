'use client'

import { useEffect, useState } from 'react'
import { supabase, Prospect, ProspectStatus, STATUS_LABELS } from '@/lib/supabase'

const HOT_STAGES: ProspectStatus[] = ['replied', 'call_booked', 'closed', 'lost']

const STAGE_CONFIG: Record<ProspectStatus, { label: string; color: string; emoji: string }> = {
  new: { label: 'New', color: '#64748b', emoji: '🆕' },
  contacted: { label: 'Contacted', color: '#3b82f6', emoji: '📬' },
  replied: { label: 'Replied', color: '#eab308', emoji: '💬' },
  call_booked: { label: 'Call Booked', color: '#a855f7', emoji: '📞' },
  closed: { label: 'Closed', color: '#22C55E', emoji: '✅' },
  lost: { label: 'Lost', color: '#ef4444', emoji: '❌' },
}

export default function Pipeline() {
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  async function load() {
    const { data } = await supabase
      .from('prospects')
      .select('*')
      .in('status', HOT_STAGES)
      .order('updated_at', { ascending: false })
    setProspects(data || [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  async function updateStatus(id: string, status: ProspectStatus) {
    setUpdating(id)
    await supabase.from('prospects').update({ status, updated_at: new Date().toISOString() }).eq('id', id)
    setUpdating(null)
    load()
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading...</div>

  return (
    <div style={{ padding: 16 }}>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 16 }}>Hot leads across all stages</div>
      {HOT_STAGES.map(stage => {
        const stageProspects = prospects.filter(p => p.status === stage)
        const cfg = STAGE_CONFIG[stage]
        return (
          <div key={stage} style={{ marginBottom: 24 }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 10,
              paddingBottom: 8,
              borderBottom: `2px solid ${cfg.color}44`,
            }}>
              <span style={{ fontSize: 16 }}>{cfg.emoji}</span>
              <span style={{ fontSize: 13, fontWeight: 700, color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{cfg.label}</span>
              <span style={{
                fontSize: 11,
                padding: '1px 7px',
                borderRadius: 10,
                backgroundColor: cfg.color + '22',
                color: cfg.color,
                fontWeight: 700,
              }}>{stageProspects.length}</span>
            </div>

            {stageProspects.length === 0 ? (
              <div style={{ color: '#4a5568', fontSize: 12, paddingLeft: 4, paddingBottom: 4 }}>No leads in this stage</div>
            ) : (
              stageProspects.map(p => (
                <div key={p.id} style={{
                  backgroundColor: '#0d1526',
                  borderRadius: 10,
                  padding: '12px 14px',
                  marginBottom: 8,
                  border: `1px solid ${cfg.color}33`,
                }}>
                  <div style={{ marginBottom: 8 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9' }}>{p.business_name}</div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{p.city}{p.province ? `, ${p.province}` : ''}</div>
                    {p.notes && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4, fontStyle: 'italic' }}>{p.notes}</div>}
                  </div>
                  {/* Quick status update */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {HOT_STAGES.filter(s => s !== stage).map(s => {
                      const c = STAGE_CONFIG[s]
                      return (
                        <button
                          key={s}
                          onClick={() => updateStatus(p.id, s)}
                          disabled={updating === p.id}
                          style={{
                            padding: '4px 10px',
                            borderRadius: 6,
                            border: `1px solid ${c.color}44`,
                            backgroundColor: c.color + '11',
                            color: c.color,
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          → {c.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        )
      })}
    </div>
  )
}
