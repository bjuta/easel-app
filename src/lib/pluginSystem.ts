export interface PluginConfigField {
  key: string;
  label: string;
  type: "text" | "number" | "color" | "boolean" | "select" | "range";
  defaultValue: string | number | boolean;
  options?: string[]; // for select
  min?: number; // for range/number
  max?: number; // for range/number
  step?: number; // for range
  description?: string;
}

export interface PluginOverlaySpec {
  type: "text" | "rect" | "image" | "circle";
  x: number; // relative 0-1
  y: number; // relative 0-1
  width?: number;
  height?: number;
  text?: string;
  fill?: string;
  fontSize?: number;
  fontFamily?: string;
  cornerRadius?: number;
  opacity?: number;
  stroke?: string;
  strokeWidth?: number;
  rotation?: number;
  // Dynamic values resolved at render time
  dynamicText?: "asset-id" | "date" | "brand-name" | "custom";
  dynamicValue?: string;
}

export interface StudioPlugin {
  key: string;
  name: string;
  description: string;
  version: string;
  author: string;
  category: "overlay" | "export" | "ai" | "integration" | "utility";
  icon: string; // lucide icon name
  configFields: PluginConfigField[];
  defaultConfig: Record<string, string | number | boolean>;
  overlayElements?: (config: Record<string, string | number | boolean>) => PluginOverlaySpec[];
  // Future hooks
  onExport?: (config: Record<string, string | number | boolean>, canvasDataUrl: string) => Promise<string>;
}

export const BUILT_IN_PLUGINS: StudioPlugin[] = [
  {
    key: "watermark",
    name: "Watermark",
    description: "Add a subtle text or image watermark overlay to protect your designs.",
    version: "1.0.0",
    author: "Easel Studio",
    category: "overlay",
    icon: "Droplets",
    configFields: [
      { key: "text", label: "Watermark Text", type: "text", defaultValue: "Easel Studio" },
      { key: "opacity", label: "Opacity", type: "range", defaultValue: 15, min: 5, max: 50, step: 1, description: "Watermark transparency" },
      { key: "position", label: "Position", type: "select", defaultValue: "bottom-right", options: ["top-left", "top-right", "bottom-left", "bottom-right", "center"] },
      { key: "fontSize", label: "Font Size", type: "range", defaultValue: 12, min: 8, max: 32, step: 1 },
      { key: "color", label: "Color", type: "color", defaultValue: "#ffffff" },
    ],
    defaultConfig: {
      text: "Easel Studio",
      opacity: 15,
      position: "bottom-right",
      fontSize: 12,
      color: "#ffffff",
    },
    overlayElements: (config) => {
      const pos = String(config.position || "bottom-right");
      const opacity = (Number(config.opacity) || 15) / 100;
      const fontSize = Number(config.fontSize) || 12;
      const color = String(config.color || "#ffffff");
      const text = String(config.text || "Easel Studio");

      const positions: Record<string, { x: number; y: number }> = {
        "top-left": { x: 0.04, y: 0.06 },
        "top-right": { x: 0.92, y: 0.06 },
        "bottom-left": { x: 0.04, y: 0.94 },
        "bottom-right": { x: 0.92, y: 0.94 },
        center: { x: 0.5, y: 0.5 },
      };
      const p = positions[pos] || positions["bottom-right"];

      return [
        {
          type: "text",
          x: p.x,
          y: p.y,
          text,
          fill: color,
          fontSize,
          opacity,
          fontFamily: "Inter, sans-serif",
        },
      ];
    },
  },
  {
    key: "qr-code",
    name: "QR Code",
    description: "Generate a scannable QR code overlay pointing to any URL.",
    version: "1.0.0",
    author: "Easel Studio",
    category: "overlay",
    icon: "QrCode",
    configFields: [
      { key: "url", label: "Target URL", type: "text", defaultValue: "https://easel.studio" },
      { key: "size", label: "Size (px)", type: "range", defaultValue: 48, min: 24, max: 120, step: 4 },
      { key: "position", label: "Position", type: "select", defaultValue: "bottom-right", options: ["top-left", "top-right", "bottom-left", "bottom-right"] },
      { key: "padding", label: "Background Padding", type: "range", defaultValue: 4, min: 0, max: 12, step: 1, description: "White padding around QR" },
      { key: "cornerRadius", label: "Corner Radius", type: "range", defaultValue: 4, min: 0, max: 12, step: 1 },
    ],
    defaultConfig: {
      url: "https://easel.studio",
      size: 48,
      position: "bottom-right",
      padding: 4,
      cornerRadius: 4,
    },
    overlayElements: (config) => {
      const pos = String(config.position || "bottom-right");
      const size = Number(config.size) || 48;
      const padding = Number(config.padding) || 4;
      const cornerRadius = Number(config.cornerRadius) || 4;
      const url = String(config.url || "https://easel.studio");

      const positions: Record<string, { x: number; y: number }> = {
        "top-left": { x: 0.04, y: 0.06 },
        "top-right": { x: 0.96, y: 0.06 },
        "bottom-left": { x: 0.04, y: 0.94 },
        "bottom-right": { x: 0.96, y: 0.94 },
      };
      const p = positions[pos] || positions["bottom-right"];
      const totalSize = size + padding * 2;

      // QR code is rendered as an image via a data URL from a helper
      // For now we return a rect placeholder + text hint; the actual QR rendering
      // happens in the Konva layer using a generated image
      return [
        {
          type: "rect",
          x: p.x,
          y: p.y,
          width: totalSize,
          height: totalSize,
          fill: "#ffffff",
          cornerRadius,
          opacity: 0.95,
          stroke: "#e5e5e5",
          strokeWidth: 1,
        },
        {
          type: "text",
          x: p.x,
          y: p.y + totalSize / 2 - 4,
          text: "QR",
          fill: "#333333",
          fontSize: 10,
          opacity: 0.6,
          fontFamily: "Inter, sans-serif",
        },
      ];
    },
  },
  {
    key: "border-frame",
    name: "Border Frame",
    description: "Add a decorative colored border around the entire canvas.",
    version: "1.0.0",
    author: "Easel Studio",
    category: "overlay",
    icon: "Frame",
    configFields: [
      { key: "width", label: "Border Width", type: "range", defaultValue: 4, min: 1, max: 24, step: 1 },
      { key: "color", label: "Border Color", type: "color", defaultValue: "#4ade80" },
      { key: "style", label: "Style", type: "select", defaultValue: "solid", options: ["solid", "double", "gradient"] },
      { key: "innerPadding", label: "Inner Padding", type: "range", defaultValue: 0, min: 0, max: 20, step: 1 },
      { key: "cornerRadius", label: "Corner Radius", type: "range", defaultValue: 0, min: 0, max: 24, step: 1 },
    ],
    defaultConfig: {
      width: 4,
      color: "#4ade80",
      style: "solid",
      innerPadding: 0,
      cornerRadius: 0,
    },
    overlayElements: (config) => {
      const width = Number(config.width) || 4;
      const color = String(config.color || "#4ade80");
      const innerPad = Number(config.innerPadding) || 0;
      const cornerRadius = Number(config.cornerRadius) || 0;
      const style = String(config.style || "solid");

      const elements: PluginOverlaySpec[] = [];

      // Outer border rect
      elements.push({
        type: "rect",
        x: 0,
        y: 0,
        width: 1, // Will be scaled to full canvas width in renderer
        height: 1, // Will be scaled to full canvas height in renderer
        fill: color,
        opacity: style === "gradient" ? 0.7 : 1,
        cornerRadius,
      });

      // Inner cutout (if padding > 0)
      if (innerPad > 0) {
        elements.push({
          type: "rect",
          x: innerPad,
          y: innerPad,
          width: 1 - innerPad * 2,
          height: 1 - innerPad * 2,
          fill: "transparent",
          stroke: color,
          strokeWidth: 1,
          cornerRadius: Math.max(0, cornerRadius - innerPad),
        });
      }

      return elements;
    },
  },
  {
    key: "social-handle",
    name: "Social Handle",
    description: "Overlay your brand's social media handle at the bottom of every design.",
    version: "1.0.0",
    author: "Easel Studio",
    category: "overlay",
    icon: "AtSign",
    configFields: [
      { key: "handle", label: "Handle", type: "text", defaultValue: "@easelstudio" },
      { key: "platform", label: "Platform", type: "select", defaultValue: "auto", options: ["auto", "instagram", "twitter", "tiktok", "linkedin"] },
      { key: "position", label: "Position", type: "select", defaultValue: "bottom-center", options: ["bottom-left", "bottom-center", "bottom-right"] },
      { key: "fontSize", label: "Font Size", type: "range", defaultValue: 11, min: 8, max: 20, step: 1 },
      { key: "color", label: "Color", type: "color", defaultValue: "#ffffff" },
      { key: "background", label: "Background Badge", type: "boolean", defaultValue: true },
    ],
    defaultConfig: {
      handle: "@easelstudio",
      platform: "auto",
      position: "bottom-center",
      fontSize: 11,
      color: "#ffffff",
      background: true,
    },
    overlayElements: (config) => {
      const handle = String(config.handle || "@easelstudio");
      const pos = String(config.position || "bottom-center");
      const fontSize = Number(config.fontSize) || 11;
      const color = String(config.color || "#ffffff");
      const bg = Boolean(config.background);

      const positions: Record<string, { x: number; y: number }> = {
        "bottom-left": { x: 0.06, y: 0.94 },
        "bottom-center": { x: 0.5, y: 0.94 },
        "bottom-right": { x: 0.94, y: 0.94 },
      };
      const p = positions[pos] || positions["bottom-center"];

      const elements: PluginOverlaySpec[] = [];

      if (bg) {
        elements.push({
          type: "rect",
          x: p.x,
          y: p.y - 10,
          width: handle.length * (fontSize * 0.55) + 16,
          height: fontSize + 10,
          fill: "rgba(0,0,0,0.5)",
          cornerRadius: 10,
          opacity: 0.9,
        });
      }

      elements.push({
        type: "text",
        x: p.x,
        y: p.y,
        text: handle,
        fill: color,
        fontSize,
        opacity: 0.9,
        fontFamily: "Inter, sans-serif",
      });

      return elements;
    },
  },
  {
    key: "grain-texture",
    name: "Grain Texture",
    description: "Apply a subtle film grain texture over the entire canvas for a tactile feel.",
    version: "1.0.0",
    author: "Easel Studio",
    category: "overlay",
    icon: "Waves",
    configFields: [
      { key: "intensity", label: "Intensity", type: "range", defaultValue: 8, min: 2, max: 30, step: 1, description: "Grain opacity percentage" },
      { key: "color", label: "Tint", type: "color", defaultValue: "#000000" },
      { key: "blendMode", label: "Blend", type: "select", defaultValue: "overlay", options: ["overlay", "multiply", "screen"] },
    ],
    defaultConfig: {
      intensity: 8,
      color: "#000000",
      blendMode: "overlay",
    },
    overlayElements: (config) => {
      const intensity = (Number(config.intensity) || 8) / 100;
      const color = String(config.color || "#000000");

      return [
        {
          type: "rect",
          x: 0,
          y: 0,
          width: 1,
          height: 1,
          fill: color,
          opacity: intensity,
        },
      ];
    },
  },
  {
    key: "corner-badge",
    name: "Corner Badge",
    description: "Add a promotional or status badge to any corner of the canvas.",
    version: "1.0.0",
    author: "Easel Studio",
    category: "overlay",
    icon: "BadgeCheck",
    configFields: [
      { key: "text", label: "Badge Text", type: "text", defaultValue: "NEW" },
      { key: "corner", label: "Corner", type: "select", defaultValue: "top-right", options: ["top-left", "top-right", "bottom-left", "bottom-right"] },
      { key: "bgColor", label: "Background", type: "color", defaultValue: "#ef4444" },
      { key: "textColor", label: "Text Color", type: "color", defaultValue: "#ffffff" },
      { key: "fontSize", label: "Font Size", type: "range", defaultValue: 12, min: 8, max: 24, step: 1 },
      { key: "padding", label: "Padding", type: "range", defaultValue: 6, min: 2, max: 16, step: 1 },
    ],
    defaultConfig: {
      text: "NEW",
      corner: "top-right",
      bgColor: "#ef4444",
      textColor: "#ffffff",
      fontSize: 12,
      padding: 6,
    },
    overlayElements: (config) => {
      const text = String(config.text || "NEW");
      const corner = String(config.corner || "top-right");
      const bgColor = String(config.bgColor || "#ef4444");
      const textColor = String(config.textColor || "#ffffff");
      const fontSize = Number(config.fontSize) || 12;
      const padding = Number(config.padding) || 6;

      const corners: Record<string, { x: number; y: number }> = {
        "top-left": { x: 0.04, y: 0.06 },
        "top-right": { x: 0.96, y: 0.06 },
        "bottom-left": { x: 0.04, y: 0.94 },
        "bottom-right": { x: 0.96, y: 0.94 },
      };
      const c = corners[corner] || corners["top-right"];

      return [
        {
          type: "rect",
          x: c.x,
          y: c.y - 8,
          width: text.length * (fontSize * 0.6) + padding * 2,
          height: fontSize + padding * 1.5,
          fill: bgColor,
          cornerRadius: 3,
          opacity: 0.95,
        },
        {
          type: "text",
          x: c.x,
          y: c.y,
          text,
          fill: textColor,
          fontSize,
          opacity: 1,
          fontFamily: "Inter, sans-serif",
        },
      ];
    },
  },
];

export function getPluginByKey(key: string): StudioPlugin | undefined {
  return BUILT_IN_PLUGINS.find((p) => p.key === key);
}

export function getAllPluginCategories(): string[] {
  return Array.from(new Set(BUILT_IN_PLUGINS.map((p) => p.category)));
}

export function getPluginsByCategory(category: string): StudioPlugin[] {
  return BUILT_IN_PLUGINS.filter((p) => p.category === category);
}

export function buildDefaultPluginConfig(plugin: StudioPlugin): Record<string, string | number | boolean> {
  const config: Record<string, string | number | boolean> = {};
  for (const field of plugin.configFields) {
    config[field.key] = field.defaultValue;
  }
  return config;
}

// Resolve overlay specs to actual Konva props
export interface ResolvedOverlayElement {
  id: string;
  type: "text" | "rect" | "image" | "circle";
  x: number;
  y: number;
  width?: number;
  height?: number;
  text?: string;
  fill?: string;
  fontSize?: number;
  fontFamily?: string;
  cornerRadius?: number;
  opacity?: number;
  stroke?: string;
  strokeWidth?: number;
  rotation?: number;
}

export function resolvePluginOverlays(
  plugins: Array<{ pluginKey: string; enabled: boolean; config: Record<string, string | number | boolean> }>,
  canvasWidth: number,
  canvasHeight: number
): ResolvedOverlayElement[] {
  const resolved: ResolvedOverlayElement[] = [];
  let idCounter = 0;

  for (const instance of plugins) {
    if (!instance.enabled) continue;
    const plugin = getPluginByKey(instance.pluginKey);
    if (!plugin || !plugin.overlayElements) continue;

    const specs = plugin.overlayElements(instance.config);
    for (const spec of specs) {
      resolved.push({
        id: `plugin-${instance.pluginKey}-${idCounter++}`,
        type: spec.type,
        x: spec.x * canvasWidth,
        y: spec.y * canvasHeight,
        width: spec.width,
        height: spec.height,
        text: spec.text,
        fill: spec.fill,
        fontSize: spec.fontSize,
        fontFamily: spec.fontFamily,
        cornerRadius: spec.cornerRadius,
        opacity: spec.opacity,
        stroke: spec.stroke,
        strokeWidth: spec.strokeWidth,
        rotation: spec.rotation,
      });
    }
  }

  return resolved;
}