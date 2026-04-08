'use client'

import { useEffect, useState } from 'react'
import { supabase, Prospect, EmailLog, ProspectStatus } from '@/lib/supabase'

interface Stats {
  total: number
  new: number
  contacted: number
  replied: number
  call_booked: number
  closed: number
  lost: number
  visited: number
  hot_leads: number
}

interface RecentLog extends EmailLog {
  prospects: { business_name: string; email: string }
  campaigns: { name: string }
}

function LoadingState() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
      <div style={{ color: '#22C55E', fontSize: 14 }}>Loading...</div>
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats>({ total: 0, new: 0, contacted: 0, replied: 0, call_booked: 0, closed: 0, lost: 0, visited: 0, hot_leads: 0 })
  const [recentLogs, setRecentLogs] = useState<RecentLog[]>([])
  const [hotOpps, setHotOpps] = useState<Prospect[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const [{ data: prospects }, { data: logs }] = await Promise.all([
        supabase.from('prospects').select('*'),
        supabase.from('email_logs').select('*, prospects(business_name, email), campaigns(name)').order('sent_at', { ascending: false }).limit(10),
      ])

      if (prospects) {
        const s: Stats = { total: prospects.length, new: 0, contacted: 0, replied: 0, call_booked: 0, closed: 0, lost: 0, visited: 0, hot_leads: 0 }
        const opps: Prospect[] = []
        prospects.forEach((p: Prospect) => {
          s[p.status as keyof Stats] = ((s[p.status as keyof Stats] as number) || 0) + 1
          if (p.visit_status) s.visited++
          if (p.visit_status === 'accepted' || p.visit_status === 'very_interested') s.hot_leads++
          // Hot opportunity: own reviews < any competitor reviews
          const comps = p.competitors || []
          if (comps.length > 0 && p.google_reviews != null) {
            const minComp = Math.min(...comps.map(c => c.google_reviews))
            if (p.google_reviews < minComp) {
              opps.push({ ...p, _gap: minComp - p.google_reviews } as Prospect & { _gap: number })
            }
          }
        })
        s.total = prospects.length
        setStats(s)
        opps.sort((a, b) => ((b as Prospect & { _gap: number })._gap || 0) - ((a as Prospect & { _gap: number })._gap || 0))
        setHotOpps(opps.slice(0, 5))
      }
      if (logs) setRecentLogs(logs as RecentLog[])
      setLoading(false)
    }
    load()
  }, [])

  const funnelStages = [
    { key: 'new', label: 'New', color: '#64748b' },
    { key: 'contacted', label: 'Contacted', color: '#3b82f6' },
    { key: 'replied', label: 'Replied', color: '#eab308' },
    { key: 'call_booked', label: 'Call Booked', color: '#a855f7' },
    { key: 'closed', label: 'Closed', color: '#22C55E' },
  ]

  if (loading) return <LoadingState />

  const topStatCards = [
    { label: 'Total Prospects', value: stats.total, color: '#64748b', emoji: '📊' },
    { label: 'Visited', value: stats.visited, color: '#3b82f6', emoji: '🗺️' },
    { label: 'Hot Leads', value: stats.hot_leads, color: '#f97316', emoji: '🔥' },
    { label: 'Closed', value: stats.closed, color: '#22C55E', emoji: '✅' },
  ]

  return (
    <div style={{ padding: '16px' }}>
      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
        {topStatCards.map(card => (
          <div key={card.label} style={{
            backgroundColor: '#0d1526',
            borderRadius: 12,
            padding: '14px 16px',
            border: `1px solid ${card.color}22`,
          }}>
            <div style={{ fontSize: 20, marginBottom: 4 }}>{card.emoji}</div>
            <div style={{ fontSize: 28, fontWeight: 800, color: card.color }}>{card.value}</div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{card.label}</div>
          </div>
        ))}
      </div>

      {/* Conversion Funnel */}
      <div style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 16, marginBottom: 20, border: '1px solid #1a2340' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', marginBottom: 14, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Conversion Funnel</div>
        {funnelStages.map(stage => {
          const val = stats[stage.key as keyof Stats] as number
          const pct = stats.total > 0 ? Math.round((val / stats.total) * 100) : 0
          return (
            <div key={stage.key} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: '#cbd5e1' }}>{stage.label}</span>
                <span style={{ fontSize: 12, color: stage.color, fontWeight: 700 }}>{val} ({pct}%)</span>
              </div>
              <div style={{ height: 6, backgroundColor: '#1a2340', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, backgroundColor: stage.color, borderRadius: 3, transition: 'width 0.5s ease' }} />
              </div>
            </div>
          )
        })}
      </div>

      {/* Hot Opportunities */}
      {hotOpps.length > 0 && (
        <div style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 16, marginBottom: 20, border: '1px solid #f9731622' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#f97316', marginBottom: 14, textTransform: 'uppercase', letterSpacing: '0.05em' }}>🔥 Hot Opportunities</div>
          {hotOpps.map(p => {
            const comps = p.competitors || []
            const minComp = comps.length > 0 ? Math.min(...comps.map(c => c.google_reviews)) : 0
            const topComp = comps.find(c => c.google_reviews === minComp)
            const gap = minComp - (p.google_reviews || 0)
            return (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #1a2340' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>{p.business_name}</div>
                  <div style={{ fontSize: 11, color: '#94a3b8' }}>{p.municipality || p.city} · ⭐ {p.google_reviews} reviews</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 700 }}>-{gap} vs</div>
                  <div style={{ fontSize: 10, color: '#64748b' }}>{topComp?.name?.substring(0, 15)}...</div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Recent Activity */}
      <div style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 16, border: '1px solid #1a2340' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', marginBottom: 14, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recent Activity</div>
        {recentLogs.length === 0 ? (
          <div style={{ fontSize: 13, color: '#475569', textAlign: 'center', padding: '20px 0' }}>No activity yet</div>
        ) : recentLogs.map(log => (
          <div key={log.id} style={{ padding: '8px 0', borderBottom: '1px solid #1a2340' }}>
            <div style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 500 }}>{log.prospects?.business_name}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
              <span style={{ fontSize: 11, color: '#64748b' }}>{log.campaigns?.name}</span>
              <span style={{ fontSize: 11, color: '#22C55E' }}>{log.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
