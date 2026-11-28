'use client'
import { Navigation, Car } from 'lucide-react'
import SinterklaasParkingMap3D from '@/components/SinterklaasParkingMap3D'

// Google Maps-route naar het Stadhuis van Genk (Schouwburg), vanaf de huidige locatie.
const DEST = 'Stadhuis Genk, Stadsplein 1, 3600 Genk'
const ROUTE_URL = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(DEST)
// Waze: zoekt de bestemming en start meteen de navigatie (app of waze.com).
const WAZE_URL = 'https://waze.com/ul?q=' + encodeURIComponent(DEST) + '&navigate=yes'

// Aparte pagina /parkeren (Sinterklaas-wereld). Geen extra titel of achtergrond
// rond de kaart: die brengt zijn eigen achtergrond, legende en styling mee.
export default function ParkingPage() {
  return (
    <section id="parkeren" className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-28 md:pt-32">
      <SinterklaasParkingMap3D
        action={
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
            <a
              href={ROUTE_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="hover"
              className="inline-flex items-center justify-center gap-2.5 rounded-full bg-show-gold px-8 py-4 font-semibold text-show-bg shadow-[0_0_18px_rgba(242,194,75,0.45)] transition-all duration-300 hover:scale-[1.03] hover:bg-white"
            >
              <Navigation className="h-5 w-5" /> Route plannen
            </a>
            <a
              href={WAZE_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="hover"
              className="inline-flex items-center justify-center gap-2.5 rounded-full border-2 border-show-gold/70 px-8 py-[14px] font-semibold text-show-gold transition-all duration-300 hover:scale-[1.03] hover:border-show-gold hover:bg-show-gold hover:text-show-bg"
            >
              <Car className="h-5 w-5" /> Open in Waze
            </a>
            </div>
            <p className="m-0 text-sm text-show-cream/60">Route naar het Stadhuis van Genk (Stadsplein 1) via Google Maps of Waze.</p>
          </div>
        }
      />
    </section>
  )
}
