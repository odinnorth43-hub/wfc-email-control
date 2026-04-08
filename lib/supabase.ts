import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type ProspectStatus = 'new' | 'contacted' | 'replied' | 'call_booked' | 'closed' | 'lost'

export interface Prospect {
  id: string
  business_name: string
  email: string
  city: string
  province: string
  country: string
  status: ProspectStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Campaign {
  id: string
  name: string
  subject: string
  body: string | null
  status: string
  sent_count: number
  reply_count: number
  created_at: string
}

export interface EmailLog {
  id: string
  prospect_id: string
  campaign_id: string
  sent_at: string
  status: string
  notes: string | null
  prospects?: { business_name: string; email: string }
  campaigns?: { name: string }
}

export const STATUS_COLORS: Record<ProspectStatus, string> = {
  new: 'bg-slate-500 text-white',
  contacted: 'bg-blue-500 text-white',
  replied: 'bg-yellow-500 text-black',
  call_booked: 'bg-purple-500 text-white',
  closed: 'bg-emerald-500 text-white',
  lost: 'bg-red-500 text-white',
}

export const STATUS_LABELS: Record<ProspectStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  replied: 'Replied',
  call_booked: 'Call Booked',
  closed: 'Closed',
  lost: 'Lost',
}
