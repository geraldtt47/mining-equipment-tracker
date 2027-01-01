import Image from "next/image";
import { diffCards } from "@/content/landing";
import { landingAssetPath } from "@/lib/landing-assets";

export function WhatsDifferentSection() {
  return (
    <section className="section section-muted" id="whats-different">
      <div className="container">
        <div
          className="grid-2"
          style={{
            alignItems: "center",
            marginBottom: "var(--gap-xl)",
            gap: "var(--gap-xl)",
          }}
        >
          <div className="section-intro" style={{ marginBottom: 0 }}>
            <h2>What&apos;s different when ConMon is on the round</h2>
            <p className="lead">
              Each plant-floor problem maps to a concrete ConMon capability,
              built for logging condition on flotation cells, valves, pumps, and
              conveyor belts.
            </p>
          </div>
          <figure className="media-frame cover">
            <Image
              className="content-img"
              src={landingAssetPath("assets/images/conmon-inspection-tablet.jpg")}
              alt="Site worker in a hard hat reviewing information on a tablet"
              width={1600}
              height={1067}
              loading="lazy"
            />
          </figure>
        </div>
        <div className="diff-grid">
          {diffCards.map((card) => (
            <article key={card.id} className="diff-card">
              <p className="diff-label">{card.label}</p>
              <h3>{card.title}</h3>
              <p>{card.problem}</p>
              <p className="diff-solve">
                <strong>ConMon:</strong> {card.solution}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
