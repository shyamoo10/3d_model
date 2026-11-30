import { CATEGORY_LABEL, type FitStatus, type Garment } from '../types'

interface GarmentRailProps {
  items: readonly Garment[]
  selectedId: string | null
  status: FitStatus
  disabled?: boolean
  onSelect: (id: string) => void
  onRemove: () => void
}

export function GarmentRail({ items, selectedId, status, disabled = false, onSelect, onRemove }: GarmentRailProps) {
  return (
    <section className="panel" aria-labelledby="collection-heading">
      <header className="panel__head">
        <span className="panel__step">02</span>
        <div>
          <h2 id="collection-heading" className="panel__title">
            The collection
          </h2>
          <p className="panel__hint">Pick a piece to fit it onto your photo.</p>
        </div>
      </header>

      <ul className="grid">
        {items.map((garment) => {
          const selected = garment.id === selectedId
          const fitting = selected && status === 'fitting'
          return (
            <li key={garment.id}>
              <button
                type="button"
                className={`card${selected ? ' is-selected' : ''}`}
                aria-pressed={selected}
                onClick={() => onSelect(garment.id)}
                disabled={disabled}
              >
                <span className="card__media">
                  <img src={garment.image} alt={garment.name} loading="lazy" className="card__image" />
                  {fitting && <span className="card__badge">Fitting…</span>}
                  {selected && !fitting && <span className="card__badge card__badge--done">On you</span>}
                </span>
                <span className="card__body">
                  <span className="card__row">
                    <span className="card__name">{garment.name}</span>
                    <span className="card__price">{garment.price}</span>
                  </span>
                  <span className="card__meta">
                    {CATEGORY_LABEL[garment.category]} · {garment.note}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <button
        type="button"
        className="button button--quiet button--full"
        onClick={onRemove}
        disabled={!selectedId || status === 'fitting'}
      >
        Remove piece
      </button>
    </section>
  )
}
