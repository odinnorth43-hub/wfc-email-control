'use client'

import { useState } from 'react'
import Dashboard from '@/components/Dashboard'
import Prospects from '@/components/Prospects'
import Campaigns from '@/components/Campaigns'
import Pipeline from '@/components/Pipeline'
import Log from '@/components/Log'

type Tab = 'dashboard' | 'prospects' | 'campaigns' | 'pipeline' | 'log'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: '⚡' },
  { id: 'prospects', label: 'Prospects', icon: '👥' },
  { id: 'campaigns', label: 'Campaigns', icon: '📧' },
  { id: 'pipeline', label: 'Pipeline', icon: '🔥' },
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
        gap: 10,
        position: 'sticky',
        top: 0,
        zIndex: 50,
        backgroundColor: '#0A0F1E',
      }}>
        <div style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          backgroundColor: '#22C55E',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 700,
          fontSize: 14,
          color: '#000',
        }}>W</div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#fff', lineHeight: 1.1 }}>WFC Mission Control</div>
          <div style={{ fontSize: 11, color: '#22C55E', lineHeight: 1.1 }}>Email Campaign HQ</div>
        </div>
      </header>

      {/* Content */}
      <main style={{ flex: 1, overflowY: 'auto', paddingBottom: 80 }}>
        {activeTab === 'dashboard' && <Dashboard />}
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
        zIndex: 50,
      }}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1,
              padding: '10px 4px 12px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 3,
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              color: activeTab === tab.id ? '#22C55E' : '#4a5568',
              transition: 'color 0.15s',
            }}
          >
            <span style={{ fontSize: 18 }}>{tab.icon}</span>
            <span style={{ fontSize: 10, fontWeight: activeTab === tab.id ? 700 : 400 }}>{tab.label}</span>
            {activeTab === tab.id && (
              <span style={{
                position: 'absolute',
                bottom: 0,
                width: 24,
                height: 2,
                backgroundColor: '#22C55E',
                borderRadius: 1,
              }} />
            )}
          </button>
        ))}
      </nav>
    </div>
  )
}
