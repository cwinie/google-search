import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { HeroScene } from './HeroScene.js'

const isMobile = window.innerWidth < 768 || navigator.maxTouchPoints > 1

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas
    this._initRenderer()
    this._initCamera()
    this._initScene()
    this._initPostProcessing()
    this._initHeroScene()
    this._initResizeHandler()
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !isMobile,
      alpha: false,
    })
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2))
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.2
  }

  _initCamera() {
    this.camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    )
    this.camera.position.set(0, 0, 10)
  }

  _initScene() {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x0a0a0f)
    this.scene.fog = new THREE.FogExp2(0x0a0a0f, 0.04)

    // Room environment for PBR lighting
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environment = env
    pmrem.dispose()
  }

  _initPostProcessing() {
    this.composer = new EffectComposer(this.renderer)

    const renderPass = new RenderPass(this.scene, this.camera)
    this.composer.addPass(renderPass)

    if (!isMobile) {
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.4,  // strength
        0.8,  // radius
        0.85  // threshold
      )
      this.composer.addPass(this.bloomPass)
    }

    const outputPass = new OutputPass()
    this.composer.addPass(outputPass)
  }

  _initHeroScene() {
    this.heroScene = new HeroScene(this.scene)
  }

  _initResizeHandler() {
    const onResize = () => {
      const w = window.innerWidth
      const h = window.innerHeight
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
      this.renderer.setSize(w, h)
      this.composer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)
  }

  update(scrollProgress) {
    this.heroScene.setScrollProgress(scrollProgress)
    this.heroScene.update(this.camera)
    this.composer.render()
  }
}
