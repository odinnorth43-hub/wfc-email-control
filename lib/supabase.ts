import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type ProspectStatus = 'new' | 'contacted' | 'replied' | 'call_booked' | 'closed' | 'lost'
export type VisitStatus = 'accepted' | 'very_interested' | 'not_interested' | 'will_be_in_touch' | 'contact_future'

export interface Competitor {
  name: string
  google_reviews: number
}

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
  // Extended fields
  google_reviews?: number | null
  municipality?: string | null
  postal_code?: string | null
  assigned_salesman?: string | null
  phone?: string | null
  address?: string | null
  website?: string | null
  rating?: number | null
  visit_status?: VisitStatus | null
  visited_at?: string | null
  visit_notes?: string | null
  competitors?: Competitor[] | null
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
  new: '#64748b',
  contacted: '#3b82f6',
  replied: '#eab308',
  call_booked: '#a855f7',
  closed: '#22C55E',
  lost: '#ef4444',
}

export const STATUS_LABELS: Record<ProspectStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  replied: 'Replied',
  call_booked: 'Call Booked',
  closed: 'Closed',
  lost: 'Lost',
}

export const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  accepted: '✅ Accepted',
  very_interested: '🔥 Very Interested',
  not_interested: '⏸️ Not Interested',
  will_be_in_touch: '🔄 Will Be In Touch',
  contact_future: '📅 Contact Future',
}

export const VISIT_STATUS_COLORS: Record<VisitStatus, string> = {
  accepted: '#22C55E',
  very_interested: '#f97316',
  not_interested: '#64748b',
  will_be_in_touch: '#3b82f6',
  contact_future: '#a855f7',
}
