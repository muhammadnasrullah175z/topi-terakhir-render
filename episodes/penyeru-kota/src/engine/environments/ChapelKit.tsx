import React from "react";
import * as THREE from "three";
import { Motes, Scatter } from "../props/props";
import { grain, usePlanks } from "../props/textures";
import { Tapestry, useStone, vary } from "../props/crier";
import type { KitProps } from "../../types";

/**
 * Stone room, two uses (kit.json → locations):
 *   mode "vestry"  parish vestry 1843 (R1): sloped register desk at DESK = [0, 0, -1.4] (writing surface y 0.95), candles, chest, hymn boards
 *   mode "gallery" museum gallery (R2): the Bayeux Tapestry strip on the back wall (y 1.75), rope stanchions at z -2.0, picture lights
 * Layout: floor x ∈ [-3, 3], z ∈ [-3, 3.5]; walls stone; the left wall x = -3 is built AROUND one tall round-headed window opening
 * (z -0.6 … 0.6, y 1.1 … 3.0) and casts shadow, so the sun enters only through the window (M-032). Ceiling y 4.2.
 */
export const DESK: [number, number, number] = [0, 0, -1.4];
const WZ = [-0.6, 0.6], WY = [1.1, 3.0];
const Shaft: React.FC<{ t: number }> = ({ t }) => (<group position={[-2.9, 2.1, 0]} rotation={[0, 0.2, -0.75]}>
  {[0, Math.PI / 2].map((rx) => <mesh key={rx} position={[2.6, 0, 0]} rotation-x={rx} renderOrder={5}><planeGeometry args={[5.2, rx ? 1.1 : 1.8]} />
    <meshBasicMaterial color="#ffe0b0" transparent opacity={0.1 * (1 + 0.08 * Math.sin(t * 0.5))} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} fog={false} /></mesh>)}
</group>);

export const ChapelKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const mode = (props.mode as string) ?? "vestry"; const gallery = mode === "gallery";
  const stone = useStone(seed, 3, 2, true); const floor = usePlanks([0.07, 0.35, 0.28], seed, 2, 2);
  return (<group>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0.25]} receiveShadow><planeGeometry args={[6, 6.5]} /><meshStandardMaterial map={gallery ? stone : floor} roughness={0.8} /></mesh>
    <mesh position={[0, 2.1, -3]} receiveShadow castShadow><boxGeometry args={[6, 4.2, 0.3]} /><meshStandardMaterial map={stone} bumpMap={stone} bumpScale={0.03} roughness={0.95} color={gallery ? "#8a8478" : "#ffffff"} /></mesh>
    <mesh position={[3, 2.1, 0.25]} receiveShadow castShadow><boxGeometry args={[0.3, 4.2, 6.5]} /><meshStandardMaterial map={stone} bumpMap={stone} bumpScale={0.03} roughness={0.95} /></mesh>
    <mesh position={[0, 2.1, 3.5]} receiveShadow castShadow><boxGeometry args={[6, 4.2, 0.3]} /><meshStandardMaterial map={stone} bumpMap={stone} bumpScale={0.03} roughness={0.95} /></mesh>
    {/* left wall built around the window opening */}
    <mesh position={[-3, 2.1, (-3 + WZ[0]) / 2]} castShadow receiveShadow><boxGeometry args={[0.3, 4.2, WZ[0] + 3]} /><meshStandardMaterial map={stone} bumpMap={stone} bumpScale={0.03} roughness={0.95} /></mesh>
    <mesh position={[-3, 2.1, (WZ[1] + 3.5) / 2]} castShadow receiveShadow><boxGeometry args={[0.3, 4.2, 3.5 - WZ[1]]} /><meshStandardMaterial map={stone} bumpMap={stone} bumpScale={0.03} roughness={0.95} /></mesh>
    <mesh position={[-3, WY[0] / 2, 0]} castShadow receiveShadow><boxGeometry args={[0.3, WY[0], 1.2]} /><meshStandardMaterial map={stone} roughness={0.95} /></mesh>
    <mesh position={[-3, (WY[1] + 4.2) / 2, 0]} castShadow receiveShadow><boxGeometry args={[0.3, 4.2 - WY[1], 1.2]} /><meshStandardMaterial map={stone} roughness={0.95} /></mesh>
    <group position={[-3.05, (WY[0] + WY[1]) / 2, 0]} rotation-y={Math.PI / 2}>
      <mesh position={[0, 0, -0.1]}><planeGeometry args={[1.2, 1.9]} /><meshBasicMaterial color="#f8e8c4" toneMapped={false} /></mesh>
      {[-0.3, 0, 0.3].map((x, i) => <mesh key={i} position={[x, 0, 0]} castShadow><boxGeometry args={[0.03, 1.9, 0.04]} /><meshStandardMaterial color={vary("#3a3a3a", seed + i)} metalness={0.6} /></mesh>)}
      {[-0.6, -0.2, 0.2, 0.6].map((y, i) => <mesh key={`h${i}`} position={[0, y, 0]} castShadow><boxGeometry args={[1.2, 0.03, 0.04]} /><meshStandardMaterial color={vary("#3a3a3a", seed + 9 + i)} metalness={0.6} /></mesh>)}
    </group>
    <Shaft t={t} />
    <mesh position={[0, 4.2, 0.25]} rotation-x={Math.PI / 2} castShadow><planeGeometry args={[6, 6.5]} /><meshStandardMaterial map={floor} color="#8a7058" side={THREE.DoubleSide} roughness={0.9} /></mesh>
    {[-2, -0.7, 0.6, 1.9].map((z, i) => <mesh key={i} position={[0, 4.0, z]} castShadow><boxGeometry args={[6, 0.25, 0.22]} /><meshStandardMaterial map={grain()} color={vary("#4a3220", seed + i)} roughness={0.85} /></mesh>)}
    {gallery ? <>
      <Tapestry p={[0, 1.75, -2.82]} len={5.4} t={t} />
      {[-2.4, -0.8, 0.8, 2.4].map((x, i) => <group key={i} position={[x, 0, -2.0]}>
        <mesh position={[0, 0.45, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.9, 10]} /><meshStandardMaterial color={vary("#c9a14a", i)} metalness={0.9} roughness={0.3} /></mesh>
        <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.16, 0.18, 0.04, 16]} /><meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.3} /></mesh></group>)}
      {[-1.6, 0, 1.6].map((x, i) => <mesh key={`r${i}`} position={[x, 0.82, -2.0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.02, 0.02, 1.6, 8]} /><meshStandardMaterial color={vary("#7a1e22", i)} roughness={0.8} /></mesh>)}
      {[-1.8, 0, 1.8].map((x, i) => <group key={`l${i}`} position={[x, 3.0, -2.75]}><mesh><boxGeometry args={[0.5, 0.06, 0.12]} /><meshStandardMaterial color="#c9a14a" metalness={0.8} /></mesh>
        <spotLight position={[0, 0, 0.3]} target-position={[x, 1.7, -2.8]} angle={0.7} penumbra={0.7} intensity={4} distance={4} color="#ffe2b0" /></group>)}
      <mesh position={[2.0, 0.22, 1.6]} castShadow><boxGeometry args={[1.6, 0.44, 0.45]} /><meshStandardMaterial map={grain()} color="#3a2a1e" roughness={0.8} /></mesh>
    </> : <>
      <group position={DESK}>
        <mesh position={[0, 0.9, 0]} rotation-x={0.18} castShadow receiveShadow><boxGeometry args={[1.0, 0.06, 0.7]} /><meshStandardMaterial map={floor} color="#6a4a2c" roughness={0.6} /></mesh>
        <mesh position={[0, 0.45, -0.05]} castShadow><boxGeometry args={[0.9, 0.9, 0.5]} /><meshStandardMaterial map={floor} color="#5a3e24" roughness={0.7} /></mesh>
      </group>
      {[[-0.75, -1.65], [0.75, -1.65]].map(([x, z], i) => <group key={i} position={[x, 1.0, z]}>
        <mesh castShadow><cylinderGeometry args={[0.05, 0.07, 0.1, 12]} /><meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} /></mesh>
        <mesh position={[0, 0.15, 0]} castShadow><cylinderGeometry args={[0.022, 0.022, 0.22, 10]} /><meshStandardMaterial color={vary("#f2ead8", seed + i)} roughness={0.5} /></mesh>
        <mesh position={[0, 0.3, 0]} scale={[0.02, 0.05, 0.02] as any}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></mesh>
        <pointLight position={[0, 0.35, 0.1]} intensity={0.6} distance={2.5} color="#ffb04a" /></group>)}
      <mesh position={[2.2, 0.3, -2.4]} castShadow><boxGeometry args={[1.0, 0.6, 0.6]} /><meshStandardMaterial map={floor} color="#4a3220" roughness={0.7} /></mesh>
      <mesh position={[2.85, 2.2, -0.5]} rotation-y={-Math.PI / 2}><boxGeometry args={[0.9, 1.2, 0.04]} /><meshStandardMaterial map={floor} color="#3a2414" /></mesh>
      {[0, 1, 2].map((k) => <mesh key={k} position={[2.82, 2.5 - k * 0.32, -0.5]} rotation-y={-Math.PI / 2}><planeGeometry args={[0.6, 0.2]} /><meshStandardMaterial color={vary("#f2ead8", seed + k)} /></mesh>)}
    </>}
    <Scatter seed={seed + 3} n={30} area={[-2.8, 2.8, -2.8, 3.2]} color="#6a5a4a" size={[0.006, 0.015]} />
    <Motes seed={seed} t={t} n={140} box={[5.6, 3.8, 6]} center={[0, 1.8, 0.25]} color="#ffe8c0" size={0.012} rise={0.015} />
  </group>);
};
