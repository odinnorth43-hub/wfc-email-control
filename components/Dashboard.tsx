'use client'

import { useEffect, useState } from 'react'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

async function countQuery(filter: string): Promise<number> {
  const url = `${SUPABASE_URL}/rest/v1/prospects?select=id${filter ? '&' + filter : ''}`
  const res = await fetch(url, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      Prefer: 'count=exact',
      Range: '0-0',
    },
  })
  const range = res.headers.get('content-range') // e.g. "0-0/145230"
  if (range) {
    const total = range.split('/')[1]
    return parseInt(total, 10) || 0
  }
  return 0
}

interface Stats {
  total: number
  withEmail: number
  canada: number
  usa: number
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [total, withEmail, canada, usa] = await Promise.all([
          countQuery(''),
          countQuery('email=neq.'),
          countQuery('country=eq.Canada'),
          countQuery('country=eq.USA'),
        ])
        setStats({ total, withEmail, canada, usa })
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e)
        console.error('Dashboard load error:', msg)
        setError(msg)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
        <div style={{ color: '#22C55E', fontSize: 14 }}>Loading stats...</div>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div style={{ padding: 20 }}>
        <div style={{ backgroundColor: '#1a0a0a', border: '1px solid #ef4444', borderRadius: 12, padding: 16 }}>
          <div style={{ color: '#ef4444', fontWeight: 700, marginBottom: 8 }}>Failed to load dashboard</div>
          <div style={{ color: '#94a3b8', fontSize: 12 }}>{error || 'Unknown error'}</div>
        </div>
      </div>
    )
  }

  const cards = [
    { label: 'Total Prospects', value: stats.total.toLocaleString(), color: '#3b82f6', emoji: '📊' },
    { label: 'With Email', value: stats.withEmail.toLocaleString(), color: '#22C55E', emoji: '✉️' },
    { label: 'Canada', value: stats.canada.toLocaleString(), color: '#ef4444', emoji: '🍁' },
    { label: 'USA', value: stats.usa.toLocaleString(), color: '#3b82f6', emoji: '🇺🇸' },
  ]

  const emailPct = stats.total > 0 ? Math.round((stats.withEmail / stats.total) * 100) : 0

  return (
    <div style={{ padding: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
        {cards.map(card => (
          <div key={card.label} style={{
            backgroundColor: '#0d1526',
            borderRadius: 12,
            padding: '16px',
            border: `1px solid ${card.color}33`,
          }}>
            <div style={{ fontSize: 22, marginBottom: 6 }}>{card.emoji}</div>
            <div style={{ fontSize: 30, fontWeight: 800, color: card.color, lineHeight: 1 }}>
              {card.value}
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>{card.label}</div>
          </div>
        ))}
      </div>

      {/* Email coverage */}
      <div style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 16, marginBottom: 16, border: '1px solid #1a2340' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Email Coverage
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 12, color: '#cbd5e1' }}>Prospects with email</span>
          <span style={{ fontSize: 12, color: '#22C55E', fontWeight: 700 }}>{emailPct}%</span>
        </div>
        <div style={{ height: 8, backgroundColor: '#1a2340', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${emailPct}%`, backgroundColor: '#22C55E', borderRadius: 4, transition: 'width 0.6s ease' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
          <span style={{ fontSize: 11, color: '#475569' }}>{stats.withEmail.toLocaleString()} have email</span>
          <span style={{ fontSize: 11, color: '#475569' }}>{(stats.total - stats.withEmail).toLocaleString()} missing</span>
        </div>
      </div>

      {/* Geographic split */}
      <div style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 16, border: '1px solid #1a2340' }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Geographic Split
        </div>
        {[
          { label: '🍁 Canada', count: stats.canada, color: '#ef4444' },
          { label: '🇺🇸 USA', count: stats.usa, color: '#3b82f6' },
        ].map(({ label, count, color }) => {
          const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0
          return (
            <div key={label} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontSize: 12, color: '#cbd5e1' }}>{label}</span>
                <span style={{ fontSize: 12, color, fontWeight: 700 }}>{count.toLocaleString()} ({pct}%)</span>
              </div>
              <div style={{ height: 6, backgroundColor: '#1a2340', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, backgroundColor: color, borderRadius: 3 }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
