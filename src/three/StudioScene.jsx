import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import Avatar from './Avatar'
import GarmentLayer from './Garments'

export const VIEW_PRESETS = {
  front: { theta: 0, phi: 1.48, dist: 3.32 },
  threeQuarter: { theta: 0.62, phi: 1.45, dist: 3.24 },
  side: { theta: 1.55, phi: 1.49, dist: 3.12 },
}

const TARGET_Y = 0.94

function ViewTween({ controlsRef, request }) {
  const { camera } = useThree()
  const tween = useRef(null)
  const autoRef = useRef(false)

  useEffect(() => {
    const controls = controlsRef.current
    if (!request || !controls) return
    const preset = VIEW_PRESETS[request.preset] || VIEW_PRESETS.front
    const target = new THREE.Vector3(0, TARGET_Y, 0)
    const to = new THREE.Vector3(
      preset.dist * Math.sin(preset.phi) * Math.sin(preset.theta),
      target.y + preset.dist * Math.cos(preset.phi),
      preset.dist * Math.sin(preset.phi) * Math.cos(preset.theta),
    )
    autoRef.current = controls.autoRotate
    controls.autoRotate = false
    controls.enabled = false
    tween.current = { from: camera.position.clone(), to, t: 0 }
  }, [request, camera, controlsRef])

  useFrame((_, delta) => {
    const active = tween.current
    if (!active) return
    active.t = Math.min(1, active.t + delta / 0.7)
    const eased = 1 - Math.pow(1 - active.t, 3)
    camera.position.lerpVectors(active.from, active.to, eased)
    camera.lookAt(0, TARGET_Y, 0)
    if (active.t >= 1) {
      tween.current = null
      const controls = controlsRef.current
      if (controls) {
        controls.enabled = true
        controls.autoRotate = autoRef.current
        controls.update()
      }
    }
  })

  return null
}

function Pedestal() {
  const ringGeometry = useMemo(() => new THREE.RingGeometry(0.985, 1.0, 96), [])
  return (
    <group>
      <mesh position={[0, -0.035, 0]}>
        <cylinderGeometry args={[1.02, 1.04, 0.07, 96]} />
        <meshStandardMaterial color="#14161b" roughness={0.78} metalness={0.12} />
      </mesh>
      <mesh geometry={ringGeometry} position={[0, 0.0015, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshBasicMaterial color="#2c3138" transparent opacity={0.85} />
      </mesh>
    </group>
  )
}

function SceneContents({ rig, appearance, garmentId, color, autoRotate, viewRequest }) {
  const controlsRef = useRef()
  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[2.4, 3.6, 2.8]} intensity={2.45} color="#fff5ea" />
      <directionalLight position={[-2.8, 2.1, 1.4]} intensity={0.85} color="#cdddff" />
      <directionalLight position={[-0.4, 2.8, -3.2]} intensity={2.0} color="#ffffff" />
      <pointLight position={[0, 0.75, 2.3]} intensity={0.45} color="#ffd9b8" />

      <Environment resolution={256}>
        <Lightformer
          form="rect"
          intensity={1.4}
          color="#ffffff"
          position={[0, 3.2, 2.2]}
          scale={[7, 3.4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.55}
          color="#bcd2ff"
          position={[-3.4, 2.2, 0.4]}
          rotation-y={Math.PI / 2}
          scale={[4.5, 3.4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.4}
          color="#e4ffb0"
          position={[3.2, 1.5, -2.2]}
          rotation-y={-Math.PI / 2.2}
          scale={[4, 2.6, 1]}
        />
        <Lightformer form="ring" intensity={0.5} color="#ffffff" position={[0, 1.2, -3.4]} scale={5} />
      </Environment>

      <Pedestal />
      <group>
        <Avatar rig={rig} appearance={appearance} />
        {garmentId && <GarmentLayer id={garmentId} rig={rig} color={color} />}
      </group>

      <ContactShadows
        position={[0, 0.004, 0]}
        opacity={0.55}
        scale={4.2}
        blur={2.6}
        far={2.4}
        resolution={512}
        color="#000000"
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[0, TARGET_Y, 0]}
        enablePan={false}
        enableDamping
        dampingFactor={0.075}
        minDistance={1.55}
        maxDistance={5.4}
        minPolarAngle={0.45}
        maxPolarAngle={1.62}
        autoRotate={autoRotate}
        autoRotateSpeed={1.35}
      />
      <ViewTween controlsRef={controlsRef} request={viewRequest} />
    </>
  )
}

export default function StudioScene({ rig, appearance, garmentId, color, autoRotate, viewRequest }) {
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ position: [0.28, 1.08, 3.3], fov: 32, near: 0.05, far: 30 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
    >
      <SceneContents
        rig={rig}
        appearance={appearance}
        garmentId={garmentId}
        color={color}
        autoRotate={autoRotate}
        viewRequest={viewRequest}
      />
    </Canvas>
  )
}
