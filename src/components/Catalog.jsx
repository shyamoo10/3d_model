import { GarmentGlyph, Icon } from './Icons'
import { GARMENTS } from '../lib/catalog'

export default function Catalog({ selectedId, colorIndex, onSelect, onColor, onRemove }) {
  const selected = GARMENTS.find((garment) => garment.id === selectedId) || null
  const activeColor = selected ? selected.colors[colorIndex[selected.id] ?? 0] : null

  return (
    <aside className="panel panel-right">
      <div className="panel-head">
        <span className="step">02</span>
        <div>
          <h2>The Edit</h2>
          <p>Six pieces · instant swap</p>
        </div>
      </div>

      <div className="catalog-grid">
        {GARMENTS.map((garment, index) => {
          const isActive = garment.id === selectedId
          const color = garment.colors[colorIndex[garment.id] ?? 0]
          return (
            <button
              key={garment.id}
              type="button"
              className={`garment-card ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelect(garment.id)}
              aria-pressed={isActive}
              style={{ '--glyph-fill': color.hex }}
            >
              <span className="garment-art">
                <GarmentGlyph type={garment.type} />
              </span>
              <span className="garment-meta">
                <b>{garment.name}</b>
                <em>{garment.category}</em>
              </span>
              {isActive && (
                <span className="wearing">
                  <Icon name="check" size={11} /> Wearing
                </span>
              )}
              <span className="card-index">0{index + 1}</span>
            </button>
          )
        })}
      </div>

      {selected ? (
        <div className="card detail-card">
          <div className="card-title">
            <span>{selected.name}</span>
            <button type="button" className="link-btn" onClick={onRemove}>
              Remove
            </button>
          </div>
          <p className="detail-note">{selected.note}</p>
          <div className="detail-row">
            <span>Fabric</span>
            <b>{selected.fabric}</b>
          </div>
          <div className="detail-row">
            <span>Colour</span>
            <b>{activeColor?.name}</b>
          </div>
          <div className="swatch-row">
            {selected.colors.map((color, index) => (
              <button
                key={color.hex}
                type="button"
                className={`color-swatch ${(colorIndex[selected.id] ?? 0) === index ? 'is-active' : ''}`}
                style={{ background: color.hex }}
                onClick={() => onColor(selected.id, index)}
                aria-label={color.name}
                title={color.name}
                aria-pressed={(colorIndex[selected.id] ?? 0) === index}
              />
            ))}
          </div>
          <p className="detail-foot">
            Generated from your rig · 9 fit anchors · no cloth simulation
          </p>
        </div>
      ) : (
        <div className="card detail-card empty-detail">
          <Icon name="hanger" size={20} />
          <p>Nothing selected — the avatar is showing the base model.</p>
        </div>
      )}

      <div className="panel-foot">
        <Icon name="info" size={14} />
        <p>
          Garments are parametric meshes fitted to the rig's skeleton, not imported retail assets. See
          the README for what is real vs. simulated.
        </p>
      </div>
    </aside>
  )
}
