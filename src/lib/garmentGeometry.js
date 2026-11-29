import { buildLoft, lerpProfile } from './geometry'
import { profileAt, torsoProfile, legSections } from './rig'

const stepsBetween = (ys) => ys

export function shellSections(rig, ys, { offset = 0.02, flare = 0, exponent = 2.35 } = {}) {
  const profile = torsoProfile(rig)
  return stepsBetween(ys).map((y) => {
    const p = profileAt(profile, y)
    const f = typeof flare === 'function' ? flare(y) : flare
    return {
      y,
      rx: p.rx + offset + f,
      rz: p.rz + offset + f,
      exponent,
    }
  })
}

export function torsoShell(rig, ys, opts = {}) {
  const sections = shellSections(rig, ys, opts)
  if (opts.collar) {
    const radius = rig.neckRadius * 1.45 + (opts.collarOffset ?? 0.006)
    sections.push({ y: opts.collar, rx: radius, rz: radius * 1.02, exponent: 2.2 })
  }
  return buildLoft(sections, {
    segments: opts.segments ?? 48,
    capTop: false,
    capBottom: !!opts.capBottom,
  })
}

/** Ring band around a given radius, used for collars and trims. */
export function ringBand(rx, rz, y0, y1, segments = 48) {
  return buildLoft(
    [
      { y: y0, rx, rz, exponent: 2.2 },
      { y: y1, rx, rz, exponent: 2.2 },
    ],
    { segments },
  )
}

export function torsoBand(rig, y0, y1, { offset = 0.02, thickness = 0.006 } = {}) {
  const profile = torsoProfile(rig)
  const sections = [y0, (y0 + y1) / 2, y1].map((y) => {
    const p = profileAt(profile, y)
    return { y, rx: p.rx + offset + thickness, rz: p.rz + offset + thickness, exponent: 2.35 }
  })
  return buildLoft(sections, { segments: 48 })
}

/** Long or short sleeve, authored downward from the shoulder joint. */
export function sleeveSections(rig, { length, grow = 0.03, taper = 1 }) {
  const top = rig.upperArmRadius + grow
  const end = lerpProfile(
    [
      [0, rig.upperArmRadius],
      [0.55, (rig.upperArmRadius + rig.forearmRadius) / 2],
      [1, rig.forearmRadius],
    ],
    taper,
  ) + grow * 0.55

  const fractions = [0, 0.2, 0.45, 0.7, 0.88, 1]
  return fractions.map((f) => ({
    y: -f * length,
    rx: top + (end - top) * Math.pow(f, 0.75),
    rz: (top + (end - top) * Math.pow(f, 0.75)) * 0.96,
    exponent: 2.15,
  }))
}

export function sleeveGeometry(rig, opts) {
  return buildLoft(sleeveSections(rig, opts), { segments: 28 })
}

export function sleeveCuff(rig, { length, grow = 0.03, taper = 1, band = 0.026, extra = 0.008 }) {
  const secs = sleeveSections(rig, { length, grow, taper })
  const end = secs[secs.length - 1]
  return buildLoft(
    [
      { ...end, y: end.y + band * 0.1, rx: end.rx + extra, rz: end.rz + extra * 0.95 },
      { ...end, y: end.y - band, rx: end.rx + extra, rz: end.rz + extra * 0.95 },
    ],
    { segments: 28 },
  )
}

export function jeansLegGeometry(rig, { from = 0.015, to = 0.965, grow = 0.032, minRadius = 0.062 } = {}) {
  return buildLoft(legSections(rig, { from, to, grow, minRadius, steps: 18 }), { segments: 30 })
}

export function jeansCuff(rig, { to = 0.965, grow = 0.032, minRadius = 0.062, extra = 0.008 } = {}) {
  const secs = legSections(rig, { from: to - 0.03, to, grow, minRadius, steps: 3 })
  const end = secs[secs.length - 1]
  return buildLoft(
    [
      { ...end, rx: end.rx + extra, rz: end.rz + extra },
      { ...secs[0], rx: secs[0].rx + extra, rz: secs[0].rz + extra },
    ],
    { segments: 30 },
  )
}

