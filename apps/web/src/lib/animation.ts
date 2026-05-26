export interface AnimationKeyframe {
  time: number;           // 0-1 normalized progress
  opacity?: number;
  x?: number;
  y?: number;
  scaleX?: number;
  scaleY?: number;
  rotation?: number;
  fill?: string;
}

export interface AnimationTrack {
  elementId: string;      // e.g. "headline", "image", "cta", "subline"
  property: "opacity" | "x" | "y" | "scaleX" | "scaleY" | "rotation";
  keyframes: AnimationKeyframe[];
}

export interface AnimationPreset {
  id: string;
  name: string;
  description: string;
  duration: number;       // ms
  stagger: number;        // ms between elements
  easing: EasingFunction;
  tracks: AnimationTrack[];
}

export type EasingFunction =
  | "linear"
  | "easeIn"
  | "easeOut"
  | "easeInOut"
  | "easeOutBack"
  | "easeOutElastic"
  | "easeInQuad"
  | "easeOutQuad"
  | "easeInOutQuad";

export interface CompositionAnimationState {
  enabled: boolean;
  presetId: string | null;
  customDuration: number;
  customStagger: number;
  customEasing: EasingFunction;
  loop: boolean;
  autoPlay: boolean;
  elementOverrides: Record<string, Partial<AnimationTrack>>;
}

export const DEFAULT_ANIMATION_STATE: CompositionAnimationState = {
  enabled: false,
  presetId: null,
  customDuration: 800,
  customStagger: 120,
  customEasing: "easeOut",
  loop: false,
  autoPlay: true,
  elementOverrides: {},
};

export const EASING_PRESETS: Record<EasingFunction, (t: number) => number> = {
  linear: (t) => t,
  easeIn: (t) => t * t,
  easeOut: (t) => 1 - (1 - t) * (1 - t),
  easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  easeOutBack: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  easeOutElastic: (t) => {
    const c4 = (2 * Math.PI) / 3;
    if (t === 0) return 0;
    if (t === 1) return 1;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },
  easeInQuad: (t) => t * t,
  easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
  easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
};

// Presets built from keyframes — normalized time 0..1
function makeFadeUp(strength: number): AnimationTrack[] {
  return [
    {
      elementId: "image",
      property: "opacity",
      keyframes: [{ time: 0, opacity: 0 }, { time: 0.3, opacity: 1 }],
    },
    {
      elementId: "image",
      property: "scaleY",
      keyframes: [{ time: 0, scaleY: 0.95 }, { time: 0.3, scaleY: 1 }],
    },
    {
      elementId: "headline",
      property: "opacity",
      keyframes: [{ time: 0, opacity: 0 }, { time: 0.5, opacity: 1 }],
    },
    {
      elementId: "headline",
      property: "y",
      keyframes: [{ time: 0, y: strength }, { time: 0.5, y: 0 }],
    },
    {
      elementId: "subline",
      property: "opacity",
      keyframes: [{ time: 0.15, opacity: 0 }, { time: 0.65, opacity: 1 }],
    },
    {
      elementId: "subline",
      property: "y",
      keyframes: [{ time: 0.15, y: strength * 0.7 }, { time: 0.65, y: 0 }],
    },
    {
      elementId: "cta",
      property: "opacity",
      keyframes: [{ time: 0.3, opacity: 0 }, { time: 0.8, opacity: 1 }],
    },
    {
      elementId: "cta",
      property: "y",
      keyframes: [{ time: 0.3, y: strength * 0.5 }, { time: 0.8, y: 0 }],
    },
  ];
}

function makeScaleIn(): AnimationTrack[] {
  return [
    {
      elementId: "image",
      property: "scaleX",
      keyframes: [{ time: 0, scaleX: 1.08 }, { time: 0.5, scaleX: 1 }],
    },
    {
      elementId: "image",
      property: "scaleY",
      keyframes: [{ time: 0, scaleY: 1.08 }, { time: 0.5, scaleY: 1 }],
    },
    {
      elementId: "image",
      property: "opacity",
      keyframes: [{ time: 0, opacity: 0 }, { time: 0.4, opacity: 1 }],
    },
    {
      elementId: "headline",
      property: "scaleX",
      keyframes: [{ time: 0.2, scaleX: 0.9 }, { time: 0.7, scaleX: 1 }],
    },
    {
      elementId: "headline",
      property: "scaleY",
      keyframes: [{ time: 0.2, scaleY: 0.9 }, { time: 0.7, scaleY: 1 }],
    },
    {
      elementId: "headline",
      property: "opacity",
      keyframes: [{ time: 0.2, opacity: 0 }, { time: 0.7, opacity: 1 }],
    },
    {
      elementId: "subline",
      property: "opacity",
      keyframes: [{ time: 0.4, opacity: 0 }, { time: 0.9, opacity: 1 }],
    },
    {
      elementId: "cta",
      property: "opacity",
      keyframes: [{ time: 0.5, opacity: 0 }, { time: 1, opacity: 1 }],
    },
  ];
}

function makeSlideLeft(): AnimationTrack[] {
  const offset = 40;
  return [
    {
      elementId: "image",
      property: "x",
      keyframes: [{ time: 0, x: -offset }, { time: 0.4, x: 0 }],
    },
    {
      elementId: "image",
      property: "opacity",
      keyframes: [{ time: 0, opacity: 0 }, { time: 0.4, opacity: 1 }],
    },
    {
      elementId: "headline",
      property: "x",
      keyframes: [{ time: 0.1, x: offset }, { time: 0.6, x: 0 }],
    },
    {
      elementId: "headline",
      property: "opacity",
      keyframes: [{ time: 0.1, opacity: 0 }, { time: 0.6, opacity: 1 }],
    },
    {
      elementId: "subline",
      property: "x",
      keyframes: [{ time: 0.2, x: offset * 0.8 }, { time: 0.7, x: 0 }],
    },
    {
      elementId: "subline",
      property: "opacity",
      keyframes: [{ time: 0.2, opacity: 0 }, { time: 0.7, opacity: 1 }],
    },
    {
      elementId: "cta",
      property: "x",
      keyframes: [{ time: 0.35, x: offset * 0.6 }, { time: 0.9, x: 0 }],
    },
    {
      elementId: "cta",
      property: "opacity",
      keyframes: [{ time: 0.35, opacity: 0 }, { time: 0.9, opacity: 1 }],
    },
  ];
}

export const ANIMATION_PRESETS: AnimationPreset[] = [
  {
    id: "fade_up",
    name: "Fade Up",
    description: "Smooth opacity + upward drift for each element",
    duration: 800,
    stagger: 120,
    easing: "easeOut",
    tracks: makeFadeUp(24),
  },
  {
    id: "fade_up_dramatic",
    name: "Dramatic Rise",
    description: "Stronger vertical movement with longer stagger",
    duration: 1000,
    stagger: 180,
    easing: "easeOutBack",
    tracks: makeFadeUp(48),
  },
  {
    id: "scale_in",
    name: "Scale In",
    description: "Image zooms out while text scales up into place",
    duration: 900,
    stagger: 100,
    easing: "easeInOut",
    tracks: makeScaleIn(),
  },
  {
    id: "slide_left",
    name: "Slide Reveal",
    description: "Image slides from left, text slides from right",
    duration: 850,
    stagger: 100,
    easing: "easeOut",
    tracks: makeSlideLeft(),
  },
  {
    id: "quick_fade",
    name: "Quick Fade",
    description: "Fast staggered opacity only — no movement",
    duration: 400,
    stagger: 60,
    easing: "easeInOut",
    tracks: [
      { elementId: "image", property: "opacity", keyframes: [{ time: 0, opacity: 0 }, { time: 0.3, opacity: 1 }] },
      { elementId: "headline", property: "opacity", keyframes: [{ time: 0.1, opacity: 0 }, { time: 0.5, opacity: 1 }] },
      { elementId: "subline", property: "opacity", keyframes: [{ time: 0.25, opacity: 0 }, { time: 0.65, opacity: 1 }] },
      { elementId: "cta", property: "opacity", keyframes: [{ time: 0.4, opacity: 0 }, { time: 0.8, opacity: 1 }] },
    ],
  },
  {
    id: "elastic_pop",
    name: "Elastic Pop",
    description: "Playful elastic overshoot on all elements",
    duration: 1200,
    stagger: 150,
    easing: "easeOutElastic",
    tracks: [
      { elementId: "image", property: "scaleX", keyframes: [{ time: 0, scaleX: 0.5 }, { time: 0.6, scaleX: 1 }] },
      { elementId: "image", property: "scaleY", keyframes: [{ time: 0, scaleY: 0.5 }, { time: 0.6, scaleY: 1 }] },
      { elementId: "image", property: "opacity", keyframes: [{ time: 0, opacity: 0 }, { time: 0.4, opacity: 1 }] },
      { elementId: "headline", property: "scaleX", keyframes: [{ time: 0.2, scaleX: 0.5 }, { time: 0.8, scaleX: 1 }] },
      { elementId: "headline", property: "scaleY", keyframes: [{ time: 0.2, scaleY: 0.5 }, { time: 0.8, scaleY: 1 }] },
      { elementId: "headline", property: "opacity", keyframes: [{ time: 0.2, opacity: 0 }, { time: 0.7, opacity: 1 }] },
      { elementId: "subline", property: "opacity", keyframes: [{ time: 0.4, opacity: 0 }, { time: 0.9, opacity: 1 }] },
      { elementId: "cta", property: "opacity", keyframes: [{ time: 0.5, opacity: 0 }, { time: 1, opacity: 1 }] },
    ],
  },
];

export function getPresetById(id: string): AnimationPreset | undefined {
  return ANIMATION_PRESETS.find((p) => p.id === id);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function evaluateTrackAtTime(track: AnimationTrack, progress: number): number {
  const { keyframes } = track;
  if (keyframes.length === 0) return 0;
  if (progress <= keyframes[0].time) return keyframes[0][track.property] ?? 0;
  if (progress >= keyframes[keyframes.length - 1].time) return keyframes[keyframes.length - 1][track.property] ?? 0;

  // Find surrounding keyframes
  let lower = keyframes[0];
  let upper = keyframes[keyframes.length - 1];
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (progress >= keyframes[i].time && progress <= keyframes[i + 1].time) {
      lower = keyframes[i];
      upper = keyframes[i + 1];
      break;
    }
  }

  const segmentDuration = upper.time - lower.time;
  if (segmentDuration === 0) return lower[track.property] ?? 0;

  const localT = (progress - lower.time) / segmentDuration;
  const a = lower[track.property] ?? 0;
  const b = upper[track.property] ?? 0;
  return lerp(a, b, localT);
}

export function buildAnimatedValues(
  preset: AnimationPreset,
  progress: number,
  overrides?: Record<string, Partial<AnimationTrack>>
): Record<string, Record<string, number>> {
  const values: Record<string, Record<string, number>> = {};

  for (const track of preset.tracks) {
    const effectiveTrack = overrides?.[track.elementId]
      ? { ...track, ...overrides[track.elementId], keyframes: overrides[track.elementId].keyframes ?? track.keyframes }
      : track;

    const val = evaluateTrackAtTime(effectiveTrack, progress);
    if (!values[track.elementId]) values[track.elementId] = {};
    values[track.elementId][track.property] = val;
  }

  return values;
}