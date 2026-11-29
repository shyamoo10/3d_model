import { useRef } from 'react'
import { Icon } from './Icons'
import { HAIR_COLORS } from '../lib/catalog'

function Slider({ label, value, display, min, max, step, onChange }) {
  return (
    <label className="slider-row">
      <span className="slider-label">
        {label}
        <b>{display}</b>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

function PhotoCard({
  photo,
  onFile,
  onSample,
  onDragState,
  photoType,
  onPhotoType,
  detectedType,
  faceZoom,
  faceOffset,
  onFaceZoom,
  onFaceOffset,
  onResetFraming,
  disabled,
}) {
  const inputRef = useRef(null)

  const handleDrop = (event) => {
    event.preventDefault()
    onDragState(false)
    const file = event.dataTransfer?.files?.[0]
    if (file) onFile(file)
  }

  return (
    <div className="card">
      <div className="card-title">
        <span>Portrait</span>
        {photo?.source === 'demo' && <span className="tag">Demo</span>}
      </div>

      <div
        className={`dropzone ${photo ? 'has-photo' : ''}`}
        onDragOver={(event) => {
          event.preventDefault()
          onDragState(true)
        }}
        onDragLeave={() => onDragState(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click()
        }}
      >
        {photo ? (
          <>
            <img src={photo.preview} alt="Selected portrait" draggable="false" />
            <span className="dropzone-overlay">
              <Icon name="upload" size={14} /> Replace photo
            </span>
          </>
        ) : (
          <span className="dropzone-empty">
            <Icon name="upload" size={22} />
            <strong>Drop a photo</strong>
            <em>or click to browse · JPG, PNG, WebP</em>
          </span>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) onFile(file)
            event.target.value = ''
          }}
          hidden
        />
      </div>

      <div className="row-2">
        <button type="button" className="btn btn-ghost" onClick={() => onSample('full')} disabled={disabled}>
          <Icon name="sparkle" size={15} />
          Demo model
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => onSample('selfie')} disabled={disabled}>
          Selfie demo
        </button>
      </div>

      <div className="field">
        <span className="field-label">
          Photo type
          {detectedType && <em>auto-detected: {detectedType === 'full' ? 'full body' : 'selfie'}</em>}
        </span>
        <div className="segmented" role="group" aria-label="Photo type">
          <button
            type="button"
            className={photoType === 'full' ? 'is-active' : ''}
            onClick={() => onPhotoType('full')}
          >
            Full body
          </button>
          <button
            type="button"
            className={photoType === 'selfie' ? 'is-active' : ''}
            onClick={() => onPhotoType('selfie')}
          >
            Selfie
          </button>
        </div>
      </div>

      <div className="field">
        <span className="field-label">
          Face framing
          <button type="button" className="link-btn" onClick={onResetFraming}>
            Reset
          </button>
        </span>
        <Slider
          label="Zoom"
          value={faceZoom}
          display={`${faceZoom.toFixed(2)}×`}
          min={0.7}
          max={1.6}
          step={0.01}
          onChange={onFaceZoom}
        />
        <Slider
          label="Vertical"
          value={faceOffset}
          display={`${faceOffset > 0 ? '+' : ''}${faceOffset.toFixed(2)}`}
          min={-0.18}
          max={0.18}
          step={0.01}
          onChange={onFaceOffset}
        />
      </div>
    </div>
  )
}

export default function Sidebar({
  photo,
  onFile,
  onSample,
  onDragState,
  photoType,
  onPhotoType,
  detectedType,
  faceZoom,
  faceOffset,
  onFaceZoom,
  onFaceOffset,
  onResetFraming,
  avatar,
  rig,
  height,
  onHeight,
  skinColor,
  hairColor,
  hairKey,
  onHair,
  warnings,
  busy,
}) {
  return (
    <aside className="panel panel-left">
      <div className="panel-head">
        <span className="step">01</span>
        <div>
          <h2>Portrait</h2>
          <p>Front-facing, well-lit, whole subject.</p>
        </div>
      </div>

      <PhotoCard
        photo={photo}
        onFile={onFile}
        onSample={onSample}
        onDragState={onDragState}
        photoType={photoType}
        onPhotoType={onPhotoType}
        detectedType={detectedType}
        faceZoom={faceZoom}
        faceOffset={faceOffset}
        onFaceZoom={onFaceZoom}
        onFaceOffset={onFaceOffset}
        onResetFraming={onResetFraming}
        disabled={busy}
      />

      <div className="card">
        <div className="card-title">
          <span>Fitted from photo</span>
          <span className="tag tag-quiet">{avatar?.stats?.detected ? 'Silhouette found' : 'Averages'}</span>
        </div>

        <div className="estimate-grid">
          <div>
            <span>Skin tone</span>
            <b>
              <i className="swatch" style={{ background: skinColor }} />
              {skinColor}
            </b>
          </div>
          <div>
            <span>Shoulders</span>
            <b>{Math.round((rig?.shoulderWidth ?? 0.42) * 100)} cm</b>
          </div>
          <div>
            <span>Hips</span>
            <b>{Math.round((rig?.hipWidth ?? 0.375) * 100)} cm</b>
          </div>
          <div>
            <span>Face crop</span>
            <b>{avatar?.stats?.faceSide ? `${avatar.stats.faceSide} px` : '—'}</b>
          </div>
        </div>

        <div className="field">
          <Slider
            label="Height"
            value={height}
            display={`${Math.round(height * 100)} cm`}
            min={1.5}
            max={1.95}
            step={0.01}
            onChange={onHeight}
          />
        </div>

        <div className="field">
          <span className="field-label">Hair</span>
          <div className="swatch-row">
            {HAIR_COLORS.map((hair) => (
              <button
                key={hair.key}
                type="button"
                className={`hair-swatch ${hairColor === hair.hex ? 'is-active' : ''}`}
                style={{ background: hair.hex }}
                onClick={() => onHair(hair.hex)}
                title={hair.label}
                aria-label={`Hair ${hair.label}`}
                aria-pressed={hairColor === hair.hex}
              />
            ))}
            {hairKey && <span className="hair-note">estimated from photo</span>}
          </div>
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="notice">
          <Icon name="info" size={16} />
          <div>
            {warnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </div>
        </div>
      )}

      <div className="panel-foot">
        <Icon name="lock" size={14} />
        <p>
          Photos are decoded inside this tab. No uploads, no third-party calls — turn off the network
          and the demo still runs.
        </p>
      </div>
    </aside>
  )
}
