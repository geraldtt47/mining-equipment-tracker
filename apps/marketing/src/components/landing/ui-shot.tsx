"use client";

import Image from "next/image";
import { landingAssetPath } from "@/lib/landing-assets";
import type { ScreenshotView } from "./screenshot-lightbox";
import { UiShotCaption, UiShotChrome } from "./ui-shot-chrome";

type UiShotProps = {
  chromeLabel: string;
  imageFile: string;
  imageAlt: string;
  imageWidth: number;
  imageHeight: number;
  captionTitle: string;
  captionBody: string;
  dialogTitle: string;
  onOpen: (view: ScreenshotView) => void;
};

export function UiShot({
  chromeLabel,
  imageFile,
  imageAlt,
  imageWidth,
  imageHeight,
  captionTitle,
  captionBody,
  dialogTitle,
  onOpen,
}: UiShotProps) {
  const handleOpen = () => {
    onOpen({
      title: dialogTitle,
      imageFile,
      imageAlt,
      imageWidth,
      imageHeight,
    });
  };

  return (
    <figure className="ui-shot">
      <UiShotChrome label={chromeLabel} onEnlarge={handleOpen} />
      <button
        type="button"
        className="shot-btn"
        onClick={handleOpen}
        aria-label={`Enlarge ${dialogTitle} screenshot`}
      >
        <Image
          src={landingAssetPath(imageFile)}
          alt={imageAlt}
          width={imageWidth}
          height={imageHeight}
          loading="lazy"
        />
      </button>
      <UiShotCaption title={captionTitle} body={captionBody} />
    </figure>
  );
}
