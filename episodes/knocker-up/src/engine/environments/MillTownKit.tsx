import React, { useMemo } from "react";
import * as THREE from "three";
import { fbm2, mulberry32 } from "../random";
import { Barrel, Crate, GasLamp, Motes, Scatter, StoneBlock, TerraceHouse, flameLevel } from "../props/props";
import { CottonMill, ShopFront, SodiumLamp } from "../props/knocker";
import type { KitProps } from "../../types";

/**
 * Lancashire mill-town terraced street (kit.json → location mill_street, seed 41).
 * Layout (metres): road along X, setts z ∈ [-3, 3], flagstone pavements z ∈ [-5.2, -3] and [3, 5.2] (y = 0).
 * Two-storey brick terraces, facades at z = -5.4 (facing +Z) and z = +5.4 (facing -Z), 5.2 m wide, x ∈ [-42, 37].
 * Upstairs bedroom window centres: y = 4.8, x = houseX + {-1.56, 0, +1.56} (houseX = -41.6 + 5.2 i).
 * Clockmaker's shop replaces the ground floor of north house i = 6 (x = -10.4).
 * Cotton mill closes the street at x = 46 (facade facing -X, gate at z ∈ [-2.8, 2.8], clock at y = 12.3).
 * Gas lamps: north z = -3.6 at x = -35 + 14 k, south z = +3.6 at x = -28 + 14 k.
 * props: { era: "victorian" | "modern", windows: 0..1, clocks: number (shop window), gateClose?: episode time,
 *          clockHour?: number, focusX?: number }
 */
export const millGroundY = (_x: number, _z: number) => 0;
export const HOUSE_X = Array.from({ length: 16 }, (_, i) => -41.6 + i * 5.2);
const LAMPS: [number, number, number][] = [...Array.from({ length: 6 }, (_, k) => [-35 + 14 * k, 0, -3.6] as [number, number, number]), ...Array.from({ length: 6 }, (_, k) => [-28 + 14 * k, 0, 3.6] as [number, number, number])];

const Setts: React.FC<{ seed: number }> = ({ seed }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(100, 6, 500, 30); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); const row = Math.floor(z * 5); const off = (row % 2) * 0.5;
      const n = fbm2(Math.floor(x * 3 + off) * 0.9 + seed, row * 0.7);
      const gap = Math.abs(((x * 3 + off) % 1)) < 0.1 || Math.abs((z * 5) % 1) < 0.12;
      const wet = Math.max(0, fbm2(x * 0.18 + seed, z * 0.6) - 0.6) * 2.2;
      p.setY(i, gap ? -0.012 : 0.01 * n - (Math.abs(z) / 3) * 0.035);
      c.setHSL(0.62 - n * 0.06, 0.08, (gap ? 0.1 : 0.22 + n * 0.12) - wet * 0.1); cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
  }, [seed]);
  return <mesh geometry={geo} receiveShadow position={[2, 0, 0]}><meshStandardMaterial vertexColors roughness={0.42} metalness={0.08} /></mesh>;
};

const Flags: React.FC<{ z: number; seed: number }> = ({ z, seed }) => (
  <group>
    {Array.from({ length: 56 }, (_, i) => <StoneBlock key={i} p={[-48 + i * 1.6 + 0.8, -0.05, z]} s={[1.58, 0.1, 2.2]} seed={seed + i} base={[0.1, 0.05, 0.46]} />)}
    <StoneBlock p={[-3, 0.03, z > 0 ? 3.05 : -3.05]} s={[90, 0.12, 0.18]} seed={seed + 99} base={[0.1, 0.05, 0.55]} />
  </group>
);

export const MillTownKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const era = (props.era as string) ?? "victorian"; const modern = era === "modern";
  const windows = (props.windows as number | undefined) ?? 0.25; const clocks = (props.clocks as number | undefined) ?? 1;
  const focus = (props.focusX as number | undefined) ?? 0;
  const houses = useMemo(() => { const r = mulberry32(seed * 7); return HOUSE_X.map((x, i) => ({ x, s: seed * 100 + i, s2: seed * 100 + 40 + i, k: r() })); }, [seed]);
  return (
    <group>
      <Setts seed={seed} />
      <Flags z={-4.1} seed={seed + 1} /><Flags z={4.1} seed={seed + 2} />
      {houses.map((h, i) => <TerraceHouse key={h.s} p={[h.x, 0, -5.4]} w={5.2} seed={h.s} lit={windows} t={t} floors={2} railings={false} aerial={modern} />)}
      {houses.map((h) => <TerraceHouse key={h.s2} p={[h.x, 0, 5.4]} w={5.2} seed={h.s2} rotY={Math.PI} lit={windows} t={t} floors={2} railings={false} aerial={modern} />)}
      <ShopFront p={[HOUSE_X[6] + 0.6, 0, -5.12]} t={t} clocks={clocks} />
      {/* street lighting: gas lamps (lit before dawn) or 1970s sodium lamps */}
      {!modern && LAMPS.map((p, i) => <GasLamp key={i} p={p} t={t} seed={i} level={flameLevel(t, -99)} light={Math.abs(p[0] - focus) < 20} />)}
      {modern && LAMPS.map((p, i) => <SodiumLamp key={i} p={p} rotY={p[2] < 0 ? 0 : Math.PI} light={Math.abs(p[0] - focus) < 24} />)}
      <CottonMill p={[46, 0, 0]} t={t} seed={seed + 11} gateClose={props.gateClose as number | undefined} clockHour={props.clockHour as number | undefined} />
      {/* far end and skyline: more mills and chimneys so the street never ends in void (density, guide 05) */}
      <group position={[-60, 0, 0]}>
        <mesh position={[0, 8, 0]}><boxGeometry args={[8, 16, 30]} /><meshStandardMaterial color="#3b2e2e" roughness={1} /></mesh>
        <mesh position={[-4, 20, 8]}><cylinderGeometry args={[0.9, 1.6, 36, 14]} /><meshStandardMaterial color="#4a2e26" roughness={1} /></mesh>
      </group>
      {[[-20, -38], [10, -45], [30, 40], [-5, 48]].map(([x, z], i) => <mesh key={i} position={[x, 18, z]}><cylinderGeometry args={[0.8, 1.5, 36, 12]} /><meshStandardMaterial color="#4a2e26" roughness={1} /></mesh>)}
      {/* set dressing: mangle tub, crates, barrels, a handcart, clogs on a step, washing line */}
      <Crate p={[-22, 0, -4.7]} /><Crate p={[-21.4, 0, -4.5]} s={0.5} r={0.4} /><Barrel p={[12.5, 0, 4.7]} /><Barrel p={[13.2, 0, 4.6]} s={0.85} />
      <group position={[4, 0, 4.5]} rotation-y={-0.4}>
        <mesh castShadow position={[0, 0.7, 0]}><boxGeometry args={[1.6, 0.1, 0.9]} /><meshStandardMaterial color="#6e4f2c" roughness={0.9} /></mesh>
        {[-0.55, 0.55].map((z) => <mesh key={z} castShadow position={[0, 0.45, z]} rotation-x={Math.PI / 2}><torusGeometry args={[0.42, 0.04, 6, 18]} /><meshStandardMaterial color="#3e2a17" /></mesh>)}
      </group>
      {[-30.8, -15.2, 0.4, 16].map((x, i) => <group key={i} position={[x, 0.3, -4.9]}>
        {[-0.09, 0.09].map((dx) => <mesh key={dx} castShadow position={[dx, 0.05, 0]}><boxGeometry args={[0.11, 0.1, 0.28]} /><meshStandardMaterial color="#2a1a10" roughness={0.6} /></mesh>)}
      </group>)}
      <Scatter seed={seed + 5} n={60} area={[-40, 40, -2.8, 2.8]} color="#4c4640" size={[0.02, 0.05]} />
      <Motes seed={seed} t={t} n={140} box={[40, 6, 9]} center={[focus, 0.3, 0]} color={modern ? "#ffc58a" : "#d6e0ff"} size={0.022} rise={0.02} />
    </group>
  );
};
