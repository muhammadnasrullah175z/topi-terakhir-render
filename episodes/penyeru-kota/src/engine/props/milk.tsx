import React, { useMemo } from "react";
import * as THREE from "three";
import { grain } from "./textures";
import { mulberry32 } from "../random";
import { ease } from "../easing";
import { Horse2D, useSignTexture } from "./ice";
import type { Vec3 } from "../../types";

/**
 * Milk round props (docs/research.md R1–R10). All deterministic from t (shot-local seconds) and seed.
 * Bottle: lathe-turned quart bottle (0.24 m), milk body + clear glass shell + foil/cardboard cap; empty = glass only.
 */
const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / Math.max(1e-4, b - a)));
const useBottleGeo = () => useMemo(() => {
  const pts = [[0, 0], [0.043, 0], [0.047, 0.01], [0.047, 0.14], [0.04, 0.17], [0.024, 0.205], [0.022, 0.228], [0.026, 0.236], [0.026, 0.24], [0, 0.24]].map(([x, y]) => new THREE.Vector2(x, y));
  const shell = new THREE.LatheGeometry(pts, 20);
  const milk = new THREE.LatheGeometry(pts.map((v) => new THREE.Vector2(Math.max(0, v.x - 0.003), Math.min(v.y, 0.205))), 20);
  return { shell, milk };
}, []);
export const MilkBottle: React.FC<{ p: Vec3; full?: boolean; cap?: string; tilt?: number; rotY?: number; s?: number }> = ({ p, full = true, cap = "#c8322a", tilt = 0, rotY = 0, s = 1 }) => {
  const g = useBottleGeo();
  return (<group position={p} rotation={[0, rotY, tilt]} scale={s}>
    {full && <mesh geometry={g.milk} castShadow><meshStandardMaterial color="#f7f5ee" roughness={0.35} /></mesh>}
    <mesh geometry={g.shell} castShadow={!full}><meshPhysicalMaterial color="#e8f2f0" roughness={0.05} metalness={0} transparent opacity={full ? 0.28 : 0.42} clearcoat={1} depthWrite={false} /></mesh>
    {!full && <mesh position={[0, 0.012, 0]}><cylinderGeometry args={[0.043, 0.045, 0.018, 16]} /><meshStandardMaterial color="#f4f2ea" roughness={0.4} transparent opacity={0.85} /></mesh>}
    {full && <mesh position={[0, 0.238, 0]}><cylinderGeometry args={[0.027, 0.027, 0.006, 16]} /><meshStandardMaterial color={cap} roughness={0.4} metalness={0.3} /></mesh>}
    {/* embossed dairy band: a slightly whiter ring that catches the light */}
    <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.0485, 0.0485, 0.03, 20, 1, true]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.25} roughness={0.2} /></mesh>
  </group>);
};
/** Row / cluster of bottles on a step (empties = order signal R5) */
export const Bottles: React.FC<{ p: Vec3; n: number; full?: boolean; seed?: number; spacing?: number; rotY?: number }> = ({ p, n, full = true, seed = 3, spacing = 0.11, rotY = 0 }) => {
  const r = useMemo(() => { const g = mulberry32(seed); return Array.from({ length: n }, () => [(g() - 0.5) * 0.02, g() * 6.28] as [number, number]); }, [n, seed]);
  return <group position={p} rotation-y={rotY}>{r.map(([dz, ry], i) => <MilkBottle key={i} p={[(i - (n - 1) / 2) * spacing, 0, dz]} full={full} rotY={ry} />)}</group>;
};
/** Wire crate (galvanised) holding up to 12 bottles; `take` removes bottles one by one at the listed shot times */
export const MilkCrate: React.FC<{ p: Vec3; t: number; n?: number; take?: number[]; rotY?: number; wood?: boolean }> = ({ p, t, n = 12, take = [], rotY = 0, wood }) => {
  const left = n - take.filter((x) => t >= x).length;
  const W = 0.46, D = 0.35, H = 0.27; const wire = <meshStandardMaterial color={wood ? "#8a6a42" : "#9aa0a4"} metalness={wood ? 0 : 0.8} roughness={wood ? 0.8 : 0.35} />;
  return (<group position={p} rotation-y={rotY}>
    {wood ? <>{[-1, 1].map((s) => <mesh key={s} position={[s * W / 2, H / 2, 0]} castShadow><boxGeometry args={[0.018, H, D]} />{wire}</mesh>)}
      {[-1, 1].map((s) => <mesh key={`z${s}`} position={[0, H * 0.35, s * D / 2]} castShadow><boxGeometry args={[W, H * 0.7, 0.014]} />{wire}</mesh>)}
      <mesh position={[0, 0.008, 0]} receiveShadow><boxGeometry args={[W, 0.016, D]} />{wire}</mesh></>
      : <>{[0.01, H * 0.5, H].map((y) => [-1, 1].map((s) => <group key={`${y}${s}`}>
        <mesh position={[0, y, s * D / 2]}><boxGeometry args={[W, 0.008, 0.008]} />{wire}</mesh>
        <mesh position={[s * W / 2, y, 0]}><boxGeometry args={[0.008, 0.008, D]} />{wire}</mesh></group>))}
        {[-1, 1].map((sx) => [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} position={[sx * W / 2, H / 2, sz * D / 2]} castShadow><boxGeometry args={[0.01, H, 0.01]} />{wire}</mesh>))}
        {[-0.115, 0, 0.115].map((x) => <mesh key={x} position={[x, 0.01, 0]}><boxGeometry args={[0.006, 0.006, D]} />{wire}</mesh>)}
        <mesh position={[0, H + 0.05, 0]} castShadow><boxGeometry args={[0.16, 0.02, 0.02]} />{wire}</mesh></>}
    {Array.from({ length: left }, (_, i) => <MilkBottle key={i} p={[-W / 2 + 0.06 + (i % 4) * 0.112, 0.015, -D / 2 + 0.06 + Math.floor(i / 4) * 0.115]} cap={i % 5 === 3 ? "#2a6ab8" : "#c8322a"} />)}
  </group>);
};
/** Insulated porch milk box (R5): galvanised, embossed lid; lid opens over `open` = [start, end] and closes at `close` */
export const MilkBox: React.FC<{ p: Vec3; t: number; open?: [number, number]; close?: number; rotY?: number; label?: string; inside?: number }> = ({ p, t, open, close, rotY = 0, label = "MILK", inside = 0 }) => {
  const tex = useSignTexture(label, "#b8bec2", "#3a4046", 512, 128);
  const o = open ? ease("easeOutCubic", ramp(t, open[0], open[1])) * (close !== undefined ? 1 - ease("easeInCubic", ramp(t, close, close + 0.3)) : 1) : 0;
  return (<group position={p} rotation-y={rotY}>
    <mesh position={[0, 0.17, 0]} castShadow receiveShadow><boxGeometry args={[0.36, 0.34, 0.28]} /><meshStandardMaterial color="#b8bec2" metalness={0.7} roughness={0.38} /></mesh>
    <mesh position={[0, 0.2, 0.141]}><planeGeometry args={[0.3, 0.075]} /><meshStandardMaterial map={tex} metalness={0.5} roughness={0.4} /></mesh>
    <group position={[0, 0.34, -0.14]} rotation-x={-o * 1.9}>
      <mesh position={[0, 0.012, 0.14]} castShadow><boxGeometry args={[0.38, 0.025, 0.3]} /><meshStandardMaterial color="#c4cacd" metalness={0.75} roughness={0.32} /></mesh>
    </group>
    {Array.from({ length: inside }, (_, i) => <MilkBottle key={i} p={[-0.08 + i * 0.11, 0.01, 0]} />)}
  </group>);
};
/** 1884 dip can (40-quart, R1) with a long-handled ladle that dips over `dip` = [start, end] */
export const DipCan: React.FC<{ p: Vec3; t: number; dip?: [number, number]; s?: number; lidOff?: boolean }> = ({ p, t, dip, s = 1, lidOff = true }) => {
  const u = dip ? ramp(t, dip[0], dip[1]) : 0; const arc = Math.sin(u * Math.PI);
  return (<group position={p} scale={s}>
    <mesh position={[0, 0.3, 0]} castShadow receiveShadow><cylinderGeometry args={[0.17, 0.2, 0.6, 24]} /><meshStandardMaterial color="#aab0b2" metalness={0.85} roughness={0.3} /></mesh>
    <mesh position={[0, 0.66, 0]} castShadow><cylinderGeometry args={[0.1, 0.17, 0.12, 24, 1, true]} /><meshStandardMaterial color="#b4babc" metalness={0.85} roughness={0.3} side={THREE.DoubleSide} /></mesh>
    {[-1, 1].map((k) => <mesh key={k} position={[k * 0.19, 0.5, 0]} rotation-z={Math.PI / 2}><torusGeometry args={[0.04, 0.008, 6, 12, Math.PI]} /><meshStandardMaterial color="#8a9092" metalness={0.8} /></mesh>)}
    {[0.12, 0.48].map((y) => <mesh key={y} position={[0, y, 0]}><torusGeometry args={[0.195 - y * 0.05, 0.008, 6, 28]} /><meshStandardMaterial color="#7e8486" metalness={0.8} /></mesh>)}
    {lidOff && <mesh position={[0, 0.715, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.095, 24]} /><meshStandardMaterial color="#f4f1e8" roughness={0.3} /></mesh>}
    {dip && <group position={[0.02, 0.72 + arc * 0.25, 0]} rotation-z={-0.5 + arc * 0.4}>
      <mesh position={[0.25, 0.12, 0]} rotation-z={-1.1} castShadow><cylinderGeometry args={[0.008, 0.008, 0.6, 6]} /><meshStandardMaterial color="#9aa0a2" metalness={0.8} /></mesh>
      <mesh position={[0, -0.02, 0]} castShadow><cylinderGeometry args={[0.05, 0.04, 0.07, 14]} /><meshStandardMaterial color="#aab0b2" metalness={0.85} roughness={0.3} /></mesh>
    </group>}
  </group>);
};
/** Rag doll (R2): falls from p along an arc into the can top at `drop`; fished out (rises) at `fish` */
export const Doll: React.FC<{ p: Vec3; to: Vec3; t: number; drop: [number, number]; fish?: [number, number] }> = ({ p, to, t, drop, fish }) => {
  const u = ease("easeInCubic", ramp(t, drop[0], drop[1])); const f = fish ? ease("easeOutCubic", ramp(t, fish[0], fish[1])) : 0;
  const x = p[0] + (to[0] - p[0]) * u, z = p[2] + (to[2] - p[2]) * u; const y = p[1] + (to[1] - p[1]) * u + Math.sin(u * Math.PI) * 0.18 - (u >= 1 && f === 0 ? 0.06 : 0) + f * 0.45;
  const wet = u >= 1 ? 1 : 0;
  return (<group position={[x, y, z]} rotation={[u * 2.4, 0, u * 1.2 - f * 1.0]}>
    <mesh castShadow><sphereGeometry args={[0.035, 12, 10]} /><meshStandardMaterial color={wet ? "#e6dccb" : "#e8c9a8"} roughness={0.9} /></mesh>
    <mesh position={[0, -0.07, 0]} castShadow><capsuleGeometry args={[0.03, 0.06, 4, 8]} /><meshStandardMaterial color="#b0403a" roughness={0.95} /></mesh>
    {[-1, 1].map((k) => <mesh key={k} position={[k * 0.04, -0.06, 0]} rotation-z={k * 0.8} castShadow><capsuleGeometry args={[0.01, 0.05, 4, 6]} /><meshStandardMaterial color="#e8c9a8" /></mesh>)}
    {[-1, 1].map((k) => <mesh key={`l${k}`} position={[k * 0.015, -0.13, 0]} castShadow><capsuleGeometry args={[0.011, 0.05, 4, 6]} /><meshStandardMaterial color="#3a3a5a" /></mesh>)}
    <mesh position={[0, 0.03, 0]}><sphereGeometry args={[0.037, 10, 6, 0, Math.PI * 2, 0, 1.2]} /><meshStandardMaterial color="#8a5a2a" roughness={1} /></mesh>
    {wet > 0 && <mesh position={[0, -0.16, 0]}><sphereGeometry args={[0.008, 6, 6]} /><meshStandardMaterial color="#ffffff" roughness={0.2} /></mesh>}
  </group>);
};
/** Horse-drawn milk wagon (R4): box van with the dairy name, a Horse2D in front; drives p → to over span (shot-local s).
 *  stopAt: the horse halts by itself (no reins pulled) at this fraction of the span; rotY = heading (wagon faces +x at 0). */
export const MilkWagon: React.FC<{ p: Vec3; to?: Vec3; t: number; span?: [number, number]; rotY?: number; name?: string; era?: string; truck?: boolean }> = ({ p, to, t, span = [0, 1], rotY = 0, name = "MEADOW DAIRY", era = "1930", truck }) => {
  const tex = useSignTexture(name, era === "1884" ? "#5a2a1e" : "#f2efe6", era === "1884" ? "#f0d890" : "#1d4a7a", 1024, 160);
  const u = to ? ease("easeInOutCubic", ramp(t, span[0], span[1])) : 0; const q = to ? p.map((v, i) => v + (to[i] - v) * u) : p;
  const moving = to ? u > 0.001 && u < 0.999 : false; const wheel = (to ? Math.hypot(to[0] - p[0], to[2] - p[2]) * u : 0) / 0.45;
  const body = era === "1884" ? "#6a3a22" : "#f2efe6";
  return (<group position={q as Vec3} rotation-y={rotY}>
    {/* van body */}
    <mesh position={[0, 1.25, 0]} castShadow receiveShadow><boxGeometry args={[2.4, 1.3, 1.45]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color={body} roughness={0.55} /></mesh>
    <mesh position={[0, 1.95, 0]} castShadow><cylinderGeometry args={[0.78, 0.78, 2.5, 20, 1, false, -Math.PI / 2, Math.PI]} /><meshStandardMaterial color={era === "1884" ? "#3a2014" : "#e2ddd0"} roughness={0.6} /></mesh>
    {[1, -1].map((s) => <mesh key={s} position={[0, 1.35, s * 0.731]} rotation-y={s > 0 ? 0 : Math.PI}><planeGeometry args={[2.1, 0.33]} /><meshStandardMaterial map={tex} roughness={0.5} /></mesh>)}
    <mesh position={[0, 0.82, 0]} castShadow><boxGeometry args={[2.5, 0.08, 1.5]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#2a2220" /></mesh>
    {/* driver step-through door + open front with a hanging lantern */}
    <mesh position={[1.21, 1.25, 0]}><planeGeometry args={[0.02, 0.02]} /><meshStandardMaterial color="#000" /></mesh>
    <mesh position={[1.22, 1.3, 0.35]} rotation-y={Math.PI / 2}><planeGeometry args={[0.55, 0.9]} /><meshStandardMaterial color="#1a1612" /></mesh>
    <group position={[1.28, 1.6, -0.55]}><mesh><boxGeometry args={[0.1, 0.16, 0.1]} /><meshStandardMaterial color="#2a2a2a" metalness={0.6} /></mesh>
      <mesh position={[0, 0, 0]}><sphereGeometry args={[0.04, 8, 6]} /><meshStandardMaterial color="#fff2c0" emissive="#ffb050" emissiveIntensity={era === "1884" ? 0 : 3} /></mesh>
      {era !== "1884" && <pointLight intensity={0.9} distance={4} decay={2} color="#ffbf70" />}</group>
    {/* crates stacked inside the open front + on the tail board */}
    <MilkCrate p={[0.75, 0.86, -0.3]} t={0} n={12} /><MilkCrate p={[0.75, 1.15, -0.3]} t={0} n={12} />
    {era === "1884" && <><DipCan p={[-0.6, 0.86, 0.35]} t={0} s={0.9} /><DipCan p={[-0.6, 0.86, -0.35]} t={0} s={0.9} /></>}
    {/* wheels: spoked, turning with the distance travelled */}
    {[[-0.8, 0.78], [-0.8, -0.78], [0.8, 0.78], [0.8, -0.78]].map(([x, z], k) => <group key={k} position={[x, 0.45, z]} rotation-z={-wheel}>
      <mesh rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.43, 0.035, 8, 28]} /><meshStandardMaterial color="#2a2018" roughness={0.7} /></mesh>
      {Array.from({ length: 8 }, (_, s) => <mesh key={s} rotation-z={(s * Math.PI) / 8}><boxGeometry args={[0.86, 0.025, 0.025]} /><meshStandardMaterial color={era === "1884" ? "#b8402a" : "#c8a040"} /></mesh>)}
      <mesh rotation-x={Math.PI / 2}><cylinderGeometry args={[0.06, 0.06, 0.1, 12]} /><meshStandardMaterial color="#3a3a3a" metalness={0.6} /></mesh>
    </group>)}
    {/* shafts to the horse */}
    {[0.35, -0.35].map((z) => <mesh key={z} position={[1.9, 0.95, z]} rotation-z={0.06}><boxGeometry args={[1.6, 0.04, 0.04]} /><meshStandardMaterial color="#5a3a22" /></mesh>)}
    {!truck && <Horse2D p={[2.75, 0, 0]} t={t} walking={moving} dir={1} h={1.7} />}
  </group>);
};
/** Window order card (R5): cardboard card behind a window pane, the requested number on top */
export const OrderCard: React.FC<{ p: Vec3; text: string; rotY?: number; t: number; flipAt?: number }> = ({ p, text, rotY = 0, t, flipAt }) => {
  const tex = useSignTexture(text, "#f2e2a8", "#8a2a1e", 512, 512);
  const f = flipAt !== undefined ? ease("easeOutBack", ramp(t, flipAt, flipAt + 0.35)) : 1;
  return (<group position={p} rotation-y={rotY}><group rotation-z={(1 - f) * 0.5} scale={[1, 0.3 + 0.7 * f, 1]}>
    <mesh castShadow><planeGeometry args={[0.32, 0.32]} /><meshStandardMaterial map={tex} roughness={0.85} side={THREE.DoubleSide} /></mesh></group></group>);
};
/** Paper milk carton (gable top, Pure-Pak style R9) */
export const Carton: React.FC<{ p: Vec3; rotY?: number; color?: string; s?: number }> = ({ p, rotY = 0, color = "#2a6ab8", s = 1 }) => (
  <group position={p} rotation-y={rotY} scale={s}>
    <mesh position={[0, 0.1, 0]} castShadow><boxGeometry args={[0.075, 0.2, 0.075]} /><meshStandardMaterial color="#f4f1ea" roughness={0.6} /></mesh>
    <mesh position={[0, 0.12, 0.0381]}><planeGeometry args={[0.072, 0.07]} /><meshStandardMaterial color={color} roughness={0.6} /></mesh>
    <mesh position={[0, 0.215, 0]} rotation-y={Math.PI / 4} castShadow><coneGeometry args={[0.053, 0.04, 4]} /><meshStandardMaterial color="#efece4" roughness={0.6} /></mesh>
    <mesh position={[0, 0.245, 0]} castShadow><boxGeometry args={[0.075, 0.02, 0.006]} /><meshStandardMaterial color="#efece4" /></mesh>
  </group>);
/** 1950s family car (sedan) parked or driving p → to */
export const Car50s: React.FC<{ p: Vec3; to?: Vec3; t: number; span?: [number, number]; rotY?: number; color?: string }> = ({ p, to, t, span = [0, 1], rotY = 0, color = "#7ab0b8" }) => {
  const u = to ? ease("easeInOutCubic", ramp(t, span[0], span[1])) : 0; const q = to ? p.map((v, i) => v + (to[i] - v) * u) : p;
  return (<group position={q as Vec3} rotation-y={rotY}>
    <mesh position={[0, 0.55, 0]} castShadow receiveShadow><boxGeometry args={[4.6, 0.55, 1.8]} /><meshPhysicalMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color={color} roughness={0.25} clearcoat={1} metalness={0.3} /></mesh>
    <mesh position={[-0.2, 1.05, 0]} castShadow><boxGeometry args={[2.3, 0.5, 1.6]} /><meshPhysicalMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color={color} roughness={0.25} clearcoat={1} metalness={0.3} /></mesh>
    {[1, -1].map((s) => <mesh key={s} position={[-0.2, 1.06, s * 0.805]}><planeGeometry args={[2.0, 0.38]} /><meshStandardMaterial color="#1a2430" roughness={0.1} metalness={0.6} /></mesh>)}
    <mesh position={[2.31, 0.5, 0]}><boxGeometry args={[0.04, 0.22, 1.6]} /><meshStandardMaterial color="#d8dcdf" metalness={0.95} roughness={0.15} /></mesh>
    <mesh position={[0, 0.32, 0]}><boxGeometry args={[4.7, 0.08, 1.85]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#d8dcdf" metalness={0.95} roughness={0.15} /></mesh>
    {[[-1.5, 0.85], [-1.5, -0.85], [1.4, 0.85], [1.4, -0.85]].map(([x, z], k) => <mesh key={k} position={[x, 0.34, z]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.34, 0.34, 0.22, 20]} /><meshStandardMaterial color="#141414" roughness={0.8} /></mesh>)}
    {[[2.3, 0.62, 0.65], [2.3, 0.62, -0.65]].map((v, k) => <mesh key={k} position={v as Vec3}><sphereGeometry args={[0.1, 10, 8]} /><meshStandardMaterial color="#fff6d8" emissive="#fff0c0" emissiveIntensity={0.6} /></mesh>)}
  </group>);
};
/** Hand bell (town crier teaser R11): swings over ring = [start, end] */
export const HandBell: React.FC<{ p: Vec3; t: number; ring?: [number, number] }> = ({ p, t, ring }) => {
  const on = ring && t >= ring[0] && t <= ring[1]; const a = on ? Math.sin((t - ring![0]) * 18) * 0.7 : 0;
  return (<group position={p} rotation-z={a}>
    <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.018, 0.022, 0.14, 10]} /><meshStandardMaterial color="#3a2414" roughness={0.6} /></mesh>
    <mesh castShadow><coneGeometry args={[0.07, 0.11, 20, 1, true]} /><meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.25} side={THREE.DoubleSide} /></mesh>
  </group>);
};
