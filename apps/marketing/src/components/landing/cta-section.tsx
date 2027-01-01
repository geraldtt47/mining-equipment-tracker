import Link from "next/link";
import { contactMailto } from "@/content/landing";
import { getProductAppUrl } from "@/lib/product-app-url";

export function CtaSection() {
  const productAppUrl = getProductAppUrl();

  return (
    <section className="section section-cta" id="cta-strip">
      <div className="container" style={{ maxWidth: 600 }}>
        <h2>Put ConMon on your next equipment round</h2>
        <p className="lead" style={{ margin: "16px auto 32px" }}>
          Tell us which assets you monitor (flotation cells, valves, pumps,
          belts) and whether you need SME or Enterprise with SAML SSO.
        </p>
        <div className="hero-cta" style={{ justifyContent: "center" }}>
          <a className="btn btn-primary" href={contactMailto}>
            Contact for Pricing
          </a>
          <Link className="btn btn-secondary" href={productAppUrl}>
            Login
          </Link>
        </div>
      </div>
    </section>
  );
}
