'use client'
import { Navigation } from 'lucide-react'
import SinterklaasParkingMap3D from '@/components/SinterklaasParkingMap3D'

// Google Maps-route naar het Stadhuis van Genk (Schouwburg), vanaf de huidige locatie.
const ROUTE_URL = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent('Stadhuis Genk, Stadsplein 1, 3600 Genk')

// Aparte pagina /parkeren (Sinterklaas-wereld). Geen extra titel of achtergrond
// rond de kaart: die brengt zijn eigen achtergrond, legende en styling mee.
export default function ParkingPage() {
  return (
    <section id="parkeren" className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-28 md:pt-32">
      <SinterklaasParkingMap3D
        action={
          <div className="flex flex-col items-center gap-2 text-center">
            <a
              href={ROUTE_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="hover"
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-show-gold px-8 py-4 font-semibold text-show-bg shadow-[0_0_18px_rgba(242,194,75,0.45)] transition-all duration-300 hover:scale-[1.03] hover:bg-white"
            >
              <Navigation className="h-5 w-5" /> Route plannen
            </a>
            <p className="m-0 text-sm text-show-cream/60">Opent Google Maps met de route naar het Stadhuis van Genk (Stadsplein 1).</p>
          </div>
        }
      />
    </section>
  )
}
