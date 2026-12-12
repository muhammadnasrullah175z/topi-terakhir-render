import React, { useMemo } from "react";
import * as THREE from "three";
import { useGrime } from "../props/lift";
import { Motes } from "../props/props";
import { useStone, vary } from "../props/crier";
import { mulberry32 } from "../random";
import type { KitProps } from "../../types";

/**
 * Teaser for the next profession (penjaga mercusuar → library/seed/penjaga-mercusuar). Rocky headland at dusk.
 * Layout: rock plateau y = 0 within r < 9 (lighthouseGroundY drops to the sea, y = -3, beyond r 12); tower at (0, 0, -4), 16 m,
 * red/white bands, gallery + lantern room whose beam sweeps (props.beam = rad/s); keeper cottage at (4, 0, -2); fence, path
 * stones, grass tufts, boulders; animated sea plane with swell, gulls circling, distant ship.
 */
export const lighthouseGroundY = (x: number, z: number) => { const r = Math.hypot(x, z + 2); return r < 9 ? 0 : r < 12 ? -((r - 9) / 3) * 3 : -3; };

export const LighthouseKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const grime = useGrime(seed + 41, 2, 1);
  const rock = useStone(seed, 6, 6, false);
  const beam = (props.beam as number | undefined) ?? 0.8;
  const terrain = useMemo(() => { const g = new THREE.PlaneGeometry(40, 40, 80, 80); g.rotateX(-Math.PI / 2); const pos = g.attributes.position as THREE.BufferAttribute; const r = mulberry32(seed);
    const n = Array.from({ length: 30 }, () => [r() * 40 - 20, r() * 40 - 20, r() * 0.5]);
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); let y = lighthouseGroundY(x, z); if (Math.hypot(x, z + 2) > 4) for (const [a, b, h] of n) y += h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / 6); pos.setY(i, y); }
    g.computeVertexNormals(); return g; }, [seed]);
  const tufts = useMemo(() => { const r = mulberry32(seed + 3); return Array.from({ length: 700 }, () => { const a = r() * 6.28, d = 3 + r() * 6; return [Math.cos(a) * d, Math.sin(a) * d - 2, r()]; }); }, [seed]);
  const sea = useMemo(() => new THREE.PlaneGeometry(400, 400, 100, 100).rotateX(-Math.PI / 2), []);
  useMemo(() => { const p = sea.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * 0.15 + t * 1.2) * 0.25 + Math.cos(z * 0.2 + t * 0.9) * 0.2); } p.needsUpdate = true; sea.computeVertexNormals(); }, [sea, t]);
  return (<group>
    <mesh geometry={terrain} receiveShadow castShadow><meshStandardMaterial map={rock} color="#8a8a80" roughness={0.95} /></mesh>
    <mesh geometry={sea} position={[0, -2.6, 0]} receiveShadow><meshPhysicalMaterial color="#1e4a5e" roughness={0.25} metalness={0.1} clearcoat={0.6} /></mesh>
    {tufts.map(([x, z, k], i) => <mesh key={i} position={[x, lighthouseGroundY(x, z) + 0.12, z]} rotation-y={k * 6} castShadow><coneGeometry args={[0.06, 0.28 + k * 0.2, 4]} /><meshStandardMaterial color={vary("#6a7a3a", i, 0.2)} roughness={0.9} /></mesh>)}
    <group position={[0, 0, -4]}>
      {Array.from({ length: 6 }, (_, k) => <mesh key={k} position={[0, 1.33 + k * 2.66, 0]} castShadow receiveShadow><cylinderGeometry args={[1.6 - (k + 1) * 0.12, 1.6 - k * 0.12, 2.66, 28]} /><meshStandardMaterial color={k % 2 ? "#b02a24" : "#f2ece0"} roughness={0.6} /></mesh>)}
      <mesh position={[0, 16.1, 0]} castShadow><cylinderGeometry args={[1.4, 1.4, 0.2, 28]} /><meshStandardMaterial color="#2a2a2a" metalness={0.6} /></mesh>
      <mesh position={[0, 17.0, 0]}><cylinderGeometry args={[0.8, 0.8, 1.6, 20]} /><meshPhysicalMaterial color="#fff6d0" emissive="#ffe08a" emissiveIntensity={1.4} transmission={0.3} roughness={0.1} /></mesh>
      <mesh position={[0, 18.1, 0]} castShadow><coneGeometry args={[1.0, 0.8, 20]} /><meshStandardMaterial color="#2a2a2a" metalness={0.6} roughness={0.4} /></mesh>
      <group position={[0, 17, 0]} rotation-y={t * beam}><mesh position={[0, 0, 15]} rotation-x={Math.PI / 2}><coneGeometry args={[3.5, 30, 24, 1, true]} /><meshBasicMaterial color="#fff2c0" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} /></mesh></group>
      <pointLight position={[0, 17, 1.2]} intensity={6} distance={20} color="#ffe0a0" />
    </group>
    <group position={[4, 0, -2]}><mesh position={[0, 1.4, 0]} castShadow receiveShadow><boxGeometry args={[3.4, 2.8, 2.6]} /><meshStandardMaterial map={rock} color="#e8e2d4" roughness={0.85} /></mesh>
      <mesh position={[0, 3.3, 0]} rotation-z={Math.PI / 4} castShadow><boxGeometry args={[2.2, 2.2, 2.8]} /><meshStandardMaterial color="#5a3a30" roughness={0.8} roughnessMap={grime} bumpMap={grime} bumpScale={0.015} /></mesh>
      <mesh position={[-1.71, 1.1, 0.4]} rotation-y={-Math.PI / 2}><planeGeometry args={[0.6, 0.6]} /><meshBasicMaterial color="#ffd890" toneMapped={false} /></mesh></group>
    {Array.from({ length: 14 }, (_, k) => { const a = -1.2 + k * 0.18; return <mesh key={`f${k}`} position={[Math.cos(a) * 7, 0.5, Math.sin(a) * 7 - 2]} castShadow><boxGeometry args={[0.08, 1, 0.08]} /><meshStandardMaterial color={vary("#e8e0d0", k)} roughness={0.8} /></mesh>; })}
    {Array.from({ length: 5 }, (_, k) => { const a = t * 0.6 + k * 1.3; return <group key={`g${k}`} position={[Math.cos(a) * (8 + k), 12 + k * 1.5 + Math.sin(a * 2), Math.sin(a) * (8 + k) - 6]} rotation-y={-a}>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.25, 0, 0]} rotation-z={s * (0.3 + Math.sin(t * 8 + k) * 0.4)}><boxGeometry args={[0.5, 0.02, 0.15]} /><meshStandardMaterial color="#f2f2f2" /></mesh>)}</group>; })}
    <group position={[-40, -2.5, -90]}><mesh castShadow><boxGeometry args={[12, 2, 3]} /><meshStandardMaterial color="#2a2a30" roughnessMap={grime} bumpMap={grime} bumpScale={0.015} /></mesh><mesh position={[1, 2.5, 0]}><cylinderGeometry args={[0.6, 0.6, 3, 10]} /><meshStandardMaterial color="#8a2a20" /></mesh></group>
    <Motes seed={seed} t={t} n={200} box={[30, 10, 30]} center={[0, 1, -4]} color="#f0e8f0" size={0.03} rise={0.02} />
  </group>);
};
