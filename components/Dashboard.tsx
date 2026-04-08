'use client'

import { useEffect, useState } from 'react'
import { supabase, Prospect, EmailLog, ProspectStatus, STATUS_LABELS } from '@/lib/supabase'

interface Stats {
  total: number
  new: number
  contacted: number
  replied: number
  call_booked: number
  closed: number
  lost: number
}

interface RecentLog extends EmailLog {
  prospects: { business_name: string; email: string }
  campaigns: { name: string }
}

const STAT_CARDS = [
  { key: 'total', label: 'Total Prospects', color: '#64748b', emoji: '📊' },
  { key: 'contacted', label: 'Contacted', color: '#3b82f6', emoji: '📬' },
  { key: 'replied', label: 'Replied', color: '#eab308', emoji: '💬' },
  { key: 'call_booked', label: 'Calls Booked', color: '#a855f7', emoji: '📞' },
  { key: 'closed', label: 'Closed', color: '#22C55E', emoji: '✅' },
  { key: 'lost', label: 'Lost', color: '#ef4444', emoji: '❌' },
]

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({ total: 0, new: 0, contacted: 0, replied: 0, call_booked: 0, closed: 0, lost: 0 })
  const [recentLogs, setRecentLogs] = useState<RecentLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: prospects }, { data: logs }] = await Promise.all([
        supabase.from('prospects').select('status'),
        supabase.from('email_logs').select('*, prospects(business_name, email), campaigns(name)').order('sent_at', { ascending: false }).limit(10),
      ])

      if (prospects) {
        const s: Stats = { total: prospects.length, new: 0, contacted: 0, replied: 0, call_booked: 0, closed: 0, lost: 0 }
        prospects.forEach((p: { status: ProspectStatus }) => { s[p.status] = (s[p.status] || 0) + 1 })
        setStats(s)
      }
      if (logs) setRecentLogs(logs as RecentLog[])
      setLoading(false)
    }
    load()
  }, [])

  const funnelStages = [
    { key: 'contacted', label: 'Contacted', color: '#3b82f6' },
    { key: 'replied', label: 'Replied', color: '#eab308' },
    { key: 'call_booked', label: 'Calls Booked', color: '#a855f7' },
    { key: 'closed', label: 'Closed', color: '#22C55E' },
  ]
  const maxVal = Math.max(...funnelStages.map(s => stats[s.key as keyof Stats] as number), 1)

  if (loading) return <LoadingState />

  return (
    <div style={{ padding: '16px' }}>
      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
        {STAT_CARDS.map(card => {
          const val = card.key === 'total' ? stats.total : stats[card.key as keyof Stats] as number
          return (
            <div key={card.key} style={{
              backgroundColor: '#0d1526',
              borderRadius: 12,
              padding: '14px 16px',
              border: `1px solid ${card.color}22`,
            }}>
              <div style={{ fontSize: 20, marginBottom: 4 }}>{card.emoji}</div>
              <div style={{ fontSize: 28, fontWeight: 800, color: card.color }}>{val}</div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{card.label}</div>
            </div>
          )
        })}
      </div>

      {/* Conversion Funnel */}
      <div style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 16, marginBottom: 20, border: '1px solid #1a2340' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', marginBottom: 14, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Conversion Funnel</div>
        {funnelStages.map(stage => {
          const val = stats[stage.key as keyof Stats] as number
          const pct = stats.total > 0 ? Math.round((val / stats.total) * 100) : 0
          const barWidth = maxVal > 0 ? (val / maxVal) * 100 : 0
          return (
            <div key={stage.key} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: '#cbd5e1' }}>{stage.label}</span>
                <span style={{ fontSize: 12, color: stage.color, fontWeight: 700 }}>{val} ({pct}%)</span>
              </div>
              <div style={{ height: 6, backgroundColor: '#1a2340', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${barWidth}%`, backgroundColor: stage.color, borderRadius: 3, transition: 'width 0.5s ease' }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Recent Activity */}
      <div style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 16, border: '1px solid #1a2340' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', marginBottom: 14, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recent Activity</div>
        {recentLogs.length === 0 ? (
          <div style={{ color: '#4a5568', textAlign: 'center', padding: '20px 0', fontSize: 13 }}>No activity yet</div>
        ) : recentLogs.map(log => (
          <div key={log.id} style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '10px 0',
            borderBottom: '1px solid #1a2340',
          }}>
            <div style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: '#22C55E',
              marginTop: 5,
              flexShrink: 0,
            }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {log.prospects?.business_name || 'Unknown'}
              </div>
              <div style={{ fontSize: 11, color: '#64748b' }}>{log.campaigns?.name || '—'}</div>
            </div>
            <div style={{ textAlign: 'right', flexShrink: 0 }}>
              <LogStatusBadge status={log.status} />
              <div style={{ fontSize: 10, color: '#4a5568', marginTop: 2 }}>{formatTime(log.sent_at)}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function LogStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    sent: '#3b82f6',
    delivered: '#22C55E',
    bounced: '#ef4444',
    replied: '#eab308',
    opened: '#a855f7',
  }
  return (
    <span style={{
      fontSize: 10,
      padding: '2px 6px',
      borderRadius: 4,
      backgroundColor: (colors[status] || '#64748b') + '22',
      color: colors[status] || '#94a3b8',
      fontWeight: 600,
    }}>{status}</span>
  )
}

function formatTime(ts: string) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const diff = now.getTime() - d.getTime()
  if (diff < 60000) return 'just now'
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
  return d.toLocaleDateString()
}

function LoadingState() {
  return (
    <div style={{ padding: 16 }}>
      {[...Array(6)].map((_, i) => (
        <div key={i} style={{ backgroundColor: '#0d1526', borderRadius: 12, height: 80, marginBottom: 10, opacity: 0.5 + (i * 0.05) }} />
      ))}
    </div>
  )
}
