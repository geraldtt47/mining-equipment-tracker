"use client";

import { AdminGallerySection } from "./admin-gallery-section";
import { CtaSection } from "./cta-section";
import { FeaturesSection } from "./features-section";
import { FooterSection } from "./footer-section";
import { HeroSection } from "./hero-section";
import { PricingSection } from "./pricing-section";
import { ProblemsSection } from "./problems-section";
import { ProductUiSection } from "./product-ui-section";
import { RoleDashboardTabs } from "./role-dashboard-tabs";
import { ScreenshotLightbox } from "./screenshot-lightbox";
import { TopNav } from "./top-nav";
import { WhatsDifferentSection } from "./whats-different-section";

export function LandingPage() {
  return (
    <div className="landing-root">
      <TopNav />
      <main id="content">
        <HeroSection />
        <ProblemsSection />
        <FeaturesSection />
        <hr className="section-divider" />
        <ScreenshotLightbox>
          {(openScreenshot) => (
            <>
              <ProductUiSection onOpenScreenshot={openScreenshot} />
              <hr className="section-divider" />
              <RoleDashboardTabs onOpenScreenshot={openScreenshot} />
              <hr className="section-divider" />
              <AdminGallerySection onOpenScreenshot={openScreenshot} />
            </>
          )}
        </ScreenshotLightbox>
        <hr className="section-divider" />
        <WhatsDifferentSection />
        <hr className="section-divider" />
        <PricingSection />
        <hr className="section-divider" />
        <CtaSection />
      </main>
      <FooterSection />
    </div>
  );
}
