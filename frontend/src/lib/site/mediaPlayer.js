// Custom, on-brand players for <video> and <audio> elements that come from the
// CMS article HTML. The native element stays (so the browser handles decoding,
// sources, captions), only its default controls are replaced by our own bar.

const THEMES = {
  show: {
    accent: 'bg-show-gold text-show-bg hover:bg-white',
    bar: 'bg-show-reddeep/95 text-show-cream ring-1 ring-show-gold/30',
    track: 'bg-show-cream/20',
    fill: 'bg-show-gold',
    knob: 'bg-show-gold',
    icon: 'text-show-cream/90 hover:text-show-gold',
    frame: 'ring-1 ring-show-gold/30 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]',
  },
  xmas: {
    accent: 'bg-xmas-gold text-xmas-bg hover:bg-white',
    bar: 'bg-xmas-green/95 text-xmas-cream ring-1 ring-xmas-gold/30',
    track: 'bg-xmas-cream/20',
    fill: 'bg-xmas-gold',
    knob: 'bg-xmas-gold',
    icon: 'text-xmas-cream/90 hover:text-xmas-gold',
    frame: 'ring-1 ring-xmas-gold/30 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)]',
  },
}

const ICONS = {
  play: '<svg viewBox="0 0 24 24" class="h-[45%] w-[45%] translate-x-[6%]" fill="currentColor"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" class="h-[42%] w-[42%]" fill="currentColor"><rect x="6" y="4.5" width="4.2" height="15" rx="1.2"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.2"/></svg>',
  vol: '<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  mute: '<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>',
  full: '<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
}

const fmt = (s) => {
  if (!isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  const r = Math.floor(s % 60)
  return `${m}:${String(r).padStart(2, '0')}`
}

const el = (tag, cls, html) => {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (html != null) n.innerHTML = html
  return n
}

function buildControls(media, t, isVideo) {
  const bar = el('div', `flex items-center gap-3 rounded-full px-3 py-2 backdrop-blur-sm ${t.bar} ${isVideo ? 'pointer-events-auto' : ''}`)
  const play = el('button', `flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${t.accent}`, ICONS.play)
  play.type = 'button'
  play.setAttribute('aria-label', 'Afspelen')
  play.setAttribute('data-cursor', 'hover')

  const time = el('span', 'shrink-0 text-xs tabular-nums opacity-85', '0:00 / 0:00')

  const track = el('div', `group/track relative h-1.5 flex-1 cursor-pointer rounded-full ${t.track}`)
  track.setAttribute('role', 'slider')
  track.setAttribute('aria-label', 'Positie')
  track.setAttribute('tabindex', '0')
  const fill = el('div', `pointer-events-none absolute inset-y-0 left-0 rounded-full ${t.fill}`)
  fill.style.width = '0%'
  const knob = el('div', `pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow ${t.knob} transition-transform group-hover/track:scale-125`)
  knob.style.left = '0%'
  // larger invisible hit area for touch
  const hit = el('div', 'absolute -inset-y-3 inset-x-0')
  track.append(fill, knob, hit)

  const vol = el('button', `shrink-0 transition-colors ${t.icon}`, ICONS.vol)
  vol.type = 'button'
  vol.setAttribute('aria-label', 'Geluid uit')
  vol.setAttribute('data-cursor', 'hover')

  bar.append(play, time, track, vol)

  // Audio: small animated sound wave (equalizer bars) in the theme colour.
  let wave = null
  if (!isVideo) {
    wave = el('div', 'flex h-5 shrink-0 items-end gap-[3px]')
    wave.setAttribute('aria-hidden', 'true')
    const bars = [0.95, 0.7, 1.1, 0.8, 1.0]
    bars.forEach((dur, i) => {
      const b = el('span', `block h-full w-[3px] origin-bottom rounded-full ${t.fill}`)
      b.dataset.dur = String(dur)
      b.dataset.delay = String(i * -0.17)
      b.style.transform = 'scaleY(0.25)'
      b.style.opacity = '0.6'
      wave.appendChild(b)
    })
    bar.insertBefore(wave, time)
  }

  let full = null
  if (isVideo) {
    full = el('button', `shrink-0 transition-colors ${t.icon}`, ICONS.full)
    full.type = 'button'
    full.setAttribute('aria-label', 'Volledig scherm')
    full.setAttribute('data-cursor', 'hover')
    bar.append(full)
  }
  return { bar, play, time, track, fill, knob, vol, full, wave }
}

function enhanceOne(media, theme) {
  if (media.dataset.swEnhanced) return null
  media.dataset.swEnhanced = '1'
  const t = THEMES[theme] || THEMES.show
  const isVideo = media.tagName === 'VIDEO'

  media.removeAttribute('controls')
  media.controls = false
  if (isVideo) { media.setAttribute('playsinline', ''); media.playsInline = true }
  if (!media.getAttribute('preload')) media.preload = 'metadata'

  const wrap = el('div', isVideo
    ? `sw-player group/player relative my-6 w-full max-w-full overflow-hidden rounded-2xl bg-black ${t.frame}`
    : 'sw-player my-6 w-full max-w-[560px]')
  media.parentNode.insertBefore(wrap, media)
  wrap.appendChild(media)

  const c = buildControls(media, t, isVideo)
  let bigPlay = null

  if (isVideo) {
    // The frame takes the video's own aspect ratio (portrait or landscape) and is
    // never taller than 80% of the screen; the video fills that frame exactly.
    media.removeAttribute('width')
    media.removeAttribute('height')
    media.removeAttribute('style')
    media.className = 'absolute inset-0 block h-full w-full object-contain'
    wrap.classList.add('mx-auto')
    const applySize = () => {
      if (document.fullscreenElement === wrap) {
        wrap.style.width = '100%'
        wrap.style.height = '100%'
        wrap.style.aspectRatio = 'auto'
        wrap.style.borderRadius = '0'
        return
      }
      const vw = media.videoWidth || 16
      const vh = media.videoHeight || 9
      const ratio = vw / vh
      wrap.style.height = ''
      wrap.style.borderRadius = ''
      wrap.style.aspectRatio = `${vw} / ${vh}`
      wrap.style.width = `min(100%, calc(80vh * ${ratio.toFixed(4)}))`
    }
    applySize()
    wrap.__swApplySize = applySize
    media.addEventListener('loadedmetadata', applySize)
    document.addEventListener('fullscreenchange', applySize)
    // big centre play button
    bigPlay = el('button', `absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-[0_8px_30px_rgba(0,0,0,0.45)] transition-all duration-300 hover:scale-105 md:h-20 md:w-20 ${t.accent}`, ICONS.play)
    bigPlay.type = 'button'
    bigPlay.setAttribute('aria-label', 'Afspelen')
    bigPlay.setAttribute('data-cursor', 'hover')
    const overlay = el('div', 'pointer-events-none absolute inset-x-0 bottom-0 p-3 transition-opacity duration-300 md:p-4')
    overlay.appendChild(c.bar)
    wrap.append(bigPlay, overlay)
    // auto-hide bar while playing
    let hideT = 0
    const showBar = () => {
      overlay.style.opacity = '1'
      clearTimeout(hideT)
      if (!media.paused) hideT = setTimeout(() => { overlay.style.opacity = '0' }, 2200)
    }
    wrap.addEventListener('mousemove', showBar, { passive: true })
    wrap.addEventListener('touchstart', showBar, { passive: true })
    wrap.addEventListener('mouseleave', () => { if (!media.paused) overlay.style.opacity = '0' })
    media.addEventListener('pause', () => { clearTimeout(hideT); overlay.style.opacity = '1' })
    media.addEventListener('play', showBar)
    media.addEventListener('click', () => (media.paused ? media.play() : media.pause()))
    bigPlay.addEventListener('click', () => media.play())
  } else {
    media.style.display = 'none'
    wrap.appendChild(c.bar)
  }

  const toggle = () => {
    if (media.paused) {
      const p = media.play(); if (p && p.catch) p.catch(() => {})
    } else media.pause()
  }
  c.play.addEventListener('click', toggle)
  // Only one player at a time: when this one starts, pause any other one.
  media.addEventListener('play', () => {
    document.querySelectorAll('.sw-player video, .sw-player audio').forEach((m) => { if (m !== media && !m.paused) m.pause() })
  })

  const sync = () => {
    const d = media.duration || 0
    const cur = media.currentTime || 0
    const pct = d ? (cur / d) * 100 : 0
    c.fill.style.width = `${pct}%`
    c.knob.style.left = `${pct}%`
    c.time.textContent = `${fmt(cur)} / ${fmt(d)}`
    c.track.setAttribute('aria-valuenow', String(Math.round(pct)))
  }
  const syncPlay = () => {
    const playing = !media.paused
    c.play.innerHTML = playing ? ICONS.pause : ICONS.play
    c.play.setAttribute('aria-label', playing ? 'Pauzeren' : 'Afspelen')
    if (bigPlay) {
      bigPlay.style.opacity = playing ? '0' : '1'
      bigPlay.style.pointerEvents = playing ? 'none' : 'auto'
    }
    if (c.wave) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      c.wave.querySelectorAll('span').forEach((b) => {
        if (playing && !reduce) {
          b.style.animation = `sw-eq ${b.dataset.dur}s ease-in-out ${b.dataset.delay}s infinite`
          b.style.opacity = '1'
        } else {
          b.style.animation = 'none'
          b.style.transform = playing ? 'scaleY(0.6)' : 'scaleY(0.25)'
          b.style.opacity = playing ? '1' : '0.6'
        }
      })
    }
  }
  const syncVol = () => {
    c.vol.innerHTML = media.muted ? ICONS.mute : ICONS.vol
    c.vol.setAttribute('aria-label', media.muted ? 'Geluid aan' : 'Geluid uit')
  }
  media.addEventListener('timeupdate', sync)
  media.addEventListener('loadedmetadata', sync)
  media.addEventListener('durationchange', sync)
  media.addEventListener('play', syncPlay)
  media.addEventListener('pause', syncPlay)
  media.addEventListener('ended', syncPlay)
  media.addEventListener('volumechange', syncVol)
  c.vol.addEventListener('click', () => { media.muted = !media.muted })

  // seeking (click + drag)
  const seekTo = (clientX) => {
    const r = c.track.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    if (media.duration) { media.currentTime = ratio * media.duration; sync() }
  }
  let dragging = false
  c.track.addEventListener('pointerdown', (e) => {
    dragging = true
    c.track.setPointerCapture?.(e.pointerId)
    seekTo(e.clientX)
  })
  c.track.addEventListener('pointermove', (e) => { if (dragging) seekTo(e.clientX) })
  const stop = () => { dragging = false }
  c.track.addEventListener('pointerup', stop)
  c.track.addEventListener('pointercancel', stop)
  c.track.addEventListener('keydown', (e) => {
    if (!media.duration) return
    if (e.key === 'ArrowRight') { media.currentTime = Math.min(media.duration, media.currentTime + 5); e.preventDefault() }
    if (e.key === 'ArrowLeft') { media.currentTime = Math.max(0, media.currentTime - 5); e.preventDefault() }
  })

  if (c.full) {
    c.full.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen?.()
      else if (wrap.requestFullscreen) wrap.requestFullscreen()
      else if (media.webkitEnterFullscreen) media.webkitEnterFullscreen() // iOS Safari
    })
  }

  sync(); syncPlay(); syncVol()
  return () => {
    try { media.pause() } catch {}
    if (isVideo) document.removeEventListener('fullscreenchange', wrap.__swApplySize)
  }
}

/** Enhance all <video>/<audio> inside root. Returns a cleanup function. */
export function enhanceMedia(root, theme = 'show') {
  if (!root) return () => {}
  const cleanups = [...root.querySelectorAll('video, audio')].map((m) => enhanceOne(m, theme)).filter(Boolean)
  return () => cleanups.forEach((fn) => fn())
}
