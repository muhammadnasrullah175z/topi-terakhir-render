import React, { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "../random";
import { Motes } from "../props/props";
import { IceBlock } from "../props/ice";
import { usePlanks } from "../props/textures";
import type { KitProps } from "../../types";

/**
 * Inside the wooden ice house (docs/research.md R6): stacked blocks packed in sawdust, double plank walls, light shafts through
 * gaps. kit.json → location ice_house, seed 67. Room x ∈ [-6, 6], z ∈ [-5, 5], y ∈ [0, 5.6] (camera stays inside: cameraSolids).
 * Block stack x ∈ [-4.5, 2.5], z ∈ [-4.4, -1.2], 4 layers (top y = 1.72). props.dustFrom (episode s): the top layer turns sawdust-covered.
 * Sawdust heap at [4, 0, -3]. Light shafts from the high gaps on the +x wall.
 */
export const iceHouseGroundY = (_x: number, _z: number) => 0;

export const IceHouseKit: React.FC<KitProps> = ({ seed, t, props }) => {
  const dustFrom = props?.dustFrom as number | undefined; const dust = dustFrom === undefined ? 1 : Math.min(1, Math.max(0, (t - dustFrom) / 1.6));
  const wall = usePlanks([0.07, 0.42, 0.3], seed, 4, 2, true); const floor = usePlanks([0.08, 0.35, 0.36], seed + 1, 3, 3);
  const blocks = useMemo(() => { const out: [number, number, number, number][] = []; for (let l = 0; l < 4; l++) for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) out.push([-4.0 + i * 1.04, 0.22 + l * 0.44, -3.9 + j * 1.0, l]); return out; }, []);
  const heap = useMemo(() => { const g = new THREE.SphereGeometry(1.4, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute; const r = mulberry32(seed);
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.6 + (r() - 0.5) * 0.04); g.computeVertexNormals(); return g; }, [seed]);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[12, 10]} /><meshStandardMaterial map={floor} roughness={0.95} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 0]} receiveShadow><planeGeometry args={[12, 10]} /><meshStandardMaterial color="#c49a62" roughness={1} transparent opacity={0.55} /></mesh>
      {/* walls (inside faces) + roof beams */}
      <mesh position={[0, 2.8, -5]} receiveShadow><planeGeometry args={[12, 5.6]} /><meshStandardMaterial map={wall} roughness={0.95} /></mesh>
      <mesh position={[0, 2.8, 5]} rotation-y={Math.PI} receiveShadow><planeGeometry args={[12, 5.6]} /><meshStandardMaterial map={wall} roughness={0.95} /></mesh>
      <mesh position={[-6, 2.8, 0]} rotation-y={Math.PI / 2} receiveShadow><planeGeometry args={[10, 5.6]} /><meshStandardMaterial map={wall} roughness={0.95} /></mesh>
      {/* +x wall with three high gaps the sun comes through */}
      {[[0, 1.9, 10, 3.8], [0, 5.2, 10, 0.8]].map(([z, y, w, h], i) => <mesh key={i} position={[6, y, z]} rotation-y={-Math.PI / 2} receiveShadow castShadow><planeGeometry args={[w, h]} /><meshStandardMaterial map={wall} roughness={0.95} side={THREE.DoubleSide} /></mesh>)}
      {[-3.6, -1.2, 1.2, 3.6].map((z, i) => <mesh key={i} position={[6, 4.2, z]} rotation-y={-Math.PI / 2} castShadow><planeGeometry args={[1.6, 1.2]} /><meshStandardMaterial map={wall} side={THREE.DoubleSide} /></mesh>)}
      <mesh position={[0, 5.6, 0]} rotation-x={Math.PI / 2}><planeGeometry args={[12, 10]} /><meshStandardMaterial color="#3a2618" side={THREE.DoubleSide} /></mesh>
      {[-4, -1.3, 1.3, 4].map((x) => <mesh key={x} castShadow position={[x, 5.3, 0]}><boxGeometry args={[0.22, 0.3, 10]} /><meshStandardMaterial color="#4a3020" /></mesh>)}
      {[-5.7, 5.7].map((x) => [-4.7, 4.7].map((z) => <mesh key={`${x}${z}`} castShadow position={[x, 2.8, z]}><boxGeometry args={[0.25, 5.6, 0.25]} /><meshStandardMaterial color="#4a3020" /></mesh>))}
      {/* stacked blocks: lower layers already packed, top layer gets covered while sawdust is thrown */}
      {blocks.map(([x, y, z, l], i) => <IceBlock key={i} p={[x, y, z]} s={[1.0, 0.42, 0.95]} dusty={l < 3 ? 0.35 : dust * 0.9} />)}
      {/* sawdust between the stack and the walls + the heap */}
      <mesh position={[-1, 0.9, -4.75]}><boxGeometry args={[8, 1.8, 0.4]} /><meshStandardMaterial color="#c49a62" roughness={1} /></mesh>
      <mesh geometry={heap} position={[4.0, 0, -3.0]} castShadow receiveShadow><meshStandardMaterial color="#c99c5e" roughness={1} /></mesh>
      <mesh castShadow position={[4.6, 0.6, -1.8]} rotation-z={0.6}><boxGeometry args={[0.05, 1.4, 0.05]} /><meshStandardMaterial color="#7a5a34" /></mesh>
      {/* ladder + hanging lantern */}
      <group position={[-5.4, 0, 1.5]} rotation-z={-0.12}>{[-0.25, 0.25].map((z) => <mesh key={z} castShadow position={[0, 2.4, z]}><boxGeometry args={[0.07, 4.8, 0.07]} /><meshStandardMaterial color="#7a5a34" /></mesh>)}
        {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[0, 0.3 + i * 0.38, 0]}><boxGeometry args={[0.05, 0.05, 0.5]} /><meshStandardMaterial color="#7a5a34" /></mesh>)}</group>
      <group position={[-2.5, 4.4 + Math.sin(t * 1.2) * 0.02, 1.5]}>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.01, 0.01, 1, 4]} /><meshStandardMaterial color="#333" /></mesh>
        <mesh><cylinderGeometry args={[0.12, 0.14, 0.3, 8]} /><meshStandardMaterial color="#ffd27a" emissive="#ffb04a" emissiveIntensity={1.4} transparent opacity={0.85} /></mesh>
        <pointLight intensity={1.1} distance={7} decay={2} color="#ffb85a" />
      </group>
      {/* visible light shafts through the gaps (sun from +x, high) */}
      {[-2.4, 0, 2.4].map((z, i) => <mesh key={i} position={[3.4, 3.0, z]} rotation={[0, 0, -0.85]}><cylinderGeometry args={[0.35, 1.1, 6.2, 12, 1, true]} /><meshBasicMaterial color="#ffe0a0" transparent opacity={0.07} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
      <Motes seed={seed} t={t} n={260} box={[10, 5, 8]} center={[0, 0.2, 0]} color="#ffe2b0" size={0.022} rise={0.06} />
    </group>
  );
};
