import React from "react";
import * as THREE from "three";
import { Icebox, Fridge, useSignTexture } from "../props/ice";
import { usePlanks, useTiles } from "../props/textures";
import type { KitProps } from "../../types";

/**
 * 1930s kitchen (docs/research.md R8: electric refrigerators replace the icebox). kit.json → location kitchen, seed 73.
 * Room x ∈ [-3, 3], z ∈ [-3, 3], y ∈ [0, 2.8]; back wall z = -3 with a window onto the snowy yard; doorway in the -x wall (z ∈ [0, 1.1]).
 * Icebox at [-1.6, 0, -2.6]; electric fridge at [1.3, 0, -2.55] (props.fridge true; props.fridgeOpenAt = episode s the door opens).
 */
export const kitchenGroundY = (_x: number, _z: number) => 0;

export const KitchenKit: React.FC<KitProps> = ({ t, props, seed }) => {
  const floor = useTiles("#1c1c1c", "#efe9dc", 6, 6); const wainscot = useTiles("#ffffff", "#cfe0e8", 12, 2, "#b9c7cf");
  const wood = usePlanks([0.08, 0.35, 0.5], seed, 1, 1); const cal = useSignTexture("1930", "#f4efe2", "#9c2a24", 256, 256);
  const fridge = props?.fridge !== false; const openAt = props?.fridgeOpenAt as number | undefined;
  const wallC = "#e9dfc4";
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[6, 6]} /><meshStandardMaterial map={floor} roughness={0.4} /></mesh>
      {/* back porch beyond the doorway: snowy boards, so a character entering stands on something */}
      <mesh rotation-x={-Math.PI / 2} position={[-4.5, -0.005, 0.55]} receiveShadow><planeGeometry args={[3, 4]} /><meshStandardMaterial map={wood} color="#c8c0b4" roughness={0.9} /></mesh>
      <mesh position={[-6, 1.4, 0.55]} rotation-y={Math.PI / 2}><planeGeometry args={[4, 2.8]} /><meshStandardMaterial color="#dfe8f0" emissive="#cfdcea" emissiveIntensity={0.5} /></mesh>
      {/* back wall with window, side walls (doorway in -x), ceiling */}
      <mesh position={[0, 1.95, -3]} receiveShadow><planeGeometry args={[6, 1.7]} /><meshStandardMaterial color={wallC} roughness={0.9} /></mesh>
      <mesh position={[0, 0.55, -2.99]} receiveShadow><planeGeometry args={[6, 1.1]} /><meshStandardMaterial map={wainscot} roughness={0.35} /></mesh>
      <mesh position={[3, 1.4, 0]} rotation-y={-Math.PI / 2} receiveShadow><planeGeometry args={[6, 2.8]} /><meshStandardMaterial color={wallC} roughness={0.9} /></mesh>
      <mesh position={[-3, 1.4, -1.5]} rotation-y={Math.PI / 2} receiveShadow><planeGeometry args={[3, 2.8]} /><meshStandardMaterial color={wallC} roughness={0.9} /></mesh>
      <mesh position={[-3, 1.4, 2.05]} rotation-y={Math.PI / 2} receiveShadow><planeGeometry args={[1.9, 2.8]} /><meshStandardMaterial color={wallC} roughness={0.9} /></mesh>
      <mesh position={[-3, 2.45, 0.55]} rotation-y={Math.PI / 2}><planeGeometry args={[1.1, 0.7]} /><meshStandardMaterial color={wallC} /></mesh>
      <mesh position={[0, 2.8, 0]} rotation-x={Math.PI / 2}><planeGeometry args={[6, 6]} /><meshStandardMaterial color="#f2ead6" side={THREE.DoubleSide} /></mesh>
      {/* window onto the winter yard: bright, frosted corners */}
      <group position={[-0.15, 1.75, -2.98]}>
        <mesh><planeGeometry args={[1.1, 0.9]} /><meshStandardMaterial color="#cfe2f2" emissive="#dfeefa" emissiveIntensity={0.9} /></mesh>
        <mesh position={[0, 0, 0.01]}><boxGeometry args={[1.18, 0.05, 0.03]} /><meshStandardMaterial color="#f7f3ea" /></mesh>
        <mesh position={[0, 0, 0.01]}><boxGeometry args={[0.05, 0.98, 0.03]} /><meshStandardMaterial color="#f7f3ea" /></mesh>
        <mesh position={[0, -0.5, 0.06]}><boxGeometry args={[1.3, 0.05, 0.14]} /><meshStandardMaterial color="#f7f3ea" /></mesh>
        <mesh position={[0, -0.45, 0.08]}><cylinderGeometry args={[0.06, 0.05, 0.1, 10]} /><meshStandardMaterial color="#b0603a" /></mesh>
      </group>
      <mesh position={[2.98, 1.75, -1.2]} rotation-y={-Math.PI / 2}><planeGeometry args={[0.35, 0.35]} /><meshStandardMaterial map={cal} /></mesh>
      {/* sink cabinet under the window, stove, table, shelves */}
      <mesh castShadow receiveShadow position={[-0.15, 0.45, -2.7]}><boxGeometry args={[1.2, 0.9, 0.55]} /><meshStandardMaterial color="#f4efe2" roughness={0.6} /></mesh>
      <mesh position={[-0.15, 0.91, -2.7]}><boxGeometry args={[1.25, 0.04, 0.58]} /><meshStandardMaterial color="#e8e2d2" roughness={0.3} /></mesh>
      <mesh position={[-0.15, 1.05, -2.92]}><cylinderGeometry args={[0.02, 0.02, 0.25, 8]} /><meshStandardMaterial color="#c9ccd0" metalness={0.9} roughness={0.2} /></mesh>
      <group position={[2.55, 0, 0.3]}>
        <mesh castShadow receiveShadow position={[0, 0.45, 0]}><boxGeometry args={[0.7, 0.9, 1.0]} /><meshStandardMaterial color="#1e1e1e" metalness={0.4} roughness={0.5} /></mesh>
        {[-0.25, 0.25].map((z) => <mesh key={z} position={[0, 0.92, z]}><cylinderGeometry args={[0.14, 0.14, 0.03, 16]} /><meshStandardMaterial color="#333" /></mesh>)}
        <mesh position={[-0.1, 0.94, 0.25]}><cylinderGeometry args={[0.12, 0.13, 0.16, 16]} /><meshStandardMaterial color="#c23b2a" /></mesh>
        <mesh castShadow position={[0.2, 1.6, 0]}><cylinderGeometry args={[0.07, 0.07, 1.4, 8]} /><meshStandardMaterial color="#2a2a2a" /></mesh>
      </group>
      <group position={[0.2, 0, 0.6]}>
        <mesh castShadow receiveShadow position={[0, 0.76, 0]}><boxGeometry args={[1.3, 0.05, 0.85]} /><meshStandardMaterial map={wood} /></mesh>
        <mesh position={[0, 0.79, 0]}><boxGeometry args={[1.0, 0.005, 1.0]} /><meshStandardMaterial color="#d9534a" roughness={0.9} /></mesh>
        {[[-0.58, -0.36], [0.58, -0.36], [-0.58, 0.36], [0.58, 0.36]].map(([x, z], i) => <mesh key={i} castShadow position={[x, 0.37, z]}><boxGeometry args={[0.05, 0.74, 0.05]} /><meshStandardMaterial color="#6e4f2c" /></mesh>)}
        <mesh castShadow position={[0.2, 0.85, 0.1]}><cylinderGeometry args={[0.1, 0.08, 0.12, 14]} /><meshStandardMaterial color="#f4f4f4" /></mesh>
        <mesh castShadow position={[-0.3, 0.84, -0.1]}><cylinderGeometry args={[0.045, 0.045, 0.1, 10]} /><meshStandardMaterial color="#f8f6ee" /></mesh>
      </group>
      <mesh castShadow position={[-2.85, 1.7, -1.6]}><boxGeometry args={[0.25, 0.04, 1.6]} /><meshStandardMaterial map={wood} /></mesh>
      {[-2.2, -1.8, -1.4, -1.0].map((z, i) => <mesh key={i} castShadow position={[-2.85, 1.8, z]}><cylinderGeometry args={[0.06, 0.06, 0.16, 10]} /><meshStandardMaterial color={["#c8a050", "#5a8a3a", "#c23b2a", "#2f5a8a"][i]} /></mesh>)}
      <Icebox p={[-1.6, 0, -2.6]} />
      {fridge && <Fridge p={[1.3, 0, -2.55]} t={t - (openAt ?? 0)} openAt={openAt === undefined ? undefined : 0} />}
      {/* ceiling pendant lamp */}
      <group position={[0.2, 2.35 + Math.sin(t * 0.9) * 0.004, 0.6]}>
        <mesh position={[0, 0.22, 0]}><cylinderGeometry args={[0.008, 0.008, 0.45, 4]} /><meshStandardMaterial color="#333" /></mesh>
        <mesh><coneGeometry args={[0.22, 0.16, 16, 1, true]} /><meshStandardMaterial color="#f2efe6" side={THREE.DoubleSide} emissive="#fff0c8" emissiveIntensity={0.4} /></mesh>
        <pointLight position={[0, -0.1, 0]} intensity={1.2} distance={6} decay={2} color="#ffe2b0" />
      </group>
    </group>
  );
};
