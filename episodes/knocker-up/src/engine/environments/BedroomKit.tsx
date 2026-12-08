import React, { useMemo } from "react";
import * as THREE from "three";
import { fbm2, mulberry32 } from "../random";
import { Motes, useBrickGeometry } from "../props/props";
import { AlarmClock } from "../props/knocker";
import type { KitProps } from "../../types";

/**
 * Upstairs front bedroom of a mill-town terrace (kit.json → location bedroom, seed 47). Open set: no wall at +Z
 * (the camera side). Room x ∈ [-2.2, 2.2], z ∈ [-1.7, 2.4], floor y = 0, ceiling y = 2.6.
 * Sash window in the back wall (z = -1.7), pane centre [0.85, 1.45], 0.85 × 1.25. Outside: the terrace opposite.
 * Bed along the back wall, x ∈ [-2.0, 0.15], z ∈ [-1.55, -0.6], mattress top y = 0.55; pillow at x ≈ -1.7.
 * Sleeper lies with the billboard plane at z = -1.05 (head at -X), the quilt covers x ∈ [-1.25, 0.15].
 * Bedside table top centre [0.55, 0.62, -1.25]: the alarm clock or a candle stands there.
 * props: { mode: "night" | "day", clock?: "none" | "alarm", ring?: [start, end] (episode s), broken?: boolean,
 *          stopAt?: episode s, capOnPost?: boolean }
 */
export const bedroomGroundY = (_x: number, _z: number) => 0;

const useWallpaper = (seed: number, night: boolean) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = night ? "#6d7a6a" : "#a8b39a"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = night ? "#5a6658" : "#8f9c84"; for (let x = 0; x < 256; x += 64) g.fillRect(x, 0, 18, 256);
  g.fillStyle = night ? "#8a6a5a" : "#b58a72"; const r = mulberry32(seed);
  for (let y = 16; y < 256; y += 64) for (let x = 40; x < 256; x += 64) { g.beginPath(); g.arc(x + r() * 4, y, 7, 0, Math.PI * 2); g.fill(); g.fillRect(x - 1, y + 6, 2, 14); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}, [seed, night]);

const Planks: React.FC<{ seed: number }> = ({ seed }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(4.4, 4.1, 44, 41); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const board = Math.floor((x + 3) * 5); const n = fbm2(board * 3.1 + seed, z * 2.5);
      c.setHSL(0.07, 0.42, (Math.abs(((x + 3) * 5) % 1) < 0.08 ? 0.1 : 0.2 + n * 0.1)); cols.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); return g;
  }, [seed]);
  return <mesh geometry={geo} position={[0, 0, 0.35]} receiveShadow><meshStandardMaterial vertexColors roughness={0.7} /></mesh>;
};

export const BedroomKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const night = (props.mode as string) !== "day"; const paper = useWallpaper(seed, night);
  const ring = props.ring as [number, number] | undefined; const stopAt = props.stopAt as number | undefined;
  const opp = useBrickGeometry(9, 7, 0.3, seed + 4, 0.03);
  const wall = <meshStandardMaterial map={paper} roughness={0.95} />;
  return (
    <group>
      <Planks seed={seed} />
      <mesh position={[0, 2.6, 0.35]} rotation-x={Math.PI / 2}><planeGeometry args={[4.4, 4.1]} /><meshStandardMaterial color={night ? "#5f5a52" : "#d8d0bd"} roughness={1} side={THREE.DoubleSide} /></mesh>
      {/* back wall with a window hole (4 pieces) */}
      <mesh position={[-0.86, 1.3, -1.7]} receiveShadow castShadow><boxGeometry args={[2.68, 2.6, 0.12]} />{wall}</mesh>
      <mesh position={[1.74, 1.3, -1.7]} receiveShadow castShadow><boxGeometry args={[0.92, 2.6, 0.12]} />{wall}</mesh>
      <mesh position={[0.85, 0.415, -1.7]} receiveShadow castShadow><boxGeometry args={[0.9, 0.83, 0.12]} />{wall}</mesh>
      <mesh position={[0.85, 2.34, -1.7]} receiveShadow castShadow><boxGeometry args={[0.9, 0.52, 0.12]} />{wall}</mesh>
      {/* side walls */}
      <mesh position={[-2.2, 1.3, 0.35]} rotation-y={Math.PI / 2} receiveShadow castShadow><boxGeometry args={[4.1, 2.6, 0.12]} />{wall}</mesh>
      <mesh position={[2.2, 1.3, 0.35]} rotation-y={Math.PI / 2} receiveShadow castShadow><boxGeometry args={[4.1, 2.6, 0.12]} />{wall}</mesh>
      {/* skirting + picture rail */}
      <mesh position={[0, 0.07, -1.63]}><boxGeometry args={[4.4, 0.14, 0.03]} /><meshStandardMaterial color="#3a2618" roughness={0.6} /></mesh>
      <mesh position={[0, 2.1, -1.63]}><boxGeometry args={[4.4, 0.04, 0.03]} /><meshStandardMaterial color="#3a2618" roughness={0.6} /></mesh>
      {/* sash window: frame, glazing bars, glass, sill, thin curtains */}
      <group position={[0.85, 1.45, -1.7]}>
        {[[-0.47, 0, 0.06, 1.33], [0.47, 0, 0.06, 1.33], [0, 0.66, 1.0, 0.06], [0, -0.66, 1.0, 0.06], [0, 0, 0.9, 0.04], [0, 0, 0.03, 1.25]].map(([x, y, w, h], i) =>
          <mesh key={i} position={[x, y, 0.02]} castShadow><boxGeometry args={[w, h, 0.07]} /><meshStandardMaterial color="#e6dfcf" roughness={0.7} /></mesh>)}
        <mesh position={[0, 0, 0]}><planeGeometry args={[0.86, 1.26]} /><meshStandardMaterial color="#a8c0d8" transparent opacity={0.16} roughness={0.05} metalness={0.4} depthWrite={false} /></mesh>
        <mesh position={[0, -0.72, 0.12]} castShadow><boxGeometry args={[1.1, 0.05, 0.22]} /><meshStandardMaterial color="#d8d0bd" /></mesh>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.62, 0.05, 0.1]}><planeGeometry args={[0.32, 1.45]} /><meshStandardMaterial color={night ? "#6e3a3a" : "#b5564a"} roughness={1} side={THREE.DoubleSide} transparent opacity={0.92} /></mesh>)}
      </group>
      {/* outside: the terrace opposite and the sky (lit by the rig) */}
      <mesh geometry={opp} position={[0.8, 2.0, -7.5]}><meshStandardMaterial vertexColors roughness={0.95} /></mesh>
      {[-1.2, 0.8, 2.8].map((x, i) => <mesh key={i} position={[x, 3.3, -7.33]}><planeGeometry args={[0.8, 1.3]} /><meshStandardMaterial color={night && i === 1 ? "#ffcf86" : "#1d2430"} emissive={night && i === 1 ? "#ffad4a" : "#000"} emissiveIntensity={night && i === 1 ? 1 : 0} /></mesh>)}
      {night && <pointLight position={[1.6, 1.0, -4.0]} intensity={6} distance={9} decay={1.8} color="#ffb85a" />}
      {/* bed: iron frame, mattress, pillow, patchwork quilt */}
      <group>
        {[-2.0, 0.15].map((x) => <mesh key={x} castShadow position={[x, 0.55, -1.08]}><boxGeometry args={[0.05, 1.1, 0.95]} /><meshStandardMaterial color="#20262a" metalness={0.6} roughness={0.4} /></mesh>)}
        {[-2.0, 0.15].map((x) => [-1.55, -0.6].map((z) => <mesh key={`${x}${z}`} castShadow position={[x, 0.6, z]}><cylinderGeometry args={[0.03, 0.03, 1.2, 8]} /><meshStandardMaterial color="#20262a" metalness={0.6} /></mesh>))}
        {[-2.0, 0.15].map((x) => [-1.55, -0.6].map((z) => <mesh key={`k${x}${z}`} position={[x, 1.22, z]}><sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.3} /></mesh>))}
        <mesh castShadow receiveShadow position={[-0.92, 0.42, -1.08]}><boxGeometry args={[2.1, 0.26, 0.92]} /><meshStandardMaterial color="#d9d0bd" roughness={1} /></mesh>
        <mesh castShadow receiveShadow position={[-1.7, 0.62, -1.08]}><boxGeometry args={[0.42, 0.14, 0.7]} /><meshStandardMaterial color="#f0ebe0" roughness={1} /></mesh>
        <mesh castShadow receiveShadow position={[-0.55, 0.64, -1.08]}><boxGeometry args={[1.42, 0.2, 0.98]} /><meshStandardMaterial color={night ? "#5a3a5e" : "#8a4a6e"} roughness={1} /></mesh>
        {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[-1.15 + (i % 6) * 0.24, 0.745, -1.08 + (Math.floor(i / 6) - 0.5) * 0.46]}><boxGeometry args={[0.22, 0.01, 0.44]} /><meshStandardMaterial color={["#a33a2c", "#d9a93c", "#2f5a8a", "#4a6a3a"][i % 4]} roughness={1} /></mesh>)}
        {props.capOnPost === true && <mesh position={[0.15, 1.3, -0.6]} rotation-z={0.3}><sphereGeometry args={[0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#6b5a45" roughness={1} /></mesh>}
      </group>
      {/* bedside table, alarm clock or candle */}
      <group position={[0.55, 0, -1.25]}>
        <mesh castShadow receiveShadow position={[0, 0.3, 0]}><boxGeometry args={[0.42, 0.6, 0.38]} /><meshStandardMaterial color="#5a3a22" roughness={0.75} /></mesh>
        <mesh position={[0, 0.42, 0.195]}><boxGeometry args={[0.3, 0.1, 0.01]} /><meshStandardMaterial color="#3a2414" /></mesh>
        {props.clock === "alarm" ? <AlarmClock p={[0.02, 0.6, 0.02]} t={t} ring={ring} broken={props.broken === true} stopAt={stopAt} scale={1.3} rotY={0.35} />
          : <group position={[0.08, 0.6, 0]}><mesh castShadow position={[0, 0.06, 0]}><cylinderGeometry args={[0.02, 0.02, 0.12, 10]} /><meshStandardMaterial color="#efe6cf" /></mesh></group>}
      </group>
      {/* washstand with jug, chair with jacket, framed sampler, rag rug */}
      <group position={[1.75, 0, -0.6]}>
        <mesh castShadow receiveShadow position={[0, 0.4, 0]}><boxGeometry args={[0.5, 0.8, 0.8]} /><meshStandardMaterial color="#6a4a2e" roughness={0.75} /></mesh>
        <mesh castShadow position={[0, 0.83, 0]}><cylinderGeometry args={[0.2, 0.16, 0.06, 20]} /><meshStandardMaterial color="#e9e4d8" roughness={0.3} /></mesh>
        <mesh castShadow position={[0, 0.98, 0]}><cylinderGeometry args={[0.07, 0.1, 0.26, 16]} /><meshStandardMaterial color="#e9e4d8" roughness={0.3} /></mesh>
      </group>
      <group position={[1.2, 0, 0.5]} rotation-y={-0.6}>
        <mesh castShadow position={[0, 0.45, 0]}><boxGeometry args={[0.42, 0.04, 0.42]} /><meshStandardMaterial color="#5a3a22" /></mesh>
        {[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([x, z], i) => <mesh key={i} castShadow position={[x, 0.22, z]}><boxGeometry args={[0.04, 0.45, 0.04]} /><meshStandardMaterial color="#5a3a22" /></mesh>)}
        <mesh castShadow position={[0, 0.75, -0.19]}><boxGeometry args={[0.42, 0.6, 0.04]} /><meshStandardMaterial color="#5a3a22" /></mesh>
        <mesh castShadow position={[0, 0.7, -0.15]}><boxGeometry args={[0.46, 0.55, 0.06]} /><meshStandardMaterial color="#3e3a44" roughness={1} /></mesh>
      </group>
      <mesh position={[-1.0, 1.65, -1.62]}><boxGeometry args={[0.5, 0.4, 0.03]} /><meshStandardMaterial color="#3a2618" /></mesh>
      <mesh position={[-1.0, 1.65, -1.6]}><planeGeometry args={[0.42, 0.32]} /><meshStandardMaterial color="#e8dcc0" roughness={1} /></mesh>
      <mesh position={[0.6, 0.006, 0.2]} rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[0.7, 32]} /><meshStandardMaterial color="#7a4a3a" roughness={1} /></mesh>
      <Motes seed={seed} t={t} n={night ? 40 : 120} box={[4, 2.4, 3]} center={[0.4, 0.2, -0.3]} color={night ? "#b8c8ff" : "#ffe2a8"} size={0.01} rise={0.01} />
    </group>
  );
};
