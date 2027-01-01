"use client";

import { useState } from "react";
import { rolePanels } from "@/content/landing";
import { CheckMark } from "./check-mark";
import type { ScreenshotView } from "./screenshot-lightbox";
import { UiShot } from "./ui-shot";

type RoleId = "manager" | "artisan" | "admin";

type RoleDashboardTabsProps = {
  onOpenScreenshot: (view: ScreenshotView) => void;
};

export function RoleDashboardTabs({ onOpenScreenshot }: RoleDashboardTabsProps) {
  const [activeRole, setActiveRole] = useState<RoleId>("manager");
  const activePanel = rolePanels.find((panel) => panel.id === activeRole);

  return (
    <section className="section section-muted" id="roles">
      <div className="container">
        <div className="section-intro">
          <h2>One plant, three working views</h2>
          <p className="lead">
            Artisans log condition, managers review it, admins run the platform.
            Switch roles to see the dashboard each person opens.
          </p>
        </div>

        <div className="role-tabs" role="tablist" aria-label="Dashboard by role">
          {rolePanels.map((panel) => {
            const isSelected = activeRole === panel.id;
            return (
              <button
                key={panel.id}
                type="button"
                role="tab"
                className="role-tab"
                id={`tab-${panel.id}`}
                aria-controls={`panel-${panel.id}`}
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => {
                  setActiveRole(panel.id);
                }}
              >
                {panel.label}
              </button>
            );
          })}
        </div>

        {activePanel ? (
          <div
            className="role-panel"
            role="tabpanel"
            id={`panel-${activePanel.id}`}
            aria-labelledby={`tab-${activePanel.id}`}
          >
            <div className="role-panel-grid">
              <div className="showcase-copy">
                <h3>{activePanel.title}</h3>
                <p className="lead">{activePanel.lead}</p>
                <ul className="showcase-list">
                  {activePanel.bullets.map((bullet) => (
                    <li key={bullet}>
                      <CheckMark />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <UiShot
                chromeLabel={activePanel.chromeLabel}
                imageFile={activePanel.imageFile}
                imageAlt={activePanel.imageAlt}
                imageWidth={1850}
                imageHeight={960}
                captionTitle={activePanel.captionTitle}
                captionBody={activePanel.captionBody}
                dialogTitle={activePanel.dialogTitle}
                onOpen={onOpenScreenshot}
              />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
