// Feestelijke audiokaart voor de eigen audiospeler: een brede gouden equalizer
// die organisch op een beat danst, een mijter (Sint) / ster (Kerst) die meewiegt,
// een pulserende ring rond de afspeelknop en muzieknootjes, pepernoten en
// sterretjes die uit de speler opborrelen.
//
// Let op: de audiobestanden staan op een server zonder CORS-headers. Een echte
// Web Audio-analyse zou het geluid dan stilzetten, daarom is de beweging
// ritmisch gesimuleerd (niet gekoppeld aan het echte geluid).
import { gsap } from '@/lib/site/anim'

const FX = {
  show: {
    card: 'bg-[radial-gradient(120%_140%_at_0%_0%,#8f0f1a_0%,#5a0a12_55%,#2a0408_100%)] ring-1 ring-show-gold/40 text-show-cream shadow-[0_18px_50px_-18px_rgba(0,0,0,0.8)]',
    barA: 'linear-gradient(to top,#B8860B,#F2C24B 55%,#FFF3C4)',
    barB: 'linear-gradient(to top,#C21827,#E11D2A 60%,#FF8A8A)',
    glint: '#FFF6DE',
    ring: 'bg-show-gold/40',
    // Mijter van Sinterklaas: rood met gouden rand en kruis
    mascot: `<svg viewBox="0 0 48 60" class="h-full w-full" aria-hidden="true">
      <path d="M24 2 C34 10 41 22 41 34 L41 50 L7 50 L7 34 C7 22 14 10 24 2 Z" fill="#E11D2A" stroke="#F2C24B" stroke-width="3" stroke-linejoin="round"/>
      <path d="M24 2 C27 12 28 24 28 34 L28 50 L20 50 L20 34 C20 24 21 12 24 2 Z" fill="#F2C24B" opacity=".9"/>
      <rect x="21.5" y="18" width="5" height="16" rx="1.2" fill="#FFF3C4"/><rect x="17" y="22.5" width="14" height="5" rx="1.2" fill="#FFF3C4"/>
      <rect x="5" y="48" width="38" height="9" rx="3" fill="#F2C24B"/>
    </svg>`,
    particles: ['note', 'note', 'pepernoot', 'pepernoot', 'star'],
    note: '#F2C24B',
  },
  xmas: {
    card: 'bg-[radial-gradient(120%_140%_at_0%_0%,#14533f_0%,#0E3B2E_55%,#07130E_100%)] ring-1 ring-xmas-gold/40 text-xmas-cream shadow-[0_18px_50px_-18px_rgba(0,0,0,0.8)]',
    barA: 'linear-gradient(to top,#A77F2E,#EBC474 55%,#FFF6DE)',
    barB: 'linear-gradient(to top,#8E1B1B,#C0392B 60%,#FF9C8F)',
    glint: '#FFF6DE',
    ring: 'bg-xmas-gold/40',
    mascot: `<svg viewBox="0 0 48 48" class="h-full w-full" aria-hidden="true">
      <path d="M24 3 L29.5 17.5 L45 18.5 L33 28.5 L37 44 L24 35.5 L11 44 L15 28.5 L3 18.5 L18.5 17.5 Z" fill="#EBC474" stroke="#FFF6DE" stroke-width="2" stroke-linejoin="round"/>
    </svg>`,
    particles: ['note', 'note', 'star', 'star', 'snow'],
    note: '#EBC474',
  },
}

const STAR = 'polygon(50% 0%, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0% 50%, 39% 39%)'
const N_BARS = 22

const el = (tag, cls, html) => {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (html != null) n.innerHTML = html
  return n
}

/**
 * Bouwt de kaart rond de bestaande bedieningselementen (c = { play, time, track, vol }).
 * Geeft { card, setPlaying(bool), destroy() } terug.
 */
export function buildAudioCard(c, themeKey) {
  const fx = FX[themeKey] || FX.show
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const card = el('div', `relative rounded-3xl px-4 pb-3 pt-4 sm:px-5 ${fx.card}`)
  const particles = el('div', 'pointer-events-none absolute inset-0 z-10 overflow-visible')
  particles.setAttribute('aria-hidden', 'true')

  // --- rij 1: afspeelknop met ring · equalizer · mascotte
  const row1 = el('div', 'flex items-center gap-3 sm:gap-4')
  const playWrap = el('div', 'relative shrink-0')
  const ring = el('span', `pointer-events-none absolute inset-0 rounded-full ${fx.ring}`)
  ring.style.opacity = '0'
  c.play.className = c.play.className.replace('h-10 w-10', 'h-12 w-12 sm:h-14 sm:w-14') + ' relative shadow-[0_6px_20px_rgba(0,0,0,0.35)]'
  playWrap.append(ring, c.play)

  const eq = el('div', 'relative flex h-12 min-w-0 flex-1 items-end justify-between gap-[3px] sm:h-14')
  eq.setAttribute('aria-hidden', 'true')
  const bars = []
  for (let i = 0; i < N_BARS; i++) {
    const b = el('span', 'relative block h-full flex-1 origin-bottom rounded-t-full rounded-b-[2px]')
    b.style.background = i % 4 === 3 ? fx.barB : fx.barA
    b.style.transform = 'scaleY(0.12)'
    b.style.willChange = 'transform'
    const cap = el('span', 'absolute inset-x-0 top-0 block h-[3px] rounded-full')
    cap.style.background = fx.glint
    cap.style.opacity = '0.85'
    b.appendChild(cap)
    eq.appendChild(b)
    bars.push(b)
  }

  const mascot = el('div', 'h-11 w-9 shrink-0 origin-bottom sm:h-12 sm:w-10', fx.mascot)
  row1.append(playWrap, eq, mascot)

  // --- rij 2: tijd · tijdlijn · volume
  const row2 = el('div', 'mt-3 flex items-center gap-3')
  row2.append(c.time, c.track, c.vol)

  card.append(particles, row1, row2)

  // ---------- animatie ----------
  let playing = false
  let tickerOn = false
  let t0 = 0
  let lastSpawn = 0
  const levels = new Array(N_BARS).fill(0.12)
  const BEAT = 0.5 // 120 bpm
  let lastBeat = -1

  const tick = () => {
    const now = performance.now() / 1000
    const t = now - t0
    const beatPhase = (t % BEAT) / BEAT
    const kick = Math.pow(1 - beatPhase, 3) // korte piek op elke tel
    const beatIdx = Math.floor(t / BEAT)

    for (let i = 0; i < N_BARS; i++) {
      const x = i / (N_BARS - 1)
      // laag (links) reageert sterk op de kick, hoog (rechts) is drukker/sneller
      const lowWeight = 1 - x
      const wobble = 0.5 + 0.5 * Math.sin(t * (3.1 + x * 7.3) + i * 1.7) * Math.sin(t * (1.3 + x * 2.1) + i * 0.6)
      let target = playing
        ? 0.18 + wobble * (0.45 + 0.25 * x) + kick * (0.55 * lowWeight + 0.15)
        : 0.12
      target = Math.min(1, Math.max(0.08, target))
      // snel omhoog, rustig omlaag (zoals een echte VU-meter)
      const k = target > levels[i] ? 0.45 : 0.12
      levels[i] += (target - levels[i]) * k
      bars[i].style.transform = `scaleY(${levels[i].toFixed(3)})`
    }

    if (playing) {
      // mascotte wiegt en springt op de tel
      const sway = Math.sin(t * Math.PI * 2 / (BEAT * 2)) * 9
      mascot.style.transform = `translateY(${(-kick * 5).toFixed(2)}px) rotate(${sway.toFixed(2)}deg)`
      // ring pulseert op de tel
      ring.style.transform = `scale(${(1 + beatPhase * 0.55).toFixed(3)})`
      ring.style.opacity = String((0.75 * (1 - beatPhase)).toFixed(3))
      // deeltjes op de tel (en af en toe tussendoor)
      if (beatIdx !== lastBeat) {
        lastBeat = beatIdx
        spawn(beatIdx % 2 === 0 ? 2 : 1)
      }
      if (now - lastSpawn > 0.33 && Math.random() < 0.08) spawn(1)
    } else {
      mascot.style.transform = ''
      ring.style.opacity = '0'
      if (levels.every((l) => l < 0.13)) { gsap.ticker.remove(tick); tickerOn = false }
    }
  }

  const spawn = (n) => {
    if (reduce) return
    lastSpawn = performance.now() / 1000
    const w = card.offsetWidth
    for (let k = 0; k < n; k++) {
      if (particles.childElementCount > 24) return
      const kind = fx.particles[Math.floor(Math.random() * fx.particles.length)]
      let p
      if (kind === 'note') {
        p = el('span', 'absolute select-none font-bold leading-none', Math.random() < 0.5 ? '♪' : '♫')
        p.style.color = fx.note
        p.style.fontSize = `${16 + Math.random() * 12}px`
        p.style.textShadow = '0 2px 6px rgba(0,0,0,0.35)'
      } else if (kind === 'pepernoot') {
        const s = 9 + Math.random() * 6
        p = el('span', 'absolute block rounded-full')
        Object.assign(p.style, {
          width: `${s}px`, height: `${s * 0.88}px`,
          background: 'radial-gradient(circle at 35% 30%, #E0A45F 0%, #A8642A 55%, #6E3A14 100%)',
          boxShadow: '0 2px 4px rgba(0,0,0,0.35)',
        })
      } else if (kind === 'snow') {
        const s = 6 + Math.random() * 5
        p = el('span', 'absolute block rounded-full bg-white')
        Object.assign(p.style, { width: `${s}px`, height: `${s}px`, opacity: '0.9' })
      } else {
        const s = 8 + Math.random() * 8
        p = el('span', 'absolute block')
        Object.assign(p.style, { width: `${s}px`, height: `${s}px`, clipPath: STAR, background: 'linear-gradient(135deg,#FFF6DE,#F2C24B)' })
      }
      // vertrekpunt: boven de equalizer of bij de mascotte
      const fromMascot = Math.random() < 0.3
      const x0 = fromMascot ? w - 34 : 70 + Math.random() * Math.max(40, w - 140)
      p.style.left = `${x0}px`
      p.style.top = '22px'
      particles.appendChild(p)
      const dx = (Math.random() - 0.5) * 70
      const dy = -(55 + Math.random() * 75)
      gsap.fromTo(p, { x: 0, y: 0, scale: 0.3, opacity: 0, rotation: (Math.random() - 0.5) * 40 }, {
        x: dx, y: dy, scale: 1, rotation: (Math.random() - 0.5) * 120,
        opacity: 1, duration: 1.5 + Math.random() * 0.8, ease: 'power2.out',
        onComplete: () => p.remove(),
      })
      gsap.to(p, { opacity: 0, duration: 0.6, delay: 0.9 + Math.random() * 0.5, ease: 'power1.in' })
    }
  }

  const setPlaying = (on) => {
    playing = on
    if (reduce) {
      // rustige, stilstaande weergave
      bars.forEach((b, i) => { b.style.transform = `scaleY(${on ? (0.3 + 0.4 * Math.abs(Math.sin(i))).toFixed(2) : 0.12})` })
      return
    }
    if (on && !t0) t0 = performance.now() / 1000
    if (!tickerOn) { gsap.ticker.add(tick); tickerOn = true }
  }

  const destroy = () => {
    gsap.ticker.remove(tick)
    tickerOn = false
    particles.innerHTML = ''
  }

  return { card, setPlaying, destroy }
}
