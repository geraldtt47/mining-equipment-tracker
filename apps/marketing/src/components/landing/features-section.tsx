import { LandingSectionFade } from "@repo/ui/components/motion/landing-section-fade";
import { bentoFeatures, scoreLegendChips } from "@/content/landing";
import { CheckMark } from "./check-mark";

function bentoClassName(variant?: "featured" | "wide") {
  if (variant === "featured") {
    return "bento-card featured wide";
  }
  if (variant === "wide") {
    return "bento-card wide";
  }
  return "bento-card";
}

export function FeaturesSection() {
  return (
    <section className="section" id="features">
      <div className="container">
        <LandingSectionFade>
          <div className="section-intro">
            <h2>Everything required to log equipment condition</h2>
            <p className="lead">
              ConMon captures monitoring information on flotation cells, valves,
              pumps, and conveyor belts: offline on tablet, evidence-backed, and
              ready for manager review.
            </p>
          </div>
        </LandingSectionFade>
        <LandingSectionFade stagger={0.06}>
          <div className="feature-bento">
          {bentoFeatures.map((feature) => (
            <article
              key={feature.id}
              className={bentoClassName(feature.variant)}
            >
              {feature.comingSoon ? (
                <span className="bento-soon-badge">Coming Soon</span>
              ) : null}
              <div className="bento-icon" aria-hidden="true">
                <CheckMark size="lg" />
              </div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
              <span className="bento-chip">{feature.chip}</span>
            </article>
          ))}
          </div>
        </LandingSectionFade>
        <div className="score-strip" aria-label="Condition score legend">
          {scoreLegendChips.map((chip) => (
            <span key={chip.score} className="score-chip">
              <strong className="num">{chip.score}</strong> {chip.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
