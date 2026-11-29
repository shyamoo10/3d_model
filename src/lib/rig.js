/**
 * Parametric body model.
 *
 * Everything here is derived from a small set of body measurements so that the
 * avatar, the garments and the garment anchors are guaranteed to agree.
 * Units are metres, origin at the floor between the feet, +Y up, +Z forward.
 */

export const DEFAULT_MEASUREMENTS = Object.freeze({
  height: 1.72,
  build: 1,
  shoulderWidth: 0.42,
  chestDepth: 0.245,
  waistWidth: 0.335,
  hipWidth: 0.375,
})

export const MEASUREMENT_LIMITS = {
  height: [1.45, 1.98],
  shoulderWidth: [0.31, 0.55],
  hipWidth: [0.29, 0.55],
  build: [0.82, 1.2],
}

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

export function normaliseMeasurements(input = {}) {
  const m = { ...DEFAULT_MEASUREMENTS, ...input }
  m.height = clamp(Number(m.height) || DEFAULT_MEASUREMENTS.height, ...MEASUREMENT_LIMITS.height)
  m.build = clamp(Number(m.build) || 1, ...MEASUREMENT_LIMITS.build)
  m.shoulderWidth = clamp(Number(m.shoulderWidth) || DEFAULT_MEASUREMENTS.shoulderWidth, ...MEASUREMENT_LIMITS.shoulderWidth)
  m.hipWidth = clamp(Number(m.hipWidth) || DEFAULT_MEASUREMENTS.hipWidth, ...MEASUREMENT_LIMITS.hipWidth)
  m.chestDepth = clamp(m.shoulderWidth * 0.585, 0.18, 0.34)
  m.waistWidth = clamp(m.shoulderWidth * 0.79, 0.26, 0.5)
  return m
}

export function makeRig(input) {
  const m = normaliseMeasurements(input)
  const h = m.height
  const build = m.build

  const headScale = input?.headScale ?? 1
  const headR = h * 0.06 * headScale
  // The head is rendered 1.16x taller than wide, so the crown must account for it.
  const headY = h - headR * 1.16
  const chinY = headY - headR * 1.15
  const neckY = chinY - h * 0.024
  const shoulderY = neckY - h * 0.021
  const chestY = shoulderY - h * 0.108
  const waistY = h * 0.622
  const hipY = h * 0.535
  const crotchY = h * 0.474
  const kneeY = h * 0.288
  const ankleY = h * 0.05

  const neckRadius = h * 0.0315 * build
  const upperArmRadius = h * 0.0318 * build
  const forearmRadius = upperArmRadius * 0.82
  const thighRadius = h * 0.0525 * build
  const calfRadius = h * 0.0345 * build
  const ankleRadius = h * 0.0205
  const armLength = h * 0.366
  const armTilt = 0.1
  const shoulderJointX = m.shoulderWidth / 2 - upperArmRadius * 0.82
  const shoulderJointY = shoulderY - h * 0.018
  const hipJointY = crotchY + h * 0.035
  const hipJointX = m.hipWidth * 0.245
  const legLength = hipJointY - ankleY
  const legTilt = 0.023
  const footLength = h * 0.145

  return {
    ...m,
    headScale,
    headR,
    headY,
    chinY,
    collarY: shoulderY + h * 0.02,
    neckY,
    shoulderY,
    chestY,
    waistY,
    hipY,
    crotchY,
    kneeY,
    ankleY,
    neckRadius,
    upperArmRadius,
    forearmRadius,
    thighRadius,
    calfRadius,
    ankleRadius,
    armLength,
    armTilt,
    shoulderJointX,
    shoulderJointY,
    hipJointY,
    hipJointX,
    legLength,
    legTilt,
    footLength,
    wristY: shoulderJointY - Math.cos(armTilt) * armLength,
    wristX: shoulderJointX + Math.sin(armTilt) * armLength,
  }
}

export function torsoProfile(rig) {
  const { crotchY, hipY, waistY, chestY, shoulderY, neckY, neckRadius } = rig
  return [
    { y: crotchY + 0.004, rx: rig.hipWidth * 0.5, rz: rig.chestDepth * 0.44, exponent: 2.5 },
    { y: hipY - 0.048, rx: rig.hipWidth * 0.505, rz: rig.chestDepth * 0.47, exponent: 2.5 },
    { y: hipY, rx: rig.hipWidth * 0.5, rz: rig.chestDepth * 0.49 },
    { y: hipY + (waistY - hipY) * 0.6, rx: rig.waistWidth * 0.515, rz: rig.chestDepth * 0.43 },
    { y: waistY, rx: rig.waistWidth * 0.5, rz: rig.chestDepth * 0.415 },
    { y: waistY + (chestY - waistY) * 0.55, rx: rig.shoulderWidth * 0.455, rz: rig.chestDepth * 0.49 },
    { y: chestY, rx: rig.shoulderWidth * 0.47, rz: rig.chestDepth * 0.5 },
    { y: shoulderY - 0.022, rx: rig.shoulderWidth * 0.5, rz: rig.chestDepth * 0.47 },
    { y: shoulderY + 0.008, rx: rig.shoulderWidth * 0.455, rz: rig.chestDepth * 0.42 },
    { y: shoulderY + 0.032, rx: neckRadius * 1.55, rz: neckRadius * 1.5 },
    { y: shoulderY + 0.055, rx: neckRadius * 1.06, rz: neckRadius * 1.06 },
    { y: neckY + 0.05, rx: neckRadius, rz: neckRadius },
  ]
}

export function profileAt(profile, y) {
  const sorted = [...profile].sort((a, b) => a.y - b.y)
  if (y <= sorted[0].y) return { ...sorted[0] }
  if (y >= sorted[sorted.length - 1].y) return { ...sorted[sorted.length - 1] }
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i]
    const b = sorted[i + 1]
    if (y >= a.y && y <= b.y) {
      const k = (y - a.y) / Math.max(1e-6, b.y - a.y)
      return {
        y,
        rx: a.rx + (b.rx - a.rx) * k,
        rz: a.rz + (b.rz - a.rz) * k,
        exponent: (a.exponent ?? 2) + ((b.exponent ?? 2) - (a.exponent ?? 2)) * k,
      }
    }
  }
  return { ...sorted[sorted.length - 1] }
}

/** Leg radii as fractions of the thigh radius, from hip joint (t=0) to ankle (t=1). */
export const LEG_PROFILE = [
  [0, 1.0],
  [0.1, 1.0],
  [0.26, 0.93],
  [0.42, 0.79],
  [0.5, 0.73],
  [0.6, 0.8],
  [0.7, 0.74],
  [0.85, 0.55],
  [0.95, 0.45],
  [1, 0.41],
]

export function legRadiusAt(rig, t) {
  let r = LEG_PROFILE[LEG_PROFILE.length - 1][1]
  for (let i = 0; i < LEG_PROFILE.length - 1; i++) {
    const [t0, v0] = LEG_PROFILE[i]
    const [t1, v1] = LEG_PROFILE[i + 1]
    if (t >= t0 && t <= t1) {
      const k = (t - t0) / Math.max(1e-6, t1 - t0)
      r = v0 + (v1 - v0) * k
      break
    }
  }
  return r * rig.thighRadius
}

export function legSections(rig, { grow = 0, from = 0, to = 1, minRadius = 0, steps = 16 } = {}) {
  const sections = []
  for (let i = 0; i <= steps; i++) {
    const t = from + ((to - from) * i) / steps
    const r = Math.max(minRadius, legRadiusAt(rig, t) + grow)
    sections.push({
      y: -t * rig.legLength,
      rx: r,
      rz: r * 0.95,
      exponent: 2.15,
    })
  }
  return sections
}
