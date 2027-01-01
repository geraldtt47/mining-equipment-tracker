"use client";

import Link from "next/link";
import { productShowcases } from "@/content/landing";
import { CheckMark } from "./check-mark";
import type { ScreenshotView } from "./screenshot-lightbox";
import { UiShot } from "./ui-shot";

type ProductUiSectionProps = {
  onOpenScreenshot: (view: ScreenshotView) => void;
};

export function ProductUiSection({ onOpenScreenshot }: ProductUiSectionProps) {
  return (
    <section className="section" id="product-ui">
      <div className="container">
        <div className="section-intro centered">
          <h2>Tools inside the ConMon application</h2>
          <p className="lead">
            Real ConMon screenshots, as crews use them on site. Select any
            screenshot to view it full size.
          </p>
        </div>

        {productShowcases.map((showcase) => (
          <div
            key={showcase.id}
            className={
              showcase.reverse ? "showcase-row reverse" : "showcase-row"
            }
          >
            <div className="showcase-copy">
              <h3>{showcase.title}</h3>
              <p className="lead">{showcase.lead}</p>
              <ul className="showcase-list">
                {showcase.bullets.map((bullet) => (
                  <li key={bullet}>
                    <CheckMark />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
              <Link className="btn btn-ghost btn-arrow" href="#cta-strip">
                {showcase.ctaLabel}
              </Link>
            </div>
            <div className="showcase-visual">
              <UiShot
                chromeLabel={showcase.chromeLabel}
                imageFile={showcase.imageFile}
                imageAlt={showcase.imageAlt}
                imageWidth={showcase.imageWidth}
                imageHeight={showcase.imageHeight}
                captionTitle={showcase.captionTitle}
                captionBody={showcase.captionBody}
                dialogTitle={showcase.dialogTitle}
                onOpen={onOpenScreenshot}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
