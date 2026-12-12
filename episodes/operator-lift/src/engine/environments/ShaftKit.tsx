import React from "react";
import { grain, useTiles } from "../props/textures";
import { Motes } from "../props/props";
import { vary } from "../props/crier";
import { HatCounter, TextPanel, keyLerp, useBrickTex, useNumeral, useWallpaper } from "../props/lift";
import type { KitProps } from "../../types";
import { Wild } from "./Wild";

/**
 * Lift shaft (new, operator-lift). Interior with no sky: brick walls on three sides cast shadows; the only openings are the
 * landing doors in the front wall z = 0.95 (x ±0.7, 2.2 m high) every FLOOR_H, each lintel with a big painted floor number (F7).
 * Floor 3 (y = 7.2) is the department store (HATS & GLOVES counters). Corridor lamps near the car are real point lights.
 * Used by CarKit (inside view, shaft slides by -carY) and as the `shaft` location (fixed shaft, camera in the pit, car rises).
 */
export const FLOOR_H = 3.6;
const FLOORS = 7;

const Landing: React.FC<{ y: number; n: number; seed: number; store: boolean; near: boolean }> = ({ y, n, seed, store, near }) => {
  const wall = useWallpaper(seed + n, store ? "#6a2a2a" : "#3a4a3a", store ? "#d8b070" : "#a89a70", 4, 1.5);
  const floor = useTiles(store ? "#e8e0cc" : "#d8d0bc", store ? "#5a2a2a" : "#3a3a40", 6, 4);
  const num = useNumeral(String(n + 1)); const numFloor = useNumeral(String(n + 1), "#d9a93c", "#1e1a18");
  return (<group position={[0, y, 0]}>
    {/* sill plate + landing floor + corridor */}
    <mesh position={[0, -0.025, 1.0]} castShadow receiveShadow><boxGeometry args={[1.5, 0.05, 0.12]} /><meshStandardMaterial color="#6a6660" metalness={0.8} roughness={0.35} /></mesh>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, 3.5]} receiveShadow><planeGeometry args={[6, 5]} /><meshPhysicalMaterial map={floor} roughness={0.3} clearcoat={0.4} /></mesh>
    <mesh position={[0, -0.15, 3.5]}><boxGeometry args={[6, 0.3, 5]} /><meshStandardMaterial map={grain()} color="#4a4238" /></mesh>
    <mesh position={[0, 1.5, 6.0]} castShadow receiveShadow><boxGeometry args={[6, 3.0, 0.2]} /><meshStandardMaterial map={wall} roughness={0.8} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 3.0, 1.5, 3.5]} castShadow receiveShadow><boxGeometry args={[0.2, 3.0, 5]} /><meshStandardMaterial map={wall} roughness={0.8} /></mesh>)}
    <mesh position={[0, 3.0, 3.5]} castShadow><boxGeometry args={[6, 0.12, 5]} /><meshStandardMaterial map={grain()} color="#e8dcc4" /></mesh>
    <mesh position={[0, 0.5, 5.88]}><boxGeometry args={[6, 1.0, 0.04]} /><meshStandardMaterial map={grain()} color={vary("#4a2e1e", n + seed)} roughness={0.5} /></mesh>
    {/* lintel number (inside the shaft, faces the car) + corridor lamp */}
    <mesh position={[0, 2.9, 0.945]} rotation-y={Math.PI}><planeGeometry args={[0.7, 0.7]} /><meshStandardMaterial map={num} roughness={0.8} /></mesh>
    <mesh position={[0, 2.5, 1.015]}><planeGeometry args={[0.36, 0.36]} /><meshStandardMaterial map={num} roughness={0.8} /></mesh>
    {/* brass-and-tile floor number at the sill: readable from a low camera when the car stops level (F7, S22) */}
    <mesh position={[0, 0.004, 1.4]} rotation-x={-Math.PI / 2}><planeGeometry args={[0.5, 0.5]} /><meshStandardMaterial map={numFloor} metalness={0.4} roughness={0.35} /></mesh>
    <mesh position={[0, 2.85, 3.0]}><sphereGeometry args={[0.12, 14, 10]} /><meshBasicMaterial color="#ffe6b0" toneMapped={false} /></mesh>
    {near && <pointLight position={[0, 2.6, 2.6]} intensity={3.5} distance={7} decay={2} color="#ffd8a0" />}
    {store ? (<group>
      <HatCounter p={[-1.6, 0, 3.4]} rotY={Math.PI / 2} seed={seed + 3} />
      <HatCounter p={[1.6, 0, 3.6]} rotY={-Math.PI / 2} seed={seed + 9} />
      <TextPanel p={[0, 2.35, 5.85]} text="HATS & GLOVES" w={2.4} h={0.5} rotY={Math.PI} bg="#1a1a1a" fg="#f0d080" />
      <TextPanel p={[0, 2.35, 5.89]} text="HATS & GLOVES" w={2.4} h={0.5} bg="#1a1a1a" fg="#f0d080" />
      {[-2.2, 2.2].map((x, i) => <group key={i} position={[x, 0, 5.4]}><mesh position={[0, 0.9, 0]} castShadow><cylinderGeometry args={[0.04, 0.12, 1.8, 10]} /><meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} /></mesh>
        <mesh position={[0, 1.75, 0]} castShadow scale={[1, 0.6, 1]}><sphereGeometry args={[0.16, 16, 10]} /><meshStandardMaterial color={i ? "#7a2a3a" : "#2a3a5a"} roughness={0.7} /></mesh></group>)}
    </group>) : (<group>
      <mesh position={[-1.8, 1.05, 5.88]}><boxGeometry args={[0.9, 2.1, 0.06]} /><meshStandardMaterial map={grain()} color={vary("#5a3a24", n)} roughness={0.5} /></mesh>
      <mesh position={[-1.8, 1.6, 5.84]}><planeGeometry args={[0.6, 0.5]} /><meshPhysicalMaterial color="#d8e0e0" roughness={0.1} transmission={0.3} /></mesh>
      <mesh position={[1.6, 1.4, 5.88]}><boxGeometry args={[0.7, 0.9, 0.04]} /><meshStandardMaterial color={vary("#2a3a2a", n * 3)} roughness={0.7} /></mesh>
    </group>)}
  </group>);
};

export const Shaft: React.FC<{ seed: number; carY: number; t: number; wild?: Set<string> }> = ({ seed, carY, t, wild = new Set() }) => {
  const side = (sx: number) => wild.has(sx < 0 ? "left" : "right");
  const brick = useBrickTex(seed, 2, 14); const brickF = useBrickTex(seed + 1, 0.4, 1.2);
  const H = FLOORS * FLOOR_H + 3; const cw = 18 - carY * 0.85; // counterweight runs opposite
  return (<group>
    {[-1, 1].map((s) => <Wild key={s} hide={side(s)}><mesh position={[s * 1.1, H / 2 - 1.5, 0]} castShadow receiveShadow><boxGeometry args={[0.2, H, 2.2]} /><meshStandardMaterial map={brick} roughness={0.92} /></mesh></Wild>)}
    <Wild hide={wild.has("back")}><mesh position={[0, H / 2 - 1.5, -1.05]} castShadow receiveShadow><boxGeometry args={[2.4, H, 0.2]} /><meshStandardMaterial map={brick} roughness={0.92} /></mesh></Wild>
    {/* machine-room slab closing the top of the shaft, with the sheave the cables run over */}
    <mesh position={[0, H - 1.4, 0]} castShadow receiveShadow><boxGeometry args={[2.4, 0.3, 2.4]} /><meshStandardMaterial map={brickF} color="#5a5048" roughness={0.95} /></mesh>
    <mesh position={[0, H - 1.85, 0]} rotation-x={Math.PI / 2} castShadow><cylinderGeometry args={[0.45, 0.45, 0.12, 28]} /><meshStandardMaterial color="#3a3a3e" metalness={0.8} roughness={0.4} /></mesh>
    <mesh position={[0, -1.5, 0]} receiveShadow><boxGeometry args={[2.4, 0.1, 2.2]} /><meshStandardMaterial map={brickF} color="#6a6058" roughness={1} /></mesh>
    {/* front wall between the landing openings */}
    {Array.from({ length: FLOORS }, (_, i) => <group key={i} position={[0, i * FLOOR_H, 0.98]}>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.9, FLOOR_H / 2 - 0.6, 0]} castShadow receiveShadow><boxGeometry args={[0.4, FLOOR_H, 0.06]} /><meshStandardMaterial map={brickF} roughness={0.9} /></mesh>)}
      <mesh position={[0, 2.2 + (FLOOR_H - 2.2) / 2, 0]} castShadow receiveShadow><boxGeometry args={[1.4, FLOOR_H - 2.2, 0.06]} /><meshStandardMaterial map={brickF} roughness={0.9} /></mesh>
      {/* painted level marks on the wall: where the car floor must stop (R4) */}
      <mesh position={[-0.82, 0.0, -0.035]}><boxGeometry args={[0.18, 0.025, 0.01]} /><meshBasicMaterial color="#f2e8c8" toneMapped={false} /></mesh>
    </group>)}
    {/* guide rails, counterweight, cables */}
    {[-1, 1].map((s) => <Wild key={`r${s}`} hide={side(s)}><mesh position={[s * 0.95, H / 2 - 1.5, 0]} castShadow><boxGeometry args={[0.06, H, 0.1]} /><meshStandardMaterial color="#4a4640" metalness={0.8} roughness={0.4} /></mesh></Wild>)}
    <Wild hide={wild.has("back") || wild.has("left")}><group position={[-0.6, cw, -0.85]}>
      <mesh castShadow><boxGeometry args={[0.5, 1.4, 0.2]} /><meshStandardMaterial color="#3a3836" metalness={0.6} roughness={0.5} /></mesh>
      {[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[0, -0.6 + k * 0.3, 0.101]}><boxGeometry args={[0.48, 0.02, 0.005]} /><meshStandardMaterial color="#1a1a1a" /></mesh>)}
      <mesh position={[0, (H - cw) / 2 + 0.7, 0]}><cylinderGeometry args={[0.01, 0.01, H - cw, 6]} /><meshStandardMaterial color="#2a2a2a" metalness={0.7} /></mesh>
    </group></Wild>
    {Array.from({ length: FLOORS }, (_, i) => <Landing key={i} y={i * FLOOR_H} n={i} seed={seed} store={i === 2} near={Math.abs(i * FLOOR_H - carY) < 5} />)}
    <Motes seed={seed} t={t} n={160} box={[2, 8, 1.8]} center={[0, carY - 2, 0]} color="#e8d8b0" size={0.012} rise={0.02} />
  </group>);
};


export const ShaftKit: React.FC<KitProps & { Car: React.FC<{ seed: number; t: number; props: Record<string, unknown>; carY: number }> }> = ({ seed, t, props = {}, Car }) => {
  const carY = keyLerp(props.ride as [number, number][] | undefined, t, 0);
  return (<group><Shaft seed={seed} carY={carY} t={t} /><Car seed={seed} t={t} props={props} carY={carY} /></group>);
};
