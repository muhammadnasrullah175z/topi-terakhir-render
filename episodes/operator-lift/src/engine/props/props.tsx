import React, { useMemo } from "react";
import * as THREE from "three";
import { grain } from "./textures";
import { fbm2, mulberry32 } from "../random";
import type { Vec3 } from "../../types";

/** Shared, deterministic set-dressing props (guides/05). Carried over from penyala-lampu-gas; TerraceHouse gained floors/railings/aerial for the mill town. */

/** Stone material with per-vertex colour noise so blocks never look flat. */
export const useStoneGeometry = (w: number, h: number, d: number, seed: number, base = [0.08, 0.14, 0.42]) => useMemo(() => {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w * 2)), Math.max(1, Math.round(h * 2)), Math.max(1, Math.round(d * 2)));
  const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = fbm2(x * 0.9 + seed, z * 0.9 + y * 1.3);
    const course = Math.abs(Math.sin((y + seed) * 3.1)) < 0.08 ? -0.12 : 0; // mortar lines
    c.setHSL(base[0] + n * 0.03, base[1], base[2] - 0.12 + n * 0.22 + course); cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); return g;
}, [w, h, d, seed]);

export const StoneBlock: React.FC<{ p: Vec3; s: Vec3; seed: number; base?: number[] }> = ({ p, s, seed, base }) => {
  const g = useStoneGeometry(s[0], s[1], s[2], seed, base);
  return <mesh geometry={g} position={p} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.92} /></mesh>;
};

export const Crate: React.FC<{ p: Vec3; s?: number; r?: number }> = ({ p, s = 0.7, r = 0 }) => (
  <group position={[p[0], p[1] + s / 2, p[2]]} rotation-y={r}>
    <mesh castShadow receiveShadow><boxGeometry args={[s, s, s]} /><meshStandardMaterial color="#9b7446" roughness={0.9} /></mesh>
    {[-1, 1].map((k) => <mesh key={k} position={[0, k * s * 0.42, 0]}><boxGeometry args={[s + 0.02, s * 0.1, s + 0.02]} /><meshStandardMaterial color="#6e4f2c" /></mesh>)}
  </group>
);

export const Barrel: React.FC<{ p: Vec3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh castShadow receiveShadow position={[0, 0.45, 0]}><cylinderGeometry args={[0.32, 0.32, 0.9, 16]} /><meshStandardMaterial color="#8a5f36" roughness={0.85} /></mesh>
    {[0.15, 0.75].map((y) => <mesh key={y} position={[0, y, 0]}><torusGeometry args={[0.33, 0.025, 6, 20]} /><meshStandardMaterial color="#3a3a3a" metalness={0.4} /></mesh>)}
  </group>
);

/** Low-poly scatter rocks / clods. */
export const Scatter: React.FC<{ seed: number; n: number; area: [number, number, number, number]; y?: (x: number, z: number) => number; color?: string; size?: [number, number] }> = ({ seed, n, area, y = () => 0, color = "#8c8577", size = [0.05, 0.25] }) => {
  const items = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => { const x = area[0] + r() * (area[1] - area[0]), z = area[2] + r() * (area[3] - area[2]); return { x, z, s: size[0] + r() * (size[1] - size[0]), ry: r() * 6 }; }); }, [seed, n, area, size]);
  return <>{items.map((k, i) => <mesh key={i} castShadow receiveShadow position={[k.x, y(k.x, k.z) + k.s * 0.4, k.z]} rotation-y={k.ry} scale={k.s}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color={color} roughness={1} flatShading /></mesh>)}</>;
};

/** Floating dust / embers, positions a pure function of (seed, t). */
export const Motes: React.FC<{ seed: number; t: number; n?: number; box: [number, number, number]; center?: Vec3; color?: string; size?: number; rise?: number }> = ({ seed, t, n = 120, box, center = [0, 0, 0], color = "#ffe2b0", size = 0.02, rise = 0.05 }) => {
  const base = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => [r(), r(), r(), r() * 6.28] as const); }, [seed, n]);
  const geo = useMemo(() => {
    const arr = new Float32Array(n * 3);
    base.forEach(([a, b, c, ph], i) => {
      arr[i * 3] = center[0] + (a - 0.5) * box[0] + Math.sin(t * 0.4 + ph) * 0.15;
      arr[i * 3 + 1] = center[1] + ((((b + t * rise / box[1]) % 1) + 1) % 1) * box[1]; // wraps for falling snow too
      arr[i * 3 + 2] = center[2] + (c - 0.5) * box[2] + Math.cos(t * 0.3 + ph) * 0.15;
    });
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(arr, 3)); return g;
  }, [base, t, n, box, center, rise]);
  return <points geometry={geo}><pointsMaterial color={color} size={size} transparent opacity={0.7} depthWrite={false} /></points>;
};

/** Smooth 0..1 ramp. */
export const ramp = (t: number, a: number, b: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

/** Gas flame level for a lamp: ignites at `on` (flare overshoot), dies at `off` (episode or shot time, caller decides). */
export const flameLevel = (t: number, on?: number, off?: number) => {
  if (on === undefined || t < on) return 0;
  const up = ramp(t, on, on + 0.35); const flare = Math.max(0, Math.sin(Math.min(1, (t - on) / 0.5) * Math.PI)) * 0.6;
  const down = off !== undefined ? 1 - ramp(t, off, off + 0.6) : 1;
  return Math.max(0, (up + flare) * down);
};

/**
 * Victorian cast-iron gas street lamp (research R4/R5: ladder bar under the lantern).
 * Lantern centre at y = 3.05; ladder crossbar ("palang") at y = 2.55 along X.
 * level 0 = dark, 1 = burning (flare can exceed 1). light = mount a real point light.
 */
export const GasLamp: React.FC<{ p: Vec3; level: number; t: number; light?: boolean; timer?: boolean; seed?: number }> = ({ p, level, t, light = true, timer = false, seed = 0 }) => {
  const f = level * (1 + 0.05 * Math.sin(t * 17 + seed) * Math.sin(t * 5.3 + seed * 2));
  const iron = <meshStandardMaterial color="#1f2a26" roughness={0.45} metalness={0.6} />;
  return (
    <group position={p}>
      <mesh castShadow receiveShadow position={[0, 0.25, 0]}><cylinderGeometry args={[0.16, 0.2, 0.5, 12]} />{iron}</mesh>
      <mesh castShadow position={[0, 0.55, 0]}><torusGeometry args={[0.13, 0.03, 6, 16]} />{iron}</mesh>
      <mesh castShadow position={[0, 1.6, 0]}><cylinderGeometry args={[0.055, 0.085, 2.2, 12]} />{iron}</mesh>
      <mesh castShadow position={[0, 2.55, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.022, 0.022, 0.72, 8]} />{iron}</mesh>
      {[-1, 1].map((s) => <mesh key={s} castShadow position={[s * 0.36, 2.55, 0]}><sphereGeometry args={[0.035, 8, 8]} />{iron}</mesh>)}
      <mesh castShadow position={[0, 2.78, 0]}><cylinderGeometry args={[0.1, 0.06, 0.12, 8]} />{iron}</mesh>
      {/* four-sided glass lantern, tapered */}
      <mesh position={[0, 3.05, 0]} rotation-y={Math.PI / 4}>
        <cylinderGeometry args={[0.24, 0.16, 0.42, 4, 1, true]} />
        <meshStandardMaterial color={level > 0.05 ? "#fff1c4" : "#7d8b8a"} emissive="#ffc65a" emissiveIntensity={1.6 * f} transparent opacity={level > 0.05 ? 0.92 : 0.45} roughness={0.1} metalness={0.1} side={THREE.DoubleSide} toneMapped={level < 0.05} />
      </mesh>
      {[0, 1, 2, 3].map((k) => <mesh key={k} castShadow position={[Math.cos(k * Math.PI / 2) * 0.2, 3.05, Math.sin(k * Math.PI / 2) * 0.2]} rotation-z={0}><boxGeometry args={[0.025, 0.44, 0.025]} />{iron}</mesh>)}
      <mesh castShadow position={[0, 3.34, 0]} rotation-y={Math.PI / 4}><coneGeometry args={[0.3, 0.2, 4]} />{iron}</mesh>
      <mesh castShadow position={[0, 3.5, 0]}><sphereGeometry args={[0.05, 8, 8]} />{iron}</mesh>
      {/* the flame itself */}
      <mesh position={[0, 3.0, 0]} scale={[1, 0.6 + 0.6 * Math.min(1.4, f), 1]}><sphereGeometry args={[0.055, 12, 10]} /><meshBasicMaterial color="#fff6d8" transparent opacity={Math.min(1, f * 1.5)} toneMapped={false} /></mesh>
      {/* gas tap under the lantern */}
      <mesh position={[0.07, 2.84, 0.04]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.012, 0.012, 0.12, 6]} /><meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} /></mesh>
      {timer && <ClockTimer p={[0, 2.25, 0.08]} t={t} trigger={undefined} />}
      {light && <pointLight position={[0, 3.0, 0]} intensity={9 * f} distance={11} decay={1.8} color="#ffb85a" />}
      {/* soft halo in fog */}
      {level > 0.02 && <mesh position={[0, 3.05, 0]}><sphereGeometry args={[0.7, 16, 12]} /><meshBasicMaterial color="#ffb860" transparent opacity={0.12 * Math.min(1.3, f)} depthWrite={false} toneMapped={false} /></mesh>}
    </group>
  );
};

/** Brass clockwork gas controller (research R6): dial, hand sweeping to the trigger, wound-spring drum. */
export const ClockTimer: React.FC<{ p: Vec3; t: number; trigger?: number; scale?: number }> = ({ p, t, trigger, scale = 1 }) => {
  const ang = trigger === undefined ? t * 0.2 : -Math.PI * 0.5 + Math.min(0, t - trigger) * 0.9; // hand reaches 12 o'clock at trigger
  const tick = Math.floor(t * 4) / 4;
  return (
    <group position={p} scale={scale}>
      <mesh castShadow><boxGeometry args={[0.16, 0.2, 0.08]} /><meshStandardMaterial color="#a8823a" metalness={0.85} roughness={0.32} /></mesh>
      <mesh position={[0, 0.02, 0.041]}><circleGeometry args={[0.06, 32]} /><meshStandardMaterial color="#f2ead5" roughness={0.6} /></mesh>
      {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[Math.cos(k * Math.PI / 6) * 0.05, 0.02 + Math.sin(k * Math.PI / 6) * 0.05, 0.043]}><boxGeometry args={[0.006, 0.006, 0.002]} /><meshBasicMaterial color="#222" /></mesh>)}
      <mesh position={[0, 0.02, 0.045]} rotation-z={trigger === undefined ? -tick : ang + Math.PI / 2}><boxGeometry args={[0.004, 0.05, 0.002]} /><meshBasicMaterial color="#111" /></mesh>
      <mesh position={[0, -0.07, 0.045]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.018, 0.018, 0.012, 12]} /><meshStandardMaterial color="#6e5a28" metalness={0.8} roughness={0.3} /></mesh>
    </group>
  );
};

/** Wooden lamplighter's ladder: base at p, top resting at `top`. */
export const Ladder3D: React.FC<{ p: Vec3; top: Vec3 }> = ({ p, top }) => {
  const a = new THREE.Vector3(...p), b = new THREE.Vector3(...top); const len = a.distanceTo(b);
  const mid = a.clone().add(b).multiplyScalar(0.5); const dir = b.clone().sub(a).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const wood = <meshStandardMaterial color="#9c6f3e" roughness={0.85} />;
  return (
    <group position={mid} quaternion={q}>
      {[-0.17, 0.17].map((x) => <mesh key={x} castShadow position={[x, 0, 0]}><boxGeometry args={[0.05, len, 0.05]} />{wood}</mesh>)}
      {Array.from({ length: Math.floor(len / 0.3) }, (_, k) => <mesh key={k} castShadow position={[0, -len / 2 + 0.2 + k * 0.3, 0]}><boxGeometry args={[0.34, 0.03, 0.03]} />{wood}</mesh>)}
    </group>
  );
};

/** Electric arc lamp (research R7): tall pole, opal globe, cold white light that switches on at `on`. */
export const ArcLamp: React.FC<{ p: Vec3; t: number; on?: number }> = ({ p, t, on = 0 }) => {
  const k = ramp(t, on, on + 0.15) * (1 + 0.04 * Math.sin(t * 50));
  return (
    <group position={p}>
      <mesh castShadow position={[0, 0.3, 0]}><cylinderGeometry args={[0.2, 0.28, 0.6, 10]} /><meshStandardMaterial color="#2a2d33" metalness={0.6} roughness={0.4} /></mesh>
      <mesh castShadow position={[0, 3.2, 0]}><cylinderGeometry args={[0.07, 0.11, 5.4, 10]} /><meshStandardMaterial color="#2a2d33" metalness={0.6} roughness={0.4} /></mesh>
      <mesh castShadow position={[0.45, 5.9, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.04, 0.04, 0.95, 8]} /><meshStandardMaterial color="#2a2d33" metalness={0.6} /></mesh>
      <mesh position={[0.9, 5.55, 0]}><sphereGeometry args={[0.26, 20, 16]} /><meshStandardMaterial color="#e8f0ff" emissive="#dfe9ff" emissiveIntensity={3 * k} toneMapped={k < 0.05} /></mesh>
      <mesh position={[0.9, 5.85, 0]}><coneGeometry args={[0.3, 0.22, 12]} /><meshStandardMaterial color="#2a2d33" metalness={0.6} /></mesh>
      <pointLight position={[0.9, 5.4, 0]} intensity={40 * k} distance={26} decay={1.6} color="#dce8ff" />
      {k > 0.02 && <mesh position={[0.9, 5.55, 0]}><sphereGeometry args={[1.6, 16, 12]} /><meshBasicMaterial color="#cfe0ff" transparent opacity={0.1 * k} depthWrite={false} toneMapped={false} /></mesh>}
    </group>
  );
};

/** Chimney smoke: seeded puffs rising and drifting, pure function of t. */
export const Smoke: React.FC<{ p: Vec3; t: number; seed: number; n?: number; color?: string }> = ({ p, t, seed, n = 7, color = "#6d6a72" }) => {
  const base = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, () => [r(), r()] as const); }, [seed, n]);
  return <group position={p}>{base.map(([a, b], i) => { const u = ((t * 0.12 + a) % 1); return (
    <mesh key={i} position={[u * 1.8 + Math.sin(t + b * 6) * 0.15, u * 3.2, (b - 0.5) * 0.4]} scale={0.25 + u * 0.9}>
      <sphereGeometry args={[0.5, 10, 8]} /><meshStandardMaterial color={color} transparent opacity={0.35 * (1 - u)} depthWrite={false} roughness={1} />
    </mesh>); })}</group>;
};

/** Brick for walls: vertex-coloured box with course lines and per-brick noise. */
export const useBrickGeometry = (w: number, h: number, d: number, seed: number, hue: number) => useMemo(() => {
  const g = new THREE.BoxGeometry(w, h, d, Math.max(1, Math.round(w * 8)), Math.max(1, Math.round(h * 12)), 1);
  const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i); const row = Math.floor((y + 50) * 13); const off = row % 2 ? 0.11 : 0;
    const brick = Math.floor((x + 50 + off) * 4.5) * 31 + row * 17 + seed;
    const n = (Math.sin(brick * 12.9898) * 43758.5453) % 1; const nn = n - Math.floor(n);
    const mortar = Math.abs(((y + 50) * 13) % 1) < 0.14 ? 0.1 : 0;
    c.setHSL(hue + nn * 0.02, 0.45 - mortar * 2, 0.27 + nn * 0.08 + mortar); cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); return g;
}, [w, h, d, seed, hue]);

/**
 * Georgian/Victorian terraced house, facade facing +Z in local space (rotate for the other side).
 * width w, 3 storeys, sash windows (warm when lit), door with fanlight, steps, iron railings, chimney + pots.
 */
export const TerraceHouse: React.FC<{ p: Vec3; w: number; seed: number; rotY?: number; lit: number; candles?: boolean; t: number; smoke?: boolean; floors?: 2 | 3; railings?: boolean; aerial?: boolean }> = ({ p, w, seed, rotY = 0, lit, candles = false, t, smoke = true, floors = 3, railings = true, aerial = false }) => {
  const r = useMemo(() => mulberry32(seed * 13 + 1), [seed]);
  const cfg = useMemo(() => ({ hue: 0.02 + r() * 0.04, h: floors === 2 ? 6.1 + r() * 0.5 : 9 + r() * 2.2, door: ["#1d3b2a", "#5a1f1f", "#1c2433", "#2b2b2b"][Math.floor(r() * 4)], winLit: Array.from({ length: 9 }, () => r()), stucco: r() > 0.6 }), [r]);
  const bg = useBrickGeometry(w, cfg.h, 0.4, seed, cfg.hue);
  const winW = 0.85, winH = 1.5;
  return (
    <group position={p} rotation-y={rotY}>
      <mesh geometry={bg} position={[0, cfg.h / 2, -0.2]} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.92} /></mesh>
      <mesh position={[0, cfg.h / 2, -3]} castShadow><boxGeometry args={[w, cfg.h, 5.4]} /><meshStandardMaterial color="#4a2e24" roughness={1} /></mesh>
      {cfg.stucco && <mesh position={[0, 1.6, 0.02]} receiveShadow><boxGeometry args={[w, 3.2, 0.06]} /><meshStandardMaterial color="#cfc6b2" roughness={0.9} /></mesh>}
      {/* cornice + parapet */}
      <mesh castShadow position={[0, cfg.h + 0.1, 0.05]}><boxGeometry args={[w + 0.05, 0.25, 0.55]} /><meshStandardMaterial color="#d8d0bd" roughness={0.8} /></mesh>
      {/* sash windows: 3 floors x 3 */}
      {Array.from({ length: floors }, (_, fl) => fl).map((fl) => [-1, 0, 1].map((col) => {
        const k = fl * 3 + col + 1; if (fl === 0 && col === -1) return null;
        const x = col * w * 0.3, y = 1.4 + fl * 3.0 + 0.4; const on = cfg.winLit[k] < lit;
        return (
          <group key={k} position={[x, y, 0.01]}>
            <mesh><boxGeometry args={[winW + 0.16, winH + 0.16, 0.06]} /><meshStandardMaterial color="#e6dfcf" roughness={0.7} /></mesh>
            <mesh position={[0, 0, 0.035]}><planeGeometry args={[winW, winH]} /><meshStandardMaterial color={on ? "#ffcf86" : "#1d2430"} emissive={on ? "#ffad4a" : "#000"} emissiveIntensity={on ? 1.1 : 0} roughness={0.15} metalness={0.2} toneMapped={!on} /></mesh>
            <mesh position={[0, 0, 0.04]}><boxGeometry args={[winW, 0.04, 0.02]} /><meshStandardMaterial color="#e6dfcf" /></mesh>
            <mesh position={[0, 0, 0.04]}><boxGeometry args={[0.03, winH, 0.02]} /><meshStandardMaterial color="#e6dfcf" /></mesh>
            <mesh position={[0, -winH / 2 - 0.1, 0.08]}><boxGeometry args={[winW + 0.3, 0.08, 0.2]} /><meshStandardMaterial color="#d8d0bd" /></mesh>
            {candles && on && fl === 0 && <mesh position={[0.2, -winH / 2 + 0.15, 0.06]}><sphereGeometry args={[0.035, 8, 8]} /><meshBasicMaterial color="#fff3c0" toneMapped={false} /></mesh>}
          </group>);
      }))}
      {/* door, fanlight, steps */}
      <group position={[-w * 0.3, 0, 0.02]}>
        <mesh position={[0, 1.15, 0]}><boxGeometry args={[1.0, 2.3, 0.08]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color={cfg.door} roughness={0.5} /></mesh>
        <mesh position={[0.32, 1.1, 0.06]}><sphereGeometry args={[0.04, 8, 8]} /><meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.3} /></mesh>
        <mesh position={[0, 2.5, 0.01]}><circleGeometry args={[0.5, 24, 0, Math.PI]} /><meshStandardMaterial color={lit > 0.3 ? "#ffcf86" : "#222a33"} emissive="#ffad4a" emissiveIntensity={lit > 0.3 ? 0.9 : 0} /></mesh>
        {[0, 1].map((s) => <mesh key={s} receiveShadow castShadow position={[0, 0.08 + s * 0.16, 0.45 - s * 0.2]}><boxGeometry args={[1.4, 0.16, 0.5]} /><meshStandardMaterial color="#b9b2a2" roughness={0.95} /></mesh>)}
      </group>
      {/* iron area railings */}
      {railings && Array.from({ length: Math.floor(w / 0.18) }, (_, k) => { const x = -w / 2 + 0.1 + k * 0.18; if (Math.abs(x + w * 0.3) < 0.75) return null;
        return <mesh key={k} castShadow position={[x, 0.5, 0.75]}><cylinderGeometry args={[0.012, 0.012, 1.0, 4]} /><meshStandardMaterial color="#141716" metalness={0.5} /></mesh>; })}
      {railings && <mesh position={[0, 0.98, 0.75]}><boxGeometry args={[w, 0.04, 0.04]} /><meshStandardMaterial color="#141716" metalness={0.5} /></mesh>}
      {/* chimney stack with pots */}
      <group position={[w * 0.35, cfg.h + 0.2, -1.2]}>
        <mesh castShadow position={[0, 0.7, 0]}><boxGeometry args={[0.9, 1.4, 0.6]} /><meshStandardMaterial color="#5e3427" roughness={0.95} /></mesh>
        {[-0.22, 0.22].map((x) => <mesh key={x} castShadow position={[x, 1.6, 0]}><cylinderGeometry args={[0.1, 0.13, 0.4, 8]} /><meshStandardMaterial color="#a0573a" roughness={0.8} /></mesh>)}
        {smoke && <Smoke p={[0.2, 1.8, 0]} t={t} seed={seed} />}
        {aerial && <group position={[-0.2, 1.4, 0]}><mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.015, 0.015, 1.6, 6]} /><meshStandardMaterial color="#9a9a9a" metalness={0.7} /></mesh><mesh position={[0, 1.5, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.01, 0.01, 1.3, 6]} /><meshStandardMaterial color="#9a9a9a" metalness={0.7} /></mesh></group>}
      </group>
      {/* slate roof */}
      <mesh castShadow position={[0, cfg.h + 0.9, -2.6]} rotation-x={-0.5}><boxGeometry args={[w, 0.12, 4.2]} /><meshStandardMaterial color="#3a3f47" roughness={0.75} /></mesh>
    </group>
  );
};
