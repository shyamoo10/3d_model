import { GARMENTS } from './features/tryon/catalog'
import { GarmentRail } from './features/tryon/components/GarmentRail'
import { PhotoPanel } from './features/tryon/components/PhotoPanel'
import { TryOnStage } from './features/tryon/components/TryOnStage'
import { useTryOnStudio } from './features/tryon/hooks/useTryOnStudio'

export default function App() {
  const studio = useTryOnStudio()
  const configured = studio.provider?.configured ?? false

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">
            M
          </span>
          <span className="brand__name">MIRRA</span>
          <span className="brand__divider" aria-hidden="true" />
          <span className="brand__sub">Virtual Fitting Room</span>
        </div>
        <span className="pill">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="pill__icon">
            <path d="M12 3a4 4 0 0 0-4 4v3H7a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1V7a4 4 0 0 0-4-4Z" />
          </svg>
          {configured ? `Fitting engine · ${studio.provider?.name}` : 'Fitting engine · not connected'}
        </span>
      </header>

      <main className="layout">
        <div className="layout__stage">
          <TryOnStage
            person={studio.person}
            garment={studio.garment}
            render={studio.render}
            status={studio.status}
            elapsed={studio.elapsed}
            error={studio.error}
            provider={studio.provider}
            providerChecked={studio.providerChecked}
            onRetry={studio.retry}
            onDismissError={studio.dismissError}
            onRemoveGarment={studio.removeGarment}
          />
        </div>

        <aside className="layout__rail" aria-label="Photo and collection">
          <PhotoPanel
            person={studio.person}
            busy={studio.photoBusy}
            error={studio.photoError}
            onFile={(file) => void studio.addPhoto(file)}
            onSample={(url, label) => void studio.useSample(url, label)}
            onRemove={studio.removePhoto}
          />
          <GarmentRail
            items={GARMENTS}
            selectedId={studio.selectedId}
            status={studio.status}
            onSelect={studio.selectGarment}
            onRemove={studio.removeGarment}
          />
        </aside>
      </main>

      <footer className="footer">
        <p>
          Photos are sent to the try-on service only when you request a fitting, and renders are kept in
          server memory for 30 minutes. No account, no stored history.
        </p>
        <p className="footer__note">Six pieces · fitted in one pass · not a pre-rendered catalogue</p>
      </footer>
    </div>
  )
}
