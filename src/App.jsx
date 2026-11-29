import { useEffect, useMemo, useRef, useState } from 'react'
import Sidebar from './components/Sidebar'
import Catalog from './components/Catalog'
import Stage from './components/Stage'
import ErrorBoundary from './components/ErrorBoundary'
import { Icon } from './components/Icons'
import { DEFAULT_MEASUREMENTS, makeRig } from './lib/rig'
import { GARMENT_BY_ID, HAIR_COLORS } from './lib/catalog'
import {
  SAMPLE_PHOTOS,
  analyseSilhouette,
  decodeFile,
  loadDemoPhoto,
  processPhoto,
  sleep,
} from './lib/photo'
import { makeFaceTexture } from './lib/textures'

const BASE = import.meta.env.BASE_URL || '/'
const FALLBACK_RIG = makeRig(DEFAULT_MEASUREMENTS)

function hexToRgb(hex) {
  const value = hex.replace('#', '')
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ]
}

function nearestHair(hex) {
  const target = hexToRgb(hex)
  let best = HAIR_COLORS[1]
  let bestDistance = Infinity
  for (const hair of HAIR_COLORS) {
    const c = hexToRgb(hair.hex)
    const distance = (c[0] - target[0]) ** 2 + (c[1] - target[1]) ** 2 + (c[2] - target[2]) ** 2
    if (distance < bestDistance) {
      bestDistance = distance
      best = hair
    }
  }
  return best
}

export default function App() {
  const [photo, setPhoto] = useState(null)
  const [photoType, setPhotoType] = useState('full')
  const [detectedType, setDetectedType] = useState(null)
  const [faceZoom, setFaceZoom] = useState(1)
  const [faceOffset, setFaceOffset] = useState(0)
  const [avatar, setAvatar] = useState(null)
  const [height, setHeight] = useState(1.72)
  const [hairOverride, setHairOverride] = useState(null)
  const [warnings, setWarnings] = useState([])
  const [stage, setStage] = useState('empty')
  const [processing, setProcessing] = useState(null)
  const [error, setError] = useState(null)

  const [selectedId, setSelectedId] = useState('tee')
  const [colorIndex, setColorIndex] = useState({})
  const [showcase, setShowcase] = useState(false)
  const [viewRequest, setViewRequest] = useState({ preset: 'front', nonce: 0 })

  const userPickedType = useRef(false)
  const booted = useRef(false)
  const photoRef = useRef(null)

  const applyResult = (result) => {
    setAvatar({
      measurements: result.measurements,
      skinColor: result.skinColor,
      hairHex: result.hair.hex,
      hairKey: result.hair.key,
      faceCanvas: result.faceCanvas,
      stats: result.stats,
    })
    setWarnings(result.warnings)
  }

  const fail = (err) => {
    console.error('[MIRRA]', err)
    setProcessing(null)
    setStage('empty')
    setError(err?.message || 'Something went wrong while building the avatar.')
  }

  const buildAvatar = async (bitmap, opts, { quick = false } = {}) => {
    setError(null)
    if (!quick) {
      setStage('processing')
      setProcessing({ label: 'Reading silhouette & tone', value: 0.14 })
      await sleep(240)
    }
    let result
    try {
      result = processPhoto(bitmap, opts)
    } catch (err) {
      fail(err)
      return null
    }
    if (!quick) {
      setProcessing({ label: 'Projecting face texture', value: 0.52 })
      await sleep(300)
      setProcessing({ label: 'Fitting parametric rig', value: 0.82 })
      await sleep(240)
    }
    applyResult(result)
    setProcessing(null)
    setStage('ready')
    return result
  }

  const handlePhoto = async (bitmap, meta, forcedType) => {
    photoRef.current = bitmap
    setPhoto(meta)
    userPickedType.current = false
    setHairOverride(null)

    let type = forcedType || photoType
    try {
      const silhouette = analyseSilhouette(bitmap)
      const suggested = silhouette.detected
        ? silhouette.subjectAspect > 2.3
          ? 'full'
          : silhouette.subjectAspect < 1.7
            ? 'selfie'
            : null
        : null
      setDetectedType(suggested)
      if (suggested && suggested !== type) {
        type = suggested
        setPhotoType(suggested)
      }
    } catch {
      setDetectedType(null)
    }

    await buildAvatar(bitmap, { photoType: type, faceZoom, faceOffset })
  }

  const onFile = async (file) => {
    try {
      const bitmap = await decodeFile(file)
      const preview = URL.createObjectURL(file)
      setFaceZoom(1)
      setFaceOffset(0)
      await handlePhoto(bitmap, { preview, name: file.name, source: 'upload' })
    } catch (err) {
      fail(err)
    }
  }

  const loadSample = async (kind, { quiet = false } = {}) => {
    setError(null)
    setStage('processing')
    setProcessing({ label: 'Loading demo portrait', value: 0.08 })
    try {
      const bitmap = await loadDemoPhoto(kind)
      await sleep(200)
      const preview = `${BASE}${SAMPLE_PHOTOS[kind]}`
      setFaceZoom(1)
      setFaceOffset(0)
      setPhotoType(kind)
      await handlePhoto(
        bitmap,
        {
          preview,
          name: kind === 'full' ? 'Demo model · full body' : 'Demo portrait · selfie',
          source: 'demo',
        },
        kind,
      )
    } catch (err) {
      // A checkout without the bundled sample photos should still start cleanly
      // and fall straight through to the upload flow.
      if (quiet) {
        console.warn('[MIRRA] demo portrait unavailable', err)
        setProcessing(null)
        setStage('empty')
      } else {
        fail(err)
      }
    }
  }

  // The demo must work with zero uploads: load the bundled model once on boot.
  useEffect(() => {
    if (booted.current) return
    const id = setTimeout(() => {
      if (booted.current) return
      booted.current = true
      loadSample('full', { quiet: true })
    }, 350)
    return () => clearTimeout(id)
  }, [])

  // Re-project the face when the framing controls move (no pipeline spinner needed).
  useEffect(() => {
    if (!photo?.bitmap) return
    if (stage !== 'ready') return
    const id = setTimeout(() => {
      try {
        const result = processPhoto(photo.bitmap, { photoType, faceZoom, faceOffset })
        applyResult(result)
      } catch (err) {
        fail(err)
      }
    }, 220)
    return () => clearTimeout(id)
  }, [photoType, faceZoom, faceOffset])

  useEffect(() => {
    if (!error) return
    const id = setTimeout(() => setError(null), 8000)
    return () => clearTimeout(id)
  }, [error])

  const rig = useMemo(
    () => makeRig({ ...(avatar?.measurements || {}), height }),
    [avatar, height],
  )

  const faceTexture = useMemo(
    () => (avatar?.faceCanvas ? makeFaceTexture(avatar.faceCanvas) : null),
    [avatar],
  )

  useEffect(() => () => faceTexture?.dispose(), [faceTexture])

  const hairColor = useMemo(() => {
    if (hairOverride) return hairOverride
    if (!avatar?.hairHex) return HAIR_COLORS[1].hex
    return nearestHair(avatar.hairHex).hex
  }, [hairOverride, avatar])

  const appearance = useMemo(
    () => ({
      skinColor: avatar?.skinColor || '#d5a184',
      hairColor,
      faceTexture,
    }),
    [avatar?.skinColor, hairColor, faceTexture],
  )

  const selectedGarment = selectedId ? GARMENT_BY_ID[selectedId] : null
  const activeColor = selectedGarment
    ? selectedGarment.colors[colorIndex[selectedId] ?? 0] || selectedGarment.colors[0]
    : null

  const requestView = (preset) =>
    setViewRequest((previous) => ({ preset, nonce: previous.nonce + 1 }))

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">M</span>
          <div className="brand-text">
            <h1>MIRRA</h1>
            <p>Virtual Fitting Studio</p>
          </div>
        </div>
        <div className="badge-row">
          <span className="pill">
            <Icon name="lock" size={13} /> On-device
          </span>
          <span className="pill pill-ghost">Demo build 1.0</span>
        </div>
      </header>

      <main className="workspace">
        <Sidebar
          photo={photo}
          onFile={onFile}
          onSample={loadSample}
          onDragState={() => {}}
          photoType={photoType}
          onPhotoType={(type) => {
            userPickedType.current = true
            setPhotoType(type)
          }}
          detectedType={detectedType}
          faceZoom={faceZoom}
          faceOffset={faceOffset}
          onFaceZoom={setFaceZoom}
          onFaceOffset={setFaceOffset}
          onResetFraming={() => {
            setFaceZoom(1)
            setFaceOffset(0)
          }}
          avatar={avatar}
          rig={rig || FALLBACK_RIG}
          height={height}
          onHeight={setHeight}
          skinColor={avatar?.skinColor || '#d5a184'}
          hairColor={hairColor}
          hairKey={avatar?.hairHex && !hairOverride ? nearestHair(avatar.hairHex).key : null}
          onHair={setHairOverride}
          warnings={warnings}
          busy={stage === 'processing'}
        />

        <ErrorBoundary>
          <Stage
            rig={rig || FALLBACK_RIG}
            appearance={appearance}
            garmentId={selectedId}
            garmentName={selectedGarment?.name}
            color={activeColor?.hex}
            autoRotate={showcase}
            onToggleShowcase={() => setShowcase((value) => !value)}
            viewRequest={viewRequest}
            onView={requestView}
            processing={processing}
            empty={!avatar}
          />
        </ErrorBoundary>

        <Catalog
          selectedId={selectedId}
          colorIndex={colorIndex}
          onSelect={(id) => setSelectedId(id)}
          onColor={(id, index) => setColorIndex((previous) => ({ ...previous, [id]: index }))}
          onRemove={() => setSelectedId(null)}
        />
      </main>

      {error && (
        <div className="toast" role="alert">
          <Icon name="alert" size={16} />
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
