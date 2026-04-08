'use client'

import { useEffect, useState } from 'react'
import { supabase, EmailLog } from '@/lib/supabase'

interface FullLog {
  id: string
  prospect_id: string
  campaign_id: string
  sent_at: string
  status: string
  notes: string | null
  prospects: { business_name: string } | null
  campaigns: { name: string } | null
}

const LOG_STATUSES = ['all', 'sent', 'delivered', 'bounced', 'replied', 'opened']

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  sent: { bg: '#3b82f622', text: '#60a5fa' },
  delivered: { bg: '#22C55E22', text: '#4ade80' },
  bounced: { bg: '#ef444422', text: '#f87171' },
  replied: { bg: '#eab30822', text: '#fbbf24' },
  opened: { bg: '#a855f722', text: '#c084fc' },
}

export default function Log() {
  const [logs, setLogs] = useState<FullLog[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 30

  useEffect(() => {
    async function load() {
      setLoading(true)
      let q = supabase
        .from('email_logs')
        .select('*, prospects(business_name), campaigns(name)')
        .order('sent_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1)
      if (filter !== 'all') q = q.eq('status', filter)
      const { data } = await q
      setLogs((data || []) as FullLog[])
      setLoading(false)
    }
    load()
  }, [filter, page])

  function formatTime(ts: string) {
    if (!ts) return ''
    const d = new Date(ts)
    return d.toLocaleString()
  }

  return (
    <div style={{ padding: 16 }}>
      {/* Filter */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {LOG_STATUSES.map(s => {
          const active = filter === s
          const sc = s !== 'all' ? STATUS_COLORS[s] : { bg: '#22C55E22', text: '#4ade80' }
          return (
            <button
              key={s}
              onClick={() => { setFilter(s); setPage(0) }}
              style={{
                padding: '5px 12px',
                borderRadius: 20,
                border: active ? 'none' : '1px solid #1a2340',
                backgroundColor: active ? (sc?.bg || '#22C55E22') : '#0d1526',
                color: active ? (sc?.text || '#4ade80') : '#64748b',
                fontSize: 12,
                fontWeight: active ? 700 : 400,
                cursor: 'pointer',
              }}
            >{s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}</button>
          )
        })}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading...</div>
      ) : logs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#64748b' }}>No logs found</div>
      ) : (
        <div style={{ backgroundColor: '#0d1526', borderRadius: 12, border: '1px solid #1a2340', overflow: 'hidden' }}>
          {logs.map((log, i) => {
            const sc = STATUS_COLORS[log.status] || { bg: '#64748b22', text: '#94a3b8' }
            return (
              <div key={log.id} style={{
                padding: '12px 14px',
                borderBottom: i < logs.length - 1 ? '1px solid #1a2340' : 'none',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0' }}>
                    {log.prospects?.business_name || 'Unknown'}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 1 }}>
                    {log.campaigns?.name || '—'}
                  </div>
                  {log.notes && (
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3, fontStyle: 'italic' }}>{log.notes}</div>
                  )}
                </div>
                <div style={{ flexShrink: 0, textAlign: 'right' }}>
                  <span style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    borderRadius: 5,
                    backgroundColor: sc.bg,
                    color: sc.text,
                    fontWeight: 700,
                    display: 'block',
                    marginBottom: 3,
                  }}>{log.status}</span>
                  <div style={{ fontSize: 10, color: '#4a5568' }}>{formatTime(log.sent_at)}</div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 16 }}>
        {page > 0 && (
          <button onClick={() => setPage(p => p - 1)} style={pageBtnStyle}>← Prev</button>
        )}
        {logs.length === PAGE_SIZE && (
          <button onClick={() => setPage(p => p + 1)} style={pageBtnStyle}>Next →</button>
        )}
      </div>
    </div>
  )
}

const pageBtnStyle: React.CSSProperties = {
  padding: '8px 14px',
  borderRadius: 8,
  border: '1px solid #1a2340',
  backgroundColor: '#1a2340',
  color: '#f1f5f9',
  cursor: 'pointer',
  fontSize: 13,
}
