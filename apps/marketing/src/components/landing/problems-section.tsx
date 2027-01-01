import { LandingSectionFade } from "@repo/ui/components/motion/landing-section-fade";
import { problems } from "@/content/landing";
import { ProblemIcon } from "./problem-icon";

export function ProblemsSection() {
  return (
    <section className="section section-muted" id="problems">
      <div className="container">
        <LandingSectionFade>
          <div className="section-intro centered">
            <h2>Problems plant rounds still hit every shift</h2>
            <p className="lead">
              Paper, shared logins, and disconnected tools leave condition data
              incomplete when flotation cells, valves, pumps, and belts need
              attention.
            </p>
          </div>
        </LandingSectionFade>
        <LandingSectionFade stagger={0.07}>
          <div className="problem-grid">
          {problems.map((problem) => (
            <article key={problem.id} className="problem-card">
              <div className="problem-icon" aria-hidden="true">
                <ProblemIcon problemId={problem.id} />
              </div>
              <h3>{problem.title}</h3>
              <p>{problem.description}</p>
            </article>
          ))}
          </div>
        </LandingSectionFade>
      </div>
    </section>
  );
}
