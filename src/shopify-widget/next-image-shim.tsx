/* eslint-disable @next/next/no-img-element */
/**
 * Drop-in `next/image` replacement used only inside the standalone Shopify Vite bundle,
 * where Next.js Image Optimization is unavailable and card artwork loads from Shopify's CDN.
 */
import type { CSSProperties, ImgHTMLAttributes } from "react";
import { resolveCardAssetUrl } from "./asset-url";

export interface ShopifyImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height"> {
  src: string | { src: string };
  alt: string;
  fill?: boolean;
  width?: number | `${number}`;
  height?: number | `${number}`;
  priority?: boolean;
  quality?: number;
  placeholder?: string;
  blurDataURL?: string;
  unoptimized?: boolean;
  loader?: unknown;
}

export default function ShopifyImage({
  src,
  alt,
  fill,
  width,
  height,
  priority,
  style,
  className,
  // Strip Next.js-only props so React never forwards unknown DOM attributes.
  quality: _quality,
  placeholder: _placeholder,
  blurDataURL: _blurDataURL,
  unoptimized: _unoptimized,
  loader: _loader,
  ...rest
}: ShopifyImageProps) {
  void _quality;
  void _placeholder;
  void _blurDataURL;
  void _unoptimized;
  void _loader;

  const rawSrc = typeof src === "string" ? src : src.src;
  const resolvedSrc = resolveCardAssetUrl(rawSrc);

  const fillStyle: CSSProperties | undefined = fill
    ? {
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        color: "transparent",
        ...style,
      }
    : style;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={priority ? "eager" : rest.loading ?? "lazy"}
      decoding="async"
      className={className}
      style={fillStyle}
      {...rest}
    />
  );
}
