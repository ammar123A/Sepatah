// The landing's booking form (#tempah). system.js checks the fields on submit; this checks the date as it's picked
// and sends the lead to the submit_lead RPC, which saves it and pings Mato on Telegram.
const URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY
const rpc = (fn, body) => fetch(`${URL}/rest/v1/rpc/${fn}`, {
  method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
})

const form = document.getElementById('lead-form')
const el = form.elements
const { date, frames } = el
const framesField = form.querySelector('[data-frames]')
const framesHint = form.querySelector('[data-frames-hint]')
const note = document.getElementById('date-note')
const status = form.querySelector('[data-form-status]')
const done = document.getElementById('lead-done')
const BOOKED = 'Already booked. Please choose another date, or WhatsApp us if your date is flexible.'

const today = new Date()
date.min = new Date(today - today.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)

// Hours only, 7 AM to 11 PM; the end list keeps only hours after the start
const hourLabel = (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`
for (const s of form.querySelectorAll('[data-hours]')) {
  for (let h = 7; h <= 23; h++) s.add(new Option(hourLabel(h), `${String(h).padStart(2, '0')}:00`))
}
const syncHours = () => {
  for (const o of el.end.options) o.disabled = !!o.value && !!el.start.value && o.value <= el.start.value
  if (el.end.selectedOptions[0]?.disabled) el.end.value = ''
}
el.start.addEventListener('change', syncHours)

// Per the price list: Lengkap already has the invitation, extra frames only go with the packages that print frames.
// Values are what submit_lead stores (addons: 'rsvp', 'frame').
const RSVP = ['rsvp', 'Digital invitation & RSVP (+RM40)']
const EXTRA = ['frame', 'Extra frames (+RM30 per 10)']
const ADDONS = {
  asas: [RSVP],
  kenangan: [RSVP, EXTRA, ['rsvp,frame', 'Invitation & RSVP + extra frames']],
  lengkap: [EXTRA],
}
const MAX_FRAMES = 30

const syncPackage = () => {
  const list = ADDONS[el.package.value]
  const keep = el.addons.value
  el.addons.replaceChildren(new Option(list ? 'None' : 'Choose a package first', ''), ...(list || []).map(([v, t]) => new Option(t, v)))
  el.addons.disabled = !list
  if (list?.some(([v]) => v === keep)) el.addons.value = keep
  const printsFrames = el.package.value === 'kenangan' || el.package.value === 'lengkap'
  framesField.hidden = !printsFrames
  frames.disabled = !printsFrames // a disabled field is skipped by validation and FormData
  syncFrames()
}
// Up to 30 frames are in the package; choosing extra frames lifts the cap
const syncFrames = () => {
  const extra = el.addons.value.includes('frame')
  frames.max = extra ? 300 : MAX_FRAMES
  framesHint.textContent = extra
    ? `${MAX_FRAMES} frames are included. Extra frames are RM30 for every 10.`
    : `Up to ${MAX_FRAMES} frames are included. Need more? Choose “Extra frames” as your add-on.`
  if (frames.getAttribute('aria-invalid') === 'true') frames.dispatchEvent(new Event('input')) // system.js re-checks it against the new cap
}
el.package.addEventListener('change', syncPackage)
el.addons.addEventListener('change', syncFrames)
syncPackage()

const markBooked = (booked) => {
  date.setCustomValidity(booked ? BOOKED : '')
  note.textContent = booked ? BOOKED : 'Available'
  note.dataset.state = booked ? 'booked' : 'free'
}
date.addEventListener('change', async () => {
  date.setCustomValidity('')
  note.textContent = ''
  delete note.dataset.state
  if (!date.value || date.value < date.min) return
  const asked = date.value
  note.textContent = 'Checking…'
  try {
    const res = await rpc('date_booked', { d: asked })
    if (!res.ok) throw new Error(res.status)
    if (date.value === asked) markBooked(await res.json())
  } catch { if (date.value === asked) note.textContent = '' } // the server checks again on submit
})

const ERRORS = {
  rate_limited: 'Too many requests from this number. Please WhatsApp us instead.',
  bad_date: 'Please choose a date from today on.',
  bad_phone: 'Please check the phone number.',
  bad_time: 'The end time must be after the start time.',
  bad_frames: `Please enter up to ${MAX_FRAMES} frames, or choose “Extra frames” as your add-on.`,
}

const resetForm = () => {
  form.reset()
  syncPackage()
  syncHours()
  note.textContent = ''
  delete note.dataset.state
  status.textContent = ''
}

// On document, so it runs after system.js's own submit check (which cancels the event when a field is wrong)
document.addEventListener('submit', async (e) => {
  if (e.target !== form || e.defaultPrevented) return
  e.preventDefault()
  const f = Object.fromEntries(new FormData(form))
  const button = form.querySelector('[type="submit"]')
  if (f.website) return (status.textContent = 'Sent. We’ll WhatsApp you soon.') // honeypot: bots get a quiet "sent"
  button.disabled = true
  delete status.dataset.state
  status.textContent = 'Sending…'
  try {
    const res = await rpc('submit_lead', {
      p_name: f.name, p_phone: f.phone, p_date: f.date, p_start: f.start || null, p_end: f.end || null, p_package: f.package,
      p_frames: f.frames ? +f.frames : null, p_addons: f.addons ? f.addons.split(',') : [],
      p_location: f.location, p_pax: f.pax ? +f.pax : null,
    })
    if (!res.ok) {
      const msg = (await res.json().catch(() => ({}))).message
      if (msg === 'booked') { markBooked(true); status.dataset.state = 'error'; status.textContent = BOOKED; date.focus(); return }
      throw new Error(msg)
    }
    const fill = { name: f.name.trim(), phone: f.phone, date: new Date(f.date + 'T00:00').toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' }) }
    done.querySelectorAll('[data-done]').forEach((n) => (n.textContent = fill[n.dataset.done]))
    resetForm()
    form.hidden = true
    done.hidden = false
    done.focus({ preventScroll: true }) // a screen reader reads the confirmation
    done.closest('.lead-card').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  } catch (err) {
    console.error('submit_lead:', err.message)
    status.dataset.state = 'error'
    status.textContent = ERRORS[err.message] || 'Not sent: the connection failed. Your details are still here, so please try again.'
  } finally {
    button.disabled = false
  }
})

done.querySelector('.lead-again').addEventListener('click', () => {
  done.hidden = true
  form.hidden = false
  el.name.focus()
})
