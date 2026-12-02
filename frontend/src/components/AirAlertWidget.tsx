import React, { useEffect, useRef, useState } from 'react'
import { AirAlertState, AirAlertStyle } from '../types'

interface AirAlertWidgetProps {
  alert: AirAlertState | null
  playerHeading?: number | null
  enabled: boolean
  durationSec: number
  styleVariant?: AirAlertStyle
  editLayout: boolean
}

export const AirAlertWidget: React.FC<AirAlertWidgetProps> = ({
  alert,
  playerHeading = null,
  enabled,
  durationSec,
  styleVariant = 'rect',
  editLayout,
}) => {
  const [nowSec, setNowSec] = useState(() => Date.now() / 1000)
  const continuousAngleRef = useRef<number | null>(null)

  useEffect(() => {
    if (!alert) return
    setNowSec(Date.now() / 1000)
    const timer = window.setInterval(() => {
      setNowSec(Date.now() / 1000)
    }, 100)
    return () => window.clearInterval(timer)
  }, [alert?.triggered_at, alert?.expires_at])

  const active = alert && nowSec < alert.expires_at ? alert : null
  const az = active ? active.azimuth : 330
  const alt = active ? active.altitude : 1000

  const effectiveHeading = active
    ? typeof playerHeading === 'number'
      ? playerHeading
      : null
    : editLayout
      ? typeof playerHeading === 'number'
        ? playerHeading
        : 30
      : null

  let relDeg: number | null = null
  let clockHour: number | null = null
  if (effectiveHeading !== null) {
    relDeg = ((((az - effectiveHeading) % 360) + 540) % 360) - 180
    const rawClock = Math.floor((((((relDeg % 360) + 360) % 360) + 15) / 30)) % 12
    clockHour = rawClock === 0 ? 12 : rawClock
  }

  let pointerAngle: number | null = null
  if (relDeg !== null && (active || editLayout)) {
    if (continuousAngleRef.current === null) {
      continuousAngleRef.current = relDeg
    } else {
      const prev = continuousAngleRef.current
      const delta = ((((relDeg - prev) % 360) + 540) % 360) - 180
      continuousAngleRef.current = prev + delta
    }
    pointerAngle = continuousAngleRef.current
  } else {
    continuousAngleRef.current = null
  }

  if (!enabled && !editLayout) {
    return null
  }
  if (!active && !editLayout) {
    return null
  }

  const totalDur = active ? Math.max(1, active.expires_at - active.triggered_at) : durationSec
  const remaining = active ? Math.max(0, active.expires_at - nowSec) : durationSec
  const pct = Math.max(0, Math.min(100, (remaining / totalDur) * 100))
  const onNose = relDeg !== null && Math.abs(relDeg) <= 20

  if (styleVariant === 'circle') {
    return (
      <div
        className={`air-alert-circle ${!active && editLayout ? 'air-alert-preview' : ''} ${
          onNose ? 'air-alert-aligned' : ''
        }`}
        role="status"
        aria-live="polite"
      >
        <svg className="air-circle-dial" viewBox="0 0 90 90" aria-hidden="true">
          <circle cx="45" cy="45" r="40" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
          {/* 12 o'clock hull reference tick + 3/6/9 subtle marks */}
          <line x1="45" y1="3" x2="45" y2="10" stroke="rgba(125,211,252,0.85)" strokeWidth="2" strokeLinecap="round" />
          <line x1="82" y1="45" x2="86" y2="45" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
          <line x1="45" y1="82" x2="45" y2="86" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
          <line x1="4" y1="45" x2="8" y2="45" stroke="rgba(255,255,255,0.35)" strokeWidth="1.2" />
        </svg>

        {pointerAngle !== null && (
          <div
            className="air-circle-pointer-ring"
            style={{ rotate: `${pointerAngle}deg` }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 90 90" className="air-circle-pointer-svg">
              <polygon points="45,1 51,12 45,9 39,12" fill="#fde047" stroke="#0f172a" strokeWidth="0.8" />
            </svg>
          </div>
        )}

        <div className="air-circle-center">
          {clockHour !== null ? (
            <span className="air-circle-clock">{clockHour}ч</span>
          ) : (
            <svg className="air-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1l3.5 1v-1.5L13 19v-5.5l8 2.5Z"
              />
            </svg>
          )}
          <span className="air-circle-az">{az}°</span>
          <span className="air-circle-alt">{alt}м</span>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`air-alert-pill ${!active && editLayout ? 'air-alert-preview' : ''} ${
        onNose ? 'air-alert-aligned' : ''
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="air-alert-row">
        {pointerAngle !== null ? (
          <div className="air-mini-compass" aria-hidden="true">
            <span className="air-mini-nose" />
            <svg
              className="air-mini-arrow"
              viewBox="0 0 24 24"
              width="20"
              height="20"
              style={{ rotate: `${pointerAngle}deg` }}
            >
              <polygon points="12,2 17,18 12,14 7,18" fill="#fde047" />
            </svg>
          </div>
        ) : (
          <svg className="air-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1l3.5 1v-1.5L13 19v-5.5l8 2.5Z"
            />
          </svg>
        )}
        <span className="air-label">ВОЗДУХ!</span>
        {clockHour !== null && <span className="air-clock-chip">{clockHour}ч</span>}
        <span className="air-values">
          <strong>{az}°</strong> · ~{alt}м
        </span>
        <span className="air-timer">{remaining.toFixed(0)}с</span>
      </div>
      <div className="air-progress-track">
        <div className="air-progress-bar" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
