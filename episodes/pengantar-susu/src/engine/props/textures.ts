import { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "../random";

/** Deterministic canvas textures (seeded): wood planks, tiles, cobbles, awning stripes. Materials never flat (M-005). */
const tex = (c: HTMLCanvasElement, rx: number, ry: number) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t; };

export const usePlanks = (base: [number, number, number], seed: number, rx = 1, ry = 1, vertical = false) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d")!; const r = mulberry32(seed);
  const n = 8; const bw = 512 / n;
  for (let i = 0; i < n; i++) { const l = base[2] + (r() - 0.5) * 0.12; g.fillStyle = `hsl(${base[0] * 360 + (r() - 0.5) * 8},${base[1] * 100}%,${l * 100}%)`;
    if (vertical) g.fillRect(i * bw, 0, bw, 512); else g.fillRect(0, i * bw, 512, bw);
    g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 2; for (let k = 0; k < 6; k++) { const o = r() * bw; g.beginPath(); if (vertical) { g.moveTo(i * bw + o, 0); g.bezierCurveTo(i * bw + o + 6, 170, i * bw + o - 6, 340, i * bw + o, 512); } else { g.moveTo(0, i * bw + o); g.bezierCurveTo(170, i * bw + o + 6, 340, i * bw + o - 6, 512, i * bw + o); } g.stroke(); }
    g.fillStyle = "rgba(0,0,0,0.45)"; if (vertical) g.fillRect(i * bw, 0, 3, 512); else g.fillRect(0, i * bw, 512, 3);
    if (r() < 0.5) { g.fillStyle = "rgba(40,20,10,0.5)"; g.beginPath(); g.ellipse(vertical ? i * bw + bw / 2 : r() * 512, vertical ? r() * 512 : i * bw + bw / 2, 6, 10, 0, 0, Math.PI * 2); g.fill(); } }
  return tex(c, rx, ry);
}, [base[0], base[1], base[2], seed, rx, ry, vertical]);

export const useTiles = (a: string, b: string, rx: number, ry: number, grout = "#d8d2c4") => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 64, j * 64, 64, 64); }
  g.strokeStyle = grout; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke(); }
  return tex(c, rx, ry);
}, [a, b, rx, ry, grout]);

export const useCobbles = (seed: number, rx: number, ry: number, warm = true) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d")!; const r = mulberry32(seed);
  g.fillStyle = warm ? "#5d5146" : "#4a4e56"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -16 : 0; x < 512; x += 32) { const l = 38 + r() * 18; g.fillStyle = warm ? `hsl(${28 + r() * 10},${14 + r() * 8}%,${l}%)` : `hsl(215,8%,${l}%)`;
    g.beginPath(); g.ellipse(x + 16, y + 16, 13 + r() * 2, 12 + r() * 2, r(), 0, Math.PI * 2); g.fill(); g.fillStyle = "rgba(255,255,255,0.1)"; g.beginPath(); g.ellipse(x + 12, y + 11, 6, 4, 0, 0, Math.PI * 2); g.fill(); }
  return tex(c, rx, ry);
}, [seed, rx, ry, warm]);

export const useStripes = (a: string, b: string, n = 8) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d")!;
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(i * 256 / n, 0, 256 / n, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}, [a, b, n]);

/** Lake-ice block face (CHECK 2026-12-09, F3): milky core, trapped bubble trails, frost streaks, bright chipped edges. */
export const useIceBlockTexture = (seed = 7) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!; const r = mulberry32(seed);
  const bg = g.createLinearGradient(0, 0, 0, 256); bg.addColorStop(0, "#eaf6fd"); bg.addColorStop(0.5, "#b9dcef"); bg.addColorStop(1, "#d8eef9"); g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.ellipse(128, 128, 90, 60, 0, 0, Math.PI * 2); g.fill();
  for (let k = 0; k < 14; k++) { const x = r() * 256; let y = 40 + r() * 180; g.fillStyle = "rgba(255,255,255,0.75)"; for (let j = 0; j < 7; j++) { g.beginPath(); g.arc(x + (r() - 0.5) * 4, y, 1 + r() * 2.2, 0, Math.PI * 2); g.fill(); y -= 5 + r() * 6; } }
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 1.5; for (let k = 0; k < 9; k++) { g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 70, y + (r() - 0.5) * 30); g.stroke(); }
  g.strokeStyle = "rgba(70,120,155,0.35)"; g.lineWidth = 1; for (let k = 0; k < 5; k++) { g.beginPath(); const x = r() * 256, y = r() * 256; g.moveTo(x, y); for (let j = 0; j < 4; j++) g.lineTo(x + (r() - 0.5) * 90, y + (r() - 0.5) * 90); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 6; g.strokeRect(3, 3, 250, 250);
  return tex(c, 1, 1);
}, [seed]);

/** Sawdust-packed block face: warm wood-flake speckle so the packed stack never reads as smooth brown crates. */
export const useSawdustTexture = (seed = 9) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!; const r = mulberry32(seed);
  g.fillStyle = "#c39a62"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 1400; k++) { const l = 35 + r() * 40; g.fillStyle = `hsl(${28 + r() * 12},${40 + r() * 20}%,${l}%)`; const s = 1 + r() * 3; g.fillRect(r() * 256, r() * 256, s, s * (0.4 + r())); }
  return tex(c, 1, 1);
}, [seed]);

/** Lake surface overlay: skate/runner scratches, frozen bubbles, wind-blown snow dust (tiles; multiplies the vertex colours). */
export const useIceSurfaceTexture = (seed = 53, rx = 12, ry = 8) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d")!; const r = mulberry32(seed);
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 60; k++) { g.strokeStyle = `rgba(90,130,160,${0.12 + r() * 0.18})`; g.lineWidth = 0.8 + r() * 1.4; const x = r() * 512, y = r() * 512, a = r() * Math.PI; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 60, y + Math.sin(a) * 60 + (r() - 0.5) * 30, x + Math.cos(a) * 140, y + Math.sin(a) * 140); g.stroke(); }
  for (let k = 0; k < 220; k++) { g.fillStyle = `rgba(255,255,255,${0.4 + r() * 0.5})`; g.beginPath(); g.arc(r() * 512, r() * 512, 1 + r() * 3, 0, Math.PI * 2); g.fill(); }
  for (let k = 0; k < 18; k++) { const x = r() * 512, y = r() * 512; const gr = g.createRadialGradient(x, y, 2, x, y, 30 + r() * 50); gr.addColorStop(0, "rgba(255,255,255,0.0)"); gr.addColorStop(1, "rgba(160,190,210,0.0)"); gr.addColorStop(0.5, "rgba(120,160,190,0.18)"); g.fillStyle = gr; g.fillRect(x - 80, y - 80, 160, 160); }
  return tex(c, rx, ry);
}, [seed, rx, ry]);

/** Shared fine grain (BAHAN layer, 2026-12-11): seeded value-noise used as roughnessMap + bumpMap on otherwise flat painted
 *  surfaces (plaster, enamel, van panels), so no large surface renders as one flat colour. Built once, deterministic. */
let _grain: THREE.CanvasTexture | null = null;
export const grain = () => {
  if (_grain) return _grain;
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; const img = g.createImageData(256, 256);
  let s = 1337; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const coarse = Array.from({ length: 33 * 33 }, r);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const gx = x / 8, gy = y / 8, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
    const a = coarse[iy * 33 + ix], b = coarse[iy * 33 + ix + 1], cc = coarse[(iy + 1) * 33 + ix], d = coarse[(iy + 1) * 33 + ix + 1];
    const v = (a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + d * fx) * fy; const n = 150 + v * 70 + (r() - 0.5) * 40;
    const k = (y * 256 + x) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.max(0, Math.min(255, n)); img.data[k + 3] = 255;
  }
  g.putImageData(img, 0, 0); _grain = new THREE.CanvasTexture(c); _grain.wrapS = _grain.wrapT = THREE.RepeatWrapping; _grain.repeat.set(4, 4); return _grain;
};
