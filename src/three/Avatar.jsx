import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBox } from '@react-three/drei'
import { buildLoft, limbSections } from '../lib/geometry'
import { legSections, torsoProfile } from '../lib/rig'

const SKIN_ROUGHNESS = 0.72

export default function Avatar({ rig, appearance }) {
  const { skinColor, hairColor, faceTexture } = appearance

  const skinMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: skinColor,
        roughness: SKIN_ROUGHNESS,
        metalness: 0,
      }),
    [skinColor],
  )

  const hairMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: hairColor,
        roughness: 0.55,
        metalness: 0.06,
        side: THREE.DoubleSide,
      }),
    [hairColor],
  )

  const baseMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2a2c33',
        roughness: 0.86,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
    [],
  )

  const soleMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#191a1d', roughness: 0.9 }),
    [],
  )

  const shoeMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#dedbd3', roughness: 0.72, metalness: 0 }),
    [],
  )

  const faceMaterial = useMemo(() => {
    if (!faceTexture) return null
    return new THREE.MeshStandardMaterial({
      map: faceTexture,
      transparent: true,
      roughness: 0.62,
      metalness: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  }, [faceTexture])

  const torsoGeometry = useMemo(
    () => buildLoft(torsoProfile(rig), { segments: 54, capTop: true, capBottom: true }),
    [rig],
  )

  const armGeometry = useMemo(
    () =>
      buildLoft(
        limbSections(
          [
            [0, rig.upperArmRadius],
            [0.22, rig.upperArmRadius * 0.96],
            [0.48, rig.upperArmRadius * 0.82],
            [0.64, rig.forearmRadius * 1.08],
            [0.86, rig.forearmRadius * 0.94],
            [1, rig.forearmRadius * 0.8],
          ],
          rig.armLength,
        ),
        { segments: 26, capTop: true, capBottom: true },
      ),
    [rig],
  )

  const legGeometry = useMemo(
    () =>
      buildLoft(legSections(rig, { steps: 20 }), {
        segments: 32,
        capTop: true,
        capBottom: true,
      }),
    [rig],
  )

  const baseGeometry = useMemo(() => {
    const profile = torsoProfile(rig)
    const startY = rig.crotchY - 0.012
    const endY = rig.hipY + 0.028
    const trimmed = profile.filter((s) => s.y >= startY && s.y <= endY)
    const sections = [{ ...trimmed[0], y: startY, rx: trimmed[0].rx + 0.006, rz: trimmed[0].rz + 0.006 }]
    for (const s of trimmed) {
      if (s.y > startY && s.y < endY) sections.push({ ...s, rx: s.rx + 0.006, rz: s.rz + 0.006 })
    }
    sections.push({ y: endY, rx: trimmed[trimmed.length - 1].rx + 0.006, rz: trimmed[trimmed.length - 1].rz + 0.006 })
    return buildLoft(sections, { segments: 44, capBottom: true })
  }, [rig])

  const shortLegGeometry = useMemo(
    () =>
      buildLoft(
        legSections(rig, { from: 0, to: 0.18, grow: 0.006, steps: 6 }),
        { segments: 24, capTop: true, capBottom: true },
      ),
    [rig],
  )

  const handGeometry = useMemo(() => new THREE.SphereGeometry(1, 22, 16), [])
  const headGeometry = useMemo(() => new THREE.SphereGeometry(rig.headR, 56, 44), [rig.headR])
  const hairCrown = useMemo(
    () => new THREE.SphereGeometry(rig.headR * 1.04, 56, 32, 0, Math.PI * 2, 0, Math.PI * 0.33),
    [rig.headR],
  )
  const hairBack = useMemo(
    () =>
      new THREE.SphereGeometry(
        rig.headR * 1.032,
        56,
        32,
        Math.PI / 2 + 1.45,
        Math.PI * 2 - 2.9,
        Math.PI * 0.2,
        Math.PI * 0.38,
      ),
    [rig.headR],
  )

  const armPositions = [1, -1].map((sign) => ({
    sign,
    position: [sign * rig.shoulderJointX, rig.shoulderJointY, 0],
    rotation: [0, 0, sign * rig.armTilt],
    hand: [0, -rig.armLength - rig.forearmRadius * 0.42, 0.004],
    handScale: [rig.forearmRadius * 0.92, rig.forearmRadius * 1.45, rig.forearmRadius * 0.6],
  }))

  const legPositions = [1, -1].map((sign) => ({
    sign,
    position: [sign * rig.hipJointX, rig.hipJointY, 0],
    rotation: [0, 0, sign * rig.legTilt],
    shoeX: sign * (rig.hipJointX + Math.sin(rig.legTilt) * rig.legLength),
    shoeRotation: sign * 0.13,
  }))

  const skinProps = { material: skinMaterial }

  return (
    <group>
      <mesh geometry={torsoGeometry} {...skinProps} />
      <mesh geometry={baseGeometry} material={baseMaterial} />

      {armPositions.map(({ sign, position, rotation, hand, handScale }) => (
        <group key={`arm-${sign}`} position={position} rotation={rotation}>
          <mesh geometry={armGeometry} {...skinProps} castShadow />
          <mesh geometry={handGeometry} position={hand} scale={handScale} {...skinProps} />
        </group>
      ))}

      {legPositions.map(({ sign, position, rotation }) => (
        <group key={`leg-${sign}`} position={position} rotation={rotation}>
          <mesh geometry={legGeometry} {...skinProps} />
          <mesh geometry={shortLegGeometry} material={baseMaterial} />
        </group>
      ))}

      {legPositions.map(({ sign, shoeX, shoeRotation }) => (
        <group key={`shoe-${sign}`} position={[shoeX, 0, 0]} rotation={[0, shoeRotation, 0]}>
          <RoundedBox
            args={[0.095, 0.058, 0.235]}
            radius={0.022}
            smoothness={4}
            material={shoeMaterial}
            position={[0, 0.038, 0.048]}
          />
          <RoundedBox
            args={[0.102, 0.026, 0.245]}
            radius={0.01}
            smoothness={3}
            material={soleMaterial}
            position={[0, 0.013, 0.048]}
          />
          <mesh material={soleMaterial} position={[0, 0.05, 0.155]}>
            <boxGeometry args={[0.088, 0.03, 0.02]} />
          </mesh>
        </group>
      ))}

      <group position={[0, rig.headY, 0]} scale={[1, 1.16, 1.04]}>
        <mesh geometry={headGeometry} {...skinProps} />
        <mesh geometry={hairCrown} material={hairMaterial} />
        <mesh geometry={hairBack} material={hairMaterial} />
        {[1, -1].map((sign) => (
          <mesh
            key={`ear-${sign}`}
            geometry={handGeometry}
            material={skinMaterial}
            position={[sign * rig.headR * 0.98, -rig.headR * 0.04, -rig.headR * 0.06]}
            scale={[rig.headR * 0.16, rig.headR * 0.36, rig.headR * 0.24]}
          />
        ))}
        {faceMaterial && (
          <mesh material={faceMaterial} renderOrder={2}>
            <sphereGeometry
              args={[rig.headR * 1.007, 56, 44, Math.PI / 2 - 0.78, 1.56, 0.6, 1.74]}
            />
          </mesh>
        )}
      </group>
    </group>
  )
}

export function defaultAppearance() {
  return {
    skinColor: '#d5a184',
    hairColor: '#3d271b',
    faceTexture: null,
  }
}
