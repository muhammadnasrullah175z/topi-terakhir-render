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
