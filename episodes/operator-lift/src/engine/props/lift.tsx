import React, { useMemo } from "react";
import * as THREE from "three";
import { mulberry32, hash } from "../random";
import { ramp } from "./props";
import { vary } from "./crier";
import type { Vec3 } from "../../types";

/**
 * operator-lift shared props (guide 05 / 20): car switch lever, scissor gate, push-button panel, speaker, floor numerals,
 * brick / wallpaper / stainless textures, mail sacks, strike placard, hat stands, glove display. All deterministic (seeded).
 * Geometry constants are mirrored in tools/build_storyboard.py (LEVER_PIVOT, LEVER_LEN) so the operator's hand reaches the
 * real handle with arm IK (rule 7: hands touch the world).
 */
export const LEVER_PIVOT: Vec3 = [0.5, 1.08, 0.6];   // car-local, front-right corner (manual car)
export const LEVER_LEN = 0.17;
/** lever angle (rad, 0 = upright = stop; + = forward/up, - = down) from keyframes [episode t, angle], smooth between keys */
export const keyLerp = (keys: [number, number][] | undefined, t: number, dflt = 0) => {
  if (!keys || !keys.length) return dflt;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, va] = keys[i], [b, vb] = keys[i + 1];
    if (t <= b) { const u = ramp(t, a, b); return va + (vb - va) * u; }
  }
  return keys[keys.length - 1][1];
};

const mk = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
};
/** sooty shaft / city brick with per-brick value spread and dark mortar (BAHAN: no flat colour) */
export const useBrickTex = (seed: number, rx = 1, ry = 1, hue = 14, sat = 38, light = 36) => useMemo(() => mk(512, 512, (g) => {
  const r = mulberry32(seed); g.fillStyle = "#2a2420"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) {
    g.fillStyle = `hsl(${hue + (r() - 0.5) * 10},${sat + (r() - 0.5) * 14}%,${light + (r() - 0.5) * 16}%)`; g.fillRect(x + 3, y + 3, 58, 26);
    for (let k = 0; k < 8; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.15})`; g.fillRect(x + 3 + r() * 54, y + 3 + r() * 22, 2 + r() * 5, 1 + r() * 3); } }
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(20,16,12,${0.05 + r() * 0.12})`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 10 + r() * 50, 30 + r() * 90, 0, 0, 6.28); g.fill(); }
}, rx, ry), [seed, rx, ry, hue, sat, light]);
/** 1930s damask wallpaper with a dado */
export const useWallpaper = (seed: number, a = "#7a3a2a", b = "#c99a5a", rx = 1, ry = 1) => useMemo(() => mk(256, 256, (g) => {
  const r = mulberry32(seed); g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b;
  for (let y = 0; y < 256; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 256; x += 64) { g.globalAlpha = 0.35 + r() * 0.15; g.beginPath(); g.ellipse(x + 16, y + 32, 9, 20, 0, 0, 6.28); g.fill(); g.beginPath(); g.ellipse(x + 16, y + 32, 18, 6, 0, 0, 6.28); g.fill(); }
  g.globalAlpha = 1; for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(0,0,0,${r() * 0.08})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
}, rx, ry), [seed, a, b, rx, ry]);
/** brushed stainless steel (1950 car): vertical streaks */
export const useBrushed = (seed: number) => useMemo(() => mk(256, 256, (g) => {
  const r = mulberry32(seed); g.fillStyle = "#b8bcc0"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 500; k++) { const v = 150 + r() * 80; g.fillStyle = `rgba(${v},${v + 3},${v + 6},0.35)`; g.fillRect(r() * 256, 0, 1, 256); }
}), [seed]);
/** big painted floor number on the shaft lintel (F7: readable at shot scale) */
export const useNumeral = (txt: string, fg = "#f2ead6", bg = "#2a2420") => useMemo(() => mk(256, 256, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = fg; g.font = "bold 210px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 140);
  g.globalAlpha = 0.25; g.fillStyle = "#000"; for (let k = 0; k < 60; k++) g.fillRect(hash(k) * 256, hash(k + 9) * 256, 6, 2);
}), [txt, fg, bg]);
/** text panel texture (front face only, never mirrored: C-02) */
export const useTextTex = (text: string, bg: string, fg: string, w = 1024, h = 256, font = "Georgia, serif") => useMemo(() => mk(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28);
  const lines = text.split("|"); const fs = Math.round((h * 0.62) / lines.length);
  g.fillStyle = fg; g.font = `bold ${fs}px ${font}`; g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.1 + 4));
}), [text, bg, fg, w, h, font]);

export const TextPanel: React.FC<{ p: Vec3; text: string; w: number; h: number; rotY?: number; bg?: string; fg?: string; glow?: boolean }> = ({ p, text, w, h, rotY = 0, bg = "#1a1a1a", fg = "#e8c870", glow }) => {
  const tex = useTextTex(text, bg, fg, 1024, Math.round(1024 * h / w));
  return (<group position={p} rotation-y={rotY}>
    <mesh castShadow><boxGeometry args={[w + 0.04, h + 0.04, 0.03]} /><meshStandardMaterial color="#3a2a1a" roughness={0.6} /></mesh>
    <mesh position={[0, 0, 0.017]}><planeGeometry args={[w, h]} />{glow ? <meshBasicMaterial map={tex} toneMapped={false} /> : <meshStandardMaterial map={tex} roughness={0.55} />}</mesh>
  </group>);
};

const brassM = () => <meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.25} />;
/** Car switch (manual controller): brass drum + handle pivoting forward/back around the car's X axis. ang from keyframes. */
export const CarSwitch: React.FC<{ ang: number; gloves?: boolean; empty?: boolean }> = ({ ang, gloves, empty }) => (
  <group position={LEVER_PIVOT}>
    <mesh position={[0, -0.12, -0.02]} castShadow><boxGeometry args={[0.16, 0.3, 0.1]} /><meshStandardMaterial color="#2a2522" metalness={0.5} roughness={0.45} /></mesh>
    <mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.09, 0.09, 0.06, 28]} />{brassM()}</mesh>
    {Array.from({ length: 7 }, (_, k) => { const a = -0.9 + k * 0.3; return <mesh key={k} position={[Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0.035]}><boxGeometry args={[0.006, 0.02, 0.004]} /><meshStandardMaterial color={k === 3 ? "#b02020" : "#1a1a1a"} /></mesh>; })}
    {!empty && <group rotation-x={-ang}>
      <mesh position={[0, LEVER_LEN / 2, 0.05]} castShadow><boxGeometry args={[0.022, LEVER_LEN, 0.022]} />{brassM()}</mesh>
      <mesh position={[0, LEVER_LEN, 0.05]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.022, 0.022, 0.08, 14]} /><meshStandardMaterial color="#1a1410" roughness={0.4} /></mesh>
      {gloves && [0, 1].map((k) => <mesh key={k} position={[0.02 - k * 0.04, LEVER_LEN - 0.02, 0.085]} rotation-z={0.3 - k * 0.6} castShadow><boxGeometry args={[0.05, 0.09, 0.015]} /><meshStandardMaterial color="#f6f3ea" roughness={0.9} /></mesh>)}
    </group>}
    {empty && <mesh position={[0, 0, 0.05]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.03, 0.03, 0.02, 12]} /><meshStandardMaterial color="#5a5048" metalness={0.4} roughness={0.6} /></mesh>}
    {/* S37: the operator's white gloves left on the floor under the empty mount (M-048 object point [0.5, 0.02, 0.55]) */}
    {empty && gloves && [0, 1].map((k) => <mesh key={`fg${k}`} position={[0.03 - k * 0.07, -LEVER_PIVOT[1] + 0.012, -0.05 + k * 0.03]} rotation-y={0.5 - k * 1.1} castShadow receiveShadow><boxGeometry args={[0.06, 0.02, 0.11]} /><meshStandardMaterial color="#f4f2ec" roughness={0.8} /></mesh>)}
  </group>
);

/** Folding scissor gate across the car front (z = zf), x from -w/2 (closed edge) to +w/2 (stack). g: 0 open … 1 closed. */
export const ScissorGate: React.FC<{ g: number; w?: number; h?: number; zf?: number }> = ({ g, w = 1.4, h = 2.2, zf = 0.76 }) => {
  const n = 9; const span = 0.16 + (w - 0.16) * g; const x0 = w / 2 - span; const cell = span / n; const ang = Math.atan2(h, cell) ;
  const bars: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const cx = x0 + cell * (i + 0.5); const len = Math.hypot(cell, h * 0.25);
    for (let j = 0; j < 4; j++) for (const s of [-1, 1]) bars.push(<mesh key={`${i}-${j}-${s}`} position={[cx, h * (j + 0.5) / 4, zf]} rotation-z={s * (Math.PI / 2 - Math.atan2(h * 0.25, cell))} castShadow>
      <boxGeometry args={[0.012, len, 0.008]} /><meshStandardMaterial color={vary("#9a8040", i * 7 + j + (s > 0 ? 3 : 0), 0.12)} metalness={0.85} roughness={0.35} /></mesh>);
    bars.push(<mesh key={`v${i}`} position={[x0 + cell * i, h / 2, zf]} castShadow><boxGeometry args={[0.016, h, 0.014]} /><meshStandardMaterial color="#8a7038" metalness={0.85} roughness={0.35} /></mesh>);
  }
  void ang;
  return (<group>{bars}
    <mesh position={[x0, h / 2, zf]} castShadow><boxGeometry args={[0.03, h, 0.03]} />{brassM()}</mesh>
    <mesh position={[0, h + 0.02, zf]}><boxGeometry args={[w, 0.03, 0.04]} /><meshStandardMaterial color="#3a332c" metalness={0.6} roughness={0.4} /></mesh>
    <mesh position={[0, 0.015, zf]}><boxGeometry args={[w, 0.03, 0.05]} /><meshStandardMaterial color="#3a332c" metalness={0.6} roughness={0.4} /></mesh>
  </group>);
};

/** Automatic-car push-button panel (1950): floor buttons light one after another from `lit` (episode t), red emergency stop. */
export const ButtonPanel: React.FC<{ p: Vec3; rotY?: number; t: number; lit?: [number, number]; alarm?: number }> = ({ p, rotY = 0, t, lit, alarm }) => {
  const tex = useTextTex("AUTOTRONIC", "#1c1c1e", "#e6c870", 1024, 160, "Arial, sans-serif");
  return (<group position={p} rotation-y={rotY}>
    <mesh castShadow><boxGeometry args={[0.24, 0.62, 0.02]} /><meshStandardMaterial color="#c0c4c8" metalness={0.9} roughness={0.22} /></mesh>
    <mesh position={[0, 0.27, 0.011]}><planeGeometry args={[0.2, 0.032]} /><meshStandardMaterial map={tex} /></mesh>
    {Array.from({ length: 10 }, (_, k) => { const on = lit ? ramp(t, lit[0] + k * 0.18, lit[0] + k * 0.18 + 0.08) * (1 - ramp(t, lit[1], lit[1] + 0.3)) : 0;
      return <group key={k} position={[(k % 2 ? 0.05 : -0.05), 0.17 - Math.floor(k / 2) * 0.07, 0.012]}>
        <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.019, 0.019, 0.012, 20]} /><meshStandardMaterial color={on > 0.5 ? "#fff2c0" : "#e8e2d4"} emissive="#ffcf6a" emissiveIntensity={on * 2.5} roughness={0.3} /></mesh>
        <mesh position={[(k % 2 ? 0.035 : -0.035), 0, 0]}><planeGeometry args={[0.02, 0.02]} /><meshBasicMaterial color="#1a1a1a" /></mesh></group>; })}
    <mesh position={[0, -0.24, 0.014]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.03, 0.03, 0.018, 24]} /><meshStandardMaterial color="#c01818" emissive="#ff2020" emissiveIntensity={alarm !== undefined ? 0.6 + 0.6 * Math.abs(Math.sin(t * 6)) * ramp(t, alarm, alarm + 0.2) : 0.3} roughness={0.35} /></mesh>
  </group>);
};

/** Recorded-voice speaker grille: concentric rings pulse while `on` (episode window) */
export const Speaker: React.FC<{ p: Vec3; rotY?: number; t: number; on?: [number, number] }> = ({ p, rotY = 0, t, on }) => {
  const k = on ? ramp(t, on[0], on[0] + 0.2) * (1 - ramp(t, on[1], on[1] + 0.3)) : 0;
  return (<group position={p} rotation-y={rotY}>
    <mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.11, 0.11, 0.02, 32]} /><meshStandardMaterial color="#a8acb0" metalness={0.9} roughness={0.3} /></mesh>
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[0, 0, 0.012]}><ringGeometry args={[0.02 + i * 0.018, 0.026 + i * 0.018, 32]} /><meshStandardMaterial color="#2a2a2c" /></mesh>)}
    {k > 0.01 && [0, 1, 2].map((i) => { const ph = ((t * 1.6 + i / 3) % 1); return <mesh key={`w${i}`} position={[0, 0, 0.03 + ph * 0.05]}><ringGeometry args={[0.12 + ph * 0.25, 0.13 + ph * 0.25, 40]} /><meshBasicMaterial color="#ffe6a0" transparent opacity={k * (1 - ph) * 0.6} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} /></mesh>; })}
  </group>);
};

/** Mail sacks piled in a lobby during the strike (R7) */
export const MailSacks: React.FC<{ p: Vec3; n?: number; seed?: number; rotY?: number }> = ({ p, n = 9, seed = 5, rotY = 0 }) => {
  const s = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, (_, i) => ({ x: (r() - 0.5) * 1.4, z: (r() - 0.5) * 0.9, y: i > 5 ? 0.35 : 0, ry: r() * 6, sc: 0.85 + r() * 0.3 })); }, [n, seed]);
  return (<group position={p} rotation-y={rotY}>{s.map((k, i) => <group key={i} position={[k.x, k.y + 0.22 * k.sc, k.z]} rotation-y={k.ry} scale={k.sc}>
    <mesh castShadow receiveShadow scale={[0.32, 0.24, 0.24]}><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color={vary("#9a8a66", seed + i * 3, 0.2)} roughness={0.95} /></mesh>
    <mesh position={[0.33, 0.02, 0]} rotation-z={Math.PI / 2} castShadow><coneGeometry args={[0.07, 0.14, 10]} /><meshStandardMaterial color={vary("#8a7a56", seed + i, 0.2)} roughness={0.95} /></mesh>
    <mesh position={[0, 0.0, 0.241]}><planeGeometry args={[0.2, 0.1]} /><meshStandardMaterial color="#e8e0c8" roughness={0.9} /></mesh></group>)}</group>);
};

/** Picket placard on a stick, leaned or held (text front only) */
export const Placard: React.FC<{ p: Vec3; rotY?: number; tilt?: number; text?: string }> = ({ p, rotY = 0, tilt = 0, text = "ON STRIKE|LOCAL 32B" }) => {
  const tex = useTextTex(text, "#f2ecd8", "#1a1a1a", 768, 512, "Arial Black, Arial, sans-serif");
  return (<group position={p} rotation-y={rotY} rotation-z={tilt}>
    <mesh position={[0, 0.7, 0]} castShadow><boxGeometry args={[0.03, 1.4, 0.03]} /><meshStandardMaterial color="#7a5a3a" roughness={0.8} /></mesh>
    <mesh position={[0, 1.35, 0.02]} castShadow><boxGeometry args={[0.66, 0.44, 0.015]} /><meshStandardMaterial color="#e8e0c8" roughness={0.85} /></mesh>
    <mesh position={[0, 1.35, 0.029]}><planeGeometry args={[0.62, 0.4]} /><meshStandardMaterial map={tex} roughness={0.8} /></mesh>
  </group>);
};

/** 1930s department-store counter with hats on stands and a glove tray */
export const HatCounter: React.FC<{ p: Vec3; rotY?: number; seed: number }> = ({ p, rotY = 0, seed }) => {
  const hats = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: 5 }, (_, i) => ({ x: -0.8 + i * 0.4, c: ["#2a2a30", "#6a3a2a", "#3a4a6a", "#b0905a", "#5a2a3a"][Math.floor(r() * 5)], k: r() })); }, [seed]);
  return (<group position={p} rotation-y={rotY}>
    <mesh position={[0, 0.48, 0]} castShadow receiveShadow><boxGeometry args={[2.0, 0.96, 0.6]} /><meshStandardMaterial color={vary("#5a3a24", seed, 0.12)} roughness={0.45} /></mesh>
    <mesh position={[0, 0.98, 0]} castShadow><boxGeometry args={[2.06, 0.04, 0.66]} /><meshPhysicalMaterial color="#d8e8e8" transmission={0.5} roughness={0.05} thickness={0.02} /></mesh>
    {hats.map((h, i) => <group key={i} position={[h.x, 1.0, 0]}>
      <mesh position={[0, 0.13, 0]}><cylinderGeometry args={[0.01, 0.03, 0.26, 8]} /><meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} /></mesh>
      <mesh position={[0, 0.3, 0]} castShadow scale={[1, h.k > 0.5 ? 0.8 : 0.55, 1]}><sphereGeometry args={[0.1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={h.c} roughness={0.7} /></mesh>
      <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.16, 0.16, 0.01, 20]} /><meshStandardMaterial color={h.c} roughness={0.7} /></mesh></group>)}
    {[0, 1, 2, 3].map((k) => <mesh key={`g${k}`} position={[-0.7 + k * 0.12, 0.62, 0.31]} rotation-z={0.2 * (k - 1.5)}><boxGeometry args={[0.07, 0.14, 0.01]} /><meshStandardMaterial color={["#f2eee4", "#2a2a2a", "#8a5a3a", "#f2eee4"][k]} roughness={0.85} /></mesh>)}
  </group>);
};

/** Seeded grime / micro-roughness map (BAHAN, guide 05): blotches + fine speckle + streaks, used as roughnessMap + bumpMap
 *  on painted metal, glass, cloth and slate so big surfaces never render as flat colour. */
export const useGrime = (seed: number, rx = 1, ry = 1, streaks = true) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; const r = mulberry32(seed * 7 + 3);
  g.fillStyle = "#9a9a9a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { const v = 110 + Math.floor(r() * 90); g.fillStyle = `rgba(${v},${v},${v},0.35)`; g.beginPath(); g.arc(r() * 256, r() * 256, 6 + r() * 30, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 2600; i++) { const v = Math.floor(r() * 255); g.fillStyle = `rgba(${v},${v},${v},0.25)`; g.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
  if (streaks) for (let i = 0; i < 40; i++) { const x = r() * 256; g.fillStyle = `rgba(60,60,60,${0.08 + r() * 0.12})`; g.fillRect(x, r() * 80, 1 + r() * 3, 60 + r() * 180); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4; return t;
}, [seed, rx, ry, streaks]);
