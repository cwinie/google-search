import * as THREE from 'three'
import { lerp } from '../utils/lerp.js'
import particleVert from './shaders/particle.vert?raw'
import particleFrag from './shaders/particle.frag?raw'

const isMobile = window.innerWidth < 768 || navigator.maxTouchPoints > 1
const INSTANCE_COUNT = isMobile ? 25 : 60
const PARTICLE_COUNT = isMobile ? 800 : 2500

export class HeroScene {
  constructor(scene) {
    this.scene = scene
    this.clock = new THREE.Clock()

    // Mouse parallax state
    this.mouseTarget = new THREE.Vector2(0, 0)
    this.mouseCurrent = new THREE.Vector2(0, 0)

    // Per-instance animation state
    this.phases = new Float32Array(INSTANCE_COUNT)
    this.rotSpeeds = new Float32Array(INSTANCE_COUNT * 3)
    this.floatAmps = new Float32Array(INSTANCE_COUNT)
    this.basePositions = new Float32Array(INSTANCE_COUNT * 3)

    // Scroll uniform
    this.scrollProgress = 0

    this._initLights()
    this._initInstances()
    this._initParticles()
    this._initMouseListener()
  }

  _initLights() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.4)
    this.scene.add(ambient)

    const key = new THREE.DirectionalLight(0xffeedd, 1.8)
    key.position.set(5, 8, 5)
    this.scene.add(key)

    const fill = new THREE.DirectionalLight(0xc8a96e, 0.6)
    fill.position.set(-8, 2, -4)
    this.scene.add(fill)

    const rim = new THREE.DirectionalLight(0x8080ff, 0.4)
    rim.position.set(0, -5, -8)
    this.scene.add(rim)
  }

  _initInstances() {
    // Create a pool of geometries to mix
    const geos = [
      new THREE.IcosahedronGeometry(1, 1),
      new THREE.TorusGeometry(0.7, 0.25, 12, 24),
      new THREE.CylinderGeometry(0.5, 0.7, 1.2, 8),
      new THREE.OctahedronGeometry(1, 0),
      new THREE.BoxGeometry(1, 1, 1),
    ]

    // Primary material — metallic objects
    const matPrimary = new THREE.MeshStandardMaterial({
      color: 0xe0e0f0,
      roughness: 0.15,
      metalness: 0.8,
    })

    // Accent material — warm glowing instances
    const matAccent = new THREE.MeshStandardMaterial({
      color: 0xc8a96e,
      roughness: 0.2,
      metalness: 0.6,
      emissive: new THREE.Color(0xc8a96e),
      emissiveIntensity: 0.3,
    })

    // Use merged geometry approach for InstancedMesh
    // We'll create multiple InstancedMeshes, one per geometry type
    this.instancedMeshes = []

    const countPerGeo = Math.floor(INSTANCE_COUNT / geos.length)
    let instanceIndex = 0

    geos.forEach((geo, gi) => {
      const count = gi === geos.length - 1
        ? INSTANCE_COUNT - instanceIndex
        : countPerGeo

      const mat = gi === 1 || gi === 3 ? matAccent.clone() : matPrimary.clone()
      const mesh = new THREE.InstancedMesh(geo, mat, count)
      mesh.frustumCulled = false

      const dummy = new THREE.Object3D()

      for (let i = 0; i < count; i++) {
        const idx = instanceIndex + i

        // Random position in a sphere
        const r = 4 + Math.random() * 6
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)

        const x = r * Math.sin(phi) * Math.cos(theta)
        const y = (Math.random() - 0.5) * 8
        const z = (Math.random() - 0.5) * 4 - 2

        this.basePositions[idx * 3] = x
        this.basePositions[idx * 3 + 1] = y
        this.basePositions[idx * 3 + 2] = z

        this.phases[idx] = Math.random() * Math.PI * 2
        this.rotSpeeds[idx * 3] = (Math.random() - 0.5) * 0.008
        this.rotSpeeds[idx * 3 + 1] = (Math.random() - 0.5) * 0.012
        this.rotSpeeds[idx * 3 + 2] = (Math.random() - 0.5) * 0.006
        this.floatAmps[idx] = 0.3 + Math.random() * 0.4

        const scale = 0.15 + Math.random() * 0.3
        dummy.position.set(x, y, z)
        dummy.rotation.set(
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI * 2
        )
        dummy.scale.setScalar(scale)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
      }

      mesh.instanceMatrix.needsUpdate = true
      this.scene.add(mesh)
      this.instancedMeshes.push({ mesh, count, offset: instanceIndex })
      instanceIndex += count
    })

    // Store per-instance rotation accumulators
    this.rotations = new Float32Array(INSTANCE_COUNT * 3)
    this.scales = new Float32Array(INSTANCE_COUNT).fill(1)

    // Init rotation from random starting values
    for (let i = 0; i < INSTANCE_COUNT; i++) {
      this.rotations[i * 3] = Math.random() * Math.PI * 2
      this.rotations[i * 3 + 1] = Math.random() * Math.PI * 2
      this.rotations[i * 3 + 2] = Math.random() * Math.PI * 2
    }

    this._dummy = new THREE.Object3D()
  }

  _initParticles() {
    const positions = new Float32Array(PARTICLE_COUNT * 3)
    const sizes = new Float32Array(PARTICLE_COUNT)
    const phases = new Float32Array(PARTICLE_COUNT)

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20
      positions[i * 3 + 1] = (Math.random() - 0.5) * 12
      positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 4
      sizes[i] = 1 + Math.random() * 2.5
      phases[i] = Math.random() * Math.PI * 2
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))

    this.particleUniforms = {
      uTime: { value: 0 },
      uScrollProgress: { value: 0 },
      uOpacity: { value: 0.6 },
      uColor: { value: new THREE.Color(0x6060a0) },
    }

    const mat = new THREE.ShaderMaterial({
      vertexShader: particleVert,
      fragmentShader: particleFrag,
      uniforms: this.particleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    this.particles = new THREE.Points(geo, mat)
    this.scene.add(this.particles)
  }

  _initMouseListener() {
    if (window.innerWidth < 768) return
    window.addEventListener('mousemove', (e) => {
      this.mouseTarget.x = (e.clientX / window.innerWidth - 0.5) * 2
      this.mouseTarget.y = (e.clientY / window.innerHeight - 0.5) * -2
    })
  }

  update(camera) {
    const t = this.clock.getElapsedTime()

    // Smooth mouse
    this.mouseCurrent.x = lerp(this.mouseCurrent.x, this.mouseTarget.x, 0.04)
    this.mouseCurrent.y = lerp(this.mouseCurrent.y, this.mouseTarget.y, 0.04)

    // Camera parallax
    camera.position.x = lerp(camera.position.x, this.mouseCurrent.x * 1.5, 0.05)
    camera.position.y = lerp(camera.position.y, this.mouseCurrent.y * 0.8, 0.05)

    // Scroll-driven scale fade
    const scrollFade = Math.max(0, 1 - this.scrollProgress * 1.8)

    // Update instances
    this.instancedMeshes.forEach(({ mesh, count, offset }) => {
      for (let i = 0; i < count; i++) {
        const idx = offset + i
        const phase = this.phases[idx]

        const bx = this.basePositions[idx * 3]
        const by = this.basePositions[idx * 3 + 1]
        const bz = this.basePositions[idx * 3 + 2]

        // Float animation
        const fx = Math.sin(t * 0.3 + phase) * this.floatAmps[idx]
        const fy = Math.cos(t * 0.4 + phase * 1.3) * this.floatAmps[idx] * 0.7
        const fz = Math.sin(t * 0.25 + phase * 0.8) * 0.3

        // Accumulate rotation
        this.rotations[idx * 3] += this.rotSpeeds[idx * 3]
        this.rotations[idx * 3 + 1] += this.rotSpeeds[idx * 3 + 1]
        this.rotations[idx * 3 + 2] += this.rotSpeeds[idx * 3 + 2]

        // Scroll scale
        const targetScale = scrollFade
        this.scales[idx] = lerp(this.scales[idx], targetScale, 0.04)

        // Base scale from original (approx 0.15–0.45, stored implicitly in matrix)
        this._dummy.position.set(bx + fx, by + fy, bz + fz)
        this._dummy.rotation.set(
          this.rotations[idx * 3],
          this.rotations[idx * 3 + 1],
          this.rotations[idx * 3 + 2]
        )
        // We need original scale — approximate per-instance with phase-based size
        const baseScale = 0.15 + ((phase / (Math.PI * 2)) * 0.3)
        this._dummy.scale.setScalar(baseScale * this.scales[idx])
        this._dummy.updateMatrix()
        mesh.setMatrixAt(i, this._dummy.matrix)
      }
      mesh.instanceMatrix.needsUpdate = true
    })

    // Update particles
    this.particleUniforms.uTime.value = t
    this.particleUniforms.uScrollProgress.value = this.scrollProgress
  }

  setScrollProgress(p) {
    this.scrollProgress = p
  }
}
