import React, { useMemo } from "react";
import * as THREE from "three";
import { grain } from "../props/textures";
import { fbm2, mulberry32 } from "../random";
import { ArcLamp, Barrel, Crate, GasLamp, Motes, Scatter, StoneBlock, TerraceHouse, flameLevel } from "../props/props";
import type { KitProps } from "../../types";

/**
 * London / Birmingham terraced street, one component for all four locked locations (kit.json → locations):
 *   london_street (seed 7)      Victorian street at dusk, the lamplighter's round
 *   dark_london_1700s (seed 13) before gas: no lamp posts, candles in windows, mud and puddles
 *   pall_mall_1807 (seed 19)    wider street, one row of the first gas lamps, crowd space
 *   birmingham_street (seed 29) long straight street, 21 lamps for the counting montage
 * Layout: road along X, cobbles z ∈ [-3, 3], pavements z ∈ [-5.2, -3] and [3, 5.2] (flush, y = 0), curb strip.
 * House facades at z = -5.4 (facing +Z) and z = +5.4 (facing -Z), 5.2 m wide, x ∈ [-42, 42].
 * Gas lamps: north side z = -3.6 at x = LAMP_X[i] (i 0..10), south side z = +3.6 at x + 3.5 (i 11..21).
 * props: {
 *   era: "victorian" | "dark" | "pallmall",
 *   lampsLitFrom?: number            every lamp burning from this episode time
 *   ignite?: { [i]: episodeTime }    lamp i ignites at that episode time
 *   off?: { [i]: episodeTime }       lamp i is put out at that time
 *   seq?: { from: number, step: number, order?: number[] }  lamps ignite one after another (episode time)
 *   timer?: number[]                 lamps that carry a clockwork controller
 *   arc?: { x: number, z: number, on: number }[]           electric arc lamps (episode time)
 *   windows?: 0..1                   share of lit windows
 *   focusX?: number                  real point lights only for lamps within ±22 m (constant per shot)
 *   hideLamp?: number[]              lamps drawn by the shot instead (close-ups)
 * }
 */
export const streetGroundY = (_x: number, _z: number) => 0;
export const LAMP_X = Array.from({ length: 11 }, (_, i) => -35 + i * 7);
export const lampPos = (i: number): [number, number, number] => (i < 11 ? [LAMP_X[i], 0, -3.6] : [LAMP_X[i - 11] + 3.5, 0, 3.6]);

const Cobbles: React.FC<{ seed: number; dark: boolean }> = ({ seed, dark }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(110, 6, 440, 24); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); const cx = Math.floor(x * 4 + (Math.floor(z * 4) % 2) * 0.5), cz = Math.floor(z * 4);
      const n = fbm2(cx * 0.7 + seed, cz * 0.7); const gap = (Math.abs((x * 4 + (Math.floor(z * 4) % 2) * 0.5) % 1) < 0.12 || Math.abs((z * 4) % 1) < 0.12);
      const puddle = dark ? Math.max(0, fbm2(x * 0.15 + seed, z * 0.4) - 0.58) * 3 : Math.max(0, fbm2(x * 0.2 + seed, z * 0.5) - 0.66) * 2;
      p.setY(i, gap ? -0.01 : 0.008 * n - (Math.abs(z) / 3) * 0.03);
      c.setHSL(dark ? 0.08 : 0.6 - n * 0.5, dark ? 0.25 : 0.06, (gap ? 0.12 : 0.26 + n * 0.12) - puddle * 0.12); cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
  }, [seed, dark]);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial vertexColors roughness={dark ? 0.6 : 0.55} metalness={0.05} /></mesh>;
};

const Pavement: React.FC<{ z: number; seed: number }> = ({ z, seed }) => (
  <group>
    {Array.from({ length: 74 }, (_, i) => <StoneBlock key={i} p={[-55 + i * 1.5 + 0.75, -0.05, z]} s={[1.48, 0.1, 2.2]} seed={seed + i} base={[0.1, 0.06, 0.5]} />)}
    <StoneBlock p={[0, 0.03, z > 0 ? 3.05 : -3.05]} s={[110, 0.12, 0.18]} seed={seed + 99} base={[0.1, 0.05, 0.6]} />
  </group>
);

export const StreetKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const era = (props.era as string) ?? "victorian"; const dark = era === "dark";
  const ignite = (props.ignite ?? {}) as Record<string, number>; const off = (props.off ?? {}) as Record<string, number>;
  const seq = props.seq as { from: number; step: number; order?: number[] } | undefined;
  const litFrom = props.lampsLitFrom as number | undefined; const timers = new Set((props.timer ?? []) as number[]);
  const hide = new Set((props.hideLamp ?? []) as number[]); const arcs = (props.arc ?? []) as { x: number; z: number; on: number }[];
  const focus = (props.focusX as number | undefined) ?? 0; const windows = (props.windows as number | undefined) ?? 0.5;
  const lampIdx = era === "pallmall" ? Array.from({ length: 11 }, (_, i) => i) : dark ? [] : Array.from({ length: 22 }, (_, i) => i);
  const onTime = (i: number) => {
    if (ignite[String(i)] !== undefined) return ignite[String(i)];
    if (seq) { const order = seq.order ?? lampIdx; const k = order.indexOf(i); if (k >= 0) return seq.from + k * seq.step; }
    return litFrom;
  };
  const houses = useMemo(() => { const r = mulberry32(seed * 5); return Array.from({ length: 17 }, (_, i) => ({ x: -41.6 + i * 5.2, w: 5.2, s: seed * 100 + i, s2: seed * 100 + 50 + i, drop: r() })); }, [seed]);
  const zh = era === "pallmall" ? 6.4 : 5.4;
  return (
    <group>
      <Cobbles seed={seed} dark={dark} />
      <Pavement z={-4.1} seed={seed + 1} /><Pavement z={4.1} seed={seed + 2} />
      {era === "pallmall" && <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} receiveShadow><planeGeometry args={[110, 13]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#3a3530" roughness={0.9} /></mesh>}
      {houses.map((h) => <TerraceHouse key={h.s} p={[h.x, 0, -zh]} w={h.w} seed={h.s} lit={windows} candles={dark} t={t} />)}
      {houses.map((h) => <TerraceHouse key={h.s2} p={[h.x, 0, zh]} w={h.w} seed={h.s2} rotY={Math.PI} lit={windows} candles={dark} t={t} />)}
      {lampIdx.filter((i) => !hide.has(i)).map((i) => { const p = lampPos(i);
        return <GasLamp key={i} p={p} t={t} seed={i} timer={timers.has(i)} level={flameLevel(t, onTime(i), off[String(i)])} light={Math.abs(p[0] - focus) < 22} />; })}
      {arcs.map((a, i) => <ArcLamp key={`arc${i}`} p={[a.x, 0, a.z]} t={t} on={a.on} />)}
      {/* far ends: hazy terrace silhouettes and a church spire so the street never ends in void */}
      {[-1, 1].map((s) => <group key={s} position={[s * 62, 0, 0]}>
        <mesh position={[0, 7, 0]}><boxGeometry args={[6, 14, 22]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#3b3540" roughness={1} /></mesh>
        <mesh position={[s * 4, 18, 4]}><coneGeometry args={[1.6, 12, 4]} /><meshStandardMaterial color="#3b3540" roughness={1} /></mesh>
      </group>)}
      {/* set dressing: crates, barrels, a hand cart, posts, litter, horse dung */}
      {!dark && <><Crate p={[-6.5, 0, -4.6]} /><Crate p={[-6.0, 0, -4.4]} s={0.5} r={0.5} /><Barrel p={[9.5, 0, 4.7]} /><Barrel p={[10.2, 0, 4.6]} s={0.85} /></>}
      <group position={[16, 0, -4.4]} rotation-y={0.3}>
        <mesh castShadow position={[0, 0.7, 0]}><boxGeometry args={[1.6, 0.1, 0.9]} /><meshStandardMaterial color="#6e4f2c" roughness={0.9} /></mesh>
        {[-0.55, 0.55].map((z) => <mesh key={z} castShadow position={[0, 0.45, z]} rotation-x={Math.PI / 2}><torusGeometry args={[0.42, 0.04, 6, 18]} /><meshStandardMaterial color="#3e2a17" /></mesh>)}
        <mesh castShadow position={[1.2, 0.7, 0]} rotation-z={0.15}><boxGeometry args={[1.2, 0.05, 0.05]} /><meshStandardMaterial color="#6e4f2c" /></mesh>
      </group>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} castShadow position={[-30 + i * 9, 0.45, 3.2]}><cylinderGeometry args={[0.07, 0.09, 0.9, 8]} /><meshStandardMaterial color="#1f2a26" metalness={0.5} roughness={0.5} /></mesh>)}
      <Scatter seed={seed + 5} n={70} area={[-40, 40, -2.8, 2.8]} color={dark ? "#3a2c1e" : "#5c5248"} size={[0.02, 0.06]} />
      <Motes seed={seed} t={t} n={160} box={[40, 5, 9]} center={[focus, 0.3, 0]} color={dark ? "#c8d4ff" : "#ffd9a0"} size={0.025} rise={0.03} />
    </group>
  );
};
