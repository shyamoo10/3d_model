import { useRef, useState } from 'react'
import { SAMPLE_PHOTOS } from '../catalog'
import type { PersonPhoto } from '../types'

interface PhotoPanelProps {
  person: PersonPhoto | null
  busy: boolean
  disabled?: boolean
  error?: string | null
  onFile: (file: File) => void
  onSample: (url: string, label: string) => void
  onRemove: () => void
}

export function PhotoPanel({
  person,
  busy,
  disabled = false,
  error = null,
  onFile,
  onSample,
  onRemove,
}: PhotoPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [dragging, setDragging] = useState(false)

  const openPicker = () => inputRef.current?.click()

  return (
    <section className="panel" aria-labelledby="photo-heading">
      <header className="panel__head">
        <span className="panel__step">01</span>
        <div>
          <h2 id="photo-heading" className="panel__title">
            Your photo
          </h2>
          <p className="panel__hint">Full body, front facing, plain background.</p>
        </div>
      </header>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="visually-hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onFile(file)
          event.target.value = ''
        }}
      />

      {person ? (
        <div className="photo-summary">
          <img className="photo-summary__thumb" src={person.dataUrl} alt="" />
          <div className="photo-summary__meta">
            <p className="photo-summary__name" title={person.name}>
              {person.name}
            </p>
            <p className="photo-summary__dims">
              {person.width} × {person.height} px
            </p>
          </div>
          <div className="photo-summary__actions">
            <button type="button" className="button button--ghost" onClick={openPicker} disabled={busy}>
              Change
            </button>
            <button type="button" className="button button--quiet" onClick={onRemove} disabled={busy}>
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`dropzone${dragging ? ' is-dragging' : ''}`}
          role="button"
          tabIndex={busy || disabled ? -1 : 0}
          aria-label="Choose a photo"
          onClick={() => {
            if (!busy && !disabled) openPicker()
          }}
          onKeyDown={(event) => {
            if (disabled || busy) return
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              openPicker()
            }
          }}
          onDragOver={(event) => {
            event.preventDefault()
            if (!disabled) setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            if (disabled) return
            const file = event.dataTransfer.files?.[0]
            if (file) onFile(file)
          }}
        >
          <svg className="dropzone__icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
            <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
          </svg>
          <p className="dropzone__title">{busy ? 'Preparing photo…' : 'Drop a photo here'}</p>
          <p className="dropzone__copy">JPEG, PNG or WebP · up to 20 MB</p>
          <button
            type="button"
            className="button button--primary"
            onClick={(event) => {
              event.stopPropagation()
              openPicker()
            }}
            disabled={busy || disabled}
          >
            Choose photo
          </button>
        </div>
      )}

      {error && (
        <p className="panel__error" role="alert">
          {error}
        </p>
      )}

      <div className="samples">
        <p className="samples__label">Or try a sample</p>
        <div className="samples__row">
          {SAMPLE_PHOTOS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              className="sample"
              onClick={() => onSample(sample.src, sample.label)}
              disabled={busy || disabled}
            >
              <img src={sample.src} alt="" className="sample__image" />
              <span className="sample__label">{sample.label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
