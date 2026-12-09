// Three sections that act out what they describe, each started by ScrollTrigger:
//   #video   the recorder: the guest presses record, it counts to 0:30, the wish is sent, hearts burst; it loops while on screen
//   #gambar  the booth: 3-2-1, a flash, the single and the strip come out and develop from white
//   #galeri  the couple's gallery: wishes and photos land one by one as the counts tick up, then new-wish notes keep arriving
// Reduced motion: none of it; each mockup keeps its still state from index.html.
import gsap from 'gsap'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(DrawSVGPlugin, ScrollTrigger)

const R = gsap.utils.random
const playWhileSeen = (trigger, tl) => ScrollTrigger.create({ trigger, start: 'top 85%', end: 'bottom 10%',
  onToggle: s => (s.isActive ? tl.play() : tl.pause()) })

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  recorder()
  booth()
  gallery()
}

function recorder() {
  const screen = document.querySelector('#video .ui-rec')
  if (!screen) return
  const $ = s => screen.querySelector(s)
  const btn = $('.rec-btn'), pill = $('.rec-pill'), live = $('.rec-live'), sent = $('.rec-sent')
  const hearts = [...screen.querySelectorAll('.rec-hearts svg')]
  const clock = { s: 0 }
  const show = () => { pill.textContent = `0:${String(Math.round(clock.s)).padStart(2, '0')} / 0:30` }

  const tl = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 0.6 })
    // ready: an empty ring, a round red button, no "Recording"
    .set(btn, { '--p': 0, '--in': '14px', '--br': '22px' })
    .set(clock, { s: 0, onComplete: show })
    .set(live, { autoAlpha: 0 })
    .set(sent, { autoAlpha: 0 })
    .set($('.rec-sent path'), { drawSVG: 0 })
    .to({}, { duration: 0.9 })
    // the press: the button dips, the dot turns into a stop square
    .to(btn, { scale: 0.88, duration: 0.15, ease: 'power2.in' })
    .to(btn, { scale: 1, duration: 0.5, ease: 'back.out(3)' })
    .to(btn, { '--in': '25px', '--br': '6px', duration: 0.35, ease: 'power2.out' }, '<')
    .to(live, { autoAlpha: 1, duration: 0.3 }, '<')
    // 30 seconds of wish, told in six
    .to(clock, { s: 30, duration: 6, ease: 'none', onUpdate: show }, 'rec')
    .to(btn, { '--p': 100, duration: 6, ease: 'none' }, 'rec')
    .to(live.querySelector('i'), { opacity: 0.25, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: 11 }, 'rec')
    // sent: the note fades up, the tick draws itself, hearts burst out of it
    .to(live, { autoAlpha: 0, duration: 0.25 })
    .to(sent, { autoAlpha: 1, duration: 0.45, ease: 'power2.out' }, '<')
    .from(sent.children, { y: 14, autoAlpha: 0, duration: 0.5, stagger: 0.08, ease: 'power3.out' }, '<0.1')
    .to($('.rec-sent path'), { drawSVG: '100%', duration: 0.5, ease: 'power2.out' }, '<0.15')
    .fromTo(hearts, { x: 0, y: 0, scale: 0.3, opacity: 1 }, {
      x: i => Math.cos((i / hearts.length) * Math.PI * 2 - Math.PI / 2) * R(70, 110),
      y: i => Math.sin((i / hearts.length) * Math.PI * 2 - Math.PI / 2) * R(70, 110) - 20,
      scale: () => R(0.8, 1.3), rotation: () => R(-30, 30), opacity: 0,
      duration: 1.4, ease: 'power3.out', stagger: 0.02 }, '<0.2')
    .to({}, { duration: 1.6 })
    .to(sent, { autoAlpha: 0, duration: 0.4 })

  playWhileSeen(screen, tl)
}

function booth() {
  const booth = document.querySelector('#gambar .booth')
  if (!booth) return
  const prints = [...booth.querySelectorAll('.print')]
  const photos = booth.querySelectorAll('.print img')
  const counts = booth.querySelectorAll('.booth__count span')

  const tl = gsap.timeline({ paused: true })
    .set(prints, { autoAlpha: 0 })
    // 3, 2, 1: each number swells in and drops away
    .fromTo(counts, { scale: 1.6, autoAlpha: 0 }, { keyframes: { scale: [1.6, 1, 0.7], autoAlpha: [0, 1, 0] },
      duration: 0.7, ease: 'power2.out', stagger: 0.62 })
    // the flash
    .fromTo('#gambar .booth__flash', { opacity: 0 }, { keyframes: { opacity: [0, 1, 0] }, duration: 0.55, ease: 'power1.out' })
    // the prints slide out of the slot top first, then settle
    .set(prints, { autoAlpha: 1 }, '<0.15')
    .fromTo(prints, { y: -50, clipPath: 'inset(0% 0% 100% 0%)' },
      { y: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'power3.out', stagger: 0.35, clearProps: 'clipPath' }, '<')
    // and develop: white and flat to full colour
    .fromTo(photos, { filter: 'brightness(2.4) saturate(0) contrast(0.55)' },
      { filter: 'brightness(1) saturate(1) contrast(1)', duration: 2.2, ease: 'power2.inOut', stagger: 0.25, clearProps: 'filter' }, '<0.3')

  ScrollTrigger.create({ trigger: booth, start: 'top 70%', onEnter: () => tl.restart(), onEnterBack: () => tl.restart() })
}

function gallery() {
  const ui = document.querySelector('#galeri .gal-ui')
  if (!ui) return
  const tiles = [...ui.querySelectorAll('.gal-t')].filter(t => t.offsetParent) // a phone hides some
  const [wishes, photos] = ui.querySelectorAll('.gal-tabs i')
  const toast = ui.querySelector('.gal-toast')
  const n = { w: 0, p: 0 }
  const tick = () => { wishes.textContent = Math.round(n.w); photos.textContent = Math.round(n.p) }

  // first sight: the tiles land one by one, the counts climb with them, then a new wish arrives
  const tl = gsap.timeline({ scrollTrigger: { trigger: ui, start: 'top 70%', once: true } })
    .from(tiles, { y: 40, scale: 0.85, autoAlpha: 0, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.18 })
    .fromTo(n, { w: 0, p: 0 }, { w: 86, p: 140, duration: 0.18 * tiles.length + 0.6, ease: 'power2.out', onUpdate: tick }, 0)
    .from('#galeri .gal-foot > *', { y: 12, autoAlpha: 0, duration: 0.5, stagger: 0.1 }, '-=0.4')
  if (!toast || !toast.offsetParent) return

  // then, while it is on screen, the notes keep coming: one leaves, the next guest's wish slides in
  const from = toast.querySelector('small')
  const guests = ['Opah Timah · 0:30', 'Pak Ngah Din · 0:26', 'Kak Long Zura · 0:30', 'Table 12 · 0:19']
  let k = 0
  const notes = gsap.timeline({ paused: true, repeat: -1 })
    .fromTo(toast, { x: -40, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.7, ease: 'back.out(1.8)' })
    .fromTo(toast.querySelector('.gal-play'), { scale: 1 }, { scale: 1.15, duration: 0.4, yoyo: true, repeat: 3, ease: 'sine.inOut' })
    .to({}, { duration: 2.2 })
    .to(toast, { y: 16, autoAlpha: 0, duration: 0.4, ease: 'power2.in' })
    .call(() => { k = (k + 1) % guests.length; from.textContent = guests[k] })
    .set(toast, { y: 0 })
  gsap.set(toast, { autoAlpha: 0 })
  tl.call(() => { if (playWhileSeen(ui, notes).isActive) notes.play() }, null, '+=0.1')
}
