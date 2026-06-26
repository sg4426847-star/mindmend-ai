import React, { useEffect, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'

const API_BASE = 'http://localhost:8000'

export default function DashboardView({ userId }) {
  const [history, setHistory] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const [histRes, sumRes] = await Promise.all([
          fetch(`${API_BASE}/mood-history/${userId}`),
          fetch(`${API_BASE}/mood-summary/${userId}`),
        ])
        const hist = await histRes.json()
        const sum = await sumRes.json()
        setHistory(
          hist.history.map((h, i) => ({
            index: i + 1,
            stress: h.stress_level,
            emotion: h.emotion,
            time: new Date(h.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }))
        )
        setSummary(sum)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [userId])

  if (loading) {
    return <div className="dashboard-empty">Gathering your patterns…</div>
  }

  if (history.length === 0) {
    return (
      <div className="dashboard-empty">
        <p>No conversations yet. Once you talk with MindMend, your mood patterns will appear here.</p>
      </div>
    )
  }

  return (
    <div className="dashboard-view">
      <div className="summary-cards">
        <div className="summary-card">
          <span className="summary-value">{summary.average_stress}</span>
          <span className="summary-label">avg. stress level</span>
        </div>
        <div className="summary-card">
          <span className="summary-value" style={{ textTransform: 'capitalize' }}>
            {summary.most_common_emotion}
          </span>
          <span className="summary-label">most common emotion</span>
        </div>
        <div className="summary-card">
          <span className="summary-value">{summary.total_entries}</span>
          <span className="summary-label">check-ins logged</span>
        </div>
      </div>

      <div className="chart-card">
        <h3>Stress over time</h3>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={history}>
            <CartesianGrid strokeDasharray="3 3" stroke="#dde9de" />
            <XAxis dataKey="time" stroke="#6b6357" fontSize={12} />
            <YAxis domain={[0, 10]} stroke="#6b6357" fontSize={12} />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: '1px solid #dde9de', fontFamily: 'Manrope' }}
              formatter={(value, name, props) => [`${value}/10`, `${props.payload.emotion}`]}
            />
            <Line
              type="monotone"
              dataKey="stress"
              stroke="#c47a5a"
              strokeWidth={2.5}
              dot={{ r: 4, fill: '#4a6b53' }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
