import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export const HELIX_RADIUS = 1.62
export const HELIX_TURNS = 2.15
export const HELIX_HEIGHT = 20.0
export const RUNG_COUNT = 22
export const HERO_RUNG_INDEX = 11
export const HELIX_ROTATION: [number, number, number] = [0.14, 0.24, 0.94]

export function getHelixStrandPoint(t: number, strandOffset: number): THREE.Vector3 {
  const y = (t - 0.5) * HELIX_HEIGHT
  const angle = t * Math.PI * 2 * HELIX_TURNS + strandOffset
  return new THREE.Vector3(
    Math.cos(angle) * HELIX_RADIUS,
    y,
    Math.sin(angle) * HELIX_RADIUS
  )
}

export function getHeroRungWorldTransform(): {
  center: THREE.Vector3
  axis: THREE.Vector3
  tangent: THREE.Vector3
} {
  const t = (HERO_RUNG_INDEX + 0.5) / RUNG_COUNT
  const pA = getHelixStrandPoint(t, 0)
  const pB = getHelixStrandPoint(t, Math.PI)
  const pNext = getHelixStrandPoint(t + 0.02, 0)
  const euler = new THREE.Euler(...HELIX_ROTATION)

  const wA = pA.clone().applyEuler(euler)
  const wB = pB.clone().applyEuler(euler)
  const wNext = pNext.clone().applyEuler(euler)

  const center = wA.clone().add(wB).multiplyScalar(0.5)
  const axis = wB.clone().sub(wA).normalize()
  const tangent = wNext.clone().sub(wA).normalize()
  return { center, axis, tangent }
}

function createCircuitTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    // Crisp cyan bio-digital PCB trace segments along the gunmetal cylinder
    ctx.strokeStyle = '#00E5FF'
    ctx.fillStyle = '#00E5FF'
    ctx.lineCap = 'square'

    for (let row = 0; row < 18; row++) {
      const yBase = 22 + row * 27
      let x = (row * 73) % 140
      ctx.lineWidth = row % 3 === 0 ? 3.2 : 2.0

      while (x < canvas.width - 40) {
        const segLen = 36 + ((row * 31 + x) % 80)
        const stepY = ((row + x) % 2 === 0 ? 1 : -1) * (8 + (row % 3) * 5)

        ctx.beginPath()
        ctx.moveTo(x, yBase)
        ctx.lineTo(x + segLen * 0.65, yBase)
        ctx.lineTo(x + segLen * 0.65 + 10, yBase + stepY)
        ctx.lineTo(x + segLen, yBase + stepY)
        ctx.stroke()

        // Micro node pads
        ctx.beginPath()
        ctx.arc(x, yBase, 3.2, 0, Math.PI * 2)
        ctx.fill()

        ctx.beginPath()
        ctx.arc(x + segLen, yBase + stepY, 2.6, 0, Math.PI * 2)
        ctx.fill()

        x += segLen + 26 + ((row * 19) % 45)
      }
    }

    // Fine secondary bus ticks
    ctx.globalAlpha = 0.55
    ctx.lineWidth = 1.4
    for (let i = 0; i < 65; i++) {
      const x = (i * 97) % (canvas.width - 60)
      const y = (i * 53) % (canvas.height - 20)
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 22, y)
      ctx.stroke()
    }
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 1)
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}

interface BackboneSegmentData {
  key: string
  position: THREE.Vector3
  quaternion: THREE.Quaternion
  length: number
  jointPosition: THREE.Vector3
}

interface RungData {
  index: number
  center: THREE.Vector3
  quaternion: THREE.Quaternion
  halfLength: number
  isHero: boolean
}

export function BioDigitalHelix() {
  const groupRef = useRef<THREE.Group>(null)
  const amberMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([])
  const circuitTexture = useMemo(() => createCircuitTexture(), [])

  const backboneMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#0d1524'),
      roughness: 0.35,
      metalness: 0.85,
      emissive: new THREE.Color('#00E5FF'),
      emissiveMap: circuitTexture,
      emissiveIntensity: 1.55,
    })
    return mat
  }, [circuitTexture])

  const jointMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#131d30'),
        roughness: 0.28,
        metalness: 0.9,
      }),
    []
  )

  const glassRungMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0b1526'),
        roughness: 0.14,
        metalness: 0.55,
        transmission: 0.32,
        thickness: 0.4,
        ior: 1.45,
        clearcoat: 1.0,
        clearcoatRoughness: 0.12,
        transparent: true,
        opacity: 0.92,
      }),
    []
  )

  const amberMaterial = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#FFB020'),
      emissive: new THREE.Color('#FFB020'),
      emissiveIntensity: 2.8,
      roughness: 0.2,
      metalness: 0.4,
      toneMapped: false,
    })
    amberMaterialsRef.current = [mat]
    return mat
  }, [])

  const { segments, rungs } = useMemo(() => {
    const segs: BackboneSegmentData[] = []
    const up = new THREE.Vector3(0, 1, 0)
    const backboneSteps = 44

    for (const strandOffset of [0, Math.PI]) {
      for (let i = 0; i < backboneSteps; i++) {
        const t0 = i / backboneSteps
        const t1 = (i + 1) / backboneSteps
        const p0 = getHelixStrandPoint(t0, strandOffset)
        const p1 = getHelixStrandPoint(t1, strandOffset)
        const dir = p1.clone().sub(p0)
        const len = dir.length()
        const mid = p0.clone().add(p1).multiplyScalar(0.5)
        const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize())

        segs.push({
          key: `s-${strandOffset}-${i}`,
          position: mid,
          quaternion: quat,
          length: len * 0.96,
          jointPosition: p0,
        })
      }
    }

    const rungList: RungData[] = []
    for (let i = 0; i < RUNG_COUNT; i++) {
      const t = (i + 0.5) / RUNG_COUNT
      const pA = getHelixStrandPoint(t, 0)
      const pB = getHelixStrandPoint(t, Math.PI)
      const dir = pB.clone().sub(pA)
      const totalDist = dir.length()
      const center = pA.clone().add(pB).multiplyScalar(0.5)
      const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize())
      // Leave crisp center split gap
      const gapHalf = 0.085
      const halfLength = totalDist * 0.5 - gapHalf

      rungList.push({
        index: i,
        center,
        quaternion: quat,
        halfLength,
        isHero: i === HERO_RUNG_INDEX,
      })
    }

    return { segments: segs, rungs: rungList }
  }, [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    circuitTexture.offset.x = (circuitTexture.offset.x - delta * 0.045) % 1

    const pulse = 2.65 + Math.sin(t * 2.1) * 0.32
    for (const mat of amberMaterialsRef.current) {
      mat.emissiveIntensity = pulse
    }

    if (groupRef.current) {
      // Subtle organic micro-breathing without drifting off camera choreography
      groupRef.current.rotation.y = HELIX_ROTATION[1] + Math.sin(t * 0.35) * 0.025
    }
  })

  return (
    <group ref={groupRef} rotation={HELIX_ROTATION}>
      {/* Segmented gunmetal backbones + amber joint collars */}
      {segments.map((seg) => (
        <group key={seg.key}>
          <mesh
            position={seg.position}
            quaternion={seg.quaternion}
            material={backboneMaterial}
          >
            <cylinderGeometry args={[0.145, 0.145, seg.length, 24]} />
          </mesh>

          <mesh position={seg.jointPosition} material={jointMaterial}>
            <sphereGeometry args={[0.155, 16, 16]} />
          </mesh>

          <mesh
            position={seg.jointPosition}
            quaternion={seg.quaternion}
            material={amberMaterial}
          >
            <torusGeometry args={[0.155, 0.011, 10, 28]} />
          </mesh>
        </group>
      ))}

      {/* Base-pair rungs with translucent glass sleeves and facing amber-gold split rings */}
      {rungs.map((rung) => {
        const sleeveLen = rung.halfLength - 0.18
        const tipOffset = 0.085
        const sleeveCenterOffset = tipOffset + sleeveLen * 0.5 + 0.04

        return (
          <group
            key={rung.index}
            position={rung.center}
            quaternion={rung.quaternion}
          >
            {/* Positive half-rung */}
            <group position={[0, 0, 0]}>
              <mesh
                position={[0, sleeveCenterOffset, 0]}
                material={glassRungMaterial}
              >
                <cylinderGeometry args={[0.095, 0.105, sleeveLen, 24]} />
              </mesh>
              <mesh
                position={[0, tipOffset + 0.025, 0]}
                material={jointMaterial}
              >
                <cylinderGeometry args={[0.115, 0.115, 0.07, 24]} />
              </mesh>
              {/* Outer concentric amber ring */}
              <mesh
                position={[0, tipOffset, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={amberMaterial}
              >
                <torusGeometry args={[0.14, 0.012, 12, 36]} />
              </mesh>
              {/* Inner glowing ring */}
              <mesh
                position={[0, tipOffset + 0.012, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={amberMaterial}
              >
                <torusGeometry args={[0.098, 0.013, 12, 32]} />
              </mesh>
              {/* Core micro emitter ring */}
              <mesh
                position={[0, tipOffset - 0.005, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={amberMaterial}
              >
                <torusGeometry args={[0.048, 0.009, 10, 24]} />
              </mesh>
            </group>

            {/* Negative facing half-rung */}
            <group position={[0, 0, 0]}>
              <mesh
                position={[0, -sleeveCenterOffset, 0]}
                material={glassRungMaterial}
              >
                <cylinderGeometry args={[0.105, 0.095, sleeveLen, 24]} />
              </mesh>
              <mesh
                position={[0, -(tipOffset + 0.025), 0]}
                material={jointMaterial}
              >
                <cylinderGeometry args={[0.115, 0.115, 0.07, 24]} />
              </mesh>
              <mesh
                position={[0, -tipOffset, 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={amberMaterial}
              >
                <torusGeometry args={[0.14, 0.012, 12, 36]} />
              </mesh>
              <mesh
                position={[0, -(tipOffset + 0.012), 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={amberMaterial}
              >
                <torusGeometry args={[0.098, 0.013, 12, 32]} />
              </mesh>
              <mesh
                position={[0, -(tipOffset - 0.005), 0]}
                rotation={[Math.PI / 2, 0, 0]}
                material={amberMaterial}
              >
                <torusGeometry args={[0.048, 0.009, 10, 24]} />
              </mesh>
            </group>
          </group>
        )
      })}
    </group>
  )
}
