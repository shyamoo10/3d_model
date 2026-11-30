import { downloadImage } from '../../../lib/image'
import type { FitStatus, Garment, PersonPhoto, ProviderStatus, TryOnRender } from '../types'
import { CompareSlider } from './CompareSlider'

interface TryOnStageProps {
  person: PersonPhoto | null
  garment: Garment | undefined
  render: TryOnRender | undefined
  status: FitStatus
  elapsed: number
  error: string | null
  provider: ProviderStatus | null
  providerChecked: boolean
  onRetry: () => void
  onDismissError: () => void
  onRemoveGarment: () => void
}

function SetupNotice({ provider, providerChecked }: { provider: ProviderStatus | null; providerChecked: boolean }) {
  if (!providerChecked) {
    return (
      <p className="notice notice--info" role="status">
        Checking the try-on service…
      </p>
    )
  }
  if (provider?.configured) return null
  return (
    <div className="notice notice--setup" role="status">
      <p className="notice__title">Try-on service not connected</p>
      <p className="notice__body">
        {provider
          ? `The server is set to “${provider.name}” but has no API key.`
          : 'The server has no try-on provider configured.'}{' '}
        Set <code>TRYON_PROVIDER=kolors</code> for the free engine (no key needed), or add{' '}
        <code>FASHN_API_KEY</code> / <code>GEMINI_API_KEY</code>, then restart the server. You can still
        browse the collection and upload a photo in the meantime.
      </p>
    </div>
  )
}

export function TryOnStage({
  person,
  garment,
  render,
  status,
  elapsed,
  error,
  provider,
  providerChecked,
  onRetry,
  onDismissError,
  onRemoveGarment,
}: TryOnStageProps) {
  const fitting = status === 'fitting'

  return (
    <section className="stage" aria-label="Virtual fitting room">
      <div className="stage__bar">
        <span className={`stage__status${fitting ? ' is-live' : ''}`}>
          <span className="stage__dot" aria-hidden="true" />
          {fitting ? `Fitting ${garment?.name ?? 'piece'}` : render ? 'Fitted result' : 'Live preview'}
        </span>
        <span className="stage__meta">
          {render ? `Fitted in ${(render.durationMs / 1000).toFixed(1)}s · ${render.provider}` : 'No piece applied'}
        </span>
      </div>

      <SetupNotice provider={provider} providerChecked={providerChecked} />

      {error && (
        <div className="notice notice--error" role="alert">
          <p className="notice__body">{error}</p>
          <div className="notice__actions">
            {person && garment && (
              <button type="button" className="button button--small" onClick={onRetry}>
                Try again
              </button>
            )}
            <button type="button" className="button button--small button--quiet" onClick={onDismissError}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div className={`stage__frame${person ? '' : ' stage__frame--empty'}`}>
        {!person && (
          <div className="empty">
            <p className="empty__eyebrow">The fitting room</p>
            <h1 className="empty__title">See the collection on you.</h1>
            <p className="empty__copy">
              Add a photo and every piece is fitted to your body, your pose and your light — nothing is
              pre-rendered.
            </p>
          </div>
        )}

        {person && render && !fitting && (
          <CompareSlider before={person.dataUrl} after={render.url} />
        )}

        {person && !render && (
          <div className="stage__photo">
            <img src={person.dataUrl} alt="Your uploaded photo" className="stage__photo-image" />
            {fitting ? (
              <div className="fitting" role="status" aria-live="polite">
                <span className="fitting__spinner" aria-hidden="true" />
                <p className="fitting__title">Fitting {garment?.name.toLowerCase()}</p>
                <p className="fitting__copy">
                  {elapsed < 6
                    ? 'Reading your pose and the garment…'
                    : elapsed < 20
                      ? 'Draping the fabric and matching the light…'
                      : 'Still rendering — the free shared engine can take a couple of minutes.'}
                </p>
                <p className="fitting__timer">{elapsed}s</p>
              </div>
            ) : (
              <div className="stage__hint">
                <p>
                  {garment
                    ? `Ready to fit the ${garment.name.toLowerCase()}.`
                    : 'Choose a piece from the collection to see it on you.'}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="stage__actions">
        <div className="stage__caption">
          {render && garment ? (
            <>
              <strong>{garment.name}</strong>
              <span>{garment.price} · drag the divider to compare</span>
            </>
          ) : (
            <span>Original photo</span>
          )}
        </div>
        <div className="stage__buttons">
          {render && (
            <button
              type="button"
              className="button button--small"
              onClick={() => downloadImage(render.url, `mirra-${render.garmentId}.png`)}
            >
              Save image
            </button>
          )}
          {garment && (
            <button
              type="button"
              className="button button--small button--quiet"
              onClick={onRemoveGarment}
              disabled={fitting}
            >
              Remove piece
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
