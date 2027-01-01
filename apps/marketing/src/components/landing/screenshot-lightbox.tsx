"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { landingAssetPath } from "@/lib/landing-assets";

export type ScreenshotView = {
  title: string;
  imageFile: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
};

type ScreenshotLightboxProps = {
  children: (openScreenshot: (view: ScreenshotView) => void) => ReactNode;
};

export function ScreenshotLightbox({ children }: ScreenshotLightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [screenshotView, setScreenshotView] = useState<ScreenshotView | null>(
    null,
  );

  const openScreenshot = useCallback((view: ScreenshotView) => {
    setScreenshotView(view);
  }, []);

  useEffect(() => {
    const dialogElement = dialogRef.current;
    if (!dialogElement) {
      return;
    }

    if (screenshotView) {
      if (!dialogElement.open) {
        dialogElement.showModal();
      }
      return;
    }

    if (dialogElement.open) {
      dialogElement.close();
    }
  }, [screenshotView]);

  const handleDialogClose = () => {
    setScreenshotView(null);
  };

  const handleBackdropClick = (
    event: React.MouseEvent<HTMLDialogElement>,
  ) => {
    if (event.target === dialogRef.current) {
      dialogRef.current.close();
    }
  };

  return (
    <>
      {children(openScreenshot)}
      <dialog
        ref={dialogRef}
        className="shot-dialog"
        aria-labelledby="shot-dialog-title"
        onClose={handleDialogClose}
        onClick={handleBackdropClick}
      >
        <div className="shot-dialog-head">
          <strong id="shot-dialog-title">
            {screenshotView?.title ?? "Screenshot"}
          </strong>
          <button
            type="button"
            className="shot-dialog-close"
            onClick={() => {
              dialogRef.current?.close();
            }}
          >
            Close
            <X className="shot-dialog-close-icon" aria-hidden="true" />
          </button>
        </div>
        {screenshotView ? (
          <div className="shot-dialog-media">
            <Image
              src={landingAssetPath(screenshotView.imageFile)}
              alt={screenshotView.imageAlt}
              width={screenshotView.imageWidth}
              height={screenshotView.imageHeight}
              className="shot-dialog-img"
              unoptimized
            />
          </div>
        ) : null}
      </dialog>
    </>
  );
}
