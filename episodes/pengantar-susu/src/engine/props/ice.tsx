import React, { useMemo } from "react";
import * as THREE from "three";
import { YBillboard } from "../characters/Character2D";
import { hash, mulberry32 } from "../random";
import { ease } from "../easing";
import { ramp } from "./props";
import type { Vec3 } from "../../types";
import { useIceBlockTexture, useSawdustTexture, grain } from "./textures";

/**
 * Props for pemanen-es-danau (docs/research.md R1–R9). Every motion is a pure function of t (shot-local unless noted).
 * Ice harvest: horse + toothed ice plough (R3), saw (R4), floating blocks pushed with pike poles along the channel (R4),
 * tongs + landing (R5), sawdust packing (R6), sailing ship to India (R7), 1930s electric fridge (R8).
 */
const lerp3 = (a: Vec3, b: Vec3, u: number): Vec3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const INK = "#1a1a1a";

/** Canvas text sign (era signage, readable at medium shot scale – lesson F6). */
export const useSignTexture = (text: string, bg = "#1d3b2a", fg = "#e8d9a8", w = 1024, h = 192) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
  g.fillStyle = fg; g.font = `bold ${Math.round(h * 0.5)}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}, [text, bg, fg, w, h]);

/** Clear lake-ice block: transmission + inner air-bubble streaks + a frosty top so it never reads as glass or plastic (M-005). */
export const IceBlock: React.FC<{ p: Vec3; s?: Vec3; r?: number; dusty?: number }> = ({ p, s = [1.0, 0.42, 0.62], r = 0, dusty = 0 }) => {
  const ice = useIceBlockTexture(); const dust = useSawdustTexture(); const d = dusty > 0.5;
  return (
  <group position={p} rotation-y={r}>
    <mesh castShadow receiveShadow><boxGeometry args={s} />
      <meshPhysicalMaterial map={d ? dust : ice} bumpMap={d ? dust : ice} bumpScale={d ? 0.02 : 0.006} color={d ? "#e0c08e" : "#ffffff"} roughness={0.12 + dusty * 0.75} transmission={0.35 * (1 - dusty)} thickness={0.5} ior={1.31} clearcoat={d ? 0 : 0.7} /></mesh>
    <mesh position={[0, s[1] / 2 + 0.003, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[s[0] * 0.96, s[2] * 0.96]} />
      <meshStandardMaterial map={dusty > 0 ? dust : ice} color={dusty > 0 ? "#d8b47e" : "#f4fbff"} roughness={0.9} transparent opacity={dusty > 0 ? Math.min(1, 0.4 + dusty) : 0.6} /></mesh>
    {dusty < 0.5 && [-0.25, 0.1, 0.3].map((k, i) => <mesh key={i} position={[k * s[0], -0.02 * i, 0.02]}><boxGeometry args={[0.02, s[1] * 0.6, s[2] * 0.7]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.35} /></mesh>)}
  </group>);
};

/** Side-view draft horse as a 2D cut-out (same ink style as the characters), walking gait from t. */
const drawHorse = (ctx: CanvasRenderingContext2D, step: number) => {
  ctx.clearRect(0, 0, 1024, 768); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = INK;
  const legs = [[330, 0], [400, Math.PI], [690, Math.PI * 0.5], [760, Math.PI * 1.5]];
  for (const [x, ph] of legs) { const sw = Math.sin(step + ph) * 38; ctx.strokeStyle = "#5a3a22"; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(x, 430); ctx.lineTo(x + sw * 0.5, 560); ctx.lineTo(x + sw, 690); ctx.stroke();
    ctx.fillStyle = "#e8e0cc"; ctx.beginPath(); ctx.ellipse(x + sw, 700, 30, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); }
  ctx.fillStyle = "#7a4e2c"; ctx.lineWidth = 9; ctx.strokeStyle = INK;
  ctx.beginPath(); ctx.ellipse(550, 380, 280, 120, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();               // body
  ctx.beginPath(); ctx.moveTo(760, 330); ctx.quadraticCurveTo(830, 200, 880, 150); ctx.lineTo(950, 200); ctx.quadraticCurveTo(900, 300, 820, 420); ctx.closePath(); ctx.fill(); ctx.stroke(); // neck
  ctx.beginPath(); ctx.ellipse(925, 185, 85, 48, 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();                // head
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(915, 160, 9, 0, Math.PI * 2); ctx.fill();                          // eye
  ctx.fillStyle = "#3a2414"; ctx.beginPath(); ctx.moveTo(830, 170); ctx.quadraticCurveTo(790, 250, 780, 330); ctx.lineTo(805, 330); ctx.quadraticCurveTo(820, 240, 870, 160); ctx.closePath(); ctx.fill(); // mane
  ctx.lineWidth = 22; ctx.strokeStyle = "#3a2414"; ctx.beginPath(); ctx.moveTo(280, 340); ctx.quadraticCurveTo(220 + Math.sin(step * 0.5) * 12, 420, 235, 540); ctx.stroke(); // tail
  ctx.strokeStyle = "#2b1d12"; ctx.lineWidth = 26; ctx.beginPath(); ctx.ellipse(800, 330, 50, 95, 0.4, 0, Math.PI * 2); ctx.stroke();       // collar
  ctx.strokeStyle = "#d9a93c"; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(800, 330, 50, 95, 0.4, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#2b1d12"; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(760, 380); ctx.lineTo(0, 470); ctx.stroke();                 // trace to the plough
  ctx.fillStyle = "rgba(255,255,255,0.12)"; ctx.beginPath(); ctx.ellipse(520, 320, 200, 40, 0, 0, Math.PI * 2); ctx.fill();               // sun sheen
};

export const Horse2D: React.FC<{ p: Vec3; t: number; walking: boolean; dir?: number; h?: number }> = ({ p, t, walking, dir = 1, h = 1.75 }) => {
  const step = walking ? Math.round(t * 7 * 4) / 4 : 0;
  const tex = useMemo(() => { const c = document.createElement("canvas"); c.width = 1024; c.height = 768; drawHorse(c.getContext("2d")!, step);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx; }, [step]);
  const depthMat = useMemo(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 }), [tex]);
  const w = h * 1024 / 768; const bob = walking ? Math.abs(Math.sin(step)) * 0.03 : 0;
  return (
    <group position={[p[0], p[1] + bob, p[2]]}>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0]}><circleGeometry args={[w * 0.36, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.42} depthWrite={false} /></mesh>
      <YBillboard>
        <mesh position={[0, h / 2, 0]} scale={[dir, 1, 1]} castShadow customDepthMaterial={depthMat}>
          <planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.45} roughness={1} alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      </YBillboard>
    </group>);
};

/** Toothed ice plough (marker): wooden beam + handles, iron blade with saw teeth biting into the ice. */
export const IcePlow: React.FC<{ p: Vec3; dir?: number; t: number }> = ({ p, dir = 1, t }) => (
  <group position={p} rotation-y={dir > 0 ? 0 : Math.PI}>
    <mesh castShadow position={[0, 0.55, 0]} rotation-z={-0.18}><boxGeometry args={[1.9, 0.12, 0.12]} /><meshStandardMaterial color="#7a5a34" roughness={0.85} /></mesh>
    {[-0.18, 0.18].map((z) => <mesh key={z} castShadow position={[-1.0, 0.85, z]} rotation-z={0.7}><boxGeometry args={[0.9, 0.06, 0.06]} /><meshStandardMaterial color="#6e4f2c" /></mesh>)}
    <mesh castShadow position={[0.1, 0.18, 0]}><boxGeometry args={[0.9, 0.34, 0.03]} /><meshStandardMaterial color="#5d6268" metalness={0.8} roughness={0.35} /></mesh>
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-0.32 + i * 0.09, 0.0, 0]} rotation-z={Math.PI / 4}><boxGeometry args={[0.06, 0.06, 0.03]} /><meshStandardMaterial color="#3e4246" metalness={0.8} /></mesh>)}
    <mesh position={[0.9, 0.03 + Math.sin(t * 9) * 0.004, 0]}><boxGeometry args={[0.25, 0.05, 0.25]} /><meshStandardMaterial color="#4a4f55" metalness={0.7} /></mesh>
  </group>
);

/** Ice chips spraying from a cutting point while `on` (deterministic ballistic particles). */
export const Chips: React.FC<{ p: Vec3; t: number; span: [number, number]; n?: number; seed?: number; color?: string; spread?: number }> = ({ p, t, span, n = 40, seed = 3, color = "#f4fbff", spread = 1 }) => {
  const parts = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => ({ t0: r(), vx: (r() - 0.5) * 1.6 * spread, vy: 0.8 + r() * 1.4, vz: (r() - 0.5) * 1.6 * spread, s: 0.012 + r() * 0.025 })); }, [n, seed, spread]);
  const life = 0.6;
  return <>{parts.map((q, i) => { const born = span[0] + q.t0 * (span[1] - span[0] - life * 0.3); const a = t - born; if (a < 0 || a > life || born > span[1]) return null;
    return <mesh key={i} position={[p[0] + q.vx * a, p[1] + q.vy * a - 4.9 * a * a, p[2] + q.vz * a]} rotation={[a * 9, a * 7, 0]}><boxGeometry args={[q.s, q.s, q.s]} /><meshStandardMaterial color={color} roughness={0.3} /></mesh>; })}</>;
};

/** Horse pulling the plough from p to `to` during span; fresh groove behind the plough + chips. */
export const HorsePlow: React.FC<{ p: Vec3; to: Vec3; t: number; span: [number, number] }> = ({ p, to, t, span }) => {
  const u = ease("linear", Math.min(1, Math.max(0, (t - span[0]) / (span[1] - span[0]))));
  const dx = to[0] - p[0], dz = to[2] - p[2], L = Math.hypot(dx, dz) || 1; const ux = dx / L, uz = dz / L; const dir = ux >= 0 ? 1 : -1;
  const hp = lerp3(p, to, u); const pp: Vec3 = [hp[0] - ux * 2.1, 0, hp[2] - uz * 2.1];
  const walking = t > span[0] && t < span[1];
  const startPlow: Vec3 = [p[0] - ux * 2.1, 0, p[2] - uz * 2.1]; const glen = Math.hypot(pp[0] - startPlow[0], pp[2] - startPlow[2]);
  return (<group>
    <Horse2D p={hp} t={t} walking={walking} dir={dir} />
    <IcePlow p={pp} dir={dir} t={t} />
    {/* traces from collar to plough beam */}
    {[-0.12, 0.12].map((k) => { const a = new THREE.Vector3(hp[0] - ux * 0.3, 0.95, hp[2] + k), b = new THREE.Vector3(pp[0] + ux * 0.9, 0.6, pp[2] + k); const m = a.clone().add(b).multiplyScalar(0.5); const len = a.distanceTo(b);
      return <mesh key={k} position={m} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize())}><boxGeometry args={[len, 0.025, 0.025]} /><meshStandardMaterial color="#2b1d12" /></mesh>; })}
    {glen > 0.05 && <mesh position={[(pp[0] + startPlow[0]) / 2, 0.006, (pp[2] + startPlow[2]) / 2]} rotation={[-Math.PI / 2, 0, -Math.atan2(uz, ux)]}><planeGeometry args={[glen, 0.09]} /><meshBasicMaterial color="#35536b" /></mesh>}
    {walking && <Chips p={[pp[0] + ux * 0.2, 0.05, pp[2]]} t={t} span={span} n={70} seed={11} />}
  </group>);
};

/** Water splash: droplets + an expanding ripple ring + white foam at `at`. */
export const Splash: React.FC<{ p: Vec3; t: number; at: number; size?: number }> = ({ p, t, at, size = 1 }) => {
  const drops = useMemo(() => { const r = mulberry32(77); return Array.from({ length: 46 }, () => ({ a: r() * Math.PI * 2, v: 0.8 + r() * 1.8, up: 2.2 + r() * 2.2, s: 0.02 + r() * 0.04 })); }, []);
  const a = t - at; if (a < 0) return null;
  const ring = Math.min(1, a / 1.2);
  return (<group position={p}>
    {a < 1.1 && drops.map((d, i) => { const y = d.up * a * size - 4.9 * a * a; if (y < -0.05) return null;
      return <mesh key={i} position={[Math.cos(d.a) * d.v * a * size, y, Math.sin(d.a) * d.v * a * size]}><sphereGeometry args={[d.s, 6, 5]} /><meshStandardMaterial color="#dff1fb" roughness={0.1} transparent opacity={0.85} /></mesh>; })}
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]}><ringGeometry args={[0.2 + ring * 1.2 * size, 0.28 + ring * 1.25 * size, 40]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.7 * (1 - ring)} /></mesh>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.015, 0]}><circleGeometry args={[0.45 * size * (1 - ring * 0.5), 24]} /><meshBasicMaterial color="#f2fbff" transparent opacity={0.8 * (1 - ring)} /></mesh>
  </group>);
};

/** Branching crack racing across the ice from p towards `to` after `at` (0.8 s). */
export const Crack: React.FC<{ p: Vec3; to: Vec3; t: number; at: number; seed?: number }> = ({ p, to, t, at, seed = 5 }) => {
  const segs = useMemo(() => { const r = mulberry32(seed); const out: { a: [number, number]; b: [number, number]; k: number }[] = [];
    const N = 14; let prev: [number, number] = [p[0], p[2]];
    for (let i = 1; i <= N; i++) { const u = i / N; const nx = p[0] + (to[0] - p[0]) * u + (r() - 0.5) * 0.18, nz = p[2] + (to[2] - p[2]) * u + (r() - 0.5) * 0.18; out.push({ a: prev, b: [nx, nz], k: u });
      if (r() < 0.45) out.push({ a: [nx, nz], b: [nx + (r() - 0.5) * 0.5, nz + (r() - 0.5) * 0.5], k: u + 0.05 }); prev = [nx, nz]; }
    return out; }, [p, to, seed]);
  const g = Math.min(1.1, Math.max(0, (t - at) / 0.8));
  return <>{segs.filter((s) => s.k <= g).map((s, i) => { const mx = (s.a[0] + s.b[0]) / 2, mz = (s.a[1] + s.b[1]) / 2, len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    return <mesh key={i} position={[mx, p[1] + 0.008, mz]} rotation={[-Math.PI / 2, 0, -Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0])]}><planeGeometry args={[len + 0.02, 0.035]} /><meshBasicMaterial color="#1e3448" /></mesh>; })}</>;
};

/** Row of n cut blocks floating in the channel, pushed from p to `to` (first block) during span; gentle bob. */
export const BlockFloat: React.FC<{ p: Vec3; to?: Vec3; t: number; span?: [number, number]; n?: number }> = ({ p, to, t, span, n = 5 }) => {
  const u = span && to ? ease("easeInOutCubic", Math.min(1, Math.max(0, (t - span[0]) / (span[1] - span[0])))) : 0;
  const base = to ? lerp3(p, to, u) : p;
  return <>{Array.from({ length: n }, (_, i) => <IceBlock key={i} p={[base[0] + i * 1.12, base[1] + Math.sin(t * 2.1 + i * 1.3) * 0.02, base[2] + Math.sin(i * 2.7) * 0.06]} r={Math.sin(i * 1.9) * 0.08} />)}
    {span && t > span[0] && t < span[1] && <mesh rotation-x={-Math.PI / 2} position={[base[0] - 0.62, base[1] - 0.18, base[2]]}><planeGeometry args={[0.18, 0.7]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.5} /></mesh>}</>;
};

/** Tongs lift: iron tongs grip a block in the channel at p and swing it up onto the landing at `to` during span. */
export const TongLift: React.FC<{ p: Vec3; to: Vec3; t: number; span: [number, number]; top?: Vec3 }> = ({ p, to, t, span, top }) => {
  const u = ease("easeInOutCubic", Math.min(1, Math.max(0, (t - span[0]) / (span[1] - span[0]))));
  const b = lerp3(p, to, u); b[1] += Math.sin(u * Math.PI) * 0.55;
  const drip = t > span[0] && u < 1;
  return (<group>
    <IceBlock p={b} r={Math.sin(u * Math.PI) * 0.12} />
    {[-1, 1].map((k) => <mesh key={k} castShadow position={[b[0] + k * 0.42, b[1] + 0.32, b[2]]} rotation-z={-k * 0.35}><boxGeometry args={[0.05, 0.55, 0.05]} /><meshStandardMaterial color="#3d4248" metalness={0.7} roughness={0.4} /></mesh>)}
    <mesh castShadow position={[b[0], b[1] + 0.6, b[2]]}><boxGeometry args={[0.5, 0.05, 0.05]} /><meshStandardMaterial color="#3d4248" metalness={0.7} /></mesh>
    {top && (() => { const a = new THREE.Vector3(b[0], b[1] + 0.6, b[2]), c = new THREE.Vector3(...top); const m = a.clone().add(c).multiplyScalar(0.5);
      return <mesh position={m} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize())}><cylinderGeometry args={[0.012, 0.012, a.distanceTo(c), 5]} /><meshStandardMaterial color="#b89a5e" /></mesh>; })()}
    {drip && [0, 1, 2, 3].map((k) => { const dy = ((t * 2.3 + k / 4) % 1); return <mesh key={k} position={[b[0] - 0.3 + k * 0.2, b[1] - 0.25 - dy * 0.8, b[2]]}><sphereGeometry args={[0.025, 6, 5]} /><meshStandardMaterial color="#cfeaf8" transparent opacity={0.8} /></mesh>; })}
  </group>);
};

/** Sawdust thrown from a shovel at p: a falling shower during span (deterministic). */
export const Sawdust: React.FC<{ p: Vec3; t: number; span: [number, number]; n?: number; seed?: number; dir?: number; scale?: number; floor?: number }> = ({ p, t, span, n = 160, seed = 21, dir = 1, scale = 1, floor = 0.02 }) => {
  const parts = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => ({ t0: r(), vx: 0.6 + r() * 1.1, vy: 0.4 + r() * 0.8, vz: (r() - 0.5) * 0.9, s: 0.01 + r() * 0.02, ph: r() * 6 })); }, [n, seed]);
  const life = 1.3;
  return <>{parts.map((q, i) => { const born = span[0] + q.t0 * Math.max(0.1, span[1] - span[0] - 0.4); const a = t - born; if (a < 0 || a > life) return null;
    const y = p[1] + q.vy * a - 2.4 * a * a; if (y < floor) return null;
    return <mesh key={i} position={[p[0] + dir * q.vx * a + Math.sin(a * 6 + q.ph) * 0.03, y, p[2] + q.vz * a]}><boxGeometry args={[q.s * scale, q.s * 0.4 * scale, q.s * scale]} /><meshStandardMaterial color="#d8a868" emissive="#5a3a14" emissiveIntensity={0.35} roughness={1} /></mesh>; })}</>;
};

/** Flies buzzing around spoiled food at p. */
export const Flies: React.FC<{ p: Vec3; t: number; n?: number; r?: number }> = ({ p, t, n = 14, r = 0.35 }) => {
  const f = useMemo(() => { const q = mulberry32(31); return Array.from({ length: n }, () => ({ a: q() * 6.28, w: 3 + q() * 5, rr: r * (0.4 + q() * 0.8), h: q() * 0.4, ph: q() * 6 })); }, [n, r]);
  return <>{f.map((x, i) => <mesh key={i} position={[p[0] + Math.cos(x.a + t * x.w) * x.rr, p[1] + x.h + Math.sin(t * x.w * 1.7 + x.ph) * 0.08, p[2] + Math.sin(x.a + t * x.w * 1.1) * x.rr]}>
    <sphereGeometry args={[0.018, 6, 5]} /><meshBasicMaterial color="#111" /></mesh>)}</>;
};

/** Cold breath puffs (secondary motion in winter shots): a soft white cloud every `every` s from p. */
export const Breath: React.FC<{ p: Vec3; t: number; every?: number; dir?: number }> = ({ p, t, every = 1.4, dir = 1 }) => {
  const a = ((t % every) + every) % every; const k = a / 0.9; if (k > 1) return null;
  // starts just outside the cheek (head radius ~0.25 m) at mouth height and drifts away, so it never covers the face (CHECK 2026-12-09)
  return <mesh position={[p[0] + dir * (0.3 + k * 0.28), p[1] - 0.14 + k * 0.06, p[2] + 0.05]}><sphereGeometry args={[0.035 + k * 0.08, 10, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.38 * (1 - k)} depthWrite={false} /></mesh>;
};

/** Three-masted sailing ship (ice trade to India, R7): hull, cargo hatch, square sails that billow, rigging; sails from p to `to`. */
export const SailShip: React.FC<{ p: Vec3; to?: Vec3; t: number; span?: [number, number]; rotY?: number; scale?: number }> = ({ p, to, t, span, rotY = 0, scale = 1 }) => {
  const u = span && to ? ease("easeInCubic", Math.min(1, Math.max(0, (t - span[0]) / (span[1] - span[0])))) : 0;
  const q = to ? lerp3(p, to, u) : p; const roll = Math.sin(t * 1.1) * 0.025, pitch = Math.sin(t * 0.8 + 1) * 0.015; const billow = 0.25 + (span && t > span[0] ? 0.2 : 0) + Math.sin(t * 2) * 0.03;
  const bq = Math.round(billow * 50) / 50; // quantised so the sail geometry is rebuilt only when the billow visibly changes
  const sails = useMemo(() => { const make = (w: number, h: number) => { const g = new THREE.PlaneGeometry(w, h, 8, 6); const pa = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i) / (w / 2), y = pa.getY(i) / (h / 2); pa.setZ(i, (1 - x * x) * (1 - y * y * 0.5) * bq * h); } g.computeVertexNormals(); return g; };
    const m = new Map<string, THREE.PlaneGeometry>(); for (const H of [11, 13]) for (let j = 0; j < 3; j++) m.set(`${H}-${j}`, make(4.6 - j * 1.0, H * 0.22)); return m; }, [bq]);
  return (
    <group position={q} rotation={[pitch, rotY, roll]} scale={scale}>
      <mesh castShadow receiveShadow position={[0, 0.9, 0]}><boxGeometry args={[14, 2.2, 3.6]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#3b2a1e" roughness={0.85} /></mesh>
      <mesh castShadow position={[7.6, 1.3, 0]} rotation-y={Math.PI / 4}><boxGeometry args={[2.5, 1.6, 2.5]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#3b2a1e" roughness={0.85} /></mesh>
      <mesh position={[0, 1.4, 1.81]}><planeGeometry args={[14, 0.35]} /><meshStandardMaterial color="#e8dcc0" /></mesh>
      <mesh position={[0, 1.4, -1.81]} rotation-y={Math.PI}><planeGeometry args={[14, 0.35]} /><meshStandardMaterial color="#e8dcc0" /></mesh>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-5.6 + i * 1.6, 1.4, 1.83]}><planeGeometry args={[0.45, 0.25]} /><meshStandardMaterial color="#1a120c" /></mesh>)}
      <mesh position={[0, 2.02, 0]}><boxGeometry args={[13.6, 0.06, 3.4]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#a98458" roughness={0.9} /></mesh>
      <mesh castShadow position={[-5.2, 2.6, 0]}><boxGeometry args={[2.6, 1.1, 2.8]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#5a3e28" /></mesh>
      {[-3.5, 1.0, 5.0].map((x, i) => { const H = i === 1 ? 13 : 11; return (<group key={i} position={[x, 2, 0]}>
        <mesh castShadow position={[0, H / 2, 0]}><cylinderGeometry args={[0.12, 0.18, H, 8]} /><meshStandardMaterial color="#6e4f2c" /></mesh>
        {[0.32, 0.58, 0.82].map((k, j) => <group key={j} position={[0, H * k, 0.05]}>
          <mesh castShadow position={[0, 0, 0]} geometry={sails.get(`${H}-${j}`)} rotation-y={Math.PI / 2}><meshStandardMaterial color="#efe6d2" roughness={0.95} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, H * 0.11, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.04, 0.04, 4.8 - j * 1.0, 5]} /><meshStandardMaterial color="#4a3420" /></mesh></group>)}
        {[-1, 1].map((k) => <mesh key={k} position={[0, H / 2, k * 1.0]} rotation-x={k * 0.17}><cylinderGeometry args={[0.012, 0.012, H, 4]} /><meshStandardMaterial color="#2a1d12" /></mesh>)}
      </group>); })}
      <mesh position={[-1.5, 15.6, 0]}><planeGeometry args={[1.2, 0.6]} /><meshStandardMaterial color="#9c2a24" side={THREE.DoubleSide} /></mesh>
      {span && t > span[0] && <mesh rotation-x={-Math.PI / 2} position={[-7.5, 0.05, 0]}><planeGeometry args={[6, 1.6]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.35} /></mesh>}
    </group>);
};

/** Wooden oak icebox (before the fridge): two brass-latched doors. */
export const Icebox: React.FC<{ p: Vec3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation-y={rotY}>
    <mesh castShadow receiveShadow position={[0, 0.7, 0]}><boxGeometry args={[0.9, 1.4, 0.6]} /><meshStandardMaterial color="#8a5a32" roughness={0.6} /></mesh>
    {[1.05, 0.45].map((y, i) => <group key={i}><mesh position={[0, y, 0.305]}><planeGeometry args={[0.78, i ? 0.7 : 0.5]} /><meshStandardMaterial color="#7a4c28" roughness={0.55} /></mesh>
      <mesh position={[0.3, y, 0.32]}><boxGeometry args={[0.08, 0.04, 0.03]} /><meshStandardMaterial color="#c8a050" metalness={0.9} roughness={0.25} /></mesh></group>)}
  </group>
);

/** 1930s "monitor top" electric refrigerator: white enamel cabinet on legs, round compressor on top that hums; door swings open at `openAt`
 * (episode-independent, shot-local t) and the interior light comes on. */
export const Fridge: React.FC<{ p: Vec3; t: number; openAt?: number; rotY?: number }> = ({ p, t, openAt, rotY = 0 }) => {
  const o = openAt === undefined ? 0 : ramp(t, openAt, openAt + 0.7); const hum = Math.sin(t * 60) * 0.0015;
  return (
    <group position={p} rotation-y={rotY}>
      {[[-0.3, -0.22], [0.3, -0.22], [-0.3, 0.22], [0.3, 0.22]].map(([x, z], i) => <mesh key={i} castShadow position={[x, 0.12, z]}><cylinderGeometry args={[0.03, 0.025, 0.24, 8]} /><meshStandardMaterial color="#2a2a2a" /></mesh>)}
      <mesh castShadow receiveShadow position={[0, 0.94, 0]}><boxGeometry args={[0.78, 1.4, 0.62]} /><meshPhysicalMaterial color="#f3f1ea" roughness={0.25} clearcoat={0.8} /></mesh>
      <mesh position={[0, 0.94, 0.25]}><boxGeometry args={[0.66, 1.26, 0.2]} /><meshStandardMaterial color="#e9eef2" emissive="#fff4d6" emissiveIntensity={o * 0.55} /></mesh>
      {[0.6, 1.0, 1.3].map((y) => <mesh key={y} position={[0, y, 0.24]}><boxGeometry args={[0.62, 0.015, 0.22]} /><meshStandardMaterial color="#b9c0c6" metalness={0.6} /></mesh>)}
      <mesh position={[-0.12, 1.05, 0.25]}><cylinderGeometry args={[0.06, 0.06, 0.18, 12]} /><meshStandardMaterial color="#f2f2f2" /></mesh>
      <group position={[-0.39, 0.94, 0.31]} rotation-y={-o * 1.9}>
        <mesh castShadow position={[0.39, 0, 0.03]}><boxGeometry args={[0.78, 1.38, 0.06]} /><meshPhysicalMaterial color="#f6f4ee" roughness={0.25} clearcoat={0.8} /></mesh>
        <mesh position={[0.7, 0.15, 0.08]}><boxGeometry args={[0.05, 0.22, 0.05]} /><meshStandardMaterial color="#c9ccd0" metalness={0.9} roughness={0.2} /></mesh>
      </group>
      <group position={[0, 1.64 + hum, 0]}>
        <mesh castShadow position={[0, 0.06, 0]}><cylinderGeometry args={[0.26, 0.3, 0.12, 24]} /><meshPhysicalMaterial color="#efede6" roughness={0.3} clearcoat={0.6} /></mesh>
        <mesh castShadow position={[0, 0.25, 0]}><cylinderGeometry args={[0.24, 0.24, 0.3, 24]} /><meshPhysicalMaterial color="#f3f1ea" roughness={0.3} clearcoat={0.6} /></mesh>
        {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[0, 0.14 + i * 0.025, 0]}><torusGeometry args={[0.245, 0.006, 4, 24]} /><meshStandardMaterial color="#c7c3b8" /></mesh>)}
      </group>
      {o > 0.05 && <pointLight position={[0, 1.0, 0.7]} intensity={1.1 * o} distance={2.6} decay={2} color="#fff1cc" />}
    </group>);
};

/** Seeded gull silhouettes gliding (harbor). */
export const Gulls: React.FC<{ t: number; n?: number; center: Vec3 }> = ({ t, n = 6, center }) => (
  <>{Array.from({ length: n }, (_, i) => { const a = t * 0.35 + i * 1.1, r = 6 + hash(i) * 6; const flap = Math.sin(t * 7 + i) * 0.4;
    return <group key={i} position={[center[0] + Math.cos(a) * r, center[1] + hash(i + 3) * 4 + Math.sin(t + i) * 0.4, center[2] + Math.sin(a) * r * 0.5]} rotation-y={-a}>
      {[-1, 1].map((k) => <mesh key={k} position={[0, 0, k * 0.28]} rotation-x={k * (0.3 + flap)}><boxGeometry args={[0.12, 0.02, 0.55]} /><meshBasicMaterial color="#f4f4f0" /></mesh>)}</group>; })}</>
);
