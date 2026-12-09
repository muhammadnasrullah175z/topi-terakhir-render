import type { EasingName } from "../types";
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const easings: Record<EasingName, (t: number) => number> = {
  linear: (t) => t,
  easeInCubic: (t) => t * t * t,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
  easeOutBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
export const ease = (name: EasingName, t: number) => easings[name](clamp01(t));
/** Damped spring response to a step at time 0 (seconds). Deterministic, no state. */
export const springStep = (t: number, k = 180, d = 18) => {
  if (t <= 0) return 0;
  const w0 = Math.sqrt(k), zeta = d / (2 * w0);
  if (zeta >= 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const wd = w0 * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + (zeta * w0 / wd) * Math.sin(wd * t));
};
