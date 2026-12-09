// #own (in #reka): the couples' own frames as a stack of prints. The picker, or a click on a print behind,
// brings a couple to the front with Flip; the stack cycles by itself until someone touches it; a fine pointer
// can pick a print up and it springs back. Each print's slot (place, size, turn) lives in index.html's CSS.
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import { Draggable } from 'gsap/Draggable'
import { SplitText } from 'gsap/SplitText'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(Flip, Draggable, SplitText, ScrollTrigger)

const root = document.getElementById('own')
if (root) {
  const stage = root.querySelector('.own__stage')
  const btns = [...root.querySelectorAll('[data-show]')]
  const sets = btns.map(b => b.dataset.show)
  const prints = [...stage.querySelectorAll('.pr')]
  const bars = btns.map(b => b.querySelector('.own__bar'))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const HOLD = 5 // seconds each couple stays in front while cycling
  let active = 0, auto = !reduced, inView = false, hover = false, tick

  // the depth classes set left/top/width; the turn is read from the slot's --r so GSAP owns the transform
  const turn = () => prints.forEach(p => gsap.set(p, { rotation: parseFloat(getComputedStyle(p).getPropertyValue('--r')) || 0 }))

  function show(i, animate = !reduced) {
    if (i === active) return
    const state = animate && Flip.getState(prints, { props: 'filter' })
    active = i
    prints.forEach(p => { p.dataset.depth = (sets.indexOf(p.dataset.set) - i + sets.length) % sets.length })
    btns.forEach((b, j) => b.setAttribute('aria-pressed', j === i))
    turn()
    if (state) Flip.from(state, { duration: 0.95, ease: 'power3.inOut', stagger: 0.035 })
  }

  // cycling: the front couple's bar fills, then the next one comes forward
  function cycle() {
    tick?.kill()
    if (!auto) return
    gsap.set(bars, { scaleX: 0 })
    tick = gsap.fromTo(bars[active], { scaleX: 0 }, { scaleX: 1, duration: HOLD, ease: 'none', paused: !inView || hover,
      onComplete: () => { show((active + 1) % sets.length); cycle() } })
  }
  function stop() {
    if (!auto) return
    auto = false
    tick?.kill()
    gsap.set(bars, { clearProps: 'transform' }) // the CSS bar under the pressed couple takes over
  }
  const resume = () => tick && (inView && !hover ? tick.play() : tick.pause())

  btns.forEach((b, j) => b.addEventListener('click', () => { stop(); show(j) }))
  prints.forEach(p => p.addEventListener('click', () => {
    const j = sets.indexOf(p.dataset.set)
    if (j !== active) { stop(); show(j) }
  }))
  stage.addEventListener('pointerenter', () => { hover = true; resume() })
  stage.addEventListener('pointerleave', () => { hover = false; resume() })
  ScrollTrigger.create({ trigger: stage, start: 'top bottom', end: 'bottom top', onToggle: s => { inView = s.isActive; resume() } })

  turn()

  // a mouse or trackpad can lift a print and drop it; it springs back to its slot (touch keeps the page scrolling)
  gsap.matchMedia().add('(pointer: fine)', () => {
    const drags = Draggable.create(prints, {
      zIndexBoost: false,
      onPress() { stop(); gsap.to(this.target, { scale: 1.04, duration: 0.25, ease: 'power2.out' }) },
      onRelease() { gsap.to(this.target, { x: 0, y: 0, scale: 1, duration: reduced ? 0 : 1.1, ease: 'elastic.out(1, 0.55)' }) },
    })
    return () => drags.forEach(d => d.kill())
  })

  if (reduced) {
    cycle()
  } else {
    // first sight: the heading rises word by word, the picker follows, the prints are dealt onto the stage, back to front
    const split = SplitText.create(root.querySelector('.own__title'), { type: 'words', mask: 'words' })
    const dealt = [...prints].sort((a, b) => b.dataset.depth - a.dataset.depth)
    gsap.timeline({ scrollTrigger: { trigger: root, start: 'top 75%', once: true }, onComplete: cycle })
      .from(split.words, { yPercent: 110, duration: 0.9, ease: 'power4.out', stagger: 0.07 })
      .from(root.querySelectorAll('.own__lead, .own__pick > button'), { y: 18, autoAlpha: 0, duration: 0.7, ease: 'power3.out', stagger: 0.07 }, '-=0.6')
      .from(dealt, { y: 160, rotation: '+=24', autoAlpha: 0, duration: 1.1, ease: 'power3.out', stagger: 0.08 }, '<')
  }
}
