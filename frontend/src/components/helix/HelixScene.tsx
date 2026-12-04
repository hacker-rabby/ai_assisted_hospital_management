import { useMemo, useRef, type MutableRefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { Bloom, DepthOfField, EffectComposer } from '@react-three/postprocessing'
import type { DepthOfFieldEffect } from 'postprocessing'
import * as THREE from 'three'
import {
  BioDigitalHelix,
  getHelixStrandPoint,
  getHeroRungWorldTransform,
  HELIX_ROTATION,
} from '@/components/helix/BioDigitalHelix'

interface CameraRigProps {
  scrollProgressRef: MutableRefObject<number>
  mouseRef: MutableRefObject<{ x: number; y: number }>
  dofEffectRef: MutableRefObject<DepthOfFieldEffect | null>
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function CameraChoreography({
  scrollProgressRef,
  mouseRef,
  dofEffectRef,
}: CameraRigProps) {
  const { camera } = useThree()

  const keyframes = useMemo(() => {
    const euler = new THREE.Euler(...HELIX_ROTATION)
    const heroRung = getHeroRungWorldTransform()

    // Stage 1 (0.00-0.25): Wide diagonal framing of entire helix (top-left -> bottom-right)
    const s1Pos = new THREE.Vector3(0.45, -0.35, 11.4)
    const s1Look = new THREE.Vector3(-0.35, 0.25, 0)

    // Stage 2 (0.25-0.55): Dive along backbone, cyan circuits sweeping top-left foreground
    const flyPoint = getHelixStrandPoint(0.36, 0).applyEuler(euler)
    const flyAhead = getHelixStrandPoint(0.64, 0).applyEuler(euler)
    const s2Pos = flyPoint.clone().add(new THREE.Vector3(-0.78, -0.28, 2.3))
    const s2Look = flyAhead.clone().add(new THREE.Vector3(0.55, -0.35, -0.5))

    // Stage 3 (0.55-0.80): Tight macro close-up on split amber-gold connector rings on left third
    const camRight = heroRung.tangent.clone().cross(heroRung.axis).normalize()
    if (camRight.z < 0) camRight.negate()
    const macroDir = camRight
      .clone()
      .multiplyScalar(1.25)
      .add(new THREE.Vector3(0, 0.16, 1.15))
      .normalize()
    const s3Pos = heroRung.center.clone().add(macroDir.multiplyScalar(1.58))
    const s3Look = heroRung.center.clone().add(new THREE.Vector3(0.42, -0.04, 0))

    // Stage 4 (0.80-1.00): Elevated wide pullback
    const s4Pos = new THREE.Vector3(-1.1, 1.9, 12.1)
    const s4Look = new THREE.Vector3(0.2, -0.1, 0)

    return {
      heroCenter: heroRung.center,
      s1Pos,
      s1Look,
      s2Pos,
      s2Look,
      s3Pos,
      s3Look,
      s4Pos,
      s4Look,
    }
  }, [])

  const currentPos = useRef(keyframes.s1Pos.clone())
  const currentLook = useRef(keyframes.s1Look.clone())
  const currentBokeh = useRef(0.6)
  const desiredPos = useMemo(() => new THREE.Vector3(), [])
  const desiredLook = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    const p = Math.max(0, Math.min(1, scrollProgressRef.current))
    let targetFov = 40
    let targetBokeh = 0.6

    if (p < 0.25) {
      const t = smoothstep(0.0, 0.25, p)
      desiredPos.lerpVectors(keyframes.s1Pos, keyframes.s2Pos, t * 0.16)
      desiredLook.lerpVectors(keyframes.s1Look, keyframes.s2Look, t * 0.16)
      targetFov = THREE.MathUtils.lerp(40, 41, t * 0.2)
      targetBokeh = THREE.MathUtils.lerp(0.55, 1.6, t)
    } else if (p < 0.55) {
      const t = smoothstep(0.25, 0.55, p)
      desiredPos.lerpVectors(keyframes.s1Pos, keyframes.s2Pos, 0.16 + t * 0.84)
      desiredLook.lerpVectors(keyframes.s1Look, keyframes.s2Look, 0.16 + t * 0.84)
      targetFov = THREE.MathUtils.lerp(41, 44, t)
      targetBokeh = THREE.MathUtils.lerp(1.6, 4.4, t)
    } else if (p < 0.80) {
      const t = smoothstep(0.55, 0.80, p)
      desiredPos.lerpVectors(keyframes.s2Pos, keyframes.s3Pos, t)
      desiredLook.lerpVectors(keyframes.s2Look, keyframes.s3Look, t)
      targetFov = THREE.MathUtils.lerp(44, 32, t)
      targetBokeh = THREE.MathUtils.lerp(4.4, 5.8, t)
    } else {
      const t = smoothstep(0.80, 1.0, p)
      const arcLift = Math.sin(t * Math.PI) * 1.5
      desiredPos.lerpVectors(keyframes.s3Pos, keyframes.s4Pos, t)
      desiredPos.y += arcLift
      desiredLook.lerpVectors(keyframes.s3Look, keyframes.s4Look, t)
      targetFov = THREE.MathUtils.lerp(32, 39, t)
      targetBokeh = THREE.MathUtils.lerp(5.8, 0.7, t)
    }

    const parallaxScale = p >= 0.55 && p < 0.80 ? 0.08 : 0.26
    desiredPos.x += mouseRef.current.x * parallaxScale
    desiredPos.y += mouseRef.current.y * parallaxScale * 0.7

    const damp = 1 - Math.exp(-delta * 6.5)
    currentPos.current.lerp(desiredPos, damp)
    currentLook.current.lerp(desiredLook, damp)
    currentBokeh.current = THREE.MathUtils.lerp(currentBokeh.current, targetBokeh, damp)

    camera.position.copy(currentPos.current)
    camera.lookAt(currentLook.current)

    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, damp)
      camera.updateProjectionMatrix()
    }

    if (dofEffectRef.current) {
      dofEffectRef.current.bokehScale = currentBokeh.current
      dofEffectRef.current.target?.copy(keyframes.heroCenter)
    }
  })

  return null
}

export function HelixScene({
  scrollProgressRef,
  mouseRef,
}: {
  scrollProgressRef: MutableRefObject<number>
  mouseRef: MutableRefObject<{ x: number; y: number }>
}) {
  const dofEffectRef = useRef<DepthOfFieldEffect | null>(null)
  const initialFocus = useMemo(() => getHeroRungWorldTransform().center, [])

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0.45, -0.35, 11.4], fov: 40, near: 0.1, far: 100 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      className="h-full w-full"
    >
      <ambientLight intensity={0.22} color="#1e3a5f" />
      <directionalLight position={[-6, 7, 6]} intensity={1.35} color="#7dd3fc" />
      <directionalLight position={[6, -5, 4]} intensity={0.85} color="#ffb020" />
      <pointLight position={[0, 0, 2.5]} intensity={1.2} distance={8} color="#ffb020" />

      <Environment resolution={256}>
        {/* Cool-blue rim highlight strips */}
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#38bdf8"
          scale={[12, 1.5, 1]}
          position={[-6, 5, -3]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#0ea5e9"
          scale={[10, 1.2, 1]}
          position={[7, 4, 2]}
          target={[0, 0, 0]}
        />
        {/* Warm-amber highlight strips for metallic sleeves */}
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#ffb020"
          scale={[6, 0.9, 1]}
          position={[0, -4, 3]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={1.2}
          color="#f59e0b"
          scale={[4, 4, 1]}
          position={[-4, -2, -4]}
          target={[0, 0, 0]}
        />
      </Environment>

      <BioDigitalHelix />

      <CameraChoreography
        scrollProgressRef={scrollProgressRef}
        mouseRef={mouseRef}
        dofEffectRef={dofEffectRef}
      />

      <EffectComposer multisampling={4}>
        <Bloom
          mipmapBlur
          luminanceThreshold={1.0}
          luminanceSmoothing={0.25}
          intensity={1.2}
        />
        <DepthOfField
          ref={dofEffectRef}
          target={[initialFocus.x, initialFocus.y, initialFocus.z]}
          focalLength={0.032}
          bokehScale={0.6}
          height={480}
        />
      </EffectComposer>
    </Canvas>
  )
}
