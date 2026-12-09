// The hero (.hx in index.html) as a moving e-card: the arch rises open, the headline comes up line by line with
// "video" underlined by hand, the prints and notes are dealt round the arch and then float; petals fall, hearts rise
// off the new-wish note, the guest's recording counts up. A fine pointer tilts the scene; scrolling away drifts it apart.
// Reduced motion: none of it, the still card stays.
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(SplitText, DrawSVGPlugin, ScrollTrigger)

const hero = document.querySelector('.hx')
if (hero && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const q = s => hero.querySelector(s)
  const qa = s => [...hero.querySelectorAll(s)]
  const floats = qa('.hx__float')
  const cards = floats.map(f => f.querySelector('.hx__card'))
  const loops = [] // the endless moves, paused while the hero is off screen
  const loop = t => (loops.push(t), t)
  const R = gsap.utils.random

  // ---- the entrance
  const split = SplitText.create(q('h1'), { type: 'lines', mask: 'lines', linesClass: 'hx__l' })
  gsap.timeline({ defaults: { ease: 'power4.out' } })
    .fromTo('.hx__arch', { clipPath: 'inset(100% 0% 0% 0% round 999px 999px 26px 26px)' },
      { clipPath: 'inset(0% 0% 0% 0% round 999px 999px 26px 26px)', duration: 1.3, ease: 'expo.out' })
    .from('.hx__arch > img', { scale: 1.35, duration: 2, ease: 'expo.out' }, '<')
    .from('.hx__fl', { scale: 0, rotation: (i) => (i ? 25 : -25), duration: 1.4, ease: 'back.out(1.4)', stagger: 0.12 }, '-=1')
    .from(split.lines, { yPercent: 105, duration: 1, stagger: 0.1 }, 0.15)
    .from('.hx__line path', { drawSVG: 0, duration: 0.9, ease: 'power2.inOut' }, 0.9)
    .from(['.hx__kicker', '.hx__lead', '.hx .btn-row > *'], { y: 20, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.35)
    .from('.hx__rec', { y: 16, autoAlpha: 0, duration: 0.6 }, 0.9)
    .from(cards, { scale: 0.4, autoAlpha: 0, y: 60, rotation: () => R(-18, 18), duration: 1.1, ease: 'back.out(1.6)', stagger: 0.12 }, 0.7)
    .add(idle)

  function idle() {
    // the prints and notes bob, each at its own pace
    cards.forEach((c, i) => loop(gsap.to(c, { y: i % 2 ? 12 : -12, rotation: i % 2 ? -2 : 2, duration: R(2.6, 3.6), ease: 'sine.inOut', yoyo: true, repeat: -1 })))
    // the flourishes sway from the arch's feet, the pelamin breathes, the glows drift
    qa('.hx__fl').forEach((f, i) => loop(gsap.to(f, { rotation: i ? -3 : 3, duration: 3.4 + i * 0.6, ease: 'sine.inOut', yoyo: true, repeat: -1 })))
    loop(gsap.to('.hx__arch > img', { scale: 1.08, duration: 12, ease: 'sine.inOut', yoyo: true, repeat: -1 }))
    qa('.hx__glow i').forEach(g => loop(gsap.to(g, { x: () => R(-80, 80), y: () => R(-60, 60), duration: R(8, 12), ease: 'sine.inOut', yoyo: true, repeat: -1, repeatRefresh: true })))
    // the guest's wish records from 0:00 to 0:30, the red dot pulsing
    const time = q('.hx__rec time'), clock = { s: 0 }
    loop(gsap.to(clock, { s: 30, duration: 30, ease: 'none', repeat: -1, onUpdate: () => { time.textContent = '0:' + String(Math.floor(clock.s)).padStart(2, '0') } }))
    loop(gsap.to('.hx__rec b', { scale: 0.6, opacity: 0.5, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1 }))
    // hearts rise off the new-wish note
    qa('.hx__hearts svg').forEach((h, i) => loop(gsap.fromTo(h,
      { y: 0, x: 0, scale: 0.4, opacity: 0 },
      { keyframes: { y: [0, -50, -110], x: [0, R(-14, 14), R(-26, 26)], scale: [0.4, 1, 0.8], opacity: [0, 1, 0] },
        duration: 2.6, ease: 'none', repeat: -1, delay: i * 0.55, repeatDelay: 0.3 })))
    petals()
  }

  // ---- petals: each falls on its own line, sways, and turns over as it goes
  function petals() {
    const box = q('.hx__petals')
    const colours = ['#f2b8a0', '#e98a72', '#f7d6c6', '#d9a86a', '#fbe9df']
    const n = innerWidth < 640 ? 10 : 18
    for (let k = 0; k < n; k++) {
      const p = document.createElement('span'); p.className = 'hx__petal'
      const i = document.createElement('i'); i.style.cssText = `--s:${R(10, 20)}px;--c:${colours[k % colours.length]}`
      p.append(i); box.append(p)
      let drop // this petal's current fall; a new one starts at the top when it lands
      const fall = () => {
        const h = box.offsetHeight, w = box.offsetWidth
        gsap.set(p, { x: R(0, w), y: -30, opacity: R(0.55, 0.95) })
        drop = gsap.to(p, { y: h + 30, x: `+=${R(-140, 140)}`, rotation: R(-360, 360), duration: R(9, 16), ease: 'none', onComplete: fall })
      }
      loop(gsap.delayedCall(R(0, 12), fall))
      loops.push({ pause: () => drop?.pause(), resume: () => drop?.resume() })
      loop(gsap.to(i, { rotationX: 180, rotationY: R(-40, 40), duration: R(1.6, 3), ease: 'sine.inOut', yoyo: true, repeat: -1 }))
    }
  }

  // ---- off screen, everything rests
  ScrollTrigger.create({ trigger: hero, start: 'top bottom', end: 'bottom top',
    onToggle: s => loops.forEach(t => (s.isActive ? t.resume() : t.pause())) })

  // ---- scrolling away: the floating pieces drift apart at their own depth
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 } })
    .to(floats, { yPercent: i => -40 * (floats[i].dataset.depth || 1), ease: 'none' }, 0)
    .to('.hx__archwrap', { y: 70, ease: 'none' }, 0)

  // ---- a mouse or trackpad tilts the scene: the nearer a piece, the further it moves
  gsap.matchMedia().add('(pointer: fine)', () => {
    const movers = floats.map(f => ({ d: +f.dataset.depth || 1, x: gsap.quickTo(f, 'x', { duration: 0.9, ease: 'power3' }), y: gsap.quickTo(f, 'y', { duration: 0.9, ease: 'power3' }) }))
    const arch = { x: gsap.quickTo('.hx__arch > img', 'xPercent', { duration: 1.2, ease: 'power3' }) }
    const move = e => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5
      movers.forEach(m => { m.x(nx * 36 * m.d); m.y(ny * 28 * m.d) })
      arch.x(nx * -3)
    }
    hero.addEventListener('pointermove', move)
    return () => hero.removeEventListener('pointermove', move)
  })
}
