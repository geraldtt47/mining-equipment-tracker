import Image from "next/image";
import Link from "next/link";
import { LandingSectionFade } from "@repo/ui/components/motion/landing-section-fade";
import { pricingPlans } from "@/content/landing";
import { landingAssetPath } from "@/lib/landing-assets";
import { CheckMark } from "./check-mark";

export function PricingSection() {
  return (
    <section className="section" id="pricing">
      <div className="container">
        <LandingSectionFade>
        <div className="pricing-header">
          <span className="pill pill-muted pricing-section-pill">Pricing Plans</span>
          <h2 className="pricing-header-title">SME &amp; Enterprise Plan</h2>
          <p className="lead">
            Same monitoring core for flotation cells, valves, pumps, and belts.
            Enterprise adds depth for multi-site ops and identity.
          </p>
        </div>

        <div className="pricing-enterprise-band">
          <div>
            <h3>Running more than one site?</h3>
            <p>
              Enterprise covers multi-site switchers, SAML SSO, AI analysis
              controls, and dedicated onboarding. Still contact-led pricing.
            </p>
          </div>
          <Link className="btn btn-secondary" href="#cta-strip">
            Talk to Enterprise Sales
          </Link>
        </div>

        </LandingSectionFade>
        <LandingSectionFade stagger={0.08}>
        <div className="pricing-plans">
          {pricingPlans.map((plan) => (
            <div
              key={plan.id}
              className={
                plan.featured ? "plan-card is-featured" : "plan-card"
              }
            >
              {plan.popular ? (
                <span className="plan-popular">Popular</span>
              ) : null}
              <div
                className="row-between"
                style={{ alignItems: "flex-start" }}
              >
                <span className="plan-name">{plan.name}</span>
                <span className="pill plan-pricing-badge">{plan.badge}</span>
              </div>
              <p className="plan-price">{plan.price}</p>
              <p className="plan-price-note">{plan.note}</p>
              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>
                    <CheckMark />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <div className="plan-cta">
                <Link className="btn btn-secondary" href="#cta-strip">
                  {plan.ctaLabel}
                </Link>
              </div>
            </div>
          ))}
        </div>
        </LandingSectionFade>

        <figure className="media-frame cover pricing-enterprise-image">
          <Image
            className="content-img"
            src={landingAssetPath("assets/images/conmon-enterprise-site.jpg")}
            alt="Large industrial facility representing multi-site plant operations"
            width={1600}
            height={1067}
            loading="lazy"
          />
        </figure>
        <p className="pricing-foot">
          No published list prices. Quotes reflect site count, crew size, and SSO
          requirements.
        </p>
      </div>
    </section>
  );
}
