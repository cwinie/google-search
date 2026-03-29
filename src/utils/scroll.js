import { lerp } from './lerp.js'

export class ScrollTracker {
  constructor() {
    this.current = 0
    this.target = 0
    this.ease = 0.08

    window.addEventListener('scroll', () => {
      this.target = window.scrollY
    }, { passive: true })
  }

  update() {
    this.current = lerp(this.current, this.target, this.ease)
    return this.current
  }

  get progress() {
    return this.current / window.innerHeight
  }
}

export function initReveal() {
  const elements = document.querySelectorAll('[data-reveal]')

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          observer.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.12 }
  )

  elements.forEach((el) => observer.observe(el))
}

export function initNavScroll() {
  const nav = document.getElementById('nav')
  const heroHeight = window.innerHeight * 0.8

  const update = () => {
    if (window.scrollY > heroHeight) {
      nav.classList.add('nav--scrolled')
    } else {
      nav.classList.remove('nav--scrolled')
    }
  }

  window.addEventListener('scroll', update, { passive: true })
  update()
}

export function initTiltCards() {
  const cards = document.querySelectorAll('[data-tilt]')
  const isMobile = window.innerWidth < 768 || navigator.maxTouchPoints > 0

  if (isMobile) return

  cards.forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width - 0.5
      const y = (e.clientY - rect.top) / rect.height - 0.5
      const rotX = y * -10
      const rotY = x * 10
      card.style.transform = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(8px)`
    })

    card.addEventListener('mouseleave', () => {
      card.style.transform = ''
    })
  })
}
