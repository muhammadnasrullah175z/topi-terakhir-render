import React from "react";
import * as THREE from "three";
import { Barrel, Crate, Motes, TerraceHouse } from "../props/props";
import { useSignTexture } from "../props/ice";
import { useCobbles, usePlanks, useStripes } from "../props/textures";
import type { KitProps, Vec3 } from "../../types";

/**
 * 19th-century town market on a hot summer day (docs/research.md R1–R2: no refrigeration, meat and milk spoil fast).
 * kit.json → location town_market, seed 61. Street along x, cobbles y = 0. Brick terraces facing +z at z = -9.
 * Four stalls at z = -4 (fronts at z = -3.2) centred x = -6, -2, 2, 6: butcher (x=2: hanging meat, flies come from extras),
 * dairy (x=-2: milk churns, pails), greens, fish. Market crowd are characters.
 */
export const marketGroundY = (_x: number, _z: number) => 0;

const Meat: React.FC<{ p: Vec3; t: number; i: number; spoiled?: boolean }> = ({ p, t, i, spoiled }) => (
  <group position={p} rotation-z={Math.sin(t * 1.3 + i) * 0.05}>
    <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.008, 0.008, 0.2, 4]} /><meshStandardMaterial color="#555" metalness={0.8} /></mesh>
    <mesh castShadow position={[0, -0.18, 0]} scale={[1, 1.5, 0.7]}><sphereGeometry args={[0.16, 10, 8]} /><meshStandardMaterial color={spoiled ? "#7d4a3a" : "#b8433f"} roughness={0.55} /></mesh>
    <mesh position={[0.05, -0.12, 0.09]} scale={[0.6, 0.9, 0.3]}><sphereGeometry args={[0.12, 8, 6]} /><meshStandardMaterial color={spoiled ? "#c8b89a" : "#f0e4d4"} roughness={0.6} /></mesh>
  </group>
);

const Churn: React.FC<{ p: Vec3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh castShadow position={[0, 0.3, 0]}><cylinderGeometry args={[0.17, 0.2, 0.6, 16]} /><meshStandardMaterial color="#b9bec2" metalness={0.8} roughness={0.3} /></mesh>
    <mesh castShadow position={[0, 0.66, 0]}><cylinderGeometry args={[0.09, 0.15, 0.14, 16]} /><meshStandardMaterial color="#b9bec2" metalness={0.8} roughness={0.3} /></mesh>
    <mesh position={[0, 0.75, 0]}><cylinderGeometry args={[0.1, 0.1, 0.05, 16]} /><meshStandardMaterial color="#8d9296" metalness={0.8} /></mesh>
  </group>
);

const Stall: React.FC<{ x: number; a: string; b: string; seed: number; children?: React.ReactNode; label: string }> = ({ x, a, b, seed, children, label }) => {
  const stripes = useStripes(a, b, 10); const wood = usePlanks([0.07, 0.4, 0.38], seed, 1, 1); const sign = useSignTexture(label, "#2a1a10", "#f0e2b8", 768, 160);
  return (
    <group position={[x, 0, -4]}>
      {[[-1.5, 0.8], [1.5, 0.8], [-1.5, -0.8], [1.5, -0.8]].map(([px, pz], i) => <mesh key={i} castShadow position={[px, 1.25, pz]}><boxGeometry args={[0.09, 2.5, 0.09]} /><meshStandardMaterial color="#5a3e28" /></mesh>)}
      <mesh castShadow position={[0, 2.55, 0.15]} rotation-x={0.28}><boxGeometry args={[3.3, 0.04, 2.1]} /><meshStandardMaterial map={stripes} roughness={0.9} side={THREE.DoubleSide} /></mesh>
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[-1.5 + i * 0.333 + 0.16, 2.2, 1.18]}><planeGeometry args={[0.33, 0.25]} /><meshStandardMaterial map={stripes} side={THREE.DoubleSide} /></mesh>)}
      <mesh castShadow receiveShadow position={[0, 0.5, 0.55]}><boxGeometry args={[3.0, 1.0, 0.7]} /><meshStandardMaterial map={wood} roughness={0.9} /></mesh>
      <mesh position={[0, 1.95, 1.0]}><planeGeometry args={[1.8, 0.38]} /><meshStandardMaterial map={sign} /></mesh>
      {children}
    </group>);
};

export const TownMarketKit: React.FC<KitProps> = ({ seed, t, props }) => {
  const spoiled = Boolean(props?.spoiled);
  const cob = useCobbles(seed, 20, 14);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -2]} receiveShadow><planeGeometry args={[60, 40]} /><meshStandardMaterial map={cob} roughness={0.85} /></mesh>
      {Array.from({ length: 7 }, (_, i) => <TerraceHouse key={i} p={[-18 + i * 6, 0, -9]} w={5.9} seed={seed + i} lit={0} t={t} smoke={false} floors={i % 2 ? 2 : 3} railings={false} />)}
      {Array.from({ length: 7 }, (_, i) => <TerraceHouse key={`b${i}`} p={[-18 + i * 6, 0, 12]} w={5.9} seed={seed + 20 + i} rotY={Math.PI} lit={0} t={t} smoke={false} floors={3} railings={false} />)}
      <Stall x={2} a="#b8433f" b="#efe6d2" seed={seed + 1} label="DAGING">
        {Array.from({ length: 6 }, (_, i) => <Meat key={i} p={[-1.1 + i * 0.44, 2.05, 0.75]} t={t} i={i} spoiled={spoiled} />)}
        <mesh castShadow position={[0, 2.14, 0.75]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.02, 0.02, 2.9, 6]} /><meshStandardMaterial color="#666" metalness={0.8} /></mesh>
        {[[-0.8, 0.5], [0.1, 0.6], [0.9, 0.45]].map(([x, z], i) => <mesh key={i} castShadow position={[x, 1.07, z]} scale={[1.4, 0.5, 1]}><sphereGeometry args={[0.16, 10, 8]} /><meshStandardMaterial color={spoiled ? "#80503e" : "#c24e47"} roughness={0.5} /></mesh>)}
      </Stall>
      <Stall x={-2} a="#2f5a8a" b="#efe6d2" seed={seed + 2} label="SUSU">
        {[-1, -0.4, 0.3, 0.95].map((x, i) => <Churn key={i} p={[x, 1.0, 0.55]} s={0.8} />)}
        {[-1.0, 0.4].map((x, i) => <group key={i} position={[x, 0, 1.25]}><mesh castShadow position={[0, 0.2, 0]}><cylinderGeometry args={[0.18, 0.15, 0.4, 14]} /><meshStandardMaterial color="#a9adb0" metalness={0.7} roughness={0.35} /></mesh>
          <mesh position={[0, 0.39, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.165, 16]} /><meshStandardMaterial color={spoiled ? "#e2d9a8" : "#f8f6ee"} roughness={spoiled ? 0.95 : 0.3} /></mesh></group>)}
      </Stall>
      <Stall x={6} a="#3b6a3a" b="#efe6d2" seed={seed + 3} label="SAYUR">
        {Array.from({ length: 4 }, (_, i) => <Crate key={i} p={[-1.1 + i * 0.72, 1.0, 0.5]} s={0.5} r={i * 0.1} />)}
        {Array.from({ length: 12 }, (_, i) => <mesh key={`v${i}`} castShadow position={[-1.2 + (i % 4) * 0.72 + (i * 0.37 % 0.2), 1.53, 0.4 + Math.floor(i / 4) * 0.12]}><sphereGeometry args={[0.08, 8, 6]} /><meshStandardMaterial color={["#c23b2a", "#e0a43a", "#5a8a3a"][i % 3]} roughness={0.6} /></mesh>)}
      </Stall>
      <Stall x={-6} a="#d9a93c" b="#5a3e28" seed={seed + 4} label="IKAN">
        {Array.from({ length: 7 }, (_, i) => <mesh key={i} castShadow position={[-1.1 + i * 0.36, 1.04, 0.55]} rotation-y={0.3 * (i % 2 ? 1 : -1)} scale={[1, 0.3, 0.35]}><sphereGeometry args={[0.18, 10, 6]} /><meshStandardMaterial color="#9aa7ae" metalness={0.5} roughness={0.35} /></mesh>)}
      </Stall>
      {[[-9.5, -2.6], [9.5, -2.8], [4.1, -2.2], [-4.2, -2.4]].map(([x, z], i) => <Barrel key={i} p={[x, 0, z]} s={0.9} />)}
      {[[-8.6, -2.2], [8.7, -1.9], [0.2, -2.6]].map(([x, z], i) => <Crate key={i} p={[x, 0, z]} s={0.6} r={i} />)}
      {/* parked handcart */}
      <group position={[11.5, 0, -1.5]} rotation-y={0.4}>
        <mesh castShadow position={[0, 0.7, 0]}><boxGeometry args={[1.8, 0.12, 1.1]} /><meshStandardMaterial color="#7a5a34" /></mesh>
        {[-1, 1].map((k) => <mesh key={k} castShadow position={[0, 0.45, k * 0.6]} rotation-x={Math.PI / 2}><torusGeometry args={[0.42, 0.04, 6, 18]} /><meshStandardMaterial color="#4a3420" /></mesh>)}
        <mesh castShadow position={[1.5, 0.75, 0]}><boxGeometry args={[1.4, 0.06, 0.06]} /><meshStandardMaterial color="#7a5a34" /></mesh>
      </group>
      <Motes seed={seed} t={t} n={140} box={[16, 4, 8]} center={[0, 0.3, -2]} color="#fff1c8" size={0.02} rise={0.08} />
    </group>
  );
};
