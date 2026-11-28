'use client'
import { useEffect, useRef, useState } from 'react'
import { Menu, X, Ticket, ArrowUpRight, Gauge } from 'lucide-react'
import { useSite } from './ctx'
import { gsap } from '@/lib/site/anim'
import { Magnetic } from './ui'

const WORLDS = {
  show: {
    logo: '/sinterklaas-show-logo.png',
    logoAlt: 'De Grote Sinterklaasshow',
    pill: 'bg-show-reddeep/95',
    text: 'text-show-cream/80',
    textHover: 'hover:text-show-gold',
    active: 'text-show-gold',
    divider: 'border-show-gold/20',
    cta: 'bg-show-gold text-show-bg hover:bg-white',
    overlay: 'bg-show-bg',
    ctaLabel: 'Bestel je tickets',
    ticketAnchor: 'verhaal',
    ticketUrl: 'https://events.flextickets.nl/event/de-grote-sinterklaasshow',
  },
  xmas: {
    logo: '/huis-van-de-kerstman-logo.png',
    logoText: 'Huis van de Kerstman',
    logoAlt: 'Huis van de Kerstman',
    pill: 'bg-xmas-green/95',
    text: 'text-xmas-cream/80',
    textHover: 'hover:text-xmas-gold',
    active: 'text-xmas-gold',
    divider: 'border-xmas-gold/20',
    cta: 'bg-xmas-gold text-xmas-bg hover:bg-white shadow-[0_0_18px_rgba(248,231,176,0.5)]',
    overlay: 'bg-xmas-bg',
    ctaLabel: 'Bestel je Golden Ticket',
    ticketAnchor: 'golden',
  },
}

const SECTION_LINKS = {
  show: [
    { label: 'Verhaal', a: 'verhaal' },
    { label: 'Veelgestelde Vragen', a: 'faq' },
    { label: "Foto's", a: 'fotos' },
    { label: 'Parkeren', r: 'parking' },
  ],
  xmas: [
    { label: 'Verhaal', a: 'verhaal' },
    { label: 'Info over het Golden Ticket', a: 'golden' },
    { label: 'Gratis Toegang', a: 'tickets' },
  ],
}

// A playful nav button for the applausmeter: every few seconds it puffs smoke
// and shoots little parts (bolts / gold bits) as if the meter is overheating.
function ApplausmeterButton({ variant = 'desktop', dividerClass = '', onNavigate }) {
  const wrapRef = useRef(null)
  const fxRef = useRef(null)

  useEffect(() => {
    let alive = true
    let timer
    const emit = () => {
      const layer = fxRef.current
      if (!layer) return
      // smoke puffs rising up
      for (let i = 0; i < 4; i++) {
        const s = document.createElement('div')
        const sz = 8 + Math.random() * 9
        Object.assign(s.style, {
          position: 'absolute', left: `${38 + Math.random() * 32}%`, top: '6%',
          width: `${sz}px`, height: `${sz}px`, borderRadius: '50%',
          background: 'rgba(210,210,210,0.5)', filter: 'blur(3px)', willChange: 'transform,opacity',
        })
        layer.appendChild(s)
        gsap.fromTo(s, { y: 0, opacity: 0.7, scale: 0.5 }, {
          y: -24 - Math.random() * 18, x: Math.random() * 22 - 11, opacity: 0, scale: 1.7 + Math.random(),
          duration: 1 + Math.random() * 0.7, ease: 'power1.out', onComplete: () => s.remove(),
        })
      }
      // flying parts (bolts / gold shards)
      const colors = ['#F8E7B0', '#f5c542', '#c9a24a', '#9aa0a6']
      for (let i = 0; i < 5; i++) {
        const p = document.createElement('div')
        const sz = 3 + Math.random() * 3
        Object.assign(p.style, {
          position: 'absolute', left: '55%', top: '32%',
          width: `${sz}px`, height: `${sz}px`, background: colors[i % colors.length],
          borderRadius: Math.random() > 0.5 ? '50%' : '1px', willChange: 'transform,opacity',
        })
        layer.appendChild(p)
        const ang = -Math.PI / 2 + (Math.random() * 1.7 - 0.85)
        const dist = 26 + Math.random() * 44
        gsap.fromTo(p, { x: 0, y: 0, opacity: 1, rotation: 0 }, {
          x: Math.cos(ang) * dist, y: Math.sin(ang) * dist + 22, rotation: Math.random() * 620 - 310,
          opacity: 0, duration: 0.9 + Math.random() * 0.5, ease: 'power2.out', onComplete: () => p.remove(),
        })
      }
      // tiny rattle
      if (wrapRef.current) {
        gsap.fromTo(wrapRef.current, { x: 0 }, {
          x: 'random(-1.5,1.5)', y: 'random(-1,1)', duration: 0.05, repeat: 6, yoyo: true,
          repeatRefresh: true, ease: 'none', onComplete: () => gsap.set(wrapRef.current, { x: 0, y: 0 }),
        })
      }
    }
    const loop = () => {
      if (!alive) return
      emit()
      timer = setTimeout(loop, 3500 + Math.random() * 3500)
    }
    timer = setTimeout(loop, 1600 + Math.random() * 1800)
    return () => { alive = false; clearTimeout(timer) }
  }, [])

  const isMobile = variant === 'mobile'
  return (
    <div ref={wrapRef} className={`relative ${isMobile ? 'w-full' : ''}`}>
      <div ref={fxRef} className="pointer-events-none absolute inset-0 z-10 overflow-visible" />
      {isMobile ? (
        <button onClick={onNavigate} className={`flex w-full items-center gap-3 border-b ${dividerClass} py-5 text-left font-display text-3xl text-show-gold`}>
          <Gauge className="h-7 w-7" /> Applausmeter
        </button>
      ) : (
        <button onClick={onNavigate} data-cursor="hover" className="relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-show-gold/35 bg-[#5c0810] px-3.5 py-1.5 text-sm font-semibold text-show-gold shadow-[inset_0_1px_6px_rgba(0,0,0,0.4)] transition-colors hover:border-show-gold hover:bg-show-gold hover:text-show-bg">
          <Gauge className="h-4 w-4" /> Applausmeter
        </button>
      )}
    </div>
  )
}

function WorldNav({ route }) {
  const { navigate } = useSite()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const w = WORLDS[route]
  const links = SECTION_LINKS[route] || SECTION_LINKS.show

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 50)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const go = (a) => { setOpen(false); navigate(route, a) }
  const goLink = (l) => { setOpen(false); if (l.r) navigate(l.r); else navigate(route, l.a) }
  const goApplaus = () => { setOpen(false); navigate('applausmeter') }
  const home = () => { setOpen(false); navigate('home') }
  const toTop = () => { setOpen(false); navigate(route) }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[80] px-4 pt-4 md:px-6 md:pt-5">
        <div className={`mx-auto flex items-center justify-between rounded-full px-4 py-2 shadow-xl shadow-black/25 transition-all duration-500 md:px-6 md:py-2.5 ${w.pill} ${scrolled ? 'max-w-[1280px]' : 'max-w-[1460px]'}`}>
          <button onClick={toTop} data-cursor="hover" className="flex items-center">
            {w.logo ? (
              <img src={w.logo} alt={w.logoAlt} className="h-9 w-auto md:h-11" />
            ) : (
              <span className={`font-display text-lg ${w.active} md:text-xl`}>{w.logoText}</span>
            )}
          </button>

          <nav className="hidden items-center gap-6 lg:flex">
            {links.map((l) => (
              <button
                key={l.a || l.r}
                onClick={() => goLink(l)}
                data-cursor="hover"
                className={`whitespace-nowrap text-sm font-medium tracking-wide transition-colors ${w.text} ${w.textHover}`}
              >
                {l.label}
              </button>
            ))}
            {route === 'show' && <ApplausmeterButton onNavigate={goApplaus} />}
            <span className={`h-4 w-px ${w.divider} border-l`} />
            <button onClick={home} data-cursor="hover" className={`inline-flex items-center gap-1 whitespace-nowrap text-sm font-medium ${w.text} ${w.textHover}`}>
              Studio Wonderland <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            {w.ticketUrl ? (
              <a href={w.ticketUrl} target="_blank" rel="noopener noreferrer" data-cursor="hover" onClick={() => setOpen(false)} className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold transition-colors ${w.cta}`}>
                <Ticket className="h-4 w-4" /> {w.ctaLabel}
              </a>
            ) : (
              <Magnetic as="button" onClick={() => go(w.ticketAnchor)} className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold transition-colors ${w.cta}`}>
                <Ticket className="h-4 w-4" /> {w.ctaLabel}
              </Magnetic>
            )}
          </nav>

          <button onClick={() => setOpen(true)} data-cursor="hover" className={`${w.active} lg:hidden`}>
            <Menu className="h-7 w-7" />
          </button>
        </div>
      </header>

      {/* Mobile overlay */}
      <div className={`fixed inset-0 z-[90] flex flex-col ${w.overlay} transition-all duration-500 lg:hidden ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}>
        <div className="flex items-center justify-between px-6 py-6">
          <button onClick={toTop} className="flex items-center">
            {w.logo ? (
              <img src={w.logo} alt={w.logoAlt} className="h-10 w-auto" />
            ) : (
              <span className={`font-display text-xl ${w.active}`}>{w.logoText}</span>
            )}
          </button>
          <button onClick={() => setOpen(false)} className={w.active}><X className="h-7 w-7" /></button>
        </div>
        <nav className="flex flex-1 flex-col justify-center gap-2 px-8">
          {links.map((l) => (
            <button key={l.a || l.r} onClick={() => goLink(l)} className={`border-b ${w.divider} py-5 text-left font-display text-3xl ${w.active}`}>
              {l.label}
            </button>
          ))}
          {route === 'show' && <ApplausmeterButton variant="mobile" dividerClass={w.divider} onNavigate={goApplaus} />}
          {w.ticketUrl ? (
            <a href={w.ticketUrl} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className={`mt-8 inline-flex items-center justify-center gap-2 rounded-full py-4 text-center font-semibold ${w.cta}`}>
              <Ticket className="h-5 w-5" /> {w.ctaLabel}
            </a>
          ) : (
            <button onClick={() => go(w.ticketAnchor)} className={`mt-8 inline-flex items-center justify-center gap-2 rounded-full py-4 text-center font-semibold ${w.cta}`}>
              <Ticket className="h-5 w-5" /> {w.ctaLabel}
            </button>
          )}
          <button onClick={home} className={`mt-4 inline-flex items-center justify-center gap-1 py-3 text-center font-medium ${w.text}`}>
            Studio Wonderland <ArrowUpRight className="h-4 w-4" />
          </button>
        </nav>
      </div>
    </>
  )
}

function MainNav() {
  const { route, navigate } = useSite()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 50)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  const links = [
    { label: 'Belevenissen', r: 'home', a: 'belevenissen' },
    { label: 'Eerder te beleven', r: 'productions' },
    { label: 'Over ons', r: 'home', a: 'over-ons' },
  ]

  const go = (r, a) => { setOpen(false); navigate(r, a) }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[80] px-4 pt-4 md:px-6 md:pt-5">
        <div className={`mx-auto flex items-center justify-between rounded-full bg-white/95 px-5 py-2.5 shadow-xl shadow-black/10 transition-all duration-500 md:px-7 md:py-3 ${scrolled ? 'max-w-[1120px]' : 'max-w-[1320px]'}`}>
          <button onClick={() => go('home')} data-cursor="hover" className="flex items-center">
            <img src="/studio-wonderland-logo.png" alt="Studio Wonderland" className="h-8 w-auto md:h-9" />
          </button>

          <nav className="hidden items-center gap-8 lg:flex">
            {links.map((l) => (
              <button
                key={l.label}
                onClick={() => go(l.r, l.a)}
                data-cursor="hover"
                className={`text-sm font-medium tracking-wide transition-colors ${route === l.r ? 'text-wonder-pinkdeep' : 'text-wonder-ink/75 hover:text-wonder-ink'}`}
              >
                {l.label}
              </button>
            ))}
            <Magnetic as="button" onClick={() => go('contact')} className="rounded-full bg-wonder-pinkdeep px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-wonder-plum">
              Contact
            </Magnetic>
          </nav>

          <button onClick={() => setOpen(true)} data-cursor="hover" className="text-wonder-ink lg:hidden">
            <Menu className="h-7 w-7" />
          </button>
        </div>
      </header>

      {/* Mobile overlay */}
      <div className={`fixed inset-0 z-[90] flex flex-col bg-wonder-bg transition-all duration-500 lg:hidden ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}>
        <div className="flex items-center justify-between px-6 py-6">
          <img src="/studio-wonderland-logo.png" alt="Studio Wonderland" className="h-7 w-auto" />
          <button onClick={() => setOpen(false)} className="text-wonder-ink"><X className="h-7 w-7" /></button>
        </div>
        <nav className="flex flex-1 flex-col justify-center gap-2 px-8">
          {links.map((l) => (
            <button key={l.label} onClick={() => go(l.r, l.a)} className="border-b border-wonder-gold/15 py-5 text-left font-display text-3xl text-wonder-ink">
              {l.label}
            </button>
          ))}
          <button onClick={() => go('contact')} className="mt-8 rounded-full bg-wonder-pinkdeep py-4 text-center font-medium text-white">Contact</button>
        </nav>
      </div>
    </>
  )
}

export default function Nav() {
  const { route, articleOrigin = 'show' } = useSite()
  const worldRoute = route === 'article' ? articleOrigin : route === 'parking' ? 'show' : route
  if (worldRoute === 'show' || worldRoute === 'xmas') return <WorldNav route={worldRoute} />
  return <MainNav />
}
