'use client'

import { useEffect, useState, useCallback } from 'react'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const PAGE_SIZE = 25

const CA_PROVINCES = ['BC', 'AB', 'SK', 'MB', 'ON', 'QC', 'NB', 'NS', 'PE', 'NL', 'YT', 'NT', 'NU']
const US_STATES = ['AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY']

interface Prospect {
  id: string
  business_name: string
  email: string | null
  city: string | null
  province: string | null
  country: string | null
  phone: string | null
  google_reviews: number | null
  created_at: string
}

function buildUrl(search: string, province: string, country: string, page: number): string {
  const params = new URLSearchParams()
  params.set('select', 'id,business_name,email,city,province,country,phone,google_reviews,created_at')
  params.set('order', 'created_at.desc')
  params.set('limit', String(PAGE_SIZE))
  params.set('offset', String(page * PAGE_SIZE))

  if (country === 'Canada') params.set('country', 'eq.Canada')
  else if (country === 'USA') params.set('country', 'eq.USA')

  if (province) params.set('province', `eq.${province}`)

  if (search.trim()) {
    // Use ilike for search across fields - OR filter via PostgREST syntax
    const q = search.trim()
    return `${SUPABASE_URL}/rest/v1/prospects?select=id,business_name,email,city,province,country,phone,google_reviews,created_at&order=created_at.desc&limit=${PAGE_SIZE}&offset=${page * PAGE_SIZE}` +
      (country === 'Canada' ? '&country=eq.Canada' : country === 'USA' ? '&country=eq.USA' : '') +
      (province ? `&province=eq.${encodeURIComponent(province)}` : '') +
      `&or=(business_name.ilike.*${encodeURIComponent(q)}*,city.ilike.*${encodeURIComponent(q)}*,email.ilike.*${encodeURIComponent(q)},phone.ilike.*${encodeURIComponent(q)}*)`
  }

  return `${SUPABASE_URL}/rest/v1/prospects?${params.toString()}`
}

function buildCountUrl(search: string, province: string, country: string): string {
  const base = buildUrl(search, province, country, 0)
  // Replace limit/offset for count query
  return base.replace(/&limit=\d+&offset=\d+/, '').replace(/\?limit=\d+&offset=\d+&?/, '?')
}

export default function Prospects() {
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [province, setProvince] = useState('')
  const [country, setCountry] = useState('All')

  const headers = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
  }

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const dataUrl = buildUrl(search, province, country, page)
      const countUrl = buildCountUrl(search, province, country)

      const [dataRes, countRes] = await Promise.all([
        fetch(dataUrl, { headers }),
        fetch(countUrl, {
          headers: { ...headers, Prefer: 'count=exact', Range: '0-0' },
        }),
      ])

      if (!dataRes.ok) throw new Error(`HTTP ${dataRes.status}: ${await dataRes.text()}`)

      const data = await dataRes.json()
      const range = countRes.headers.get('content-range')
      const totalCount = range ? parseInt(range.split('/')[1], 10) || 0 : data.length

      setProspects(data)
      setTotal(totalCount)
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      console.error('Prospects load error:', msg)
      setError(msg)
    } finally {
      setLoading(false)
    }
  }, [search, province, country, page])

  useEffect(() => { load() }, [load])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  const inputStyle = {
    backgroundColor: '#0d1526', border: '1px solid #1a2340', color: '#e2e8f0',
    borderRadius: 8, padding: '9px 12px', fontSize: 13, width: '100%',
    boxSizing: 'border-box' as const,
  }
  const selectStyle = { ...inputStyle, color: '#94a3b8', cursor: 'pointer' }

  return (
    <div style={{ padding: 16 }}>
      {/* Search */}
      <form onSubmit={e => { e.preventDefault(); setSearch(searchInput); setPage(0) }} style={{ marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            type="text"
            placeholder="Search name, city, email..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            style={{ ...inputStyle, flex: 1 }}
          />
          <button type="submit" style={{
            backgroundColor: '#22C55E', color: '#000', border: 'none',
            borderRadius: 8, padding: '0 14px', fontWeight: 700, cursor: 'pointer', fontSize: 13,
          }}>Go</button>
        </div>
      </form>

      {/* Filters */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <select value={country} onChange={e => { setCountry(e.target.value); setProvince(''); setPage(0) }} style={selectStyle}>
          <option value="All">All Countries</option>
          <option value="Canada">🍁 Canada</option>
          <option value="USA">🇺🇸 USA</option>
        </select>
        <select value={province} onChange={e => { setProvince(e.target.value); setPage(0) }} style={selectStyle}>
          <option value="">All Provinces</option>
          {country !== 'USA' && CA_PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
          {country !== 'Canada' && US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Count */}
      <div style={{ fontSize: 12, color: '#64748b', marginBottom: 12 }}>
        {loading ? 'Loading...' : `${total.toLocaleString()} prospects`}
        {search && ` matching "${search}"`}
        {province && ` in ${province}`}
      </div>

      {/* Error */}
      {error && (
        <div style={{ backgroundColor: '#1a0a0a', border: '1px solid #ef4444', borderRadius: 10, padding: 14, marginBottom: 12 }}>
          <div style={{ color: '#ef4444', fontWeight: 700, fontSize: 13 }}>Failed to load</div>
          <div style={{ color: '#94a3b8', fontSize: 12, marginTop: 4 }}>{error}</div>
          <button onClick={load} style={{ marginTop: 8, fontSize: 12, padding: '5px 12px', borderRadius: 6, backgroundColor: '#22C55E', color: '#000', border: 'none', cursor: 'pointer', fontWeight: 700 }}>Retry</button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
          <div style={{ color: '#22C55E', fontSize: 14 }}>Loading...</div>
        </div>
      )}

      {/* Cards */}
      {!loading && !error && prospects.map(p => (
        <div key={p.id} style={{ backgroundColor: '#0d1526', borderRadius: 12, marginBottom: 10, padding: '12px 14px', border: '1px solid #1a2340' }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#e2e8f0', marginBottom: 4 }}>{p.business_name}</div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
            {p.city && <span style={{ fontSize: 12, color: '#94a3b8' }}>📍 {p.city}{p.province ? `, ${p.province}` : ''}</span>}
            {p.phone && <span style={{ fontSize: 12, color: '#94a3b8' }}>📞 {p.phone}</span>}
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            {p.email
              ? <span style={{ fontSize: 12, color: '#22C55E' }}>✉️ {p.email}</span>
              : <span style={{ fontSize: 12, color: '#334155' }}>✉️ No email</span>
            }
            {p.google_reviews != null && p.google_reviews > 0 && (
              <span style={{ fontSize: 12, color: '#64748b' }}>⭐ {p.google_reviews} reviews</span>
            )}
          </div>
        </div>
      ))}

      {!loading && !error && prospects.length === 0 && (
        <div style={{ textAlign: 'center', color: '#475569', padding: '40px 0', fontSize: 14 }}>
          No results found
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 16 }}>
          <button
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0 || loading}
            style={{ background: 'none', border: '1px solid #1a2340', color: page === 0 ? '#334155' : '#94a3b8', borderRadius: 8, padding: '6px 14px', cursor: page === 0 ? 'default' : 'pointer', fontSize: 14 }}
          >← Prev</button>
          <span style={{ fontSize: 13, color: '#94a3b8' }}>Page {page + 1} of {totalPages}</span>
          <button
            onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1 || loading}
            style={{ background: 'none', border: '1px solid #1a2340', color: page >= totalPages - 1 ? '#334155' : '#94a3b8', borderRadius: 8, padding: '6px 14px', cursor: page >= totalPages - 1 ? 'default' : 'pointer', fontSize: 14 }}
          >Next →</button>
        </div>
      )}
    </div>
  )
}
