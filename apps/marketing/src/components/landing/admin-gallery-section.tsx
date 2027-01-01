"use client";

import Image from "next/image";
import Link from "next/link";
import { adminGalleryItems } from "@/content/landing";
import { landingAssetPath } from "@/lib/landing-assets";
import type { ScreenshotView } from "./screenshot-lightbox";
import { UiShotCaption, UiShotChrome } from "./ui-shot-chrome";

type AdminGallerySectionProps = {
  onOpenScreenshot: (view: ScreenshotView) => void;
};

export function AdminGallerySection({
  onOpenScreenshot,
}: AdminGallerySectionProps) {
  return (
    <section className="section" id="admin">
      <div className="container">
        <div className="section-intro centered">
          <h2>People, access, and platform settings</h2>
          <p className="lead">
            The administration screens that keep roles honest and AI analysis
            under manager control.
          </p>
        </div>
        <div className="gallery-grid">
          {adminGalleryItems.map((item) => (
            <figure key={item.id} className="gallery-card ui-shot">
              <UiShotChrome
                label={item.title}
                onEnlarge={() => {
                  onOpenScreenshot({
                    title: item.dialogTitle,
                    imageFile: item.imageFile,
                    imageAlt: item.imageAlt,
                    imageWidth: 1850,
                    imageHeight: 960,
                  });
                }}
              />
              <button
                type="button"
                className="shot-btn"
                aria-label={`Enlarge ${item.dialogTitle} screenshot`}
                onClick={() => {
                  onOpenScreenshot({
                    title: item.dialogTitle,
                    imageFile: item.imageFile,
                    imageAlt: item.imageAlt,
                    imageWidth: 1850,
                    imageHeight: 960,
                  });
                }}
              >
                <Image
                  src={landingAssetPath(item.imageFile)}
                  alt={item.imageAlt}
                  width={1850}
                  height={960}
                  loading="lazy"
                />
              </button>
              <UiShotCaption title={item.title} body={item.description} />
            </figure>
          ))}
          <div className="gallery-card ui-shot gallery-note-card">
            <h3>Spares Inventory stays on the breakdown</h3>
            <p>
              Spares are logged with the incident in ConMon today (on site, on
              order, or unavailable) and reviewed alongside Damage Review. No
              separate spares screenshot was supplied, so none is shown here
              rather than faking one.
            </p>
            <Link className="btn btn-ghost btn-arrow" href="#features">
              See Spares in Features
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
