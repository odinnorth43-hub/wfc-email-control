'use client'

import { useState } from 'react'
import Dashboard from '@/components/Dashboard'
import Territories from '@/components/Territories'
import Prospects from '@/components/Prospects'
import Campaigns from '@/components/Campaigns'
import Pipeline from '@/components/Pipeline'
import Log from '@/components/Log'

type Tab = 'dashboard' | 'territories' | 'prospects' | 'campaigns' | 'pipeline' | 'log'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'territories', label: 'Territories', icon: '🗺️' },
  { id: 'prospects', label: 'Prospects', icon: '🏪' },
  { id: 'campaigns', label: 'Campaigns', icon: '📨' },
  { id: 'pipeline', label: 'Pipeline', icon: '🔁' },
  { id: 'log', label: 'Log', icon: '📋' },
]

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard')

  return (
    <div style={{ backgroundColor: '#0A0F1E', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{
        padding: '16px 20px 12px',
        borderBottom: '1px solid #1a2340',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        backgroundColor: '#0A0F1E',
        zIndex: 10,
      }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#22C55E', letterSpacing: '-0.02em' }}>WFC Control</div>
          <div style={{ fontSize: 11, color: '#334155', marginTop: 1 }}>Restaurant Outreach Platform</div>
        </div>
        <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#22C55E', boxShadow: '0 0 8px #22C55E' }} />
      </header>

      {/* Content */}
      <main style={{ flex: 1, overflowY: 'auto', paddingBottom: 80 }}>
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'territories' && <Territories />}
        {activeTab === 'prospects' && <Prospects />}
        {activeTab === 'campaigns' && <Campaigns />}
        {activeTab === 'pipeline' && <Pipeline />}
        {activeTab === 'log' && <Log />}
      </main>

      {/* Bottom Nav */}
      <nav style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#0d1526',
        borderTop: '1px solid #1a2340',
        display: 'flex',
        padding: '8px 0 env(safe-area-inset-bottom, 8px)',
      }}>
        {TABS.map(tab => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '6px 4px',
              }}
            >
              <span style={{ fontSize: 18 }}>{tab.icon}</span>
              <span style={{
                fontSize: 9,
                fontWeight: isActive ? 700 : 400,
                color: isActive ? '#22C55E' : '#475569',
                letterSpacing: '0.02em',
              }}>
                {tab.label}
              </span>
              {isActive && (
                <div style={{ width: 16, height: 2, backgroundColor: '#22C55E', borderRadius: 1 }} />
              )}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
