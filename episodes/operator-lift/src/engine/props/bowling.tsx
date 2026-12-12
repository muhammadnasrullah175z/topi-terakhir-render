import React, { useMemo } from "react";
import * as THREE from "three";
import { hash } from "../random";
import { ease, springStep } from "../easing";
import type { Vec3 } from "../../types";

/**
 * Props for pemasang-pin-bowling (docs/research.md R1–R7). Every motion is a pure function of t (shot-local).
 * Ten wooden pins in the triangle (R5), struck pins tumbling into the pit, pins set back one by one by hand (R4),
 * rolling balls (lane + return rail, R4), the flying pin of the hook (R1), the 1952 automatic pinspotter deck (R7),
 * photographers' flash bulbs, wall clock, coins (wages, R3), magazine page (R7).
 */
const lerp3 = (a: Vec3, b: Vec3, u: number): Vec3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
export const PIN_H = 0.38;
/** Ten-pin triangle: head pin at the origin, rows going away from the bowler (-z), 0.305 m between pin centres. */
export const PIN_SPOTS: [number, number][] = (() => { const s: [number, number][] = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) s.push([(k - r / 2) * 0.305, -r * 0.264]); return s; })();

/** Turned maple pin: lathe profile, white lacquer, two red neck stripes. */
export const usePinGeometry = () => useMemo(() => {
  const pr: [number, number][] = [[0, 0], [0.028, 0], [0.04, 0.03], [0.06, 0.1], [0.06, 0.14], [0.05, 0.2], [0.025, 0.26], [0.022, 0.29], [0.03, 0.33], [0.03, 0.355], [0.018, 0.375], [0, 0.38]];
  const g = new THREE.LatheGeometry(pr.map(([x, y]) => new THREE.Vector2(x, y)), 20); g.computeVertexNormals(); return g;
}, []);
export const Pin: React.FC<{ p: Vec3; rot?: [number, number, number]; scuffed?: boolean }> = ({ p, rot = [0, 0, 0], scuffed }) => {
  const geo = usePinGeometry();
  return (
    <group position={p} rotation={rot}>
      <mesh geometry={geo} castShadow receiveShadow><meshPhysicalMaterial color={scuffed ? "#ece4d2" : "#f6f2e8"} roughness={0.32} clearcoat={0.6} clearcoatRoughness={0.25} /></mesh>
      {[0.255, 0.272].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.0245, 0.0245, 0.008, 20]} /><meshStandardMaterial color="#b3261e" roughness={0.4} /></mesh>)}
    </group>);
};

/**
 * Pin set on one pin deck. mode:
 *  standing – full triangle; strike – full triangle until `at`, then pins tumble (seeded) and slide back into the pit;
 *  rise – pins are set one by one from span[0] to span[1] (drop in from a hand height, settle with a spring);
 *  fallen – pins lie scattered on the deck; spot – pins come down with the 1952 machine deck (`at`).
 * `keep` = indices left standing after a strike (spare leave).
 */
export const PinSet: React.FC<{ p: Vec3; t: number; mode?: string; at?: number; span?: [number, number]; keep?: number[]; omit?: number[]; seed?: number }> = ({ p, t, mode = "standing", at = 0, span = [0, 2], keep = [], omit = [], seed = 3 }) => (
  <group position={p}>
    {PIN_SPOTS.map(([x, z], i) => {
      if (omit.includes(i)) return null;
      const h = (k: number) => hash(seed * 31 + i * 7 + k);
      const lie = (u: number): [Vec3, [number, number, number]] => {
        const dir = Math.atan2(x + (h(1) - 0.5) * 0.4, -0.6 - z * 0.2), dist = (0.35 + h(2) * 0.9) * u;
        const lift = Math.sin(Math.min(1, u * 1.6) * Math.PI) * (0.12 + h(3) * 0.35);
        return [[x + Math.sin(dir) * dist, lift + 0.03 * Math.min(1, u * 3), z - Math.abs(Math.cos(dir)) * dist - u * 0.5], [Math.min(1, u * 2.2) * (Math.PI / 2) * (h(4) > 0.5 ? 1 : -1), dir + u * h(5) * 9, u * h(6) * 6]];
      };
      if (mode === "strike" && !keep.includes(i)) {
        const delay = 0.03 * (Math.abs(x) * 6 + -z * 4); const u = ease("easeOutCubic", (t - at - delay) / 0.75);
        if (t < at + delay) return <Pin key={i} p={[x, 0, z]} />;
        const [pp, rr] = lie(u); return <Pin key={i} p={pp} rot={rr} />;
      }
      if (mode === "fallen" && !keep.includes(i)) { const [pp, rr] = lie(1); return <Pin key={i} p={[pp[0], 0.03, pp[2]]} rot={rr} scuffed />; }
      if (mode === "rise") {
        const order = [6, 7, 8, 9, 3, 4, 5, 1, 2, 0].indexOf(i); const ti = span[0] + (span[1] - span[0]) * order / 10;
        if (t < ti) return null; const s = springStep(t - ti, 260, 16); return <Pin key={i} p={[x, 0.22 * (1 - s), z]} rot={[0, 0, (1 - s) * 0.4]} />;
      }
      if (mode === "spot") { const u = ease("easeInOutCubic", (t - at) / 1.2); return <Pin key={i} p={[x, 0.55 * (1 - u), z]} />; }
      return <Pin key={i} p={[x, 0, z]} />;
    })}
  </group>
);

/** Hard rubber / lignum ball, finger holes, rolling from p to `to` over span with true rotation (ω = v / r). */
export const Ball: React.FC<{ p: Vec3; to?: Vec3; t: number; span?: [number, number]; easing?: "linear" | "easeOutCubic" | "easeInCubic"; color?: string }> = ({ p, to, t, span = [0, 1], easing = "linear", color = "#16130f" }) => {
  const r = 0.109; const u = ease(easing, (t - span[0]) / (span[1] - span[0])); const q = to ? lerp3(p, to, u) : p;
  const dist = to ? Math.hypot(to[0] - p[0], to[2] - p[2]) * u : 0; const dz = to ? Math.sign(to[2] - p[2]) || 1 : 1;
  return (
    <group position={[q[0], q[1] + r, q[2]]} rotation-x={(dist / r) * -dz}>
      <mesh castShadow receiveShadow><sphereGeometry args={[r, 28, 20]} /><meshPhysicalMaterial color={color} roughness={0.22} clearcoat={1} clearcoatRoughness={0.1} /></mesh>
      {[[-0.03, 0.09], [0.03, 0.09], [0, 0.05]].map(([x, y], i) => <mesh key={i} position={[x, y, 0.045]} rotation-x={-0.6}><cylinderGeometry args={[0.012, 0.012, 0.03, 10]} /><meshBasicMaterial color="#000" /></mesh>)}
    </group>);
};

/** The hook: one pin flung out of the deck, spinning end over end along an arc from p to `to` (R1). */
export const FlyingPin: React.FC<{ p: Vec3; to: Vec3; t: number; span: [number, number]; arc?: number }> = ({ p, to, t, span, arc = 0.5 }) => {
  if (t < span[0]) return <Pin p={p} />;
  const u = Math.min(1, (t - span[0]) / (span[1] - span[0])); const q = lerp3(p, to, u); q[1] += Math.sin(u * Math.PI) * arc;
  if (u >= 1) return <Pin p={[to[0], to[1], to[2]]} rot={[Math.PI / 2, 0.4, 0]} scuffed />;
  return <Pin p={q} rot={[u * 14, u * 3, u * 5]} />;
};

/** Photographer's flash bulb: a hard white light pulse + a bright disc at each time (shot-local). */
export const FlashBulbs: React.FC<{ p: Vec3; t: number; times: number[] }> = ({ p, t, times }) => {
  let k = 0; for (const s of times) if (t >= s && t < s + 0.25) k = Math.max(k, 1 - (t - s) / 0.25);
  if (k <= 0) return null;
  return (<group position={p}>
    <pointLight intensity={14 * k} distance={10} decay={2} color="#eef4ff" />
    <mesh><sphereGeometry args={[0.07 * (0.6 + k), 12, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={k} /></mesh>
  </group>);
};

/** Wall clock: hour hand fixed near `hour`, minute hand moves with t so time visibly passes. */
export const WallClock: React.FC<{ p: Vec3; t: number; hour: number; minute?: number; speed?: number; rotY?: number; r?: number }> = ({ p, t, hour, minute = 0, speed = 30, rotY = 0, r = 0.32 }) => {
  const m = minute + t * speed; const ha = -((hour % 12) + m / 60) / 12 * Math.PI * 2, ma = -(m / 60) * Math.PI * 2;
  return (
    <group position={p} rotation-y={rotY}>
      <mesh rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[r * 1.12, r * 1.12, 0.06, 32]} /><meshStandardMaterial color="#5a3a1e" roughness={0.5} /></mesh>
      <mesh position={[0, 0, 0.032]}><circleGeometry args={[r, 32]} /><meshStandardMaterial color="#efe6cf" roughness={0.7} /></mesh>
      {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[Math.sin(i / 12 * Math.PI * 2) * r * 0.82, Math.cos(i / 12 * Math.PI * 2) * r * 0.82, 0.035]}><boxGeometry args={[0.02, i % 3 ? 0.03 : 0.06, 0.004]} /><meshBasicMaterial color="#1a1a1a" /></mesh>)}
      <group position={[0, 0, 0.04]} rotation-z={ha}><mesh position={[0, r * 0.25, 0]}><boxGeometry args={[0.025, r * 0.5, 0.006]} /><meshBasicMaterial color="#1a1a1a" /></mesh></group>
      <group position={[0, 0, 0.045]} rotation-z={ma}><mesh position={[0, r * 0.37, 0]}><boxGeometry args={[0.015, r * 0.74, 0.006]} /><meshBasicMaterial color="#1a1a1a" /></mesh></group>
    </group>);
};

/** Coins dropped one after another from p into a palm at `to` (wages, R3). */
export const Coins: React.FC<{ p: Vec3; to: Vec3; t: number; times: number[] }> = ({ p, to, t, times }) => (
  <group>{times.map((s, i) => {
    if (t < s) return null; const u = Math.min(1, (t - s) / 0.35); const q = lerp3(p, [to[0] + (i - 1) * 0.025, to[1] + i * 0.004, to[2]], ease("easeInCubic", u));
    return <mesh key={i} position={q} rotation={[Math.PI / 2 + (1 - u) * 6, 0, i]} castShadow><cylinderGeometry args={[0.012, 0.012, 0.0025, 18]} /><meshPhysicalMaterial color={i % 2 ? "#c9cdd2" : "#b87333"} metalness={0.9} roughness={0.3} /></mesh>;
  })}</group>
);

/** 1952 magazine page: masthead bar, headline, a line drawing of the machine, columns (no real logo or copied page). */
export const usePageTexture = (headline: string) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 768; c.height = 1024; const g = c.getContext("2d")!;
  g.fillStyle = "#efe7d3"; g.fillRect(0, 0, 768, 1024); g.fillStyle = "#1a1a1a"; g.fillRect(40, 40, 688, 6); g.fillRect(40, 120, 688, 3);
  g.font = "italic 38px Georgia, serif"; g.textAlign = "center"; g.fillText("SEPTEMBER 1952", 384, 100);
  g.font = "bold 64px Georgia, serif"; headline.split("|").forEach((l, i) => g.fillText(l, 384, 210 + i * 72));
  g.strokeStyle = "#1a1a1a"; g.lineWidth = 5; g.strokeRect(150, 380, 468, 300); g.strokeRect(220, 430, 330, 120);
  for (let k = 0; k < 10; k++) { const [x, z] = PIN_SPOTS[k]; g.beginPath(); g.arc(384 + x * 300, 640 + z * 200, 10, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = "rgba(26,26,26,0.55)"; for (let col = 0; col < 3; col++) for (let l = 0; l < 14; l++) g.fillRect(50 + col * 230, 720 + l * 19, 200 - (l % 4 === 3 ? 70 : 0), 7);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}, [headline]);
export const Magazine: React.FC<{ p: Vec3; rot?: [number, number, number]; headline: string; t: number }> = ({ p, rot = [0, 0, 0], headline, t }) => {
  const tex = usePageTexture(headline);
  return (<group position={p} rotation={rot}>
    <mesh castShadow position={[0, 0, Math.sin(t * 2) * 0.004]}><planeGeometry args={[0.42, 0.56]} /><meshStandardMaterial map={tex} roughness={0.85} side={THREE.DoubleSide} /></mesh>
  </group>);
};

/** 1952 automatic pinspotter deck over one lane: a frame that lowers at `at`, sets ten pins and rises again (R7). */
export const SpotterDeck: React.FC<{ p: Vec3; t: number; at: number }> = ({ p, t, at }) => {
  const down = ease("easeInOutCubic", (t - at) / 1.2) - ease("easeInOutCubic", (t - at - 1.6) / 1.0);
  return (<group position={[p[0], p[1] + 0.95 - 0.5 * down, p[2] - 0.4]}>
    <mesh castShadow><boxGeometry args={[1.1, 0.08, 1.1]} /><meshStandardMaterial color="#7d8186" metalness={0.7} roughness={0.35} /></mesh>
    {PIN_SPOTS.map(([x, z], i) => <mesh key={i} position={[x, -0.05, z + 0.4]}><cylinderGeometry args={[0.07, 0.07, 0.03, 16]} /><meshStandardMaterial color="#2c2f33" metalness={0.6} roughness={0.4} /></mesh>)}
    {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, 0.5, 0]}><boxGeometry args={[0.05, 1.0, 0.05]} /><meshStandardMaterial color="#5c6066" metalness={0.8} roughness={0.3} /></mesh>)}
  </group>);
};

/** Hanging street sign over the alley door (canvas text, warm lit), swings slightly; `rotY` turns it to the street. */
export const AlleySign: React.FC<{ p: Vec3; t: number; text: string; rotY?: number; neon?: boolean }> = ({ p, t, text, rotY = 0, neon }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d")!;
    g.fillStyle = neon ? "#1a1420" : "#2a1a10"; g.fillRect(0, 0, 1024, 256); g.strokeStyle = neon ? "#ff5a4a" : "#e8c27a"; g.lineWidth = 12; g.strokeRect(14, 14, 996, 228);
    g.fillStyle = neon ? "#ffd2c8" : "#f2d9a0"; g.font = "bold 120px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 512, 132);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
  }, [text, neon]);
  return (<group position={p} rotation-y={rotY}>
    <mesh position={[0, 0.55, -0.6]}><boxGeometry args={[0.05, 0.05, 1.3]} /><meshStandardMaterial color="#222" metalness={0.6} /></mesh>
    <group rotation-x={Math.sin(t * 1.3) * 0.04}>
      <mesh castShadow><boxGeometry args={[0.06, 0.62, 2.4]} /><meshStandardMaterial color="#3a2414" /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.035, 0, 0]} rotation-y={s * Math.PI / 2}><planeGeometry args={[2.36, 0.58]} /><meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={neon ? 1.6 : 0.9} /></mesh>)}
    </group>
    <pointLight position={[0.6, -0.3, 0]} intensity={neon ? 3 : 2} distance={6} decay={2} color={neon ? "#ff7a6a" : "#ffc878"} />
  </group>);
};
