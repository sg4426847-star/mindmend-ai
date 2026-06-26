import React from 'react'

/**
 * BreathOrb — the signature visual of MindMend AI.
 * A soft, pulsing orb that "breathes" — its pulse rhythm slows toward
 * calm sage when stress is low, and quickens toward warm clay when
 * stress is high. It's a literal, ambient representation of the app's
 * core idea: helping someone regulate their breath and state.
 *
 * stress: number 0-10 or null (no data yet -> default calm resting state)
 */
export default function BreathOrb({ size = 40, stress = null }) {
  const s = stress == null ? 2 : stress
  // Higher stress -> faster pulse (shorter duration), warmer color
  const duration = Math.max(1.6, 5.2 - s * 0.32) // seconds
  const colorMix = Math.min(1, s / 10)

  const colorA = mixColor('#a8c3ad', '#e3b59a', colorMix) // sage -> clay
  const colorB = mixColor('#4a6b53', '#c47a5a', colorMix)

  return (
    <div
      className="breath-orb"
      style={{
        width: size,
        height: size,
        '--orb-duration': `${duration}s`,
        '--orb-color-a': colorA,
        '--orb-color-b': colorB,
      }}
      aria-hidden="true"
    />
  )
}

function mixColor(hexA, hexB, t) {
  const a = hexToRgb(hexA)
  const b = hexToRgb(hexB)
  const r = Math.round(a[0] + (b[0] - a[0]) * t)
  const g = Math.round(a[1] + (b[1] - a[1]) * t)
  const bl = Math.round(a[2] + (b[2] - a[2]) * t)
  return `rgb(${r}, ${g}, ${bl})`
}

function hexToRgb(hex) {
  const v = hex.replace('#', '')
  return [
    parseInt(v.slice(0, 2), 16),
    parseInt(v.slice(2, 4), 16),
    parseInt(v.slice(4, 6), 16),
  ]
}
