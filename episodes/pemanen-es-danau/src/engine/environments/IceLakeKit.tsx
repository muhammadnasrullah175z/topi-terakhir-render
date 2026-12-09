import React, { useMemo } from "react";
import * as THREE from "three";
import { fbm2, mulberry32 } from "../random";
import { Motes, Scatter } from "../props/props";
import { IceBlock, useSignTexture } from "../props/ice";
import { useIceSurfaceTexture, usePlanks } from "../props/textures";
import type { KitProps } from "../../types";

/**
 * Frozen lake for the harvest (docs/research.md R3–R5). kit.json → location ice_lake, seed 53.
 * Ice surface y = 0 for x ∈ [-40, 40], z ∈ [-30, 8]. Open channel along x from -14 to 16 at z ∈ [-3.6, -2.4] (water y = -0.12).
 * Ploughed grid x ∈ [-2, 14], z ∈ [-14, -5.2] (1.1 m squares); ice house [-16, 0, -22] (18 × 10 × 9) with an inclined elevator
 * from the landing [-15.5, 0, -3] up to its door. props.mode "harvest" | "empty" (dusk: no blocks, saw left in the snow);
 * props.gridRows = how many grid lines along x are already ploughed (0–9, default 9), props.cross = cross lines drawn; props.channelBlocks = floating blocks far down the channel.
 */
export const iceGroundY = (_x: number, _z: number) => 0;
const CH_Z = -3, CH_W = 1.2;

export const IceLakeKit: React.FC<KitProps> = ({ seed, t, props }) => {
  const mode = (props?.mode as string) ?? "harvest"; const empty = mode === "empty";
  const rows = (props?.gridRows as number) ?? 9; const chBlocks = props?.channelBlocks !== false && !empty;
  // the ice is four pieces around the open channel so the dark water really shows through (x ∈ [-14, 16], z ∈ [-3.6, -2.4])
  const ice = useMemo(() => [[-40, 40, -30, -3.6], [-40, 40, -2.4, 8], [-40, -14, -3.6, -2.4], [16, 40, -3.6, -2.4]].map(([x0, x1, z0, z1]) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.max(2, Math.round((x1 - x0) * 2.5)), Math.max(2, Math.round((z1 - z0) * 2.5))); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const n = fbm2(x * 0.15 + seed, z * 0.15); const snow = Math.max(0, fbm2(x * 0.07, z * 0.07 + seed) - 0.42) * 2.2;
      const streak = Math.max(0, Math.sin(x * 0.9 + fbm2(x * 0.3, z * 0.3) * 6) - 0.92) * 3;
      c.setHSL(0.56, 0.42 - snow * 0.3, 0.55 + n * 0.14 + snow * 0.28 - streak * 0.08); cols.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); return g;
  }), [seed]);
  const shore = useMemo(() => {
    const g = new THREE.PlaneGeometry(240, 170, 120, 85); g.rotateX(-Math.PI / 2); g.translate(0, 0, -11); const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
    // world z (kit 1.1): the shore starts where the ice ends (z = -31 / 9), not 11 m too early through the ice house
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const inLake = Math.abs(x) < 41 && z > -31 && z < 9;
      const d = inLake ? 0 : Math.min(Math.abs(Math.abs(x) - 41), z > 9 ? z - 9 : z < -31 ? -31 - z : 99, 99);
      const h = inLake ? -0.3 : Math.min(14, d * 0.22) + fbm2(x * 0.05, z * 0.05) * 3 - 0.2; p.setY(i, h);
      const n = fbm2(x * 0.2, z * 0.2); c.setHSL(0.6, 0.2, 0.86 + n * 0.1); cols.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
  }, []);
  const pines = useMemo(() => { const r = mulberry32(seed + 9); return Array.from({ length: 120 }, () => { const a = r() * Math.PI * 2; const rad = 50 + r() * 34; return { x: Math.cos(a) * rad * 1.05, z: Math.sin(a) * rad * 0.62 - 11, s: 0.8 + r() * 0.9 }; }).filter((p) => p.z < 0 || Math.abs(p.x) > 44); }, [seed]);
  const wall = usePlanks([0.06, 0.45, 0.33], seed + 4, 6, 3, true);
  const sign = useSignTexture("ICE CO.", "#2a1a10", "#f0e2b8");
  const grooveMat = <meshBasicMaterial color="#3f6380" />;
  const surface = useIceSurfaceTexture(seed, 10, 5); // scratches, frozen bubbles, snow dust (F3, CHECK 2026-12-09)
  return (
    <group>
      {ice.map((g, i) => <mesh key={i} geometry={g} receiveShadow><meshStandardMaterial vertexColors map={surface} bumpMap={surface} bumpScale={0.004} roughness={0.22} metalness={0.06} /></mesh>)}
      <mesh position={[1, -0.66, CH_Z]}><boxGeometry args={[30, 1, CH_W - 0.02]} /><meshStandardMaterial color="#0a1a28" roughness={1} /></mesh>
      <mesh geometry={shore} position={[0, 0, 0]} receiveShadow><meshStandardMaterial vertexColors roughness={0.92} /></mesh>
      {/* ploughed grid (R3): lines along x every 1.1 m (rows ploughed so far) and the cross lines */}
      {!empty && Array.from({ length: Math.min(9, rows) }, (_, i) => <mesh key={`gx${i}`} position={[6, 0.004, -5.2 - i * 1.1]} rotation-x={-Math.PI / 2}><planeGeometry args={[16, 0.05]} />{grooveMat}</mesh>)}
      {!empty && (rows >= 9 || props?.cross === true) && Array.from({ length: 15 }, (_, i) => <mesh key={`gz${i}`} position={[-2 + i * 1.1, 0.004, -9.6]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.05, 8.8]} />{grooveMat}</mesh>)}
      {empty && Array.from({ length: 9 }, (_, i) => <mesh key={`ex${i}`} position={[6, 0.003, -5.2 - i * 1.1]} rotation-x={-Math.PI / 2}><planeGeometry args={[16, 0.03]} /><meshBasicMaterial color="#8aa4b8" transparent opacity={0.35} /></mesh>)}
      {/* open channel: dark cold water, snowy lips, broken floes */}
      <mesh position={[1, -0.12, CH_Z]} rotation-x={-Math.PI / 2}><planeGeometry args={[30, CH_W]} /><meshStandardMaterial color="#10283a" roughness={0.04} metalness={0.35} /></mesh>
      {[-1, 1].map((k) => <mesh key={k} receiveShadow position={[1, 0.02, CH_Z + k * (CH_W / 2 + 0.07)]}><boxGeometry args={[30, 0.06, 0.14]} /><meshStandardMaterial color="#eef5fa" roughness={0.8} /></mesh>)}
      {chBlocks && Array.from({ length: 6 }, (_, i) => <IceBlock key={i} p={[-11.5 + i * 1.12, -0.02 + Math.sin(t * 1.4 + i) * 0.015, CH_Z]} r={Math.sin(i * 2.3) * 0.08} />)}
      {/* landing at the west end of the channel + inclined elevator up to the ice house door */}
      <group position={[-15.5, 0, CH_Z]}>
        <mesh castShadow receiveShadow position={[0, 0.22, 0]}><boxGeometry args={[2.6, 0.44, 2.6]} /><meshStandardMaterial map={wall} color="#b08a60" roughness={0.9} /></mesh>
        {[[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].map(([x, z], i) => <mesh key={i} castShadow position={[x, 0.3, z]}><cylinderGeometry args={[0.09, 0.09, 0.8, 8]} /><meshStandardMaterial color="#5a3e28" /></mesh>)}
        {!empty && [[-0.6, 0.66, -0.5], [0.5, 0.66, 0.4]].map((p, i) => <IceBlock key={i} p={p as [number, number, number]} r={i * 0.3} />)}
      </group>
      <mesh castShadow receiveShadow position={[-15.8, 3.1, -10.4]} rotation-x={0.42}><boxGeometry args={[1.4, 0.25, 15.6]} /><meshStandardMaterial map={wall} color="#a07a52" roughness={0.9} /></mesh>
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} castShadow position={[-15.8, (0.6 + i * 1.05) / 2, -4.6 - i * 2.4]}><boxGeometry args={[0.16, 0.6 + i * 1.05, 0.16]} /><meshStandardMaterial color="#5a3e28" /></mesh>)}
      {!empty && [0, 1, 2].map((k) => <IceBlock key={k} p={[-15.8, 1.0 + k * 1.9 + 0.35, -5.5 - k * 4.2]} r={0} />)}
      {/* the big wooden ice house on the shore */}
      <group position={[-16, 0, -22]}>
        <mesh castShadow receiveShadow position={[0, 5, 0]}><boxGeometry args={[18, 10, 9]} /><meshStandardMaterial map={wall} roughness={0.95} /></mesh>
        <mesh castShadow position={[0, 10.2, 0]} rotation-x={Math.PI / 4}><boxGeometry args={[18.6, 6.4, 6.4]} /><meshStandardMaterial color="#e9eef3" roughness={0.9} /></mesh>
        {Array.from({ length: 4 }, (_, i) => <mesh key={i} position={[-6 + i * 4, 3 + (i % 2) * 3, 4.52]}><planeGeometry args={[1.6, 2.2]} /><meshStandardMaterial color={empty ? "#1a120c" : "#2a1a10"} /></mesh>)}
        <mesh position={[0.2, 8.6, 4.55]}><planeGeometry args={[6, 1.1]} /><meshStandardMaterial map={sign} roughness={0.8} /></mesh>
        <mesh position={[0.2, 6.6, 4.53]}><planeGeometry args={[2.0, 2.4]} /><meshStandardMaterial color="#120a06" /></mesh>
      </group>
      {/* sledges, tool rack, snow banks, horse shed */}
      <group position={[-9, 0, -7]}>
        <mesh castShadow position={[0, 0.12, 0]}><boxGeometry args={[2.6, 0.12, 1.3]} /><meshStandardMaterial map={wall} color="#8a6a44" /></mesh>
        {[-1, 1].map((k) => <mesh key={k} position={[0, 0.04, k * 0.55]}><boxGeometry args={[2.9, 0.06, 0.06]} /><meshStandardMaterial color="#3e4246" metalness={0.6} /></mesh>)}
        {!empty && [0, 1, 2].map((k) => [0, 1].map((j) => <IceBlock key={`${k}${j}`} p={[-0.8 + k * 0.85, 0.4 + j * 0.43, 0]} s={[0.8, 0.42, 1.1]} />))}
      </group>
      <group position={[-6, 0, -12]}>
        {[0, 1].map((k) => <mesh key={k} castShadow position={[k * 2.4 - 1.2, 0.9, 0]}><boxGeometry args={[0.12, 1.8, 0.12]} /><meshStandardMaterial color="#5a3e28" /></mesh>)}
        <mesh castShadow position={[0, 1.6, 0]}><boxGeometry args={[2.6, 0.1, 0.1]} /><meshStandardMaterial color="#5a3e28" /></mesh>
        {[-0.8, -0.3, 0.2, 0.7].map((x, i) => <mesh key={i} castShadow position={[x, 0.85, 0.08]} rotation-z={0.06 * (i - 1.5)}><boxGeometry args={[0.06, 1.5, 0.22]} /><meshStandardMaterial color="#9aa3ab" metalness={0.8} roughness={0.3} /></mesh>)}
      </group>
      <group position={[16, 0, -18]}>
        <mesh castShadow receiveShadow position={[0, 1.6, 0]}><boxGeometry args={[6, 3.2, 4]} /><meshStandardMaterial map={wall} color="#9a6a44" /></mesh>
        <mesh castShadow position={[0, 3.7, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.01, 3.4, 6.2, 3, 1]} /><meshStandardMaterial color="#e8eef3" /></mesh>
      </group>
      <Scatter seed={seed + 1} n={70} area={[-14, 16, -1.8, 3]} color="#f2f6fa" size={[0.08, 0.3]} />
      <Scatter seed={seed + 2} n={40} area={[-20, 20, -16, -14.5]} color="#e9f0f6" size={[0.1, 0.35]} />
      {empty && <group position={[3.2, 0, -4.4]} rotation-z={0.22}>
        <mesh castShadow position={[0, 0.55, 0]}><boxGeometry args={[0.05, 1.1, 0.26]} /><meshStandardMaterial color="#8a9198" metalness={0.8} roughness={0.35} /></mesh>
        <mesh castShadow position={[0, 1.12, 0]}><boxGeometry args={[0.55, 0.06, 0.06]} /><meshStandardMaterial color="#6e4f2c" /></mesh></group>}
      {empty && <mesh position={[3.5, 0.008, -4.6]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.6, 20]} /><meshStandardMaterial color="#f4f8fb" roughness={0.9} /></mesh>}
      {pines.map((p, i) => <group key={i} position={[p.x, 0, p.z]} scale={p.s}>
        <mesh castShadow position={[0, 1, 0]}><cylinderGeometry args={[0.2, 0.3, 2, 6]} /><meshStandardMaterial color="#4a3020" /></mesh>
        {[0, 1, 2].map((k) => <mesh key={k} castShadow position={[0, 2.6 + k * 1.8, 0]}><coneGeometry args={[2.4 - k * 0.65, 3.0, 8]} /><meshStandardMaterial color={k === 2 ? "#e8eef2" : "#244232"} roughness={0.9} flatShading /></mesh>)}
      </group>)}
      <Motes seed={seed} t={t} n={empty ? 160 : 320} box={[24, 9, 20]} center={[0, 0, -6]} color="#ffffff" size={0.035} rise={-0.35} />
    </group>
  );
};
