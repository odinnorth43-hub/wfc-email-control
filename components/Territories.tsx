'use client'

import { useEffect, useState } from 'react'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const CA_PROVINCES = ['BC', 'AB', 'SK', 'MB', 'ON', 'QC', 'NB', 'NS', 'PE', 'NL', 'YT', 'NT', 'NU']
const US_STATES = ['CA', 'TX', 'FL', 'NY', 'IL', 'PA', 'OH', 'GA', 'NC', 'MI', 'NJ', 'VA', 'WA', 'AZ', 'MA', 'TN', 'IN', 'MO', 'MD', 'WI', 'CO', 'MN', 'SC', 'AL', 'LA', 'KY', 'OR', 'OK', 'CT', 'UT', 'IA', 'NV', 'AR', 'MS', 'KS', 'NE', 'NM', 'ID', 'WV', 'HI', 'NH', 'ME', 'MT', 'RI', 'DE', 'SD', 'ND', 'AK', 'VT', 'WY']

interface TerritoryRow {
  province: string
  country: string
  total: number
  withEmail: number
}

async function countForProvince(province: string, withEmailOnly: boolean): Promise<number> {
  const emailFilter = withEmailOnly ? '&email=neq.' : ''
  const url = `${SUPABASE_URL}/rest/v1/prospects?select=id&province=eq.${encodeURIComponent(province)}${emailFilter}`
  const res = await fetch(url, {
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      Prefer: 'count=exact',
      Range: '0-0',
    },
  })
  const range = res.headers.get('content-range')
  return range ? parseInt(range.split('/')[1], 10) || 0 : 0
}

export default function Territories() {
  const [rows, setRows] = useState<TerritoryRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'Canada' | 'USA'>('Canada')

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const provinces = tab === 'Canada' ? CA_PROVINCES : US_STATES
        // Batch requests: do total + email counts in parallel
        const results = await Promise.all(
          provinces.map(async (prov) => {
            const [total, withEmail] = await Promise.all([
              countForProvince(prov, false),
              countForProvince(prov, true),
            ])
            return { province: prov, country: tab, total, withEmail }
          })
        )
        // Filter out zeros and sort by total desc
        setRows(results.filter(r => r.total > 0).sort((a, b) => b.total - a.total))
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e)
        console.error('Territories load error:', msg)
        setError(msg)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [tab])

  return (
    <div style={{ padding: 16 }}>
      {/* Tab selector */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {(['Canada', 'USA'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex: 1, padding: '8px 0', borderRadius: 8, border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: 13,
            backgroundColor: tab === t ? '#22C55E' : '#0d1526',
            color: tab === t ? '#000' : '#64748b',
          }}>{t === 'Canada' ? '🍁 Canada' : '🇺🇸 USA'}</button>
        ))}
      </div>

      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
          <div style={{ color: '#22C55E', fontSize: 14 }}>Loading territories...</div>
        </div>
      )}

      {error && (
        <div style={{ backgroundColor: '#1a0a0a', border: '1px solid #ef4444', borderRadius: 10, padding: 14 }}>
          <div style={{ color: '#ef4444', fontWeight: 700 }}>Failed to load</div>
          <div style={{ color: '#94a3b8', fontSize: 12, marginTop: 4 }}>{error}</div>
        </div>
      )}

      {!loading && !error && rows.length === 0 && (
        <div style={{ textAlign: 'center', color: '#475569', padding: '40px 0', fontSize: 14 }}>
          No data found for {tab}
        </div>
      )}

      {!loading && !error && rows.map(row => {
        const emailPct = row.total > 0 ? Math.round((row.withEmail / row.total) * 100) : 0
        return (
          <div key={row.province} style={{ backgroundColor: '#0d1526', borderRadius: 12, padding: 14, marginBottom: 10, border: '1px solid #1a2340' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#e2e8f0' }}>{row.province}</div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 20, fontWeight: 800, color: '#3b82f6' }}>{row.total.toLocaleString()}</div>
                <div style={{ fontSize: 10, color: '#64748b' }}>prospects</div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>✉️ With email</span>
              <span style={{ fontSize: 12, color: '#22C55E', fontWeight: 600 }}>{row.withEmail.toLocaleString()} ({emailPct}%)</span>
            </div>
            <div style={{ height: 5, backgroundColor: '#1a2340', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${emailPct}%`, backgroundColor: '#22C55E', borderRadius: 3 }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
