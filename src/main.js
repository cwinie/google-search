import './style.css'
import { SceneManager } from './three/SceneManager.js'
import { ScrollTracker, initReveal, initNavScroll, initTiltCards } from './utils/scroll.js'

const canvas = document.getElementById('hero-canvas')
const sceneManager = new SceneManager(canvas)
const scrollTracker = new ScrollTracker()

// DOM features
initReveal()
initNavScroll()
initTiltCards()

// Trigger hero section reveals immediately
document.querySelectorAll('#hero [data-reveal]').forEach((el, i) => {
  setTimeout(() => el.classList.add('is-visible'), 200 + i * 120)
})

// Animation loop
function tick() {
  requestAnimationFrame(tick)
  const scrollProgress = scrollTracker.update() / window.innerHeight
  sceneManager.update(scrollProgress)
}

tick()
