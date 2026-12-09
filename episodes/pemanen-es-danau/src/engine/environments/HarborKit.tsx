import React, { useMemo } from "react";
import * as THREE from "three";
import { fbm2 } from "../random";
import { Barrel, Crate, Motes, useBrickGeometry } from "../props/props";
import { Gulls, IceBlock, useSignTexture } from "../props/ice";
import { usePlanks } from "../props/textures";
import type { KitProps } from "../../types";

/**
 * Boston-style wharf at sunrise (docs/research.md R7: lake ice shipped as far as India, packed in sawdust).
 * kit.json → location harbor, seed 71. Wooden quay deck y = 0 for x ∈ [-30, 30], z ∈ [-8, 1.2]; pilings along z = 1.2;
 * sea water y = -1.3 for z > 1.2. Warehouses at z = -12 facing +z. The ship is an extra (SailShip) so it can sail.
 */
export const harborGroundY = (_x: number, _z: number) => 0;

export const HarborKit: React.FC<KitProps> = ({ seed, t }) => {
  const deck = usePlanks([0.08, 0.32, 0.4], seed, 12, 4);
  const sea = useMemo(() => { const g = new THREE.PlaneGeometry(400, 300, 140, 100); g.rotateX(-Math.PI / 2); return g; }, []);
  const seaAnim = useMemo(() => { const g = sea.clone(); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.sin(x * 0.35 + t * 1.3) * 0.08 + Math.sin(z * 0.5 + t * 0.9 + x * 0.1) * 0.07 + fbm2(x * 0.05, z * 0.05) * 0.1); }
    g.computeVertexNormals(); return g; }, [sea, t]);
  const brick = useBrickGeometry(14, 8, 0.5, seed, 0.03); const sign = useSignTexture("TUDOR ICE CO.", "#1d2a3b", "#f0e2b8");
  return (
    <group>
      <mesh geometry={seaAnim} position={[0, -1.3, 150]} receiveShadow><meshStandardMaterial color="#2b5a74" roughness={0.12} metalness={0.35} /></mesh>
      <mesh receiveShadow position={[0, -0.15, -3.4]}><boxGeometry args={[60, 0.3, 9.2]} /><meshStandardMaterial map={deck} roughness={0.9} /></mesh>
      {Array.from({ length: 31 }, (_, i) => <mesh key={i} castShadow position={[-30 + i * 2, -0.9, 1.15]}><cylinderGeometry args={[0.16, 0.18, 2.2, 8]} /><meshStandardMaterial color="#3e2c1e" roughness={0.95} /></mesh>)}
      {Array.from({ length: 10 }, (_, i) => <group key={`b${i}`} position={[-27 + i * 6, 0, 0.75]}><mesh castShadow position={[0, 0.22, 0]}><cylinderGeometry args={[0.14, 0.18, 0.44, 10]} /><meshStandardMaterial color="#26282b" metalness={0.5} roughness={0.5} /></mesh></group>)}
      {[-14, 2, 18].map((x, i) => <group key={i} position={[x, 0, -12]}>
        <mesh geometry={brick} castShadow receiveShadow position={[0, 4, 0]}><meshStandardMaterial vertexColors roughness={0.92} /></mesh>
        <mesh castShadow position={[0, 4, -4]}><boxGeometry args={[14, 8, 8]} /><meshStandardMaterial color="#4a2e24" /></mesh>
        <mesh castShadow position={[0, 9.2, -3.6]} rotation-x={-0.45}><boxGeometry args={[14.4, 0.2, 9.4]} /><meshStandardMaterial color="#3a3f47" roughness={0.75} /></mesh>
        {[-4.5, 0, 4.5].map((dx) => <mesh key={dx} position={[dx, 1.6, 0.27]}><planeGeometry args={[2.4, 3.2]} /><meshStandardMaterial color="#2a1a10" /></mesh>)}
        {[-4.5, 0, 4.5].map((dx) => <mesh key={`w${dx}`} position={[dx, 5.6, 0.27]}><planeGeometry args={[1.2, 1.6]} /><meshStandardMaterial color="#1d2430" roughness={0.2} metalness={0.3} /></mesh>)}
        {i === 1 && <mesh position={[0, 7.4, 0.28]}><planeGeometry args={[7, 1.1]} /><meshStandardMaterial map={sign} /></mesh>}
      </group>)}
      {/* cargo on the quay: crates, barrels, sawdust-packed blocks waiting for the hold, a cargo boom */}
      {[[-6, -3.2], [-5.2, -3.6], [-6.4, -2.4], [8.5, -3.0], [9.3, -2.6]].map(([x, z], i) => <Crate key={i} p={[x, 0, z]} s={0.75} r={i * 0.4} />)}
      {[[-8, -4], [-8.7, -3.4], [11, -4.2]].map(([x, z], i) => <Barrel key={i} p={[x, 0, z]} />)}
      {Array.from({ length: 6 }, (_, i) => <IceBlock key={`ib${i}`} p={[-2.6 + (i % 3) * 1.05, 0.22 + Math.floor(i / 3) * 0.44, -1.6]} s={[1.0, 0.42, 0.9]} dusty={0.9} />)}
      <group position={[3.2, 0, -1.2]}>
        <mesh castShadow position={[0, 3, 0]}><boxGeometry args={[0.3, 6, 0.3]} /><meshStandardMaterial color="#5a3e28" /></mesh>
        <mesh castShadow position={[0, 5.6, 1.8]} rotation-x={-1.1}><boxGeometry args={[0.18, 0.18, 4.2]} /><meshStandardMaterial color="#5a3e28" /></mesh>
        <mesh position={[0, 4.4, 3.5]}><cylinderGeometry args={[0.015, 0.015, 2.6, 4]} /><meshStandardMaterial color="#b89a5e" /></mesh>
      </group>
      {/* gangplank onto the moored ship */}
      <mesh castShadow position={[-1.2, 0.35, 2.0]} rotation-x={-0.35}><boxGeometry args={[1.0, 0.08, 2.0]} /><meshStandardMaterial map={deck} color="#a08060" /></mesh>
      <group position={[90, -1.3, 160]}>
        <mesh castShadow position={[0, 9, 0]}><cylinderGeometry args={[1.4, 2.0, 18, 12]} /><meshStandardMaterial color="#efe9de" /></mesh>
        <mesh position={[0, 18.6, 0]}><cylinderGeometry args={[1.5, 1.5, 1.6, 12]} /><meshStandardMaterial color="#ffe7a0" emissive="#ffc860" emissiveIntensity={1.2} /></mesh>
      </group>
      <Gulls t={t} n={7} center={[0, 8, 10]} />
      <Motes seed={seed} t={t} n={90} box={[20, 6, 12]} center={[0, 0.3, 0]} color="#ffe6c8" size={0.02} rise={0.04} />
    </group>
  );
};
