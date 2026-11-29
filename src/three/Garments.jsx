import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { RoundedBox } from '@react-three/drei'
import {
  jeansCuff,
  jeansLegGeometry,
  ringBand,
  sleeveCuff,
  sleeveGeometry,
  torsoBand,
  torsoShell,
} from '../lib/garmentGeometry'
import { shade, getFabricBump, getKnitBump } from '../lib/textures'

function useFabric({ color, roughness = 0.9, knit = false, metalness = 0, sheen = 0 }) {
  const bump = knit ? getKnitBump() : getFabricBump()
  return useMemo(() => {
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      side: THREE.DoubleSide,
      bumpMap: bump,
      bumpScale: knit ? 0.014 : 0.005,
    })
    if (sheen) material.emissive = new THREE.Color(color).multiplyScalar(sheen)
    return material
  }, [color, roughness, metalness, knit, bump, sheen])
}

function Pop({ children }) {
  const ref = useRef()
  useFrame((_, delta) => {
    if (!ref.current) return
    const target = 1
    const current = ref.current.scale.x
    const next = THREE.MathUtils.damp(current, target, 12, delta)
    ref.current.scale.setScalar(next)
  })
  return (
    <group ref={ref} scale={0.965}>
      {children}
    </group>
  )
}

function Sleeve({ rig, sign, geometry, cuff, material, cuffMaterial, grow = 0.02 }) {
  return (
    <group
      position={[sign * rig.shoulderJointX, rig.shoulderJointY, 0]}
      rotation={[0, 0, sign * rig.armTilt]}
    >
      <mesh geometry={geometry} material={material} />
      {cuff && <mesh geometry={cuff} material={cuffMaterial} />}
      {/* Rounds the shoulder/armhole corner so the sleeve reads as set-in. */}
      <mesh
        material={material}
        position={[sign * 0.004, 0.0, 0]}
        scale={[1.0, 0.56, 0.96]}
      >
        <sphereGeometry args={[rig.upperArmRadius + grow, 24, 18]} />
      </mesh>
    </group>
  )
}

function Tee({ rig, color }) {
  const fabric = useFabric({ color, roughness: 0.94 })
  const trim = useFabric({ color: shade(color, -0.16), roughness: 0.95 })

  const { shell, hem, collar, sleeve, cuff } = useMemo(() => {
    const collarRadius = rig.neckRadius * 1.45 + 0.008
    return {
      shell: torsoShell(
        rig,
        [
          rig.hipY + 0.012,
          rig.hipY + 0.085,
          rig.waistY,
          rig.waistY + (rig.chestY - rig.waistY) * 0.5,
          rig.chestY,
          rig.shoulderY - 0.02,
          rig.shoulderY + 0.008,
        ],
        { offset: 0.024, collar: rig.collarY + 0.012, collarOffset: 0.008 },
      ),
      hem: torsoBand(rig, rig.hipY + 0.0, rig.hipY + 0.026, { offset: 0.024, thickness: 0.004 }),
      collar: ringBand(collarRadius + 0.005, (collarRadius + 0.005) * 1.02, rig.collarY + 0.0, rig.collarY + 0.026),
      sleeve: sleeveGeometry(rig, { length: rig.armLength * 0.31, grow: 0.022, taper: 0.24 }),
      cuff: sleeveCuff(rig, { length: rig.armLength * 0.31, grow: 0.022, taper: 0.24, band: 0.016, extra: 0.004 }),
    }
  }, [rig])

  return (
    <Pop>
      <mesh geometry={shell} material={fabric} />
      <mesh geometry={hem} material={trim} />
      <mesh geometry={collar} material={trim} />
      <Sleeve rig={rig} sign={1} geometry={sleeve} cuff={cuff} material={fabric} cuffMaterial={trim} grow={0.022} />
      <Sleeve rig={rig} sign={-1} geometry={sleeve} cuff={cuff} material={fabric} cuffMaterial={trim} grow={0.022} />
    </Pop>
  )
}

function Sweater({ rig, color }) {
  const fabric = useFabric({ color, roughness: 0.98, knit: true })
  const trim = useFabric({ color: shade(color, -0.13), roughness: 0.98, knit: true })

  const parts = useMemo(() => {
    const sleeveLength = rig.armLength * 0.97
    const collarRadius = rig.neckRadius * 1.45 + 0.02
    return {
      shell: torsoShell(
        rig,
        [
          rig.hipY - 0.035,
          rig.hipY + 0.04,
          rig.hipY + 0.12,
          rig.waistY,
          rig.chestY - 0.03,
          rig.chestY,
          rig.shoulderY - 0.025,
          rig.shoulderY + 0.008,
        ],
        { offset: 0.042, exponent: 2.5, collar: rig.collarY + 0.014, collarOffset: 0.02 },
      ),
      hem: torsoBand(rig, rig.hipY - 0.05, rig.hipY - 0.02, { offset: 0.042, thickness: 0.007 }),
      collar: ringBand(collarRadius + 0.006, (collarRadius + 0.006) * 1.02, rig.collarY, rig.collarY + 0.03),
      sleeve: sleeveGeometry(rig, { length: sleeveLength, grow: 0.036, taper: 0.86 }),
      cuff: sleeveCuff(rig, { length: sleeveLength, grow: 0.036, taper: 0.86, band: 0.032, extra: 0.006 }),
    }
  }, [rig])

  return (
    <Pop>
      <mesh geometry={parts.shell} material={fabric} />
      <mesh geometry={parts.hem} material={trim} />
      <mesh geometry={parts.collar} material={trim} />
      <Sleeve rig={rig} sign={1} geometry={parts.sleeve} cuff={parts.cuff} material={fabric} cuffMaterial={trim} grow={0.036} />
      <Sleeve rig={rig} sign={-1} geometry={parts.sleeve} cuff={parts.cuff} material={fabric} cuffMaterial={trim} grow={0.036} />
    </Pop>
  )
}

function Hoodie({ rig, color }) {
  const fabric = useFabric({ color, roughness: 0.96 })
  const trim = useFabric({ color: shade(color, -0.14), roughness: 0.97 })
  const cord = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#efece4', roughness: 0.85 }),
    [],
  )

  const parts = useMemo(() => {
    const sleeveLength = rig.armLength * 0.99
    const frontZ = rig.chestDepth * 0.5 + 0.05
    const collarRadius = rig.neckRadius * 1.5 + 0.028
    return {
      shell: torsoShell(
        rig,
        [
          rig.hipY - 0.075,
          rig.hipY,
          rig.hipY + 0.1,
          rig.waistY,
          rig.waistY + 0.06,
          rig.chestY,
          rig.shoulderY - 0.02,
          rig.shoulderY + 0.008,
        ],
        { offset: 0.05, exponent: 2.5, collar: rig.collarY + 0.018, collarOffset: 0.03 },
      ),
      hem: torsoBand(rig, rig.hipY - 0.092, rig.hipY - 0.058, { offset: 0.05, thickness: 0.008 }),
      collar: ringBand(collarRadius + 0.006, (collarRadius + 0.006) * 1.02, rig.collarY - 0.004, rig.collarY + 0.03),
      sleeve: sleeveGeometry(rig, { length: sleeveLength, grow: 0.032, taper: 0.9 }),
      cuff: sleeveCuff(rig, { length: sleeveLength, grow: 0.032, taper: 0.9, band: 0.032, extra: 0.006 }),
      pocket: { y: rig.hipY + 0.02, z: frontZ - 0.012 },
    }
  }, [rig])

  return (
    <Pop>
      <mesh geometry={parts.shell} material={fabric} />
      <mesh geometry={parts.hem} material={trim} />
      <mesh geometry={parts.collar} material={trim} />
      {/* Hood worn down: a bunched cowl behind the neck. */}
      <mesh
        position={[0, rig.collarY + 0.038, -0.014]}
        rotation={[-Math.PI / 2, 0, 0.18]}
        scale={[1.0, 0.82, 1.0]}
      >
        <torusGeometry args={[0.118, 0.034, 16, 44]} />
        <primitive object={fabric} attach="material" />
      </mesh>
      <RoundedBox
        args={[0.3, 0.13, 0.032]}
        radius={0.026}
        smoothness={3}
        position={[0, parts.pocket.y, parts.pocket.z - 0.032]}
        material={trim}
      />
      <Sleeve rig={rig} sign={1} geometry={parts.sleeve} cuff={parts.cuff} material={fabric} cuffMaterial={trim} grow={0.032} />
      <Sleeve rig={rig} sign={-1} geometry={parts.sleeve} cuff={parts.cuff} material={fabric} cuffMaterial={trim} grow={0.032} />
      {[1, -1].map((sign) => (
        <group
          key={`cord-${sign}`}
          position={[sign * 0.052, rig.chestY + 0.06, rig.chestDepth * 0.5 + 0.038]}
          rotation={[0.14, 0, sign * -0.04]}
        >
          <mesh material={cord}>
            <cylinderGeometry args={[0.005, 0.005, 0.15, 8]} />
          </mesh>
          <mesh material={cord} position={[0, -0.08, 0]}>
            <sphereGeometry args={[0.0085, 10, 8]} />
          </mesh>
        </group>
      ))}
    </Pop>
  )
}

function Jacket({ rig, color }) {
  const fabric = useFabric({ color, roughness: 0.42, metalness: 0.08 })
  const trim = useFabric({ color: shade(color, -0.24), roughness: 0.72 })
  const metal = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#c9ccd2', roughness: 0.3, metalness: 0.9 }),
    [],
  )

  const parts = useMemo(() => {
    const sleeveLength = rig.armLength * 1.0
    const frontZ = rig.chestDepth * 0.46 + 0.052
    return {
      shell: torsoShell(
        rig,
        [
          rig.hipY - 0.012,
          rig.hipY + 0.06,
          rig.waistY,
          rig.waistY + 0.06,
          rig.chestY,
          rig.shoulderY - 0.018,
          rig.shoulderY + 0.015,
          rig.shoulderY + 0.05,
        ],
        { offset: 0.04, exponent: 2.45, collar: rig.collarY + 0.024, collarOffset: 0.02 },
      ),
      hem: torsoBand(rig, rig.hipY - 0.022, rig.hipY + 0.012, { offset: 0.04, thickness: 0.008 }),
      collar: ringBand(rig.neckRadius * 1.5 + 0.026, (rig.neckRadius * 1.5 + 0.026) * 1.02, rig.collarY, rig.collarY + 0.05),
      sleeve: sleeveGeometry(rig, { length: sleeveLength, grow: 0.03, taper: 0.92 }),
      cuff: sleeveCuff(rig, { length: sleeveLength, grow: 0.03, taper: 0.92, band: 0.032, extra: 0.007 }),
      frontZ,
    }
  }, [rig])

  return (
    <Pop>
      <mesh geometry={parts.shell} material={fabric} />
      <mesh geometry={parts.hem} material={trim} />
      <mesh geometry={parts.collar} material={trim} />
      <mesh material={metal} position={[0, rig.waistY + 0.04, parts.frontZ]}>
        <boxGeometry args={[0.012, 0.26, 0.008]} />
      </mesh>
      {[1, -1].map((sign) => (
        <mesh
          key={`pocket-${sign}`}
          material={trim}
          position={[sign * 0.105, rig.hipY + 0.075, parts.frontZ - 0.01]}
          rotation={[0, 0, sign * 0.22]}
        >
          <boxGeometry args={[0.105, 0.016, 0.024]} />
        </mesh>
      ))}
      <Sleeve rig={rig} sign={1} geometry={parts.sleeve} cuff={parts.cuff} material={fabric} cuffMaterial={trim} grow={0.03} />
      <Sleeve rig={rig} sign={-1} geometry={parts.sleeve} cuff={parts.cuff} material={fabric} cuffMaterial={trim} grow={0.03} />
    </Pop>
  )
}

function Strap({ rig, sign, material }) {
  const geometry = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sign * 0.075, rig.chestY + 0.062, rig.chestDepth * 0.5 + 0.016),
      new THREE.Vector3(sign * 0.085, rig.chestY + 0.19, rig.chestDepth * 0.5 + 0.012),
      new THREE.Vector3(sign * 0.096, rig.shoulderY + 0.05, rig.chestDepth * 0.3),
      new THREE.Vector3(sign * 0.099, rig.shoulderY + 0.012, -0.028),
    ])
    return new THREE.TubeGeometry(curve, 20, 0.0085, 8, false)
  }, [rig, sign])

  return <mesh geometry={geometry} material={material} />
}

function Dress({ rig, color }) {
  const fabric = useFabric({ color, roughness: 0.36, metalness: 0.05, sheen: 0.03 })
  const trim = useFabric({ color: shade(color, -0.12), roughness: 0.34 })

  const parts = useMemo(() => {
    const topY = rig.chestY + 0.075
    const bottomY = rig.kneeY + 0.075
    const flare = (y) => {
      const t = Math.min(1, Math.max(0, (topY - y) / (topY - bottomY)))
      return 0.014 + 0.1 * Math.pow(t, 1.8)
    }
    return {
      shell: torsoShell(
        rig,
        [topY, rig.chestY + 0.02, rig.chestY - 0.05, rig.waistY, rig.waistY - 0.05, rig.hipY, rig.hipY - 0.08, bottomY],
        { offset: 0.018, flare },
      ),
      hem: torsoBand(rig, bottomY - 0.02, bottomY + 0.012, { offset: 0.018, thickness: 0.012 }),
      top: torsoBand(rig, topY - 0.014, topY + 0.008, { offset: 0.018, thickness: 0.008 }),
    }
  }, [rig])

  return (
    <Pop>
      <mesh geometry={parts.shell} material={fabric} />
      <mesh geometry={parts.hem} material={trim} />
      <mesh geometry={parts.top} material={trim} />
      <Strap rig={rig} sign={1} material={fabric} />
      <Strap rig={rig} sign={-1} material={fabric} />
    </Pop>
  )
}

function Jeans({ rig, color }) {
  const fabric = useFabric({ color, roughness: 0.88 })
  const waist = useFabric({ color: shade(color, -0.2), roughness: 0.9 })
  const thread = useFabric({ color: shade(color, 0.22), roughness: 0.8 })

  const parts = useMemo(
    () => ({
      seat: torsoShell(
        rig,
        [rig.crotchY - 0.025, rig.crotchY + 0.04, rig.hipY - 0.03, rig.hipY, rig.hipY + 0.03, rig.hipY + 0.062],
        { offset: 0.024, exponent: 2.5, capBottom: true },
      ),
      band: torsoBand(rig, rig.hipY + 0.032, rig.hipY + 0.07, { offset: 0.024, thickness: 0.007 }),
      leg: jeansLegGeometry(rig, { from: 0.0, to: 0.965, grow: 0.026 }),
      cuff: jeansCuff(rig, { to: 0.965, grow: 0.026 }),
      pocketZ: -(rig.chestDepth * 0.47 + 0.035),
    }),
    [rig],
  )

  return (
    <Pop>
      <mesh geometry={parts.seat} material={fabric} />
      <mesh geometry={parts.band} material={waist} />
      {[1, -1].map((sign) => (
        <group
          key={`jean-leg-${sign}`}
          position={[sign * rig.hipJointX, rig.hipJointY, 0]}
          rotation={[0, 0, sign * rig.legTilt]}
        >
          <mesh geometry={parts.leg} material={fabric} />
          <mesh geometry={parts.cuff} material={waist} />
        </group>
      ))}
      <mesh material={thread} position={[0, rig.hipY + 0.015, rig.chestDepth * 0.45 + 0.03]}>
        <boxGeometry args={[0.012, 0.07, 0.008]} />
      </mesh>
      {[1, -1].map((sign) => (
        <mesh
          key={`jean-pocket-${sign}`}
          material={thread}
          position={[sign * 0.085, rig.hipY - 0.035, parts.pocketZ]}
          rotation={[0, 0, sign * 0.12]}
        >
          <boxGeometry args={[0.09, 0.012, 0.006]} />
        </mesh>
      ))}
    </Pop>
  )
}

const REGISTRY = {
  tee: Tee,
  sweater: Sweater,
  hoodie: Hoodie,
  jacket: Jacket,
  dress: Dress,
  jeans: Jeans,
}

export default function GarmentLayer({ id, rig, color }) {
  const Component = REGISTRY[id]
  if (!Component) return null
  return <Component key={id} rig={rig} color={color} />
}
