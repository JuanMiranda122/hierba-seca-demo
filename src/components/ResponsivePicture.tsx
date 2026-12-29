import React from "react";
import type { MediaAsset } from "@/types/restaurant";

interface ResponsivePictureProps {
  asset: MediaAsset;
  priority?: boolean;
  eager?: boolean;
  frameless?: boolean;
  className?: string;
  imgClassName?: string;
  showCaption?: boolean;
}

/**
 * Layer 3 Performance Primitive:
 * Serves responsive AVIF & WebP art-directed sources per breakpoint inside <picture>,
 * reserving exact intrinsic dimensions to prevent CLS and applying priority ONLY to Hero.
 */
export function ResponsivePicture({
  asset,
  priority = false,
  eager = false,
  frameless = false,
  className,
  imgClassName = "editorial-frame__img",
  showCaption = true,
}: ResponsivePictureProps) {
  const siteBasePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const basePath = `${siteBasePath}/images/${asset.slug}`;
  const loadMode = priority || eager ? "eager" : "lazy";

  const pictureEl = (
    <picture key={asset.slug}>
      <source
        media="(max-width: 767px)"
        srcSet={`${basePath}-mobile.avif`}
        type="image/avif"
      />
      <source
        media="(max-width: 767px)"
        srcSet={`${basePath}-mobile.webp`}
        type="image/webp"
      />
      <source srcSet={`${basePath}-desktop.avif`} type="image/avif" />
      <source srcSet={`${basePath}-desktop.webp`} type="image/webp" />
      <img
        src={`${basePath}.jpg`}
        alt={asset.alt}
        width={asset.width}
        height={asset.height}
        loading={loadMode}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : "auto"}
        className={imgClassName}
      />
    </picture>
  );

  if (frameless) {
    return pictureEl;
  }

  return (
    <figure
      className={`editorial-frame ${className ?? ""}`}
      style={{ margin: 0 }}
    >
      {pictureEl}
      {showCaption && (
        <figcaption className="editorial-frame__caption">
          <span>{asset.caption}</span>
          {asset.isReference && (
            <span style={{ opacity: 0.72, whiteSpace: "nowrap" }}>
              Ref. visual
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}
