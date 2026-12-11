import React, { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "../random";
import { Motes, Scatter } from "../props/props";
import { usePlanks, useTiles, grain } from "../props/textures";
import { Fridge, Icebox } from "../props/ice";
import { WallClock } from "../props/bowling";
import { MilkBottle, Carton } from "../props/milk";
import type { KitProps } from "../../types";

/**
 * American kitchen (R6–R8), one room, two eras (kit.json → locations), room shell reused from library kit/bowling-alley 2.0
 * (ExchangeKit): left wall built AROUND its window openings and shadow-casting, so the sun key enters only through the windows (M-032).
 *   era "1930": icebox on the back wall, wood counter, enamel sink under the window, cast-iron stove, two bottles on the table.
 *   era "1955": the same room with a white electric refrigerator in the icebox place (R7), chrome table, cartons (R9).
 * Layout: floor x ∈ [-3, 3], z ∈ [-3, 4]; back wall z = -3 (counter along it, top y 0.9, front z -2.4), left wall x = -3 with two windows
 *   (z centres -1.2 and 1.8, opening 1.0 x 1.3 at y 1.0–2.3), right wall x = 3 with the back door (z 1.5), front wall z = 4, ceiling 2.8.
 *   Fridge/icebox at [2.2, 0, -2.6]; table centre [0, 0, 0.6] (top y 0.76).
 * props: { era, fridgeOpen?: number (episode time the fridge door opens) }
 */
export const FRIDGE_P: [number, number, number] = [2.2, 0, -2.6];
const WIN_Z = [-1.2, 1.8], WH = 0.5, WY: [number, number] = [1.0, 2.3];
const WALL_L: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [[0.5, WY[0] / 2, 7, WY[0]], [0.5, (WY[1] + 2.8) / 2, 7, 2.8 - WY[1]]];
  const e = [-3, ...WIN_Z.flatMap((z) => [z - WH, z + WH]), 4];
  for (let i = 0; i < e.length; i += 2) out.push([(e[i] + e[i + 1]) / 2, (WY[0] + WY[1]) / 2, e[i + 1] - e[i], WY[1] - WY[0]]);
  return out; })();
const usePaper = (seed: number, a: string, b: string) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!; const r = mulberry32(seed);
  g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b;
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 256; x += 32) { g.globalAlpha = 0.5 + r() * 0.5; g.beginPath(); g.arc(x + 8, y + 8, 3.5, 0, 6.28); g.fill(); }
  g.globalAlpha = 1; for (let x = 0; x < 256; x += 64) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(x, 0, 3, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2.4); return t; }, [seed, a, b]);
const Win: React.FC<{ z: number }> = ({ z }) => (<group position={[-2.96, (WY[0] + WY[1]) / 2, z]} rotation-y={Math.PI / 2}>
  <mesh position={[0, 0, -0.06]}><planeGeometry args={[1.0, 1.3]} /><meshBasicMaterial color="#f8e8c4" toneMapped={false} /></mesh>
  {[-0.52, 0.52].map((x) => <mesh key={x} position={[x, 0, 0]} castShadow><boxGeometry args={[0.06, 1.4, 0.1]} /><meshStandardMaterial color="#f0ece0" /></mesh>)}
  {[-0.68, 0, 0.68].map((y) => <mesh key={y} position={[0, y, 0]} castShadow><boxGeometry args={[1.1, 0.06, 0.1]} /><meshStandardMaterial color="#f0ece0" /></mesh>)}
  <mesh castShadow><boxGeometry args={[0.03, 1.3, 0.04]} /><meshStandardMaterial color="#f0ece0" /></mesh>
  {/* half curtain, gingham */}
  <mesh position={[0, -0.32, 0.08]}><planeGeometry args={[1.05, 0.6]} /><meshStandardMaterial color="#d85a4a" roughness={0.95} transparent opacity={0.85} side={THREE.DoubleSide} /></mesh>
  <mesh position={[0, -0.72, 0.14]} castShadow><boxGeometry args={[1.2, 0.05, 0.22]} /><meshStandardMaterial color="#f0ece0" /></mesh>
  {/* geranium pot on the sill */}
  <mesh position={[0.3, -0.62, 0.14]} castShadow><cylinderGeometry args={[0.07, 0.05, 0.12, 10]} /><meshStandardMaterial color="#a8583a" /></mesh>
  <mesh position={[0.3, -0.5, 0.14]} castShadow><icosahedronGeometry args={[0.1, 0]} /><meshStandardMaterial color="#3a6a2a" flatShading /></mesh>
</group>);
const Shaft: React.FC<{ z: number; t: number }> = ({ z, t }) => (<group position={[-2.9, 1.65, z]} rotation={[0, 0.25, -0.62]}>
  {[0, Math.PI / 2].map((rx) => <mesh key={rx} position={[2.4, 0, 0]} rotation-x={rx} renderOrder={5}><planeGeometry args={[4.8, rx ? 1.0 : 1.3]} />
    <meshBasicMaterial color="#ffd9a0" transparent opacity={0.11 * (1 + 0.08 * Math.sin(t * 0.6 + z))} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} fog={false} /></mesh>)}
</group>);

export const KitchenKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const era = (props.era as string) ?? "1930"; const late = era === "1955";
  const tiles = useTiles(late ? "#e8e4da" : "#d8d0bc", late ? "#2a2a2a" : "#7a2e2a", 14, 16);
  const wood = usePlanks([0.07, 0.42, 0.3], seed, 1, 1); const paper = usePaper(seed, late ? "#d8e6e0" : "#efe2bc", late ? "#e07a5a" : "#7a9a6a");
  const fo = props.fridgeOpen as number | undefined;
  const cabinet = late ? "#f2efe6" : "#e9dcc0";
  return (<group>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0.5]} receiveShadow><planeGeometry args={[6, 7]} /><meshStandardMaterial map={tiles} roughness={0.45} /></mesh>
    <mesh position={[0, 1.4, -3]} receiveShadow><boxGeometry args={[6, 2.8, 0.1]} /><meshStandardMaterial map={paper} roughness={0.85} /></mesh>
    {WALL_L.map(([z, y, w, h], k) => <mesh key={k} position={[-3, y, z]} castShadow receiveShadow><boxGeometry args={[0.1, h, w]} /><meshStandardMaterial map={paper} roughness={0.85} /></mesh>)}
    <mesh position={[3, 1.4, 0.5]} receiveShadow castShadow><boxGeometry args={[0.1, 2.8, 7]} /><meshStandardMaterial map={paper} roughness={0.85} /></mesh>
    <mesh position={[0, 1.4, 4]} castShadow receiveShadow><boxGeometry args={[6, 2.8, 0.1]} /><meshStandardMaterial map={paper} roughness={0.85} /></mesh>
    <mesh position={[0, 2.8, 0.5]} rotation-x={Math.PI / 2} castShadow><planeGeometry args={[6, 7]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#f2ead8" side={THREE.DoubleSide} roughness={0.9} /></mesh>
    {/* skirting + plate rail */}
    {[[0, -2.94, 6, 0], [2.94, 0.5, 7, 1], [0, 3.94, 6, 0]].map(([x, z, w, s], k) => <group key={k}>
      <mesh position={[x, 0.08, z]} rotation-y={s ? Math.PI / 2 : 0}><boxGeometry args={[w, 0.16, 0.03]} /><meshStandardMaterial color="#5a3a24" /></mesh>
      <mesh position={[x, 1.95, z]} rotation-y={s ? Math.PI / 2 : 0}><boxGeometry args={[w, 0.04, 0.08]} /><meshStandardMaterial color="#5a3a24" /></mesh></group>)}
    {WIN_Z.map((z) => <Win key={z} z={z} />)}{WIN_Z.map((z) => <Shaft key={`s${z}`} z={z} t={t} />)}
    {/* counter along the back wall with doors, drawers, sink + tap under a shelf */}
    <mesh position={[-0.6, 0.45, -2.7]} castShadow receiveShadow><boxGeometry args={[3.6, 0.9, 0.6]} /><meshStandardMaterial color={cabinet} roughness={0.6} /></mesh>
    <mesh position={[-0.6, 0.92, -2.68]} castShadow receiveShadow><boxGeometry args={[3.7, 0.05, 0.66]} /><meshPhysicalMaterial color={late ? "#d84a3a" : "#c8b890"} roughness={late ? 0.2 : 0.5} clearcoat={late ? 0.8 : 0.2} /></mesh>
    {[-2.0, -1.3, -0.6, 0.1, 0.8].map((x) => <group key={x}><mesh position={[x, 0.42, -2.395]}><planeGeometry args={[0.6, 0.62]} /><meshStandardMaterial color={cabinet} roughness={0.5} /></mesh>
      <mesh position={[x + 0.22, 0.6, -2.37]}><sphereGeometry args={[0.018, 8, 6]} /><meshStandardMaterial color="#c9ccd0" metalness={0.9} /></mesh></group>)}
    <mesh position={[-1.6, 0.86, -2.65]}><boxGeometry args={[0.7, 0.14, 0.45]} /><meshStandardMaterial color="#f6f6f2" roughness={0.2} /></mesh>
    <mesh position={[-1.6, 1.12, -2.9]} rotation-x={0.6} castShadow><cylinderGeometry args={[0.015, 0.015, 0.35, 8]} /><meshStandardMaterial color="#c9ccd0" metalness={0.95} roughness={0.15} /></mesh>
    <mesh position={[-0.6, 1.75, -2.85]} castShadow><boxGeometry args={[3.0, 0.04, 0.26]} /><meshStandardMaterial map={wood} /></mesh>
    {Array.from({ length: 9 }, (_, k) => <mesh key={k} position={[-1.9 + k * 0.32, 1.86, -2.85]} castShadow><cylinderGeometry args={[0.06, 0.06, 0.18, 10]} /><meshStandardMaterial color={["#c84a3a", "#e8d8a0", "#3a6a8a", "#f2efe6"][k % 4]} roughness={0.4} /></mesh>)}
    {/* stove */}
    <group position={[0.9 + (late ? 0 : 0), 0, -2.65]}>
      <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[0.8, 0.9, 0.6]} /><meshStandardMaterial color={late ? "#f2efe6" : "#1c1c1e"} metalness={late ? 0.1 : 0.6} roughness={0.4} /></mesh>
      {[-0.2, 0.2].map((x) => [-0.12, 0.12].map((z) => <mesh key={`${x}${z}`} position={[x, 0.91, z]}><cylinderGeometry args={[0.1, 0.1, 0.02, 16]} /><meshStandardMaterial color="#2a2a2a" /></mesh>))}
      <mesh position={[0.2, 1.0, 0.1]} castShadow><cylinderGeometry args={[0.1, 0.12, 0.16, 16]} /><meshStandardMaterial color="#c84a3a" roughness={0.4} /></mesh>
      {!late && <mesh position={[-0.25, 1.9, -0.15]}><cylinderGeometry args={[0.07, 0.07, 1.8, 10]} /><meshStandardMaterial color="#1c1c1e" metalness={0.6} /></mesh>}
    </group>
    {late ? <Fridge p={FRIDGE_P} t={fo !== undefined ? t - fo : -1} openAt={fo !== undefined ? 0 : undefined} rotY={0} /> : <Icebox p={FRIDGE_P} />}
    {/* table + chairs; bottles (1930) or cartons (1955) on it */}
    <group position={[0, 0, 0.6]}>
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow><boxGeometry args={[1.4, 0.05, 0.9]} /><meshPhysicalMaterial color={late ? "#e8d0c8" : "#a8784a"} roughness={late ? 0.2 : 0.55} clearcoat={late ? 0.6 : 0.2} /></mesh>
      {[[-0.62, -0.38], [0.62, -0.38], [-0.62, 0.38], [0.62, 0.38]].map(([x, z], k) => <mesh key={k} position={[x, 0.37, z]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.74, 8]} /><meshStandardMaterial color={late ? "#d8dcdf" : "#5a3a24"} metalness={late ? 0.9 : 0} roughness={0.3} /></mesh>)}
      {[-1, 1].map((s) => <group key={s} position={[s * 0.95, 0, 0]}><mesh position={[0, 0.46, 0]} castShadow><boxGeometry args={[0.42, 0.04, 0.42]} /><meshStandardMaterial color={late ? "#d84a3a" : "#7a5030"} /></mesh>
        <mesh position={[s * 0.19, 0.75, 0]} castShadow><boxGeometry args={[0.04, 0.6, 0.42]} /><meshStandardMaterial color={late ? "#d84a3a" : "#7a5030"} /></mesh>
        {[[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].map(([x, z], k) => <mesh key={k} position={[x, 0.23, z]}><cylinderGeometry args={[0.015, 0.015, 0.46, 6]} /><meshStandardMaterial color={late ? "#d8dcdf" : "#4a2a18"} metalness={late ? 0.9 : 0} /></mesh>)}</group>)}
      {late ? <><Carton p={[-0.2, 0.785, 0.1]} /><Carton p={[0.05, 0.785, 0.05]} color="#c84a3a" /></> : <><MilkBottle p={[-0.2, 0.785, 0.1]} /><MilkBottle p={[0.0, 0.785, 0.05]} full={false} /></>}
      <mesh position={[0.35, 0.79, -0.1]}><cylinderGeometry args={[0.12, 0.1, 0.02, 20]} /><meshStandardMaterial color="#f6f2e8" roughness={0.3} /></mesh>
    </group>
    {/* back door with a small window, calendar, clock */}
    <group position={[2.95, 0, 1.5]} rotation-y={-Math.PI / 2}>
      <mesh position={[0, 1.05, 0]}><boxGeometry args={[0.9, 2.1, 0.06]} /><meshStandardMaterial color={late ? "#7ab0b8" : "#5a7a5a"} roughness={0.5} /></mesh>
      <mesh position={[0, 1.6, 0.035]}><planeGeometry args={[0.5, 0.5]} /><meshBasicMaterial color="#f8e8c4" toneMapped={false} /></mesh>
      <mesh position={[0.32, 1.0, 0.05]}><sphereGeometry args={[0.03, 8, 6]} /><meshStandardMaterial color="#c9a14a" metalness={0.9} /></mesh>
    </group>
    <WallClock p={[0.2, 2.25, -2.94]} t={t} hour={late ? 8 : 6} minute={5} speed={6} r={0.18} />
    <Scatter seed={seed + 3} n={20} area={[-2.8, 2.8, -2.2, 3.8]} color="#6a5a4a" size={[0.006, 0.015]} />
    <Motes seed={seed} t={t} n={110} box={[5.6, 2.6, 6.5]} center={[0, 1.4, 0.5]} color="#ffe8c0" size={0.012} rise={0.02} />
  </group>);
};
