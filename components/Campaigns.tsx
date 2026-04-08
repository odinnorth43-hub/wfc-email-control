'use client'

import { useEffect, useState } from 'react'
import { supabase, Campaign } from '@/lib/supabase'

export default function Campaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from('campaigns').select('*').order('created_at', { ascending: false })
      setCampaigns(data || [])
      setLoading(false)
    }
    load()
  }, [])

  const statusColors: Record<string, { bg: string; text: string }> = {
    draft: { bg: '#64748b22', text: '#94a3b8' },
    active: { bg: '#22C55E22', text: '#4ade80' },
    paused: { bg: '#eab30822', text: '#fbbf24' },
    completed: { bg: '#3b82f622', text: '#60a5fa' },
  }

  if (loading) return <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Loading...</div>

  return (
    <div style={{ padding: 16 }}>
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>{campaigns.length} campaign{campaigns.length !== 1 ? 's' : ''}</div>
      {campaigns.map(c => {
        const replyRate = c.sent_count > 0 ? ((c.reply_count / c.sent_count) * 100).toFixed(1) : '0.0'
        const sc = statusColors[c.status] || statusColors.draft
        return (
          <div key={c.id} style={{
            backgroundColor: '#0d1526',
            borderRadius: 12,
            marginBottom: 10,
            border: '1px solid #1a2340',
            overflow: 'hidden',
          }}>
            <div onClick={() => setExpanded(expanded === c.id ? null : c.id)} style={{ padding: '14px', cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div style={{ flex: 1, minWidth: 0, marginRight: 8 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#f1f5f9', marginBottom: 3 }}>{c.name}</div>
                  <div style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>{c.subject}</div>
                </div>
                <span style={{
                  fontSize: 10,
                  padding: '3px 8px',
                  borderRadius: 6,
                  fontWeight: 700,
                  backgroundColor: sc.bg,
                  color: sc.text,
                  flexShrink: 0,
                }}>{c.status}</span>
              </div>

              {/* Stats Row */}
              <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#3b82f6' }}>{c.sent_count}</div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>Sent</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#eab308' }}>{c.reply_count}</div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>Replies</div>
                </div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: '#22C55E' }}>{replyRate}%</div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>Reply Rate</div>
                </div>
                <div style={{ marginLeft: 'auto', color: '#4a5568', fontSize: 14, alignSelf: 'center' }}>
                  {expanded === c.id ? '▲' : '▼'}
                </div>
              </div>
            </div>

            {/* Expanded */}
            {expanded === c.id && (
              <div style={{ padding: '0 14px 14px', borderTop: '1px solid #1a2340' }}>
                <div style={{ paddingTop: 12 }}>
                  <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Subject</div>
                  <div style={{ fontSize: 14, color: '#e2e8f0', marginBottom: 12 }}>{c.subject}</div>
                  {c.body && (
                    <>
                      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Body</div>
                      <div style={{ fontSize: 13, color: '#94a3b8', whiteSpace: 'pre-wrap', backgroundColor: '#0A0F1E', borderRadius: 8, padding: 10 }}>{c.body}</div>
                    </>
                  )}
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 10 }}>Created: {new Date(c.created_at).toLocaleDateString()}</div>
                </div>
              </div>
            )}
          </div>
        )
      })}

      {campaigns.length === 0 && (
        <div style={{ textAlign: 'center', padding: 60, color: '#64748b' }}>No campaigns yet</div>
      )}
    </div>
  )
}
