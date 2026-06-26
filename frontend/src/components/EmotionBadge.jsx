import React from 'react'

const EMOTION_EMOJI = {
  happy: '🙂', sad: '😔', anxious: '😟', stressed: '😣',
  angry: '😠', calm: '😌', lonely: '🥺', overwhelmed: '😵‍💫',
  neutral: '🙂',
}

export default function EmotionBadge({ emotion, stress }) {
  const emoji = EMOTION_EMOJI[emotion?.toLowerCase()] || '💭'
  return (
    <div className="emotion-badge">
      <span>{emoji}</span>
      <span className="emotion-label">{emotion}</span>
      {typeof stress === 'number' && (
        <span className="stress-pill" data-level={stress}>
          stress {stress}/10
        </span>
      )}
    </div>
  )
}
