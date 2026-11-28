'use client'
import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { gsap, useScrollLock } from '@/lib/site/anim'
import { useSite, routeForPath } from './ctx'

// Pad waarop de bezoeker de site binnenkwam (vastgelegd bij het laden).
const LANDING_PATH = typeof window !== 'undefined' ? window.location.pathname : '/'
let landingHandled = false

const STAR = 'polygon(50% 0%, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0% 50%, 39% 39%)'

// Aankondiging op de Sinterklaas-site: "De shows zijn begonnen" + link naar het
// meezing-artikel. Verschijnt meteen bij elk sitebezoek dat op de Sinterklaas-pagina binnenkomt.
const ARTICLE_SLUG = 'dans-en-zing-met-ons-mee'

export default function AnnouncementPopup() {
  const { openArticle, navigate } = useSite()
  const [show, setShow] = useState(false)
  // Kleine extra popup, enkel op mobiel: "Onderweg naar onze show?" → parkeerkaart
  const [showParking, setShowParking] = useState(false)
  const burstRef = useRef(null)
  const anyOpen = show || showParking
  useScrollLock(anyOpen)

  // Gouden glinsters die van de randen van de kaart af spatten: een grote
  // burst bij het openen, daarna rustig om de paar seconden een kleinere.
  useEffect(() => {
    if (!show || !burstRef.current) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const host = burstRef.current
    const burst = (n) => {
      const w = host.offsetWidth, h = host.offsetHeight
      for (let i = 0; i < n; i++) {
        const s = document.createElement('span')
        const size = 6 + Math.random() * 12
        // start op een willekeurig punt van de rand
        const side = Math.floor(Math.random() * 4)
        const t = Math.random()
        const x = side === 0 ? t * w : side === 1 ? w : side === 2 ? t * w : 0
        const y = side === 0 ? 0 : side === 1 ? t * h : side === 2 ? h : t * h
        const cx = w / 2, cy = h / 2
        const ang = Math.atan2(y - cy, x - cx) + (Math.random() - 0.5) * 0.9
        const dist = 50 + Math.random() * 110
        Object.assign(s.style, {
          position: 'absolute', left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px`,
          marginLeft: `${-size / 2}px`, marginTop: `${-size / 2}px`, clipPath: STAR,
          background: Math.random() > 0.3 ? 'linear-gradient(135deg,#FFF6DE,#F2C24B)' : '#FFFFFF',
        })
        host.appendChild(s)
        gsap.fromTo(s, { scale: 0, rotation: 0, opacity: 1 }, {
          x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, rotation: 180 + Math.random() * 180,
          scale: 1, duration: 1 + Math.random() * 0.7, ease: 'power3.out',
          onComplete: () => s.remove(),
        })
        gsap.to(s, { opacity: 0, duration: 0.5, delay: 0.6 + Math.random() * 0.6 })
      }
    }
    const first = setTimeout(() => burst(42), 120)
    const loop = setInterval(() => burst(12), 2600)
    return () => { clearTimeout(first); clearInterval(loop); host.innerHTML = '' }
  }, [show])

  // Achtergrondvideo's pauzeren zolang de popup openstaat (vlotter).
  useEffect(() => {
    if (!anyOpen) return
    const paused = [...document.querySelectorAll('video')].filter((v) => !v.paused)
    paused.forEach((v) => v.pause())
    return () => paused.forEach((v) => { const p = v.play?.(); if (p && p.catch) p.catch(() => {}) })
  }, [anyOpen])

  // Alleen bij een echt sitebezoek dat binnenkomt op de Sinterklaas-pagina
  // (nieuw geladen / vernieuwd), meteen en zonder timer. Niet bij interne
  // navigatie binnen de site.
  useEffect(() => {
    if (landingHandled) return
    landingHandled = true
    if (routeForPath(LANDING_PATH) === 'show') {
      setShow(true)
      if (window.matchMedia?.('(max-width: 767px)').matches) setShowParking(true)
    }
  }, [])

  const dismiss = () => {
    setShow(false)
  }

  const dismissAll = () => { setShow(false); setShowParking(false) }

  const goParking = (e) => {
    e.preventDefault()
    dismissAll()
    navigate('parking')
  }

  const go = (e) => {
    e.preventDefault()
    dismissAll()
    openArticle(ARTICLE_SLUG, 'show')
  }

  if (!anyOpen) return null

  return (
    <div className="fixed inset-0 z-[95] flex flex-col items-center justify-center gap-3 overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label="De shows zijn begonnen">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={dismissAll} />

      {/* Parkeer-popup (klein, enkel mobiel) — staat boven de andere, zonder overlap */}
      {showParking && (
        <div className="relative flex w-full max-w-md items-center gap-3 rounded-2xl border border-show-gold/40 bg-show-reddeep py-3 pl-4 pr-10 text-show-cream shadow-2xl md:hidden">
          <p className="flex-1 font-display text-lg leading-tight">Onderweg naar onze show?</p>
          <a
            href="/parkeren"
            onClick={goParking}
            className="shrink-0 whitespace-nowrap rounded-full bg-show-gold px-4 py-2 text-sm font-semibold text-show-bg transition-colors hover:bg-white"
          >
            Parkeerkaart
          </a>
          <button onClick={() => setShowParking(false)} aria-label="Parkeer-melding sluiten" className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-show-cream/60 hover:text-show-gold">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {show && (
      <div className="relative w-full max-w-md">
        {/* glinsters die van de kaart af spatten */}
        <div ref={burstRef} className="pointer-events-none absolute inset-0 z-10" aria-hidden="true" />
      <div className="relative w-full overflow-hidden rounded-3xl border border-show-gold/40 bg-show-reddeep p-8 text-center text-show-cream shadow-2xl">
        <div className="pointer-events-none absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-show-gold/15 blur-3xl" />
        <button onClick={dismiss} data-cursor="hover" aria-label="Sluiten" className="absolute right-4 top-4 text-show-cream/60 transition-colors hover:text-show-gold">
          <X className="h-5 w-5" />
        </button>
        <div className="relative">
          <h3 className="font-display text-3xl text-show-cream">Het is eindelijk zover, de shows zijn begonnen!</h3>
          <p className="mt-3 text-show-cream/75">Dans en zing mee met ons lied.</p>
          <a
            href={`/degrotesinterklaasshow/nieuws/${ARTICLE_SLUG}`}
            onClick={go}
            data-cursor="hover"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-show-gold px-7 py-3.5 font-semibold text-show-bg transition-all duration-300 hover:scale-[1.02] hover:bg-white"
          >
            Dans en zing mee
          </a>
          <button onClick={dismiss} data-cursor="hover" className="mt-3 text-sm text-show-cream/50 hover:text-show-cream/80">
            Later
          </button>
        </div>
      </div>
      </div>
      )}
    </div>
  )
}
