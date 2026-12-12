import React, { useMemo } from "react";
import * as THREE from "three";
import { usePlanks } from "../props/textures";
import { Motes, ramp, Crate, Barrel } from "../props/props";
import { vary } from "../props/crier";
import { keyLerp, TextPanel, useGrime } from "../props/lift";
import { mulberry32 } from "../random";
import type { KitProps } from "../../types";

/**
 * New York Crystal Palace 1854 (Exhibition of the Industry of All Nations), Otis demonstration (R1). New kit.
 * Layout: plank floor 40 x 40, cast-iron columns on a 5 m grid (per-column tint), arched iron ribs + glass barrel vault (sun
 * through the glass), gallery at y = 6 with balustrade, flags, exhibits (crates, barrels, machines, statue).
 * Otis tower at the origin: four posts with toothed guide rails (x ±0.9, z ±0.9, 10 m), crosshead pulley at y = 10.2.
 * Platform (1.6 x 1.6) at props.platform [[t, y]] (episode t); rope from pulley to platform until props.cut, then the upper end
 * whips up and the cut end falls; pawls snap into the rail teeth at props.cut + 0.15 (small spark flash).
 */
export const OTIS_POST = 0.9;
export const PalaceKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const grime = useGrime(seed + 21, 2, 1);
  const floor = usePlanks([0.08, 0.35, 0.42], seed, 10, 10);
  const py = keyLerp(props.platform as [number, number][] | undefined, t, 4);
  const cut = props.cut as number | undefined; const isCut = cut !== undefined && t >= cut;
  const cols = useMemo(() => { const out: [number, number][] = []; for (let x = -15; x <= 15; x += 5) for (let z = -15; z <= 15; z += 5) if (Math.abs(x) > 3 || Math.abs(z) > 3) out.push([x, z]); return out; }, []);
  const exhibits = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: 14 }, () => ({ x: (r() - 0.5) * 26, z: -4 - r() * 10, k: Math.floor(r() * 3), s: 0.6 + r() * 0.5, ry: r() * 6 })).filter((e) => Math.abs(e.x) > 3); }, [seed]);
  const flags = ["#b02a2a", "#2a4ab0", "#f2ecd8", "#2a7a3a", "#d8a030", "#6a2a7a"];
  const whip = isCut ? ramp(t, cut!, cut! + 0.6) : 0; const spark = cut !== undefined ? Math.max(0, 1 - Math.abs(t - cut - 0.2) / 0.15) : 0;
  return (<group>
    <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial map={floor} roughness={0.7} /></mesh>
    {cols.map(([x, z], i) => <group key={i} position={[x, 0, z]}>
      <mesh position={[0, 3.5, 0]} castShadow receiveShadow><cylinderGeometry args={[0.16, 0.2, 7, 12]} /><meshStandardMaterial color={vary("#e8e2d0", seed + i, 0.1)} metalness={0.4} roughness={0.5} /></mesh>
      <mesh position={[0, 0.2, 0]} castShadow><boxGeometry args={[0.5, 0.4, 0.5]} /><meshStandardMaterial color={vary("#c8bfa8", i, 0.1)} roughness={0.6} /></mesh>
      <mesh position={[0, 6.95, 0]}><boxGeometry args={[0.5, 0.15, 0.5]} /><meshStandardMaterial color="#d9a93c" metalness={0.6} roughness={0.4} /></mesh></group>)}
    {/* gallery deck + balustrade at y = 6 around the hall */}
    {[-1, 1].map((s) => <group key={s}>
      <mesh position={[s * 13.5, 6, 0]} castShadow receiveShadow><boxGeometry args={[4, 0.25, 32]} /><meshStandardMaterial map={floor} color="#c8b090" /></mesh>
      <mesh position={[s * 11.5, 6.55, 0]} castShadow><boxGeometry args={[0.08, 0.9, 32]} /><meshStandardMaterial color="#e8e2d0" metalness={0.3} roughness={0.5} /></mesh>
      {Array.from({ length: 6 }, (_, k) => <mesh key={k} position={[s * 11.45, 7.3, -12.5 + k * 5]} rotation-y={Math.PI / 2}><planeGeometry args={[1.2, 2.2]} /><meshStandardMaterial roughnessMap={grime} bumpMap={grime} bumpScale={0.015} color={vary(flags[(k + (s > 0 ? 2 : 0)) % 6], k + s)} side={THREE.DoubleSide} roughness={0.9} /></mesh>)}
    </group>)}
    {/* glass barrel vault: iron ribs + glazing (sun enters through the glass) */}
    {Array.from({ length: 9 }, (_, k) => <mesh key={`rib${k}`} position={[0, 7, -16 + k * 4]} castShadow><torusGeometry args={[15, 0.12, 6, 40, Math.PI]} /><meshStandardMaterial color="#e2dccb" metalness={0.5} roughness={0.4} /></mesh>)}
    <mesh position={[0, 7, 0]} rotation-x={Math.PI / 2}><cylinderGeometry args={[15, 15, 34, 40, 1, true, -Math.PI / 2, Math.PI]} /><meshPhysicalMaterial color="#cfe0e8" transparent opacity={0.18} roughness={0.1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <mesh position={[0, 3.5, -17]} receiveShadow><boxGeometry args={[34, 7, 0.2]} /><meshPhysicalMaterial color="#b8ccd4" roughness={0.15} transmission={0.4} roughnessMap={grime} bumpMap={grime} bumpScale={0.015} /></mesh>
    {/* exhibits */}
    {exhibits.map((e, i) => <group key={i} position={[e.x, 0, e.z]} rotation-y={e.ry}>
      {e.k === 0 && <Crate p={[0, 0, 0]} s={e.s} />}{e.k === 1 && <Barrel p={[0, 0, 0]} s={e.s} />}
      {e.k === 2 && <group><mesh position={[0, 0.6, 0]} castShadow><boxGeometry args={[1.2, 1.2, 0.8]} /><meshStandardMaterial color={vary("#3a3c40", i, 0.2)} metalness={0.7} roughness={0.4} /></mesh>
        <mesh position={[0.3, 1.4, 0]} rotation-x={Math.PI / 2} castShadow><torusGeometry args={[0.35, 0.06, 8, 20]} /><meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} /></mesh></group>}
    </group>)}
    <group position={[-7, 0, -9]}><mesh position={[0, 0.6, 0]} castShadow><boxGeometry args={[1, 1.2, 1]} /><meshStandardMaterial color="#d8d0c0" roughness={0.6} /></mesh>
      <mesh position={[0, 1.9, 0]} castShadow scale={[0.5, 1.3, 0.5]}><sphereGeometry args={[0.6, 16, 12]} /><meshStandardMaterial color="#e8e4dc" roughness={0.5} /></mesh></group>
    {/* Otis tower */}
    {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) => <group key={`p${i}`} position={[sx * OTIS_POST, 0, sz * OTIS_POST]}>
      <mesh position={[0, 5.1, 0]} castShadow receiveShadow><boxGeometry args={[0.14, 10.2, 0.14]} /><meshStandardMaterial color={vary("#6a4a2a", i + seed, 0.12)} roughness={0.7} /></mesh>
      {Array.from({ length: 34 }, (_, k) => <mesh key={k} position={[-sx * 0.08, 0.4 + k * 0.28, 0]} rotation-z={-sx * 0.5}><boxGeometry args={[0.04, 0.06, 0.08]} /><meshStandardMaterial color="#3a3a3c" metalness={0.8} roughness={0.4} /></mesh>)}
    </group>)}
    <mesh position={[0, 10.25, 0]} castShadow><boxGeometry args={[2.1, 0.2, 0.3]} /><meshStandardMaterial color="#5a3a24" roughness={0.7} /></mesh>
    <mesh position={[0, 10.0, 0]} rotation-x={Math.PI / 2}><torusGeometry args={[0.22, 0.05, 8, 20]} /><meshStandardMaterial color="#3a3a3c" metalness={0.8} roughness={0.35} /></mesh>
    <TextPanel p={[0, 10.75, 0.17]} text="OTIS SAFETY HOIST" w={2.2} h={0.42} bg="#2a1a10" fg="#f0d890" />
    {/* platform + crate load; the operator stands on it (storyboard puts Otis at y = platform) */}
    <group position={[0, py, 0]}>
      <mesh position={[0, -0.06, 0]} castShadow receiveShadow><boxGeometry args={[1.6, 0.12, 1.6]} /><meshStandardMaterial map={floor} color="#b89870" roughness={0.7} /></mesh>
      <mesh position={[0, 1.2, 0]} castShadow><boxGeometry args={[1.7, 0.08, 0.1]} /><meshStandardMaterial color="#5a3a24" /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.8, 0.6, 0]} castShadow><boxGeometry args={[0.08, 1.2, 0.08]} /><meshStandardMaterial color="#5a3a24" /></mesh>)}
      <Crate p={[-0.45, 0, -0.45]} s={0.5} r={0.3} /><Barrel p={[0.5, 0, -0.5]} s={0.6} />
      {/* pawls: swing out into the rail teeth after the cut */}
      {[-1, 1].map((s) => <mesh key={`w${s}`} position={[s * (0.76 + (isCut ? ramp(t, cut! + 0.05, cut! + 0.15) * 0.1 : 0)), 1.25, 0]} castShadow><boxGeometry args={[0.18, 0.06, 0.12]} /><meshStandardMaterial color="#2a2a2c" metalness={0.8} roughness={0.35} /></mesh>)}
      {spark > 0 && [-1, 1].map((s) => <group key={`s${s}`} position={[s * 0.9, 1.25, 0]}><mesh><sphereGeometry args={[0.08 * spark, 10, 8]} /><meshBasicMaterial color="#fff0b0" toneMapped={false} /></mesh><pointLight intensity={4 * spark} distance={3} color="#ffd080" /></group>)}
    </group>
    {/* rope: whole until the cut; then the upper piece whips up to the pulley and the lower piece drops on the platform */}
    {!isCut && <mesh position={[0, (10 + py + 1.25) / 2, 0]}><cylinderGeometry args={[0.025, 0.025, 10 - py - 1.25, 8]} /><meshStandardMaterial color="#b89a6a" roughness={0.9} /></mesh>}
    {isCut && <group>
      <mesh position={[0, 10 - (10 - py - 1.6) * (1 - whip) / 2, 0]} rotation-z={whip * 0.4}><cylinderGeometry args={[0.025, 0.025, Math.max(0.05, (10 - py - 1.6) * (1 - whip)), 8]} /><meshStandardMaterial color="#b89a6a" roughness={0.9} /></mesh>
      <mesh position={[0.1 * whip, py + 1.25 + 0.3 * (1 - whip), 0]} rotation-z={whip * 1.3}><cylinderGeometry args={[0.025, 0.025, 0.6, 8]} /><meshStandardMaterial color="#b89a6a" roughness={0.9} /></mesh>
    </group>}
    <Motes seed={seed} t={t} n={260} box={[24, 9, 24]} center={[0, 0.5, 0]} color="#fff0d0" size={0.03} rise={0.04} />
  </group>);
};
