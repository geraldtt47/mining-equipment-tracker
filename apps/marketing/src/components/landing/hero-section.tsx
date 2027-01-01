import Image from "next/image";
import Link from "next/link";
import { LandingMountFade } from "@repo/ui/components/motion/landing-mount-fade";
import { heroEquipmentChips } from "@/content/landing";
import { landingAssetPath } from "@/lib/landing-assets";

export function HeroSection() {
  return (
    <section className="hero-cinematic" id="hero" aria-label="Introduction">
      <div className="hero-bg" aria-hidden="true">
        <Image
          src={landingAssetPath("assets/images/conmon-hero-plant.jpg")}
          alt=""
          width={1600}
          height={1067}
          priority
          className="h-full w-full object-cover"
        />
      </div>
      <div className="hero-veil" aria-hidden="true" />
      <div className="hero-noise" aria-hidden="true" />
      <div className="hero-corner hero-corner--tr" aria-hidden="true" />
      <div className="hero-corner hero-corner--bl" aria-hidden="true" />

      <div className="hero-shell">
        <LandingMountFade className="hero-main">
          <div className="hero-badge">Equipment Condition Monitoring Software</div>
          <h1>
            <span className="line">
              <span className="word">Monitor</span>
              <span className="word">the</span>
              <span className="word">condition</span>
            </span>
            <span className="line">
              <span className="word">of</span>
              <span className="word">the</span>
              <span className="word">equipment</span>
              <span className="word">that</span>
            </span>
            <span className="line">
              <span className="word">runs</span>
              <span className="word">the</span>
              <span className="word">plant.</span>
            </span>
          </h1>
          <div className="hero-rule" aria-hidden="true" />
          <p className="hero-desc">
            ConMon is the offline-first application for logging monitoring
            information on flotation cells, valves, pumps, conveyor belts, and the
            rest of your critical plant equipment, with photo-backed scores crews
            can trust.
          </p>
          <div className="hero-cta">
            <Link className="btn-hero-primary" href="#cta-strip">
              Talk to Sales
            </Link>
            <Link className="btn-hero-secondary btn-hero-outline" href="#features">
              Explore Features
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14" />
                <path d="m13 6 6 6-6 6" />
              </svg>
            </Link>
          </div>
          <div
            className="equip-strip"
            aria-label="Monitored equipment types"
          >
            {heroEquipmentChips.map((chip) => (
              <span key={chip} className="equip-chip">{chip}</span>
            ))}
          </div>
        </LandingMountFade>

        <div className="hero-bottom">
          <p className="hero-tagline">
            From tablet rounds to manager review.
            {"\n"}
            Evidence stays with every condition score.
          </p>
          <Link className="hero-scroll" href="#problems">
            <span className="hero-scroll-line" aria-hidden="true" />
            Scroll to Discover
            <span className="hero-scroll-chevron" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 5v14" />
                <path d="m19 12-7 7-7-7" />
              </svg>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
