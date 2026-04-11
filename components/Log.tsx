'use client'

import { useEffect, useState } from 'react'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

interface LogEntry {
  id: string
  sent_at: string
  status: string
  prospect_id: string
  campaign_id: string
}

export default function Log() {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const url = `${SUPABASE_URL}/rest/v1/email_logs?select=id,sent_at,status,prospect_id,campaign_id&order=sent_at.desc&limit=50`
        const res = await fetch(url, {
          headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        setLogs(data)
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : String(e))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div style={{ color: '#22C55E' }}>Loading...</div></div>

  if (error) return (
    <div style={{ padding: 16 }}>
      <div style={{ backgroundColor: '#1a0a0a', border: '1px solid #ef4444', borderRadius: 10, padding: 14 }}>
        <div style={{ color: '#ef4444', fontWeight: 700 }}>Failed to load log</div>
        <div style={{ color: '#94a3b8', fontSize: 12, marginTop: 4 }}>{error}</div>
      </div>
    </div>
  )

  if (logs.length === 0) return (
    <div style={{ padding: 24, textAlign: 'center' }}>
      <div style={{ fontSize: 36, marginBottom: 12 }}>📋</div>
      <div style={{ color: '#475569', fontSize: 14 }}>No email activity yet</div>
    </div>
  )

  return (
    <div style={{ padding: 16 }}>
      <div style={{ fontSize: 13, color: '#64748b', marginBottom: 12 }}>Last {logs.length} email events</div>
      {logs.map(log => (
        <div key={log.id} style={{ backgroundColor: '#0d1526', borderRadius: 10, padding: '10px 14px', marginBottom: 8, border: '1px solid #1a2340' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#22C55E', fontWeight: 600 }}>{log.status}</span>
            <span style={{ fontSize: 11, color: '#475569' }}>{new Date(log.sent_at).toLocaleDateString()}</span>
          </div>
          <div style={{ fontSize: 11, color: '#334155', marginTop: 4 }}>ID: {log.prospect_id?.slice(0, 8)}...</div>
        </div>
      ))}
    </div>
  )
}
