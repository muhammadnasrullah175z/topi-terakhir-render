import React from "react";
import * as THREE from "three";
import { Motes, Scatter, Barrel } from "../props/props";
import { grain, usePlanks } from "../props/textures";
import { useStone, vary } from "../props/crier";
import type { KitProps } from "../../types";

/**
 * Taproom of "The Crown", 1870s (R10, R11): men read penny dailies at the tables and nobody turns to the crier's bell.
 * Layout: floor x ∈ [-4, 4], z ∈ [-3, 4]; plaster walls between dark oak posts; ceiling beams y 2.6 (ceiling 2.8).
 *   Left wall x = -4 built around two leaded windows (z -1.0 and 2.0, y 0.9 … 2.1) -> the sun enters only through them (M-032).
 *   Street door in the back wall z = -3 at x = DOOR_X = 2.4 (opening 1.0 x 2.1, stands open, bright street behind).
 *   Fireplace on the right wall x = 4 (z 1.5), bar counter along the back wall x ∈ [-3.6, 0.6] (top y 1.05).
 *   Tables (top y 0.76): TABLES = [-1.6, 0.2], [0.8, 1.8], [-1.2, 2.8]; benches (seat 0.45) on both long sides (z ± 0.55).
 */
export const DOOR_X = 2.4;
export const TABLES: [number, number][] = [[-1.6, 0.2], [0.9, 1.6], [-1.4, 2.8]];
const WIN_Z = [-1.0, 2.0], WH = 0.55, WY: [number, number] = [0.9, 2.1];
const WALL_L: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [[0.5, WY[0] / 2, 7, WY[0]], [0.5, (WY[1] + 2.8) / 2, 7, 2.8 - WY[1]]];
  const e = [-3, ...WIN_Z.flatMap((z) => [z - WH, z + WH]), 4];
  for (let i = 0; i < e.length; i += 2) out.push([(e[i] + e[i + 1]) / 2, (WY[0] + WY[1]) / 2, e[i + 1] - e[i], WY[1] - WY[0]]);
  return out; })();

export const InnKit: React.FC<KitProps> = ({ seed, t }) => {
  const oak = usePlanks([0.07, 0.4, 0.22], seed, 2, 2); const plaster = useStone(seed + 1, 3, 2, true); const brick = useStone(seed + 2, 2, 2, false);
  const flick = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.7);
  return (<group>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0.5]} receiveShadow><planeGeometry args={[8, 7]} /><meshStandardMaterial map={oak} roughness={0.75} /></mesh>
    {/* back wall with the street door opening */}
    <mesh position={[(-4 + DOOR_X - 0.5) / 2, 1.4, -3]} castShadow receiveShadow><boxGeometry args={[DOOR_X - 0.5 + 4, 2.8, 0.15]} /><meshStandardMaterial map={plaster} color="#efe4cc" roughness={0.95} /></mesh>
    <mesh position={[(DOOR_X + 0.5 + 4) / 2, 1.4, -3]} castShadow receiveShadow><boxGeometry args={[4 - DOOR_X - 0.5, 2.8, 0.15]} /><meshStandardMaterial map={plaster} color="#efe4cc" roughness={0.95} /></mesh>
    <mesh position={[DOOR_X, 2.45, -3]} castShadow><boxGeometry args={[1.0, 0.7, 0.15]} /><meshStandardMaterial map={plaster} color="#efe4cc" /></mesh>
    <mesh position={[DOOR_X, 1.05, -3.6]}><planeGeometry args={[1.4, 2.4]} /><meshBasicMaterial color="#e8dcc0" toneMapped={false} /></mesh>
    <mesh position={[DOOR_X - 0.75, 1.05, -2.7]} rotation-y={-1.2} castShadow><boxGeometry args={[0.95, 2.1, 0.06]} /><meshStandardMaterial map={oak} color="#5a3a24" roughness={0.6} /></mesh>
    {WALL_L.map(([z, y, w, h], k) => <mesh key={k} position={[-4, y, z]} castShadow receiveShadow><boxGeometry args={[0.15, h, w]} /><meshStandardMaterial map={plaster} color="#efe4cc" roughness={0.95} /></mesh>)}
    {WIN_Z.map((z) => <group key={z} position={[-4.03, (WY[0] + WY[1]) / 2, z]} rotation-y={Math.PI / 2}>
      <mesh position={[0, 0, -0.06]}><planeGeometry args={[1.1, 1.2]} /><meshBasicMaterial color="#f8e8c4" toneMapped={false} /></mesh>
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-0.44 + i * 0.22, 0, 0]} rotation-z={0.6}><boxGeometry args={[0.01, 1.4, 0.02]} /><meshStandardMaterial color={vary("#2a2a2a", i + z * 10)} /></mesh>)}
      {Array.from({ length: 5 }, (_, i) => <mesh key={`b${i}`} position={[-0.44 + i * 0.22, 0, 0]} rotation-z={-0.6}><boxGeometry args={[0.01, 1.4, 0.02]} /><meshStandardMaterial color={vary("#2a2a2a", i + z * 20)} /></mesh>)}
    </group>)}
    {WIN_Z.map((z) => <group key={`s${z}`} position={[-3.9, 1.6, z]} rotation={[0, 0.25, -0.6]}>
      {[0, Math.PI / 2].map((rx) => <mesh key={rx} position={[2.4, 0, 0]} rotation-x={rx}><planeGeometry args={[4.8, rx ? 1.0 : 1.2]} />
        <meshBasicMaterial color="#ffd9a0" transparent opacity={0.09} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} fog={false} /></mesh>)}</group>)}
    <mesh position={[4, 1.4, 0.5]} castShadow receiveShadow><boxGeometry args={[0.15, 2.8, 7]} /><meshStandardMaterial map={plaster} color="#efe4cc" roughness={0.95} /></mesh>
    <mesh position={[0, 1.4, 4]} castShadow receiveShadow><boxGeometry args={[8, 2.8, 0.15]} /><meshStandardMaterial map={plaster} color="#efe4cc" roughness={0.95} /></mesh>
    <mesh position={[0, 2.8, 0.5]} rotation-x={Math.PI / 2} castShadow><planeGeometry args={[8, 7]} /><meshStandardMaterial map={oak} color="#a89070" side={THREE.DoubleSide} /></mesh>
    {[-2.5, -0.8, 0.9, 2.6].map((z, i) => <mesh key={i} position={[0, 2.62, z]} castShadow><boxGeometry args={[8, 0.22, 0.2]} /><meshStandardMaterial map={grain()} color={vary("#3a2414", seed + i)} roughness={0.85} /></mesh>)}
    {[-2.0, 0.0, 2.0].map((x, i) => <mesh key={`p${i}`} position={[x, 1.4, -2.9]} castShadow><boxGeometry args={[0.16, 2.8, 0.06]} /><meshStandardMaterial map={grain()} color={vary("#3a2414", seed + 10 + i)} /></mesh>)}
    {/* bar counter with tankards and a cask rack */}
    <mesh position={[-1.5, 0.52, -2.45]} castShadow receiveShadow><boxGeometry args={[4.2, 1.04, 0.6]} /><meshStandardMaterial map={oak} color="#5a3a24" roughness={0.55} /></mesh>
    {Array.from({ length: 8 }, (_, k) => <mesh key={k} position={[-3.3 + k * 0.5, 1.12, -2.4 + (k % 2) * 0.1]} castShadow><cylinderGeometry args={[0.045, 0.05, 0.13, 12]} /><meshStandardMaterial color={vary("#8a8e92", seed + k, 0.12)} metalness={0.7} roughness={0.35} /></mesh>)}
    <Barrel p={[-3.3, 1.05, -2.75]} s={0.6} /><Barrel p={[-2.6, 1.05, -2.75]} s={0.6} />
    {/* fireplace */}
    <group position={[3.9, 0, 1.5]}>
      <mesh position={[0, 0.8, 0]} castShadow><boxGeometry args={[0.4, 1.6, 1.8]} /><meshStandardMaterial map={brick} color="#a86a4a" roughness={0.95} /></mesh>
      <mesh position={[-0.21, 0.5, 0]}><planeGeometry args={[0.01, 0.01]} /><meshBasicMaterial color="#000" /></mesh>
      <mesh position={[-0.22, 0.45, 0]} rotation-y={-Math.PI / 2}><planeGeometry args={[1.0, 0.8]} /><meshBasicMaterial color="#1a0e08" /></mesh>
      {[0, 1, 2].map((k) => <mesh key={k} position={[-0.3, 0.18 + k * 0.06, (k - 1) * 0.2]} scale={[0.06, 0.08 + k * 0.03, 0.06] as any}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color={k === 1 ? "#ffd27a" : "#ff8a3a"} toneMapped={false} /></mesh>)}
      <pointLight position={[-0.6, 0.5, 0]} intensity={2.2 * flick} distance={5} decay={2} color="#ff9a4a" />
      <mesh position={[-0.12, 1.65, 0]} castShadow><boxGeometry args={[0.5, 0.1, 2.0]} /><meshStandardMaterial map={oak} color="#3a2414" /></mesh>
    </group>
    {/* tables + benches, tankards, folded papers */}
    {TABLES.map(([x, z], i) => <group key={i} position={[x, 0, z]}>
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow><boxGeometry args={[1.6, 0.06, 0.75]} /><meshStandardMaterial map={oak} color={vary("#6a4a2c", seed + i)} roughness={0.6} /></mesh>
      {[[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]].map(([a, b], j) => <mesh key={j} position={[a, 0.37, b]} castShadow><boxGeometry args={[0.07, 0.74, 0.07]} /><meshStandardMaterial color={vary("#4a3220", seed + i * 4 + j)} /></mesh>)}
      {[-0.62, 0.62].map((b, j) => <mesh key={`b${j}`} position={[0, 0.43, b]} castShadow receiveShadow><boxGeometry args={[1.6, 0.05, 0.28]} /><meshStandardMaterial map={oak} color={vary("#5a3e24", seed + 20 + i * 2 + j)} /></mesh>)}
      <mesh position={[0.4, 0.85, 0.1]} castShadow><cylinderGeometry args={[0.045, 0.05, 0.13, 12]} /><meshStandardMaterial color={vary("#8a8e92", seed + 40 + i)} metalness={0.7} roughness={0.35} /></mesh>
      <mesh position={[-0.4, 0.795, -0.1]} rotation-y={0.3 + i} castShadow><boxGeometry args={[0.32, 0.01, 0.24]} /><meshStandardMaterial color={vary("#e6e0cf", seed + 50 + i)} roughness={0.9} /></mesh>
    </group>)}
    {/* coat pegs, a clock, framed print */}
    {[0, 1, 2, 3].map((k) => <mesh key={k} position={[3.92, 1.7, -2.2 + k * 0.3]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.015, 0.015, 0.12, 6]} /><meshStandardMaterial color={vary("#3a2414", seed + 60 + k)} /></mesh>)}
    <mesh position={[0.8, 1.9, 3.92]} rotation-y={Math.PI}><planeGeometry args={[0.7, 0.5]} /><meshStandardMaterial map={grain()} color="#8a7a5a" /></mesh>
    <Scatter seed={seed + 3} n={50} area={[-3.8, 3.8, -2.8, 3.8]} color="#6a5a4a" size={[0.006, 0.02]} />
    <Motes seed={seed} t={t} n={160} box={[7.6, 2.6, 6.6]} center={[0, 1.4, 0.5]} color="#ffe2b8" size={0.012} rise={0.02} />
  </group>);
};
