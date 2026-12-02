<script setup>
// Mato only. Login + event list. Data access is enforced by RLS (is_admin()), this page is just UI.
import { ref } from 'vue'
import { sb, isAdmin } from '../lib.js'
import { intl } from '../invite.js'

const state = ref('loading') // loading | login | denied | ok
const email = ref('')
const password = ref('')
const err = ref('')
const busy = ref(false)
const events = ref([])
const leads = ref([])
const leadErr = ref('')
const leadBusy = ref('')

const PKG = { asas: 'Asas', kenangan: 'Kenangan', lengkap: 'Lengkap' }
const ADDON = { frame: 'Extra frames', rsvp: 'Invitation & RSVP' }
const hour = (t) => { const h = +t.slice(0, 2); return `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}` }
const day = (d) => new Date(d + 'T00:00').toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

// Upcoming enquiries from the landing form. Confirmed ones block their date on the form (date_booked in SQL).
async function loadLeads() {
  const { data, error } = await sb.from('leads').select('*').neq('status', 'declined')
    .gte('event_date', new Date().toLocaleDateString('en-CA')).order('event_date')
  leadErr.value = error?.message || ''
  leads.value = data || []
}
async function setLead(l, status) {
  leadBusy.value = l.id
  const { error } = await sb.from('leads').update({ status }).eq('id', l.id)
  leadBusy.value = ''
  if (error) return (leadErr.value = error.message)
  if (status === 'declined') leads.value = leads.value.filter((x) => x.id !== l.id)
  else l.status = status
}

async function load() {
  const { data: { session } } = await sb.auth.getSession()
  if (!session) return (state.value = 'login')
  if (!(await isAdmin())) return (state.value = 'denied')
  const [{ data, error }] = await Promise.all([
    sb.from('events').select('id, slug, bride, groom, event_date, published').order('event_date', { ascending: false }),
    loadLeads(),
  ])
  err.value = error?.message || ''
  events.value = data || []
  state.value = 'ok'
}
load()

async function login() {
  busy.value = true
  err.value = ''
  const { error } = await sb.auth.signInWithPassword({ email: email.value, password: password.value })
  busy.value = false
  if (error) err.value = error.message
  else load()
}
async function logout() {
  await sb.auth.signOut()
  state.value = 'login'
}
</script>

<template>
  <div class="admin">
    <header class="bar">
      <div class="mark">Sepatah</div>
      <button v-if="state === 'ok' || state === 'denied'" class="linkbtn" @click="logout">Log out</button>
    </header>

    <div v-if="state === 'loading'" class="rows"><div class="skel" style="height: 52px" v-for="i in 3" :key="i"></div></div>

    <form v-else-if="state === 'login'" class="stack login" @submit.prevent="login">
      <h1 class="h1">Admin</h1>
      <label class="field"><span>Email</span><input v-model="email" type="email" autocomplete="username" required /></label>
      <label class="field"><span>Password</span><input v-model="password" type="password" autocomplete="current-password" required /></label>
      <p v-if="err" class="err" role="alert"><svg class="ic sm"><use href="#i-alert" /></svg>{{ err }}</p>
      <button class="btn primary" :disabled="busy">{{ busy ? 'Logging in' : 'Log in' }}</button>
    </form>

    <div v-else-if="state === 'denied'" class="state light">
      <div class="badge"><svg class="ic"><use href="#i-alert" /></svg></div>
      <h2>Not an admin</h2>
      <p>This account is not in admin_users.</p>
    </div>

    <template v-else>
      <h1 class="h1">Leads</h1>
      <p v-if="leadErr" class="err" role="alert"><svg class="ic sm"><use href="#i-alert" /></svg>{{ leadErr }}</p>
      <p v-else-if="!leads.length" class="hint left">No upcoming enquiries. They arrive here, and on Telegram, from the "Check your date" form on the landing page.</p>
      <ul v-else class="leads">
        <li v-for="l in leads" :key="l.id">
          <span>
            <b>{{ l.name }}</b> <span class="tag" :class="{ on: l.status === 'confirmed' }">{{ l.status === 'confirmed' ? 'Confirmed' : 'New' }}</span><br />
            <small>{{ day(l.event_date) }}<template v-if="l.start_time"> · {{ hour(l.start_time) }}<template v-if="l.end_time">–{{ hour(l.end_time) }}</template></template> · {{ PKG[l.package] }}<template v-if="l.frames"> ({{ l.frames }} {{ l.frames > 1 ? 'frames' : 'frame' }})</template><template v-if="l.addons.length"> + {{ l.addons.map((a) => ADDON[a]).join(', ') }}</template></small><br />
            <small>{{ l.location }}<template v-if="l.pax"> · {{ l.pax }} pax</template></small>
          </span>
          <span class="row">
            <a class="btn sm" :href="`https://wa.me/${intl(l.phone)}`" target="_blank" rel="noopener">WhatsApp {{ l.phone }}</a>
            <button v-if="l.status === 'new'" type="button" class="btn sm" :disabled="leadBusy === l.id" @click="setLead(l, 'confirmed')">Confirm</button>
            <button type="button" class="btn sm" :disabled="leadBusy === l.id" @click="setLead(l, 'declined')">Decline</button>
          </span>
        </li>
      </ul>

      <div class="row" style="justify-content: space-between">
        <h1 class="h1">Events</h1>
        <RouterLink class="btn primary" to="/admin/e/new">New event</RouterLink>
      </div>
      <p v-if="err" class="err" role="alert"><svg class="ic sm"><use href="#i-alert" /></svg>{{ err }}</p>
      <div v-if="!events.length && !err" class="state light">
        <div class="badge"><svg class="ic"><use href="#i-calendar" /></svg></div>
        <h2>No events yet</h2>
        <p>Create the first wedding to get its invitation and QR links.</p>
      </div>
      <ul v-else class="list">
        <li v-for="(e, i) in events" :key="e.id">
          <RouterLink :to="`/admin/e/${e.id}`" :style="{ animationDelay: i * 50 + 'ms' }">
            <span><b class="ev-names">{{ e.bride }} &amp; {{ e.groom }}</b><br /><small>/{{ e.slug }}</small></span>
            <span class="row"><small>{{ e.event_date }}</small><span class="tag" :class="{ on: e.published }">{{ e.published ? 'Published' : 'Draft' }}</span></span>
          </RouterLink>
        </li>
      </ul>
    </template>
  </div>
</template>
