import { Navigate } from "react-router-dom"
import { ClosingSection } from "@/components/landing/ClosingSection"
import { FaqSection } from "@/components/landing/FaqSection"
import { GallerySection } from "@/components/landing/GallerySection"
import { LandingFooter } from "@/components/landing/LandingFooter"
import { LandingHero } from "@/components/landing/LandingHero"
import { MatchDaySection } from "@/components/landing/MatchDaySection"
import { PricingSection } from "@/components/landing/PricingSection"
import { ShowcaseSection } from "@/components/landing/ShowcaseSection"
import { TeamDrawSection } from "@/components/landing/TeamDrawSection"
import { useAuth } from "@/hooks/useAuth"

export default function LandingPage() {
  const { user } = useAuth()

  if (user) {
    return <Navigate to="/home" replace />
  }

  return (
    <div id="top" className="mx-auto max-w-7xl px-4 md:px-8">
      <LandingHero />
      <main className="flex flex-col gap-16 md:gap-24">
        <MatchDaySection />
        <TeamDrawSection />
        <ShowcaseSection />
        <GallerySection />
        <PricingSection />
        <FaqSection />
        <ClosingSection />
      </main>
      <LandingFooter />
    </div>
  )
}
