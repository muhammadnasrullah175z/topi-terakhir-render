import React, { useMemo } from "react";
import * as THREE from "three";
import { fbm2, mulberry32 } from "../random";
import { Motes } from "../props/props";
import type { KitProps } from "../../types";

/**
 * Frozen lake for the stage-5 tease (next episode: ice harvesting, research N1–N3). kit.json → location ice_lake, seed 53.
 * Ice surface y = 0 for x ∈ [-40, 40], z ∈ [-30, 8]; snowy shore rises beyond. Open cut channel along x at z ∈ [-3.4, -2.2]
 * with floating blocks. Marked grid of saw grooves on the ice. Wooden ice house at [-14, 0, -22]. Pine ring.
 */
export const iceGroundY = (_x: number, _z: number) => 0;

export const IceLakeKit: React.FC<KitProps> = ({ seed, t }) => {
  const ice = useMemo(() => {
    const g = new THREE.PlaneGeometry(80, 38, 160, 76); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const n = fbm2(x * 0.15 + seed, z * 0.15); const snow = Math.max(0, fbm2(x * 0.08, z * 0.08 + seed) - 0.45) * 2;
      c.setHSL(0.56, 0.35 - snow * 0.25, 0.62 + n * 0.12 + snow * 0.2); cols.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); return g;
  }, [seed]);
  const shore = useMemo(() => {
    const g = new THREE.PlaneGeometry(220, 160, 110, 80); g.rotateX(-Math.PI / 2); const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) - 11; const inLake = Math.abs(x) < 42 && z > -32 && z < 10;
      const d = inLake ? 0 : Math.min(Math.abs(Math.abs(x) - 42), z > 10 ? z - 10 : z < -32 ? -32 - z : 99, 99);
      p.setY(i, inLake ? -0.3 : Math.min(9, d * 0.18) + fbm2(x * 0.05, z * 0.05) * 2 - 0.2); }
    g.computeVertexNormals(); return g;
  }, []);
  const pines = useMemo(() => { const r = mulberry32(seed + 9); return Array.from({ length: 70 }, () => { const a = r() * Math.PI * 2; const rad = 52 + r() * 30; return { x: Math.cos(a) * rad * 1.1, z: Math.sin(a) * rad * 0.7 - 11, s: 0.8 + r() * 0.8 }; }).filter((p) => p.z < 4 || Math.abs(p.x) > 30); }, [seed]);
  const blocks = useMemo(() => { const r = mulberry32(seed + 2); return Array.from({ length: 9 }, (_, i) => ({ x: -8 + i * 1.5 + r() * 0.3, r: (r() - 0.5) * 0.2 })); }, [seed]);
  return (
    <group>
      <mesh geometry={ice} position={[0, 0, -11]} receiveShadow><meshStandardMaterial vertexColors roughness={0.25} metalness={0.05} /></mesh>
      <mesh geometry={shore} position={[0, 0, 11 - 11]} receiveShadow><meshStandardMaterial color="#f1f3f6" roughness={0.9} /></mesh>
      {/* saw grooves: a marked grid like the ice plough cut (N2) */}
      {Array.from({ length: 14 }, (_, i) => <mesh key={`gx${i}`} position={[-10 + i * 1.5, 0.004, -8]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.04, 9]} /><meshBasicMaterial color="#5f7f99" /></mesh>)}
      {Array.from({ length: 7 }, (_, i) => <mesh key={`gz${i}`} position={[0, 0.004, -12 + i * 1.5]} rotation-x={-Math.PI / 2}><planeGeometry args={[21, 0.04]} /><meshBasicMaterial color="#5f7f99" /></mesh>)}
      {/* open channel with floating blocks */}
      <mesh position={[0, -0.05, -2.8]} rotation-x={-Math.PI / 2}><planeGeometry args={[30, 1.2]} /><meshStandardMaterial color="#14283a" roughness={0.05} metalness={0.3} /></mesh>
      {blocks.map((b, i) => <mesh key={i} castShadow position={[b.x, 0.02 + Math.sin(t * 1.3 + i) * 0.015, -2.8]} rotation-y={b.r}><boxGeometry args={[1.2, 0.35, 0.95]} /><meshPhysicalMaterial color="#cfe6f5" roughness={0.1} transmission={0.4} thickness={0.4} /></mesh>)}
      {/* stacked blocks on a sledge, tools stuck in snow */}
      <group position={[5, 0, -6]}>
        <mesh castShadow position={[0, 0.12, 0]}><boxGeometry args={[2.6, 0.12, 1.3]} /><meshStandardMaterial color="#6e4f2c" /></mesh>
        {[0, 1, 2].map((k) => [0, 1].map((j) => <mesh key={`${k}${j}`} castShadow position={[-0.8 + k * 0.8, 0.38 + j * 0.42, 0]}><boxGeometry args={[0.75, 0.4, 1.1]} /><meshPhysicalMaterial color="#d6ecf8" roughness={0.12} transmission={0.3} thickness={0.4} /></mesh>))}
      </group>
      {[[2, -4.5, 0.2], [2.4, -4.6, -0.3]].map(([x, z, r], i) => <group key={i} position={[x, 0, z]} rotation-z={r}>
        <mesh castShadow position={[0, 0.7, 0]}><boxGeometry args={[0.05, 1.4, 0.25]} /><meshStandardMaterial color="#9aa3ab" metalness={0.8} roughness={0.3} /></mesh>
        <mesh castShadow position={[0, 1.42, 0]}><boxGeometry args={[0.5, 0.06, 0.06]} /><meshStandardMaterial color="#7a5a34" /></mesh>
      </group>)}
      {/* the big wooden ice house on the shore */}
      <group position={[-14, 0, -24]}>
        <mesh castShadow receiveShadow position={[0, 5, 0]}><boxGeometry args={[18, 10, 9]} /><meshStandardMaterial color="#7a5034" roughness={0.95} /></mesh>
        <mesh castShadow position={[0, 11.4, 0]} rotation-z={Math.PI / 4}><boxGeometry args={[6.6, 6.6, 9.4]} /><meshStandardMaterial color="#e9eef3" roughness={0.9} /></mesh>
        {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[-7.5 + i * 3, 5, 4.52]}><planeGeometry args={[0.12, 10]} /><meshStandardMaterial color="#4a2e1c" /></mesh>)}
        <mesh position={[3, 3, 4.53]}><planeGeometry args={[2.4, 4]} /><meshStandardMaterial color="#2a1a10" /></mesh>
        <mesh castShadow position={[6, 4, 9]} rotation-x={0.45}><boxGeometry args={[1.2, 0.2, 11]} /><meshStandardMaterial color="#6e4f2c" /></mesh>
      </group>
      {pines.map((p, i) => <group key={i} position={[p.x, 0, p.z]} scale={p.s}>
        <mesh castShadow position={[0, 1, 0]}><cylinderGeometry args={[0.2, 0.3, 2, 6]} /><meshStandardMaterial color="#4a3020" /></mesh>
        {[0, 1, 2].map((k) => <mesh key={k} castShadow position={[0, 2.6 + k * 1.8, 0]}><coneGeometry args={[2.4 - k * 0.65, 3.0, 8]} /><meshStandardMaterial color={k === 2 ? "#e8eef2" : "#244232"} roughness={0.9} /></mesh>)}
      </group>)}
      <Motes seed={seed} t={t} n={260} box={[12, 6, 10]} center={[0, 0.5, -3]} color="#ffffff" size={0.03} rise={-0.25} />
    </group>
  );
};
