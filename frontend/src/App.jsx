import { useCallback, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { Toaster } from '@/components/ui/sonner'
import { gsap, ScrollTrigger, registerLenis } from '@/lib/site/anim'
import { SiteContext, pathForRoute, resolveLocation, articlePath } from '@/components/site/ctx'
import Cursor from '@/components/site/Cursor'
import Nav from '@/components/site/Nav'
import Footer from '@/components/site/Footer'
import Home from '@/components/site/Home'
import ShowWorld from '@/components/site/ShowWorld'
import ChristmasWorld from '@/components/site/ChristmasWorld'
import Productions from '@/components/site/Productions'
import About from '@/components/site/About'
import Contact from '@/components/site/Contact'
import Applausmeter from '@/components/site/Applausmeter'
import Article from '@/components/site/Article'
import Legal from '@/components/site/Legal'
import CookieConsent from '@/components/site/CookieConsent'
// import NewsletterPopup from '@/components/site/NewsletterPopup' // tijdelijk uitgeschakeld
import AnnouncementPopup from '@/components/site/AnnouncementPopup'
import ParkingPage from '@/components/site/ParkingPage'

const WORLD_CLASS = {
  home: 'bg-wonder-bg text-wonder-ink',
  productions: 'bg-wonder-bg text-wonder-ink',
  about: 'bg-wonder-bg text-wonder-ink',
  contact: 'bg-wonder-bg text-wonder-ink',
  applausmeter: 'bg-show-reddeep text-show-cream',
  show: 'bg-show-bg text-show-cream',
  xmas: 'bg-xmas-bg text-xmas-cream',
  article: 'bg-show-bg text-show-cream',
  privacy: 'bg-wonder-bg text-wonder-ink',
  cookies: 'bg-wonder-bg text-wonder-ink',
}

const SITE_NAME = 'Studio Wonderland'

const ROUTE_TITLES = {
  home: 'Familie-entertainment in Genk',
  show: 'De Grote Sinterklaasshow',
  xmas: 'Het Huis van de Kerstman',
  productions: 'Eerder te beleven',
  about: 'Over ons',
  contact: 'Contact',
  applausmeter: 'Applausmeter',
  parking: 'Parkeren',
  privacy: 'Privacybeleid',
  cookies: 'Cookiebeleid',
  article: 'Nieuws',
}

function App() {
  const [route, setRoute] = useState('home')
  const [articleId, setArticleId] = useState(null)
  const [articleOrigin, setArticleOrigin] = useState('show')
  const lenisRef = useRef(null)

  useEffect(() => {
    // Native touch scrolling on phones/tablets (smoother than syncing touch through JS).
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 0.9, syncTouch: false })
    lenisRef.current = lenis
    registerLenis(lenis)
    ScrollTrigger.config({ ignoreMobileResize: true })
    lenis.on('scroll', ScrollTrigger.update)
    const raf = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(raf); lenis.destroy() }
  }, [])

  // Sync route with browser URL (initial load + back/forward buttons)
  useEffect(() => {
    const apply = () => {
      const loc = resolveLocation(window.location.pathname)
      setRoute(loc.route)
      if (loc.route === 'article') {
        setArticleId(loc.articleId)
        setArticleOrigin(loc.articleOrigin)
      }
    }
    apply()
    window.addEventListener('popstate', apply)
    return () => window.removeEventListener('popstate', apply)
  }, [])

  // Keep the browser tab title in sync with the current page:
  // "Studio Wonderland | <page>". For articles, Article.js refines it with the
  // real article title once loaded (same format).
  useEffect(() => {
    const label = ROUTE_TITLES[route]
    document.title = label ? `${SITE_NAME} | ${label}` : SITE_NAME
  }, [route])

  const navigate = useCallback((next, anchor) => {
    if (next === route) {
      if (anchor && lenisRef.current) lenisRef.current.scrollTo(`#${anchor}`, { offset: -80, duration: 1.2 })
      else if (lenisRef.current) lenisRef.current.scrollTo(0, { duration: 1.1 })
      return
    }
    if (next !== 'article' && typeof window !== 'undefined') {
      const path = pathForRoute(next)
      if (window.location.pathname !== path) window.history.pushState({ route: next }, '', path)
    }
    setRoute(next)
    if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true })
    window.scrollTo(0, 0)
    requestAnimationFrame(() => {
      ScrollTrigger.refresh()
      if (anchor && lenisRef.current) lenisRef.current.scrollTo(`#${anchor}`, { offset: -80 })
    })
  }, [route])

  const openArticle = useCallback((id, origin = 'show') => {
    setArticleId(id)
    setArticleOrigin(origin)
    const path = articlePath(origin, id)
    if (window.location.pathname !== path) window.history.pushState({ route: 'article' }, '', path)
    setRoute('article')
    if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true })
    window.scrollTo(0, 0)
    requestAnimationFrame(() => ScrollTrigger.refresh())
  }, [])

  const worldClass = route === 'article'
    ? (articleOrigin === 'xmas' ? WORLD_CLASS.xmas : articleOrigin === 'productions' ? WORLD_CLASS.home : WORLD_CLASS.show)
    : route === 'parking' ? WORLD_CLASS.show : (WORLD_CLASS[route] || WORLD_CLASS.home)

  return (
    <SiteContext.Provider value={{ route, navigate, articleId, articleOrigin, openArticle }}>
      <div className={`grain min-h-screen transition-colors duration-500 ${worldClass}`}>
        <Cursor />
        {route !== 'applausmeter' && <Nav />}
        <main>
          {route === 'home' && <Home />}
          {route === 'show' && <ShowWorld />}
          {route === 'xmas' && <ChristmasWorld />}
          {route === 'productions' && <Productions />}
          {route === 'about' && <About />}
          {route === 'contact' && <Contact />}
          {route === 'applausmeter' && <Applausmeter />}
          {route === 'parking' && <ParkingPage />}
          {route === 'article' && <Article />}
          {route === 'privacy' && <Legal type="privacy" />}
          {route === 'cookies' && <Legal type="cookies" />}
        </main>
        {route !== 'applausmeter' && <Footer />}
      </div>

      <CookieConsent />
      {/* Nieuwsbrief-popup tijdelijk uitgeschakeld — zet terug door NewsletterPopup hier weer te tonen. */}
      {route === 'show' && <AnnouncementPopup />}

      <Toaster position="top-center" theme="light" />
    </SiteContext.Provider>
  )
}

export default App
