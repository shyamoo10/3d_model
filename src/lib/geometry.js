import * as THREE from 'three'

const TAU = Math.PI * 2

/**
 * Loft a stack of horizontal superellipse rings into a closed tube.
 * Sections are ordered automatically from bottom to top so the generated
 * winding always produces outward-facing normals.
 */
export function buildLoft(rawSections, opts = {}) {
  const segments = opts.segments ?? 44
  const capTop = !!opts.capTop
  const capBottom = !!opts.capBottom
  const sections = [...rawSections].sort((a, b) => a.y - b.y)

  const rings = sections.map((s) => {
    const pts = []
    const exponent = s.exponent ?? 2
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * TAU
      const c = Math.cos(a)
      const sn = Math.sin(a)
      const x = s.rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / exponent)
      const z = s.rz * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / exponent)
      pts.push(x + (s.cx || 0), s.y, z + (s.cz || 0))
    }
    return pts
  })

  const positions = []
  const uvs = []
  const indices = []
  const ringCount = rings.length

  rings.forEach((ring, ri) => {
    const v = ringCount > 1 ? ri / (ringCount - 1) : 0
    for (let i = 0; i < segments; i++) {
      positions.push(ring[i * 3], ring[i * 3 + 1], ring[i * 3 + 2])
      uvs.push(i / segments, v)
    }
  })

  for (let r = 0; r < ringCount - 1; r++) {
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments
      const A = r * segments + i
      const B = r * segments + j
      const C = (r + 1) * segments + j
      const D = (r + 1) * segments + i
      indices.push(A, C, B, A, D, C)
    }
  }

  const addCap = (ringIndex, direction) => {
    const s = sections[ringIndex]
    const center = positions.length / 3
    positions.push(s.cx || 0, s.y, s.cz || 0)
    uvs.push(0.5, direction > 0 ? 1 : 0)
    const offset = ringIndex * segments
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments
      if (direction > 0) indices.push(center, offset + j, offset + i)
      else indices.push(center, offset + i, offset + j)
    }
  }

  if (capTop) addCap(ringCount - 1, 1)
  if (capBottom) addCap(0, -1)

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

/** Sections for a tapered limb, measured downward from y = 0. */
export function limbSections(profile, length, { ellipse = 0.94, segments = 26 } = {}) {
  return profile.map(([t, r]) => ({
    y: -t * length,
    rx: r,
    rz: r * ellipse,
    exponent: 2.1,
    segments,
  }))
}

/** Fractional taper helper used by limbs and sleeves. */
export function lerpProfile(profile, t) {
  for (let i = 0; i < profile.length - 1; i++) {
    const [t0, v0] = profile[i]
    const [t1, v1] = profile[i + 1]
    if (t >= t0 && t <= t1) {
      const k = (t - t0) / Math.max(1e-6, t1 - t0)
      return v0 + (v1 - v0) * k
    }
  }
  return profile[profile.length - 1][1]
}
