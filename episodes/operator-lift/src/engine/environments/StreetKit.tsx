import React, { useMemo } from "react";
import * as THREE from "three";
import { Motes, ramp } from "../props/props";
import { useCobbles } from "../props/textures";
import { vary } from "../props/crier";
import { Placard, TextPanel, useBrickTex, useGrime } from "../props/lift";
import { mulberry32 } from "../random";
import type { KitProps } from "../../types";

/**
 * New York avenue, September 1945 (strike, R7) and 1950 (R9). New kit (SquareKit is an English market square).
 * Layout: asphalt avenue x ∈ [-4, 4] along z; kerbed sidewalks x ±4..±7 at y = 0.15 (streetGroundY); tower facades at x = ±7.2
 * from z = -70 to 20 (15–24 m deep blocks, 25–90 m tall, setbacks, window grids with lit/dark panes, cornices, rooftop water
 * tanks); a far skyline at z = -140. Props: lamps, hydrants, 1940s cars and taxis (props.traffic = speed m/s), newsstand,
 * manhole steam (props.cars false hides the 1940s traffic for the ±1900 facade shot), office workers' stair door with a "WALK UP" sign. props.pickets: placards at the door; props.era "1950".
 */
export const streetGroundY = (x: number, _z: number) => (Math.abs(x) > 4 ? 0.15 : 0);

const useWindows = (seed: number, rx: number, ry: number, lit: number) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d")!; const r = mulberry32(seed);
  g.fillStyle = "#8a7a66"; g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 64) for (let x = 0; x < 256; x += 64) {
    g.fillStyle = `hsl(30,${10 + r() * 10}%,${42 + r() * 14}%)`; g.fillRect(x, y, 64, 64);
    const on = r() < lit; g.fillStyle = on ? `hsl(${40 + r() * 10},70%,${62 + r() * 15}%)` : `hsl(210,${15 + r() * 10}%,${18 + r() * 14}%)`; g.fillRect(x + 14, y + 12, 36, 42);
    g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(x + 31, y + 12, 2, 42); g.fillRect(x + 14, y + 32, 36, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}, [seed, rx, ry, lit]);

const Tower: React.FC<{ x: number; z: number; w: number; d: number; h: number; seed: number; side: number }> = ({ x, z, w, d, h, seed, side }) => {
  const win = useWindows(seed, w / 3, h / 4, 0.18); const win2 = useWindows(seed + 7, (w * 0.7) / 3, (h * 0.3) / 4, 0.18);
  const base = useBrickTex(seed, w / 4, 1.2, 20, 20, 30); const tint = vary("#c8b8a0", seed, 0.18);
  return (<group position={[x + side * d / 2, 0, z]}>
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[d, h, w]} /><meshStandardMaterial map={win} color={tint} roughness={0.85} /></mesh>
    <mesh position={[0, h + h * 0.15, 0]} castShadow><boxGeometry args={[d * 0.7, h * 0.3, w * 0.7]} /><meshStandardMaterial map={win2} color={tint} roughness={0.85} /></mesh>
    <mesh position={[-side * (d / 2 + 0.01), 2, 0]} rotation-y={side > 0 ? -Math.PI / 2 : Math.PI / 2}><planeGeometry args={[w, 4]} /><meshStandardMaterial map={base} roughness={0.9} /></mesh>
    <mesh position={[-side * (d / 2 + 0.15), 4.2, 0]} castShadow><boxGeometry args={[0.3, 0.3, w]} /><meshStandardMaterial color={vary("#d8ccb4", seed + 2)} roughness={0.7} /></mesh>
    <mesh position={[-side * (d / 2 + 0.2), h, 0]} castShadow><boxGeometry args={[0.4, 0.5, w]} /><meshStandardMaterial color={vary("#d8ccb4", seed + 3)} roughness={0.7} /></mesh>
    {seed % 3 === 0 && <group position={[0, h * 1.3 + 1.6, 0]}><mesh castShadow><cylinderGeometry args={[1.4, 1.4, 2.4, 16]} /><meshStandardMaterial color="#6a5038" roughness={0.9} /></mesh>
      <mesh position={[0, 1.6, 0]} castShadow><coneGeometry args={[1.5, 0.9, 16]} /><meshStandardMaterial color="#4a3a2a" roughness={0.9} /></mesh></group>}
  </group>);
};

const Car40s: React.FC<{ p: [number, number, number]; color: string; rotY: number; taxi?: boolean }> = ({ p, color, rotY, taxi }) => {
  const grime = useGrime(400 + parseInt(color.slice(1, 4), 16) % 97 + (taxi ? 7 : 0), 1, 1, false);
  return (
  <group position={p} rotation-y={rotY}>
    <mesh position={[0, 0.55, 0]} castShadow><boxGeometry args={[1.7, 0.6, 4.4]} /><meshPhysicalMaterial color={color} metalness={0.5} roughness={0.35} clearcoat={0.8} roughnessMap={grime} bumpMap={grime} bumpScale={0.015} /></mesh>
    <mesh position={[0, 1.05, -0.2]} castShadow scale={[1, 0.6, 1]}><sphereGeometry args={[0.95, 18, 12]} /><meshPhysicalMaterial color={color} metalness={0.5} roughness={0.35} clearcoat={0.8} /></mesh>
    <mesh position={[0, 1.1, -0.2]} scale={[1.02, 0.42, 0.85]}><sphereGeometry args={[0.95, 18, 12]} /><meshStandardMaterial color="#20282c" metalness={0.6} roughness={0.15} /></mesh>
    {[[-0.8, 1.4], [0.8, 1.4], [-0.8, -1.4], [0.8, -1.4]].map(([x, z], i) => <mesh key={i} position={[x, 0.36, z]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.36, 0.36, 0.25, 16]} /><meshStandardMaterial color="#141414" roughness={0.8} /></mesh>)}
    <mesh position={[0, 0.6, 2.21]}><boxGeometry args={[1.2, 0.2, 0.04]} /><meshStandardMaterial color="#d8d8d8" metalness={0.9} roughness={0.2} /></mesh>
    {taxi && <mesh position={[0, 1.62, -0.2]}><boxGeometry args={[0.4, 0.15, 0.2]} /><meshStandardMaterial color="#f2e8c0" emissive="#ffd060" emissiveIntensity={0.4} /></mesh>}
  </group>);
};

export const StreetKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const grime = useGrime(seed + 31, 1, 2);
  const asphalt = useCobbles(seed, 6, 40, false); const walk = useBrickTex(seed + 5, 3, 30, 30, 8, 58);
  const towers = useMemo(() => { const r = mulberry32(seed); const out: { x: number; z: number; w: number; d: number; h: number; s: number; side: number }[] = [];
    for (const side of [-1, 1]) { let z = 20; while (z > -70) { const w = 15 + r() * 9; out.push({ x: side * 7.2, z: z - w / 2, w: w - 0.4, d: 14 + r() * 8, h: 25 + r() * 65, s: Math.floor(r() * 1000), side }); z -= w; } }
    return out; }, [seed]);
  const cars = useMemo(() => { const r = mulberry32(seed + 9); return Array.from({ length: 8 }, (_, i) => ({ lane: i % 2 ? 2 : -2, z: -60 + i * 10 + r() * 4, c: ["#1a1a1c", "#2a3a4a", "#4a2a2a", "#3a4a3a"][Math.floor(r() * 4)], taxi: r() < 0.35 })); }, [seed]);
  const speed = (props.traffic as number | undefined) ?? 3;
  return (<group>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -25]} receiveShadow><planeGeometry args={[8, 100]} /><meshStandardMaterial map={asphalt} color="#5a5a5e" roughness={0.9} /></mesh>
    {[-1, 1].map((s) => <group key={s}>
      <mesh position={[s * 5.5, 0.075, -25]} receiveShadow><boxGeometry args={[3, 0.15, 100]} /><meshStandardMaterial map={walk} roughness={0.9} /></mesh>
      <mesh position={[s * 4.02, 0.08, -25]}><boxGeometry args={[0.06, 0.16, 100]} /><meshStandardMaterial color="#9a968c" roughness={0.8} /></mesh>
      {Array.from({ length: 8 }, (_, k) => <group key={k} position={[s * 4.4, 0.15, 14 - k * 11]}>
        <mesh position={[0, 2.2, 0]} castShadow><cylinderGeometry args={[0.06, 0.09, 4.4, 10]} /><meshStandardMaterial color="#2a3a32" metalness={0.6} roughness={0.5} /></mesh>
        <mesh position={[-s * 0.4, 4.4, 0]}><sphereGeometry args={[0.18, 12, 10]} /><meshStandardMaterial color="#f8ecd0" emissive="#ffd8a0" emissiveIntensity={0.2} /></mesh></group>)}
      <mesh position={[s * 4.5, 0.45, -6 + s * 3]} castShadow><cylinderGeometry args={[0.14, 0.16, 0.6, 12]} /><meshStandardMaterial color="#b02a20" roughness={0.5} /></mesh>
    </group>)}
    {towers.map((b, i) => <Tower key={i} x={b.x} z={b.z} w={b.w} d={b.d} h={b.h} seed={b.s} side={b.side} />)}
    {/* far skyline (haze layer) */}
    {Array.from({ length: 14 }, (_, k) => <mesh key={`sk${k}`} position={[-40 + k * 6.2, 30 + ((k * 37) % 50), -150]}><boxGeometry args={[5.5, 60 + ((k * 37) % 100), 5]} /><meshStandardMaterial color={vary("#8a96a8", k, 0.1)} roughness={1} roughnessMap={grime} bumpMap={grime} bumpScale={0.015} /></mesh>)}
    {props.cars !== false && cars.map((c, i) => { const z = ((c.z + (c.lane > 0 ? -1 : 1) * speed * t + 80) % 100) - 70; return <Car40s key={i} p={[c.lane, 0, z]} color={c.taxi ? "#e8b820" : c.c} rotY={c.lane > 0 ? Math.PI : 0} taxi={c.taxi} />; })}
    {/* newsstand + office door with stair sign */}
    <group position={[5.6, 0.15, -2]}><mesh position={[0, 1.0, 0]} castShadow><boxGeometry args={[1.4, 2.0, 1.0]} /><meshStandardMaterial color="#3a4a3a" roughness={0.7} roughnessMap={grime} bumpMap={grime} bumpScale={0.015} /></mesh>
      {Array.from({ length: 6 }, (_, k) => <mesh key={k} position={[-0.71, 0.6 + (k % 3) * 0.3, -0.3 + Math.floor(k / 3) * 0.5]} rotation-y={-Math.PI / 2}><planeGeometry args={[0.35, 0.25]} /><meshStandardMaterial color={vary("#e8e0c8", k + seed)} roughness={0.9} /></mesh>)}</group>
    <mesh position={[7.15, 1.4, 4]} rotation-y={-Math.PI / 2}><planeGeometry args={[1.6, 2.6]} /><meshStandardMaterial color="#2a1e16" roughness={0.6} roughnessMap={grime} bumpMap={grime} bumpScale={0.015} /></mesh>
    <TextPanel p={[7.1, 3.1, 4]} rotY={-Math.PI / 2} text={(props.door as string) ?? "STAIRS ▸ WALK UP"} w={1.8} h={0.4} bg="#1a1a1a" fg="#f0e0a0" />
    {Boolean(props.pickets) && <><Placard p={[6.4, 0.15, 2.4]} rotY={-Math.PI / 2 + 0.3} tilt={0.1} /><Placard p={[6.5, 0.15, 6]} rotY={-Math.PI / 2 - 0.2} tilt={-0.12} text="ELEVATOR MEN|ON STRIKE" /></>}
    {/* manhole steam */}
    {[[-1.5, -8], [1.8, -26]].map(([x, z], i) => <group key={`st${i}`} position={[x, 0, z]}>{Array.from({ length: 6 }, (_, k) => { const ph = (t * 0.35 + k / 6) % 1;
      return <mesh key={k} position={[Math.sin(k + t) * 0.2, 0.3 + ph * 4, 0]} scale={0.4 + ph * 1.6}><sphereGeometry args={[0.5, 10, 8]} /><meshStandardMaterial color="#f0ece4" transparent opacity={0.22 * (1 - ph)} depthWrite={false} /></mesh>; })}</group>)}
    <Motes seed={seed} t={t} n={220} box={[12, 10, 40]} center={[0, 0.5, -10]} color="#f8eee0" size={0.03} rise={0.03} />
  </group>);
};
void ramp;
