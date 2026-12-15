import { HeroBanner } from "@/components/home/HeroBanner";
import { HeroSection } from "@/components/home/HeroSection";
import { AdvantagesSection } from "@/components/home/AdvantagesSection";
import { ServiceGrid } from "@/components/home/ServiceGrid";
import { PortfolioGrid } from "@/components/home/PortfolioGrid";
import { AboutService } from "@/components/home/AboutService";
import { ProcessSteps } from "@/components/home/ProcessSteps";
import { CTASection } from "@/components/home/CTASection";

export default function HomePage() {
  return (
    <>
      <HeroBanner />
      <HeroSection />
      <AdvantagesSection />
      <ServiceGrid />
      <PortfolioGrid />
      <AboutService />
      <ProcessSteps />
      <CTASection />
    </>
  );
}
