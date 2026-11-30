import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, fetchHealth, requestTryOn } from '../api/client'
import { findGarment } from '../catalog'
import { PhotoError, loadSamplePhoto, preparePhoto } from '../../../lib/image'
import type { FitStatus, PersonPhoto, ProviderStatus, TryOnRender } from '../types'

export interface TryOnStudio {
  person: PersonPhoto | null
  selectedId: string | null
  garment: ReturnType<typeof findGarment>
  render: TryOnRender | undefined
  status: FitStatus
  error: string | null
  photoError: string | null
  provider: ProviderStatus | null
  providerChecked: boolean
  photoBusy: boolean
  elapsed: number
  addPhoto: (file: File) => Promise<void>
  useSample: (url: string, label: string) => Promise<void>
  removePhoto: () => void
  selectGarment: (id: string) => void
  removeGarment: () => void
  retry: () => void
  dismissError: () => void
}

const EMPTY_RENDERS: Record<string, TryOnRender> = {}

export function useTryOnStudio(): TryOnStudio {
  const [person, setPerson] = useState<PersonPhoto | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [renders, setRenders] = useState<Record<string, TryOnRender>>(EMPTY_RENDERS)
  const [status, setStatus] = useState<FitStatus>('idle')
  const [error, setError] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [provider, setProvider] = useState<ProviderStatus | null>(null)
  const [providerChecked, setProviderChecked] = useState(false)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [elapsed, setElapsed] = useState(0)

  const requestRef = useRef<AbortController | null>(null)
  const requestToken = useRef(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchHealth(controller.signal)
      .then((health) => {
        setProvider({ name: health.name, model: health.model, configured: health.configured })
        setProviderChecked(true)
      })
      .catch(() => {
        // The banner in the UI explains that the API is unreachable.
        setProvider(null)
        setProviderChecked(true)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (status !== 'fitting') {
      setElapsed(0)
      return
    }
    const startedAt = Date.now()
    const timer = window.setInterval(() => {
      setElapsed(Math.round((Date.now() - startedAt) / 1000))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [status])

  useEffect(
    () => () => {
      requestRef.current?.abort()
    },
    [],
  )

  const fit = useCallback(
    async (photo: PersonPhoto, garmentId: string) => {
      requestRef.current?.abort()
      const controller = new AbortController()
      requestRef.current = controller

      const token = requestToken.current + 1
      requestToken.current = token

      setStatus('fitting')
      setError(null)

      try {
        const result = await requestTryOn(photo.dataUrl, garmentId, controller.signal)
        if (requestToken.current !== token) return
        setRenders((current) => ({
          ...current,
          [garmentId]: {
            url: result.resultUrl,
            garmentId,
            provider: result.provider,
            durationMs: result.durationMs,
          },
        }))
        setStatus('idle')
      } catch (failure) {
        if (controller.signal.aborted || requestToken.current !== token) return
        setStatus('error')
        setError(
          failure instanceof ApiError
            ? failure.message
            : 'The fitting service could not be reached. Check your connection and try again.',
        )
      } finally {
        if (requestToken.current === token) requestRef.current = null
      }
    },
    [],
  )

  const applyPhoto = useCallback(
    async (load: () => Promise<PersonPhoto>) => {
      setPhotoBusy(true)
      setPhotoError(null)
      try {
        const photo = await load()
        requestRef.current?.abort()
        requestToken.current += 1
        setPerson(photo)
        // Renders belong to the previous photo, so they cannot be reused.
        setRenders(EMPTY_RENDERS)
        setStatus('idle')
        if (selectedId) void fit(photo, selectedId)
      } catch (failure) {
        setStatus('idle')
        // Shown next to the photo controls, where the choice was made.
        setPhotoError(
          failure instanceof PhotoError || failure instanceof ApiError
            ? failure.message
            : 'That photo could not be prepared. Try another image.',
        )
      } finally {
        setPhotoBusy(false)
      }
    },
    [fit, selectedId],
  )

  const addPhoto = useCallback(
    (file: File) => applyPhoto(() => preparePhoto(file, file.name)),
    [applyPhoto],
  )

  const useSample = useCallback(
    (url: string, label: string) => applyPhoto(() => loadSamplePhoto(url, label)),
    [applyPhoto],
  )

  const removePhoto = useCallback(() => {
    requestRef.current?.abort()
    requestToken.current += 1
    setPerson(null)
    setRenders(EMPTY_RENDERS)
    setStatus('idle')
    setError(null)
    setPhotoError(null)
  }, [])

  const selectGarment = useCallback(
    (id: string) => {
      setSelectedId(id)
      setError(null)
      if (!person || renders[id]) return
      // Without a configured key the stage explains what is missing; do not fire a request.
      if (provider && !provider.configured) return
      void fit(person, id)
    },
    [fit, person, provider, renders],
  )

  const removeGarment = useCallback(() => {
    requestRef.current?.abort()
    requestToken.current += 1
    setSelectedId(null)
    setStatus('idle')
    setError(null)
  }, [])

  const retry = useCallback(() => {
    if (person && selectedId) void fit(person, selectedId)
  }, [fit, person, selectedId])

  const dismissError = useCallback(() => {
    setError(null)
    setStatus((current) => (current === 'error' ? 'idle' : current))
  }, [])

  const garment = useMemo(() => findGarment(selectedId), [selectedId])
  const render = selectedId ? renders[selectedId] : undefined

  return {
    person,
    selectedId,
    garment,
    render,
    status,
    error,
    photoError,
    provider,
    providerChecked,
    photoBusy,
    elapsed,
    addPhoto,
    useSample,
    removePhoto,
    selectGarment,
    removeGarment,
    retry,
    dismissError,
  }
}
