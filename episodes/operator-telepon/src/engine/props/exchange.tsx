import React, { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "../random";
import { ramp } from "./props";
import type { Vec3 } from "../../types";

/**
 * operator-telepon props (docs/research.md R1–R9). Deterministic from t (shot time) and seed.
 * CordPlug: a cord rises from the keyshelf to a jack along an arc; the cord is a sagging tube rebuilt per frame.
 * JackLamp: tiny lamp cap that lights at `at` (and optionally goes dark at `off`).
 * Candlestick: 1890s desk telephone; rattles while ringing.
 * Strowger: step-by-step selector (R8): a wiper shaft lifts in steps, then rotates across a semicircular contact bank.
 * DocumentSheet: canvas paper (patent, calendar, newspaper).
 */
const BRASS = "#c9a14a";
/** Plug tip position at shot time t (shared by CordPlug and the operator's reaching hand, M-027). */
export const cordTip = (p: Vec3, to: Vec3, t: number, span: [number, number]) => {
  const k = ramp(t, span[0], span[1]);
  return new THREE.Vector3(p[0] + (to[0] - p[0]) * k, p[1] + (to[1] - p[1]) * k + Math.sin(k * Math.PI) * 0.12, p[2] + (to[2] - p[2]) * k);
};
export const CordPlug: React.FC<{ p: Vec3; to: Vec3; t: number; span: [number, number]; color?: string }> = ({ p, to, t, span, color = "#5a2a1e" }) => {
  const k = ramp(t, span[0], span[1]);
  const tip = cordTip(p, to, t, span);
  const geo = useMemo(() => {
    const a = new THREE.Vector3(p[0], p[1] - 0.02, p[2] + 0.05); const sag = 0.35 * (1 - k * 0.5);
    const mid = a.clone().lerp(tip, 0.5); mid.y -= sag; mid.z += 0.08;
    const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.6).setY(a.y - sag * 0.8), mid, tip.clone().setY(tip.y - 0.05)]);
    return new THREE.TubeGeometry(curve, 24, 0.008, 6, false);
  }, [p.join(), tip.x, tip.y, tip.z, k]);
  return (<group>
    <mesh geometry={geo} castShadow><meshStandardMaterial color={color} roughness={0.7} /></mesh>
    <group position={tip}><mesh rotation-x={Math.PI / 2 * k}><cylinderGeometry args={[0.012, 0.012, 0.07, 24]} /><meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.25} /></mesh></group>
  </group>);
};
export const JackLamp: React.FC<{ p: Vec3; t: number; at: number; off?: number; color?: string }> = ({ p, t, at, off, color = "#ffcf5a" }) => {
  const on = t >= at && (off === undefined || t < off); const pulse = on ? 0.75 + 0.25 * Math.sin((t - at) * 18) : 0;
  return (<group position={p}>
    {/* C-13: torus already faces +z (board normal), never rotate it; dome flattened along its own axis (local y). C-07c/M-027: a recessed amber glass dome in a brass bezel, never a flat white disc in macro shots */}
    <mesh><torusGeometry args={[0.017, 0.004, 12, 32]} /><meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3} /></mesh>
    <mesh rotation-x={Math.PI / 2} scale={[1, 0.45, 1]}><sphereGeometry args={[0.014, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={on ? "#e8a43a" : "#4a3a22"} emissive="#ff9a2a" emissiveIntensity={on ? 0.9 * pulse : 0} roughness={0.25} /></mesh>
    {on && <pointLight position={[0, 0, 0.08]} intensity={0.3 * pulse} distance={0.9} decay={2} color={color} />}
  </group>);
};
export const Candlestick: React.FC<{ p: Vec3; t: number; ring?: [number, number]; rotY?: number }> = ({ p, t, ring, rotY = 0 }) => {
  const r = ring && t >= ring[0] && t < ring[1] ? Math.sin(t * 70) * 0.04 : 0;
  return (<group position={p} rotation={[0, rotY, r]}>
    <mesh position={[0, 0.02, 0]} castShadow><cylinderGeometry args={[0.07, 0.08, 0.04, 20]} /><meshStandardMaterial color="#141414" metalness={0.5} roughness={0.35} /></mesh>
    <mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.014, 0.018, 0.27, 10]} /><meshStandardMaterial color="#141414" metalness={0.5} roughness={0.35} /></mesh>
    <mesh position={[0, 0.32, 0.03]} rotation-x={-0.5} castShadow><coneGeometry args={[0.045, 0.06, 16, 1, true]} /><meshStandardMaterial color="#141414" side={THREE.DoubleSide} metalness={0.5} roughness={0.35} /></mesh>
    <group position={[0.06, 0.2, 0]} rotation-z={ring && t >= ring[1] ? -0.6 : 0}>
      <mesh position={[0.02, 0, 0]}><cylinderGeometry args={[0.018, 0.022, 0.11, 10]} /><meshStandardMaterial color="#141414" metalness={0.5} roughness={0.35} /></mesh>
      <mesh position={[0.02, -0.07, 0]}><cylinderGeometry args={[0.03, 0.022, 0.03, 14]} /><meshStandardMaterial color="#141414" /></mesh>
    </group>
    {ring && t >= ring[0] && t < ring[1] && [0.1, -0.1].map((dx) => <mesh key={dx} position={[dx * 1.3, 0.36 + Math.abs(Math.sin(t * 9)) * 0.03, 0]} rotation-z={dx * 4}><torusGeometry args={[0.03, 0.004, 4, 12, Math.PI / 2]} /><meshBasicMaterial color="#fff2c0" /></mesh>)}
  </group>);
};
export const Strowger: React.FC<{ p: Vec3; t: number; at?: number; rotY?: number; scale?: number }> = ({ p, t, at = 0, rotY = 0, scale = 1 }) => {
  const lift = Math.min(5, Math.max(0, Math.floor((t - at) * 6))) * 0.035; const turn = ramp(t, at + 1.0, at + 1.8) * 2.2;
  return (<group position={p} rotation-y={rotY} scale={scale}>
    <mesh position={[0, 0.35, -0.1]} castShadow receiveShadow><boxGeometry args={[0.42, 0.9, 0.04]} /><meshStandardMaterial color="#2b2d30" metalness={0.6} roughness={0.4} /></mesh>
    {Array.from({ length: 10 }, (_, k) => <mesh key={k} position={[0, 0.1 + k * 0.035, 0.06]} rotation-x={Math.PI / 2}><torusGeometry args={[0.13, 0.006, 4, 24, Math.PI]} /><meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25} /></mesh>)}
    <mesh position={[0, 0.3 + lift, 0.06]}><cylinderGeometry args={[0.012, 0.012, 0.75, 8]} /><meshStandardMaterial color="#c8ccd0" metalness={0.9} roughness={0.2} /></mesh>
    <group position={[0, 0.1 + lift, 0.06]} rotation-y={turn}><mesh position={[0.065, 0, 0]}><boxGeometry args={[0.13, 0.006, 0.014]} /><meshStandardMaterial color="#e8e8e8" metalness={0.9} roughness={0.2} /></mesh></group>
    {[-0.12, 0.12].map((x) => <mesh key={x} position={[x, 0.65, 0.02]} castShadow><cylinderGeometry args={[0.035, 0.035, 0.12, 14]} /><meshStandardMaterial color="#6a3a1e" roughness={0.6} /></mesh>)}
  </group>);
};
const usePaper = (text: string, kind: string) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 680; const g = c.getContext("2d")!; const r = mulberry32(text.length * 31 + 7);
  g.fillStyle = kind === "calendar" ? "#f2ece0" : "#e9dfc6"; g.fillRect(0, 0, 512, 680);
  g.fillStyle = "rgba(120,90,50,0.12)"; for (let i = 0; i < 40; i++) g.fillRect(r() * 512, r() * 680, 30 + r() * 60, 2);
  g.fillStyle = "#2a1c12"; g.textAlign = "center"; const lines = text.split("|");
  if (kind === "calendar") { g.fillStyle = "#a82a24"; g.fillRect(0, 0, 512, 150); g.fillStyle = "#fff"; g.font = "bold 84px Georgia"; g.fillText(lines[0] ?? "", 256, 110);
    g.fillStyle = "#2a1c12"; g.font = "bold 220px Georgia"; g.fillText(lines[1] ?? "", 256, 430); g.font = "bold 48px Georgia"; g.fillText(lines[2] ?? "", 256, 560); }
  else { g.font = "bold 46px Georgia"; lines.forEach((l, k) => { g.font = `bold ${k === 0 ? 46 : 32}px Georgia`; g.fillText(l, 256, 90 + k * 60); });
    g.strokeStyle = "#3a2a1a"; g.lineWidth = 3; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(80, 330 + k * 34); g.lineTo(430 - r() * 80, 330 + k * 34); g.stroke(); }
    if (kind === "patent") { g.strokeStyle = "#2a2a2a"; g.lineWidth = 4; g.beginPath(); g.arc(256, 590, 50, Math.PI, 0); g.stroke(); for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(256, 590); g.lineTo(256 + Math.cos(Math.PI + k * 0.52) * 60, 590 + Math.sin(Math.PI + k * 0.52) * 60); g.stroke(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}, [text, kind]);
export const DocumentSheet: React.FC<{ p: Vec3; rot?: Vec3; text: string; kind?: string; t: number; size?: number }> = ({ p, rot = [0, 0, 0], text, kind = "patent", t, size = 0.42 }) => {
  const tex = usePaper(text, kind); const flutter = Math.sin(t * 2.2) * 0.015;
  return <mesh position={p} rotation={[rot[0] + flutter, rot[1], rot[2]]} castShadow receiveShadow><planeGeometry args={[size * 0.75, size]} /><meshStandardMaterial map={tex} roughness={0.85} side={THREE.DoubleSide} /></mesh>;
};
/** falling snow (Bryant Pond, Maine, outside the window), deterministic */
export const Snow: React.FC<{ p: Vec3; t: number; n?: number; box?: Vec3 }> = ({ p, t, n = 160, box = [3, 2.4, 1] }) => {
  const pts = useMemo(() => { const r = mulberry32(91); return Array.from({ length: n }, () => [r() - 0.5, r(), r() - 0.5, 0.2 + r() * 0.3, r() * 6]); }, [n]);
  return (<group position={p}>{pts.map(([x, y, z, v, ph], i) => { const yy = ((y - t * v * 0.25) % 1 + 1) % 1;
    return <mesh key={i} position={[x * box[0] + Math.sin(t + ph) * 0.05, yy * box[1], z * box[2]]}><sphereGeometry args={[0.012, 5, 4]} /><meshBasicMaterial color="#ffffff" /></mesh>; })}</group>);
};
