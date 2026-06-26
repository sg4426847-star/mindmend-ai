import React, { useState } from 'react'
import ChatView from './components/ChatView.jsx'
import DashboardView from './components/DashboardView.jsx'
import BreathOrb from './components/BreathOrb.jsx'
import './App.css'

const USER_ID = 'guest-' + (localStorage.getItem('mm_uid') || (() => {
  const id = Math.random().toString(36).slice(2, 9)
  localStorage.setItem('mm_uid', id)
  return id
})())

export default function App() {
  const [view, setView] = useState('chat')
  const [latestStress, setLatestStress] = useState(null)

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <BreathOrb size={34} stress={latestStress} />
          <div className="brand-text">
            <span className="brand-name">MindMend AI</span>
            <span className="brand-tag">a quiet place to think out loud</span>
          </div>
        </div>
        <nav className="tab-nav">
          <button
            className={view === 'chat' ? 'tab active' : 'tab'}
            onClick={() => setView('chat')}
          >
            Talk
          </button>
          <button
            className={view === 'dashboard' ? 'tab active' : 'tab'}
            onClick={() => setView('dashboard')}
          >
            My patterns
          </button>
        </nav>
      </header>

      <main className="app-main">
        {view === 'chat'
          ? <ChatView userId={USER_ID} onStressUpdate={setLatestStress} />
          : <DashboardView userId={USER_ID} />}
      </main>

      <footer className="app-footer">
        MindMend AI is a supportive companion, not a replacement for professional care.
      </footer>
    </div>
  )
}
