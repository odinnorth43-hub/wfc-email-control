'use client'

import { useEffect, useState } from 'react'
import { supabase, Prospect, ProspectStatus, STATUS_COLORS, STATUS_LABELS } from '@/lib/supabase'

const PIPELINE_STAGES: ProspectStatus[] = ['replied', 'call_booked', 'closed', 'lost']

const STAGE_CONFIG = {
  replied: { emoji: '💬', label: 'Replied', color: '#eab308' },
  call_booked: { emoji: '📞', label: 'Call Booked', color: '#a855f7' },
  closed: { emoji: '✅', label: 'Closed', color: '#22C55E' },
  lost: { emoji: '❌', label: 'Lost', color: '#ef4444' },
}

const NEXT_STAGE: Partial<Record<ProspectStatus, ProspectStatus>> = {
  replied: 'call_booked',
  call_booked: 'closed',
}

export default function Pipeline() {
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  const load = async () => {
    const { data } = await supabase
      .from('prospects')
      .select('*')
      .in('status', PIPELINE_STAGES)
      .order('updated_at', { ascending: false })
    if (data) setProspects(data as Prospect[])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const moveStage = async (id: string, status: ProspectStatus) => {
    setUpdating(id)
    await supabase.from('prospects').update({ status }).eq('id', id)
    await load()
    setUpdating(null)
  }

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
      <div style={{ color: '#22C55E', fontSize: 14 }}>Loading...</div>
    </div>
  )

  return (
    <div style={{ padding: '16px' }}>
      <div style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0', marginBottom: 16 }}>🔁 Pipeline</div>
      {PIPELINE_STAGES.map(stage => {
        const cfg = STAGE_CONFIG[stage as keyof typeof STAGE_CONFIG]
        const stageProspects = prospects.filter(p => p.status === stage)
        const nextStage = NEXT_STAGE[stage]
        return (
          <div key={stage} style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <span style={{ fontSize: 16 }}>{cfg.emoji}</span>
              <span style={{ fontSize: 14, fontWeight: 700, color: cfg.color }}>{cfg.label}</span>
              <span style={{ fontSize: 12, color: '#64748b' }}>({stageProspects.length})</span>
            </div>
            {stageProspects.length === 0 ? (
              <div style={{ fontSize: 12, color: '#334155', padding: '12px 0', textAlign: 'center', border: '1px dashed #1a2340', borderRadius: 10 }}>Empty</div>
            ) : stageProspects.map(p => (
              <div key={p.id} style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 14, marginBottom: 10, border: `1px solid ${cfg.color}22` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0' }}>{p.business_name}</div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                      {p.municipality || p.city}
                      {p.google_reviews != null && <span> · ⭐ {p.google_reviews}</span>}
                    </div>
                    {p.assigned_salesman && (
                      <div style={{ fontSize: 11, color: '#22C55E', marginTop: 2 }}>{p.assigned_salesman}</div>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {nextStage && (
                      <button
                        onClick={() => moveStage(p.id, nextStage)}
                        disabled={updating === p.id}
                        style={{
                          fontSize: 11, padding: '5px 10px', borderRadius: 8,
                          backgroundColor: STATUS_COLORS[nextStage] + '22',
                          border: `1px solid ${STATUS_COLORS[nextStage]}`,
                          color: STATUS_COLORS[nextStage],
                          cursor: 'pointer', fontWeight: 600,
                        }}
                      >
                        → {STATUS_LABELS[nextStage]}
                      </button>
                    )}
                    <button
                      onClick={() => moveStage(p.id, 'lost')}
                      disabled={updating === p.id || stage === 'lost'}
                      style={{
                        fontSize: 11, padding: '5px 10px', borderRadius: 8,
                        backgroundColor: stage === 'lost' ? 'transparent' : '#ef444422',
                        border: `1px solid ${stage === 'lost' ? '#1a2340' : '#ef4444'}`,
                        color: stage === 'lost' ? '#334155' : '#ef4444',
                        cursor: stage === 'lost' ? 'default' : 'pointer',
                      }}
                    >
                      Lost
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}
