/**
 * Asset export utilities — no html-to-image, no Konva.
 *
 * Strategy:
 *  1. Call `render-asset-svg` edge function with the editor state.
 *  2. Draw the returned SVG onto a native canvas via drawImage(svg-blob).
 *  3. Export the canvas with canvas.toDataURL("image/png"|"image/jpeg", quality).
 *
 * This is ~0KB of additional vendor dependencies.
 */

import { supabase } from "@/lib/supabase";

export interface AssetExportParams {
  // Content
  headline: string;
  subline: string;
  cta: string;
  metadata: string[];

  // Design
  compositionType: string;
  colorMode: string;
  typographyMode: string;
  format: string;

  // Image
  imageUrl: string;
  imageRole: string;
  focalX: number;
  focalY: number;
  cropZoom: number;
  logoUrl: string;

  // Entity
  entityType: string;
  primaryIntent: string;

  // Export settings
  pixelRatio: number;
  mimeType: "image/png" | "image/jpeg";
  quality?: number;
  canRemoveWatermark?: boolean;
}

/** Fetch SVG markup from the edge function, then rasterize on a native canvas. */
export async function rasterizeAsset(params: AssetExportParams): Promise<string> {
  // 1. Get SVG string from edge function
  const { data, error } = await supabase.functions.invoke("render-asset-svg", {
    body: params,
  });

  if (error || !data?.svg) {
    throw new Error(error?.message || "render-asset-svg returned no SVG");
  }

  const svgString: string = data.svg;

  // 2. Parse canvas dimensions from the SVG width/height attributes
  const widthMatch = svgString.match(/width="(\d+)"/);
  const heightMatch = svgString.match(/height="(\d+)"/);
  const w = widthMatch ? parseInt(widthMatch[1], 10) : 400;
  const h = heightMatch ? parseInt(heightMatch[1], 10) : 400;

  // 3. Create an off-screen canvas and draw the SVG
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get 2D canvas context");

  await new Promise<void>((resolve, reject) => {
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load SVG into Image element"));
    };
    img.src = url;
  });

  // 4. Export as data URL
  const dataUrl = canvas.toDataURL(
    params.mimeType,
    params.quality ?? (params.mimeType === "image/jpeg" ? 0.92 : 1)
  );

  return dataUrl;
}

/** Trigger browser download for a data URL */
export function triggerDownload(dataUrl: string, filename: string): void {
  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}