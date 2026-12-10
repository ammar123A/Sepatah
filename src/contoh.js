// /contoh: four sample invitations in one phone. Each design has a cover with its own opening (wax seal, curtains,
// doors, bouquet envelope); all four open onto the same card, dressed by the design's CSS variables in contoh.html.
// Switching designs reverts the whole gsap.context, so nothing from the last design keeps running.
// Reduced motion: covers stay still, and opening jumps straight to the card.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin)

const DESIGNS = ['mohor', 'tirai', 'pintu', 'taman']
const ARCH = { tirai: ['/assets/img/venue-glasshouse.jpg', 386, 518], pintu: ['/assets/img/venue-greenhall-1024.jpg', 1024, 683] }
const phone = document.querySelector('.phone')
const inv = phone.querySelector('.inv')
const hit = phone.querySelector('.hit')
const toast = phone.querySelector('.toast')
const picks = [...document.querySelectorAll('.pick [data-d]')]
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const R = gsap.utils.random
let ctx, design

// ---- the gatefold's embossed filigree: one scroll, mirrored top to bottom, on both halves
const vine = [
  'M160 198C132 192 104 178 96 152C88 126 108 106 128 112C144 117 144 138 130 140C120 142 116 132 122 126',
  'M96 152C70 142 44 122 42 94C40 68 62 54 80 64C94 72 90 90 78 90',
  'M42 94C30 72 34 42 56 26C72 14 92 18 96 32',
  'M104 178C78 184 52 180 36 162C24 148 30 130 44 130C54 130 58 142 50 146',
  'M128 112C128 86 140 62 158 48',
  'M56 26C48 14 36 10 24 14',
]
const pearls = [[150, 196], [116, 168], [86, 132], [52, 110], [40, 80], [62, 34], [92, 22], [146, 66], [30, 148], [70, 174]]
const half = (flip) => `<g${flip ? ' transform="matrix(1 0 0 -1 0 400)"' : ''}>${vine.map((d) => `<path d="${d}"/>`).join('')}${pearls.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6"/>`).join('')}</g>`
phone.querySelectorAll('.gf').forEach((g) => (g.innerHTML = `<svg class="fil" viewBox="0 0 160 400" aria-hidden="true">${half(0)}${half(1)}</svg>`))

// ---- each design: intro() plays when it is chosen, open() when the cover is tapped and must reach the label 'inv'
const SCENES = {
  mohor: {
    intro() {
      gsap.timeline()
        .from('.cv--mohor .fil path', { drawSVG: 0, duration: 2.2, ease: 'power2.inOut', stagger: 0.03 })
        .from('.cv--mohor .fil circle', { scale: 0, transformOrigin: '50% 50%', duration: 0.4, stagger: 0.015, ease: 'back.out(3)' }, 0.9)
        .from('.cv--mohor .wax', { scale: 1.9, autoAlpha: 0, rotation: -25, duration: 0.8, ease: 'back.out(1.5)' }, 1)
        .from('.cv--mohor .cv__txt > *', { y: 14, autoAlpha: 0, duration: 0.7, stagger: 0.1, ease: 'power3.out' }, 1.2)
        .from('.cv--mohor .cv__tap', { autoAlpha: 0, duration: 0.6 }, 1.8)
      // a glint crosses the seal twice, to say it is the thing to press
      gsap.fromTo('.wax__glint', { '--g': '-120%' }, { '--g': '320%', duration: 1.1, ease: 'power2.inOut', repeat: 1, repeatDelay: 1.4, delay: 2.2 })
      tapPulse('.cv--mohor .cv__tap')
    },
    open: () => gsap.timeline({ defaults: { ease: 'power3.inOut' } })
      // pressed, then cracked
      .to('.wax', { scale: 0.9, duration: 0.15, ease: 'power2.in' })
      .to('.wax', { scale: 1, duration: 0.35, ease: 'back.out(3)' })
      .to('.wax__h--l', { x: -6, rotation: -5, duration: 0.25 }, '<')
      .to('.wax__h--r', { x: 6, rotation: 5, duration: 0.25 }, '<')
      .to('.wax__glint, .cv--mohor .cv__txt, .cv--mohor .cv__tap', { autoAlpha: 0, duration: 0.3 }, '<')
      // the card opens like a book from the middle; each half of the seal goes with its side
      .to('.gf--l', { rotationY: -120, transformPerspective: 1400, duration: 1.5 }, '+=0.1')
      .to('.gf--r', { rotationY: 120, transformPerspective: 1400, duration: 1.5 }, '<')
      .to('.wax__h--l', { x: -240, rotation: -50, autoAlpha: 0, duration: 1.1, ease: 'power2.in' }, '<')
      .to('.wax__h--r', { x: 240, rotation: 50, autoAlpha: 0, duration: 1.1, ease: 'power2.in' }, '<')
      .addLabel('inv', '<0.5')
      .fromTo(inv, { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, duration: 1.2, ease: 'power3.out' }, 'inv')
      .to('.cv--mohor', { autoAlpha: 0, duration: 0.5 }, '-=0.5'),
  },

  tirai: {
    intro() {
      gsap.timeline()
        .from('.drape--l', { xPercent: -100, duration: 1.4, ease: 'power3.out' })
        .from('.drape--r', { xPercent: 100, duration: 1.4, ease: 'power3.out' }, '<')
        .from('.swag', { yPercent: -100, duration: 1, ease: 'power3.out' }, 0.3)
        .from('.cv--tirai .cv__txt > *', { y: 16, autoAlpha: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out' }, 0.8)
        .from('.cv--tirai .cv__tap', { autoAlpha: 0, duration: 0.6 }, 1.6)
      // one breeze through the voile as it settles, then still
      gsap.to('.drape--l', { skewX: 1.6, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: 1, delay: 1.4 })
      gsap.to('.drape--r', { skewX: -1.6, duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: 1, delay: 1.4 })
      gsap.to('.cv--tirai .cv__bg', { scale: 1.12, duration: 4.5, ease: 'sine.out' })
      tapPulse('.cv--tirai .cv__tap')
    },
    open: () => gsap.timeline({ defaults: { ease: 'power3.inOut', overwrite: 'auto' } })
      .to('.cv--tirai .cv__txt, .cv--tirai .cv__tap', { autoAlpha: 0, y: -10, duration: 0.4 })
      // the curtains gather to each side, the dais comes into focus
      .to('.drape--l', { scaleX: 0.24, skewX: -5, duration: 1.8 }, '<0.1')
      .to('.drape--r', { scaleX: 0.24, skewX: 5, duration: 1.8 }, '<')
      .to('.swag', { yPercent: -40, duration: 1.8 }, '<')
      .to('.cv--tirai .cv__bg', { filter: 'blur(0px) brightness(1)', scale: 1, duration: 2 }, '<')
      .call(() => ctx.petals(), null, '<0.6') // a context method, so switching designs stops them too
      .addLabel('inv', '+=0.2')
      // the card starts with the same photo, so this fade reads as one picture
      .fromTo(inv, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.9, ease: 'power2.out' }, 'inv')
      .to('.cv--tirai', { autoAlpha: 0, duration: 0.9 }, 'inv'),
  },

  pintu: {
    intro() {
      gsap.timeline()
        .from('.portal', { y: 40, autoAlpha: 0, duration: 1.2, ease: 'power3.out' })
        .from('.cv--pintu .cv__txt > *', { y: 14, autoAlpha: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out' }, 0.4)
        .from('.cv--pintu .cv__tap', { autoAlpha: 0, duration: 0.6 }, 1.2)
      // light catches the carving, one door then the other, twice
      gsap.fromTo('.door__shine', { xPercent: -120 }, { xPercent: 300, duration: 1.4, ease: 'power2.inOut', stagger: 0.25, repeat: 1, repeatDelay: 1.2, delay: 1.2 })
      tapPulse('.cv--pintu .cv__tap')
    },
    open: () => gsap.timeline({ defaults: { ease: 'power2.inOut' } })
      .to('.cv--pintu .cv__txt, .cv--pintu .cv__tap', { autoAlpha: 0, duration: 0.4 })
      .to('.knob', { rotation: 70, duration: 0.3, ease: 'power2.out' }, '<')
      // inward, into the hall
      .to('.door--l', { rotationY: 96, transformPerspective: 900, duration: 1.7 })
      .to('.door--r', { rotationY: -96, transformPerspective: 900, duration: 1.7 }, '<')
      .fromTo('.room img', { scale: 1.3, filter: 'brightness(1.7)' }, { scale: 1, filter: 'brightness(1)', duration: 2.2, ease: 'power2.out' }, '<')
      // and we walk through
      .to('.portal', { scale: 3, duration: 1.3, ease: 'power2.in' }, '-=0.9')
      .addLabel('inv', '-=0.5')
      .to('.cv--pintu', { autoAlpha: 0, duration: 0.6 }, 'inv')
      .fromTo(inv, { autoAlpha: 0, scale: 1.05 }, { autoAlpha: 1, scale: 1, duration: 1, ease: 'power2.out' }, 'inv'),
  },

  taman: {
    intro() {
      const fl = gsap.utils.toArray('.bloom .fl')
      gsap.timeline()
        .from('.env2', { y: 140, autoAlpha: 0, duration: 1.1, ease: 'back.out(1.3)' })
        .from(fl, { scale: 0, y: 30, transformOrigin: '50% 100%', duration: 0.8, ease: 'back.out(2.2)', stagger: { each: 0.07, from: 'center' } }, 0.6)
        .from('.cv--taman .cv__txt > *', { y: 14, autoAlpha: 0, duration: 0.8, stagger: 0.12, ease: 'power3.out' }, 0.8)
        .from('.cv--taman .cv__tap', { autoAlpha: 0, duration: 0.6 }, 1.8)
      // the bouquet stirs once as it lands
      fl.forEach((f, i) => gsap.to(f, { rotation: i % 2 ? 3 : -3, transformOrigin: '50% 100%', duration: R(1.2, 1.6), ease: 'sine.inOut', yoyo: true, repeat: 1, delay: 1.8 }))
      tapPulse('.cv--taman .cv__tap')
    },
    open: () => {
      const fl = gsap.utils.toArray('.bloom .fl')
      return gsap.timeline({ defaults: { ease: 'power3.out', overwrite: 'auto' } })
        .to('.cv--taman .cv__txt, .cv--taman .cv__tap', { autoAlpha: 0, y: -12, duration: 0.4 })
        // the bouquet bursts up and out
        .to(fl, { x: () => R(-180, 180), y: () => R(-320, -160), rotation: () => R(-140, 140), scale: () => R(0.6, 1.2), autoAlpha: 0, duration: 1.3, stagger: { each: 0.03, from: 'center' } }, '<')
        // the card rises out of the envelope, the envelope drops away
        .to('.env2__card', { yPercent: -78, duration: 0.9 }, '<0.2')
        .to('.env2__flap, .env2__back, .env2__front', { y: 520, duration: 0.9, ease: 'power2.in' }, '>-0.1')
        .to('.env2__card', { y: -60, scale: 1.4, autoAlpha: 0, duration: 0.8, ease: 'power2.in' }, '<0.25')
        .addLabel('inv', '<0.3')
        .fromTo(inv, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1 }, 'inv')
        .set('.cv--taman', { autoAlpha: 0 }) // or the empty cover keeps taking the card's taps
    },
  },
}

// Nothing here loops for good: every ambient move plays once or twice and stops, so the page goes still
// while someone reads it. The one thing that keeps turning is the record, and only while the song plays.

// the "tap to open" line breathes twice, then stays
const tapPulse = (sel) => gsap.to(sel, { opacity: 0.45, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: 3, delay: 2.2 })

// Tirai: one shower of petals as the curtains part, each falling once, fluttering as it goes
function petals() {
  const box = phone.querySelector('.fx--petals')
  const w = box.offsetWidth, h = box.offsetHeight
  const colours = ['#f2b8c0', '#e98aa0', '#f7d6dc', '#fbe9ec', '#d96f8a']
  for (let k = 0; k < 16; k++) {
    const p = document.createElement('i')
    p.style.cssText = `position:absolute;left:0;top:0;width:${R(9, 16)}px;aspect-ratio:1;border-radius:70% 0;background:${colours[k % colours.length]};opacity:.85`
    box.append(p)
    const fall = R(3.2, 4.6)
    gsap.fromTo(p, { x: R(0, w), y: -30, rotation: R(0, 360) },
      { x: `+=${R(-110, 110)}`, y: h + 30, rotation: `+=${R(-260, 260)}`, duration: fall, ease: 'power1.in', delay: R(0, 1) })
    gsap.to(p, { scaleX: 0.3, duration: 0.5, ease: 'sine.inOut', yoyo: true, repeat: Math.ceil(fall / 0.5) + 2 })
  }
}

// Taman: two butterflies cross the garden once each, wings beating until they leave
function butterflies() {
  const w = phone.clientWidth, h = phone.clientHeight
  const routes = [
    [[-40, h * 0.34], [w * 0.28, h * 0.2], [w * 0.62, h * 0.3], [w * 0.8, h * 0.12], [w + 40, h * 0.2]],
    [[w + 40, h * 0.86], [w * 0.7, h * 0.74], [w * 0.4, h * 0.82], [w * 0.16, h * 0.64], [-40, h * 0.56]],
  ]
  gsap.utils.toArray('.bfly').forEach((b, i) => {
    const path = routes[i].map(([x, y]) => ({ x, y }))
    gsap.set(b, path[0])
    const wings = gsap.to(b.querySelector('.bfly__w'), { scaleX: 0.25, transformOrigin: '50% 50%', duration: 0.16 + i * 0.03, ease: 'sine.inOut', yoyo: true, repeat: -1 })
    gsap.to(b, { motionPath: { path, curviness: 1.3, autoRotate: 90 }, duration: 5, ease: 'sine.inOut', delay: 0.8 + i * 0.9, onComplete: () => wings.kill() })
  })
}

// The song. A real invitation plays the couple's own song once the card is opened; the sample plays a short
// music-box tune made right here in the browser (no file to download), in D major, on a loop until paused.
// ponytail: scheduled one 8-bar loop ahead on a timer; fine for a demo tune, not for long tracks
const music = phone.querySelector('.music')
const song = { ac: null, next: 0, timer: 0, wanted: true }
const BEAT = 0.34
const D = { D3: 146.83, G3: 196, A3: 220, B3: 246.94, 'F#4': 369.99, A4: 440, B4: 493.88, D5: 587.33, E5: 659.25, 'F#5': 739.99 }
const TUNE = 'A4 B4 D5 - E5 D5 B4 - A4 F#4 A4 B4 A4 - - - D5 E5 F#5 - E5 D5 B4 - A4 B4 D5 E5 D5 - - -'.split(' ')
const BASS = ['D3', 'G3', 'D3', 'A3', 'B3', 'G3', 'A3', 'D3']

function pluck(ac, out, f, t, v) {
  const g = ac.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(v, t + 0.005)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)
  g.connect(out)
  ;[[1, 1], [3, 0.18], [4.2, 0.06]].forEach(([m, a]) => { // a sine body, a soft overtone, a hint of the steel tine
    const o = ac.createOscillator(), og = ac.createGain()
    o.frequency.value = f * m
    og.gain.value = a
    o.connect(og).connect(g)
    o.start(t)
    o.stop(t + 1.7)
  })
}
function scheduleLoop(at) {
  const { ac } = song, out = song.out
  TUNE.forEach((n, i) => n !== '-' && pluck(ac, out, D[n], at + i * BEAT, 0.5))
  BASS.forEach((n, i) => pluck(ac, out, D[n], at + i * 4 * BEAT, 0.28))
}
function play() {
  if (!song.ac) {
    const ac = (song.ac = new AudioContext())
    song.out = ac.createGain()
    song.out.gain.value = 0.16
    // a short echo, so it sounds like a box in a room rather than a beeper
    const echo = ac.createDelay(), back = ac.createGain()
    echo.delayTime.value = 0.23
    back.gain.value = 0.28
    song.out.connect(ac.destination)
    song.out.connect(echo).connect(back).connect(echo)
    back.connect(ac.destination)
    song.next = ac.currentTime + 0.1
    song.timer = setInterval(() => {
      while (song.next < song.ac.currentTime + 1) { scheduleLoop(song.next); song.next += TUNE.length * BEAT }
    }, 300)
  }
  song.ac.resume()
  music.setAttribute('aria-pressed', 'true')
  music.setAttribute('aria-label', 'Pause the song')
}
function pause() {
  song.ac?.suspend()
  music.setAttribute('aria-pressed', 'false')
  music.setAttribute('aria-label', 'Play the song')
}
music.addEventListener('click', () => {
  song.wanted = music.getAttribute('aria-pressed') !== 'true'
  song.wanted ? play() : pause()
})
document.addEventListener('visibilitychange', () => document.hidden && song.ac && pause())

function load(d) {
  ctx?.revert()
  design = d
  phone.dataset.d = d
  phone.classList.remove('is-open')
  phone.querySelector('.fx--petals').replaceChildren()
  pause() // the record is hidden on the cover, so the song waits for the next opening
  inv.scrollTop = 0
  picks.forEach((b) => b.setAttribute('aria-pressed', b.dataset.d === d))
  history.replaceState(null, '', d === 'mohor' ? location.pathname : `?d=${d}`)
  const img = phone.querySelector('.c-arch img')
  if (ARCH[d]) [img.src, img.width, img.height] = ARCH[d]

  ctx = gsap.context((self) => {
    if (!reduced) {
      SCENES[d].intro()
      if (d === 'taman') {
        butterflies()
        gsap.from('.paint i', { x: () => R(-60, 60), y: () => R(-50, 50), scale: 1.2, duration: 4, ease: 'sine.out' }) // the paint settles once
      }
    }
    self.add('petals', petals)

    self.add('open', () => {
      if (phone.classList.contains('is-open')) return
      phone.classList.add('is-open')
      const tl = SCENES[d].open()
      if (reduced) {
        tl.progress(1, true)
        return
      }
      tl.call(() => self.reveal(), null, 'inv')
      tl.call(() => inv.focus({ preventScroll: true }))
    })

    // the card's own entrance: names written in left to right, then each section rises as it scrolls into view
    self.add('reveal', () => {
      const q = gsap.utils.selector(inv)
      gsap.timeline({ delay: 0.15 })
        .from(q('.c-hero > :not(.c-names, .c-orn, .c-arch, .c-flora)'), { y: 18, autoAlpha: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' })
        .from(q('.c-flora use'), { scale: 0, transformOrigin: '50% 50%', duration: 0.7, ease: 'back.out(2)', stagger: 0.06 }, 0)
        .fromTo(q('.c-names > *'), { clipPath: 'inset(-30% 100% -30% -10%)' }, { clipPath: 'inset(-30% -10% -30% -10%)', duration: 1.1, ease: 'power2.inOut', stagger: 0.3, clearProps: 'clipPath' }, 0.2)
        .from(q('.c-orn path'), { drawSVG: '50% 50%', duration: 1.1, ease: 'power2.inOut' }, 1)
      q('.rv').forEach((el) => gsap.from(el, { y: 40, autoAlpha: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, scroller: inv, start: 'top 92%' } }))
      ScrollTrigger.refresh()
    })
  }, phone)
}

// opening is the tap browsers need before sound may play, so the song starts here, as on a real invitation
hit.addEventListener('click', () => {
  ctx.open()
  if (song.wanted) play()
})
picks.forEach((b) => b.addEventListener('click', () => load(b.dataset.d)))
document.querySelectorAll('[data-replay]').forEach((b) => b.addEventListener('click', () => load(design)))

// the sample's buttons say what they do on a real invitation
let hideToast
inv.addEventListener('click', (e) => {
  const note = e.target.closest('[data-note]')?.dataset.note
  if (!note) return
  toast.textContent = note
  toast.classList.add('on')
  clearTimeout(hideToast)
  hideToast = setTimeout(() => toast.classList.remove('on'), 3600)
})

// countdown to Saturday 12 June 2027, 11am in Malaysia
const at = Date.parse('2027-06-12T11:00:00+08:00')
const units = [...inv.querySelectorAll('[data-u]')]
const tick = () => {
  const s = Math.max(0, Math.floor((at - Date.now()) / 1000))
  const v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]
  units.forEach((u, i) => (u.textContent = String(v[i]).padStart(2, '0')))
}
tick()
setInterval(tick, 1000)

const asked = new URLSearchParams(location.search).get('d')
load(DESIGNS.includes(asked) ? asked : 'mohor')
