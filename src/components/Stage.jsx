import { useState } from 'react'
import StudioScene from '../three/StudioScene'
import { Icon } from './Icons'

export default function Stage({
  rig,
  appearance,
  garmentId,
  garmentName,
  color,
  autoRotate,
  onToggleShowcase,
  viewRequest,
  onView,
  processing,
  empty,
}) {
  const [webglError, setWebglError] = useState(false)

  return (
    <section className="stage" aria-label="3D fitting room">
      <div className="stage-glow" aria-hidden="true" />

      {!webglError ? (
        <StudioScene
          rig={rig}
          appearance={appearance}
          garmentId={garmentId}
          color={color}
          autoRotate={autoRotate}
          viewRequest={viewRequest}
        />
      ) : (
        <div className="stage-fallback">
          <Icon name="alert" />
          <h3>WebGL is unavailable</h3>
          <p>
            This demo needs WebGL. Enable hardware acceleration in your browser settings, then reload
            the page.
          </p>
          <button type="button" className="btn btn-ghost" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      )}

      <div className="stage-top">
        <div className="live-chip">
          <span className={processing ? 'live-dot pulse' : 'live-dot'} />
          {processing ? 'Building avatar' : 'Live preview'}
          <span className="live-divider" />
          <span className="live-garment">{garmentName || 'Base model'}</span>
        </div>

        <button
          type="button"
          className={`showcase-btn ${autoRotate ? 'is-on' : ''}`}
          onClick={onToggleShowcase}
          aria-pressed={autoRotate}
        >
          <Icon name="rotate" />
          <span>Showcase</span>
          <span className="toggle-pill" aria-hidden="true">
            <span />
          </span>
        </button>
      </div>

      {empty && !processing && (
        <div className="stage-empty">
          <div className="stage-empty-mark">
            <Icon name="person" />
          </div>
          <h3>Your fitting room is empty</h3>
          <p>Load a portrait or use the demo model to generate a 3D avatar.</p>
        </div>
      )}

      {processing && (
        <div className="processing" role="status" aria-live="polite">
          <div className="processing-card">
            <div className="processing-title">
              <span className="spinner" />
              {processing.label}
            </div>
            <div className="progress-track">
              <div className="progress-bar" style={{ width: `${Math.round(processing.value * 100)}%` }} />
            </div>
            <p className="processing-note">Processed on this device · nothing is uploaded</p>
          </div>
        </div>
      )}

      <div className="viewer-bar">
        <div className="view-switch" role="group" aria-label="Camera views">
          {[
            ['front', 'Front'],
            ['threeQuarter', '3/4'],
            ['side', 'Side'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={viewRequest?.preset === key && !autoRotate ? 'is-active' : ''}
              onClick={() => onView(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="viewer-hint">
          <Icon name="orbit" />
          Drag to rotate · scroll to zoom
        </div>

        <button type="button" className="icon-btn" onClick={() => onView('front', true)} title="Reset view">
          <Icon name="reset" />
        </button>
      </div>
    </section>
  )
}
