import React, { useState, useRef, useEffect } from 'react'
import EmotionBadge from './EmotionBadge.jsx'

const API_BASE = 'http://localhost:8000'

export default function ChatView({ userId, onStressUpdate }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hi, I'm here. There's no right way to start — you can tell me about your day, or just how you're feeling right now.",
      emotion: null,
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [crisis, setCrisis] = useState(null)
  const [isListening, setIsListening] = useState(false)
  const [voiceSupported, setVoiceSupported] = useState(true)
  const scrollRef = useRef(null)
  const recognitionRef = useRef(null)

  // Set up the browser's built-in speech recognition (Web Speech API).
  // This runs entirely in the browser — no server or API key needed.
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setVoiceSupported(false)
      return
    }

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = false
    recognition.lang = 'en-IN' // works well for Hindi-English mixed speech too

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript
      setInput((prev) => (prev ? prev + ' ' + transcript : transcript))
    }

    recognition.onerror = () => {
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognitionRef.current = recognition

    return () => {
      recognition.stop()
    }
  }, [])

  function toggleListening() {
    if (!recognitionRef.current) return
    if (isListening) {
      recognitionRef.current.stop()
      setIsListening(false)
    } else {
      recognitionRef.current.start()
      setIsListening(true)
    }
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  async function sendMessage() {
    const text = input.trim()
    if (!text || loading) return

    setMessages((prev) => [...prev, { role: 'user', text }])
    setInput('')
    setLoading(true)
    setCrisis(null)

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, message: text }),
      })
      if (!res.ok) throw new Error('Request failed')
      const data = await res.json()

      onStressUpdate?.(data.stress_level)

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply,
          emotion: data.emotion,
          stress: data.stress_level,
          suggestion: data.suggestion,
        },
      ])

      if (data.is_risk && data.crisis_message) {
        setCrisis(data.crisis_message)
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: "I couldn't quite connect just now. Could you try sending that again in a moment?",
          emotion: null,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div className="chat-view">
      {crisis && (
        <div className="crisis-banner" role="alert">
          <strong>You're not alone in this.</strong>
          <p>{crisis}</p>
        </div>
      )}

      <div className="chat-scroll" ref={scrollRef}>
        {messages.map((m, i) => (
          <div key={i} className={`bubble-row ${m.role}`}>
            <div className={`bubble ${m.role}`}>
              <p>{m.text}</p>
              {m.emotion && <EmotionBadge emotion={m.emotion} stress={m.stress} />}
              {m.suggestion && (
                <div className="suggestion-chip">
                  🧘 <span>{m.suggestion}</span>
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="bubble-row assistant">
            <div className="bubble assistant typing">
              <span className="dot" /><span className="dot" /><span className="dot" />
            </div>
          </div>
        )}
      </div>

      <div className="chat-input-bar">
        {voiceSupported && (
          <button
            onClick={toggleListening}
            className={`mic-button ${isListening ? 'listening' : ''}`}
            aria-label={isListening ? 'Stop listening' : 'Start voice input'}
            type="button"
          >
            🎤
          </button>
        )}
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isListening ? 'Listening…' : "Type how you're feeling…"}
          rows={1}
        />
        <button onClick={sendMessage} disabled={loading || !input.trim()} aria-label="Send message">
          ↑
        </button>
      </div>
    </div>
  )
}