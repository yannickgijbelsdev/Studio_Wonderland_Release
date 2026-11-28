'use client'
import SinterklaasParkingMap3D from '@/components/SinterklaasParkingMap3D'

// Aparte pagina /parkeren (Sinterklaas-wereld). Geen extra titel of achtergrond:
// de parkeerkaart brengt zijn eigen achtergrond, legende en styling mee.
export default function ParkingPage() {
  return (
    <section id="parkeren" className="mx-auto w-full max-w-[1400px] px-4 pb-16 pt-28 md:pt-32">
      <SinterklaasParkingMap3D />
    </section>
  )
}
