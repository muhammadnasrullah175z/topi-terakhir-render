import React, { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "../random";
import { Motes, Scatter } from "../props/props";
import { usePlanks } from "../props/textures";
import { Strowger, Snow } from "../props/exchange";
import { WallClock } from "../props/bowling";
import type { KitProps } from "../../types";

/**
 * Telephone exchange (docs/research.md R1–R9), one component, four eras (kit.json → locations):
 *   era "1878": small Boston exchange room (R2–R3), 3 board positions, gas brackets, tall windows with daylight.
 *   era "1900": big operating room (R4–R6), 8 positions, electric pendant lamps, supervisor aisle, many lit jack lamps.
 *   era "auto": the same hall refilled with Strowger step-by-step selector racks (R8), no board, cool light.
 *   era "1983": Bryant Pond farmhouse office (R9): 2 positions, wood panelling, snowy window, crank phones.
 * Layout: board front face z = -3.3 from x = -4 to 4 (1 m per position, centres BOARD_X), keyshelf top y = 0.78 to z = -2.9,
 *   jack field y ∈ [1.0, 2.2]. Back wall z = -4.0, side walls x = ±5, front wall z = 8, ceiling y = 4.2. Floor y = 0.
 * props: { era, busy?: 0..1 share of jack lamps lit (animated), positions?: number[] which positions exist }
 */
export const BOARD_Z = -3.3, SHELF_Y = 0.78, SHELF_Z = -2.95, JACK_Y: [number, number] = [1.0, 2.2];
export const BOARD_X = [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5];
const useWallpaper = (seed: number, a: string, b: string) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256; const g = c.getContext("2d")!; const r = mulberry32(seed);
  g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b;
  for (let y = 0; y < 256; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < 256; x += 64) { g.beginPath(); g.ellipse(x + 16, y + 16, 6, 12, r() * 0.3, 0, Math.PI * 2); g.fill(); g.fillRect(x + 15, y + 26, 2, 14); }
  g.fillStyle = "rgba(0,0,0,0.06)"; for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 3); return t;
}, [seed, a, b]);
/** jack field texture: rows of brass jack rings with numbers, drawn once */
const useJackField = (seed: number) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 640; const g = c.getContext("2d")!; const r = mulberry32(seed);
  g.fillStyle = "#3a2316"; g.fillRect(0, 0, 512, 640);
  for (let row = 0; row < 16; row++) { g.fillStyle = "#24160e"; g.fillRect(0, row * 40 + 34, 512, 4);
    for (let col = 0; col < 12; col++) { const x = 24 + col * 41, y = 18 + row * 40;
      g.fillStyle = "#c9a14a"; g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); g.fillStyle = "#0c0806"; g.beginPath(); g.arc(x, y, 4.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#e8dcc0"; g.font = "8px monospace"; g.fillText(String(row * 12 + col + Math.floor(r() * 2)), x - 7, y + 17); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}, [seed]);

const Position: React.FC<{ x: number; seed: number; t: number; busy: number; jacks: THREE.Texture; wood: THREE.Texture }> = ({ x, seed, t, busy, jacks, wood }) => {
  const lamps = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: 18 }, () => ({ x: (r() - 0.5) * 0.78, y: JACK_Y[0] + 0.08 + r() * 1.05, ph: r() * 9, per: 2 + r() * 4, duty: r() })); }, [seed]);
  const plugs = useMemo(() => { const r = mulberry32(seed + 5); return Array.from({ length: 10 }, (_, k) => ({ x: -0.36 + k * 0.08, up: r() < 0.55, c: r() < 0.5 ? "#5a2a1e" : "#1e1e22" })); }, [seed]);
  return (<group position={[x, 0, 0]}>
    {/* cabinet: base, desk, upright, cornice */}
    <mesh position={[0, 0.38, BOARD_Z + 0.25]} castShadow receiveShadow><boxGeometry args={[0.98, 0.76, 0.6]} /><meshStandardMaterial map={wood} roughness={0.55} /></mesh>
    <mesh position={[0, SHELF_Y, SHELF_Z - 0.05]} castShadow receiveShadow><boxGeometry args={[0.98, 0.05, 0.55]} /><meshPhysicalMaterial map={wood} roughness={0.3} clearcoat={0.6} /></mesh>
    <mesh position={[0, 1.6, BOARD_Z - 0.18]} castShadow receiveShadow><boxGeometry args={[0.98, 1.7, 0.3]} /><meshStandardMaterial map={wood} roughness={0.6} /></mesh>
    <mesh position={[0, 1.6, BOARD_Z - 0.025]}><planeGeometry args={[0.86, 1.3]} /><meshStandardMaterial map={jacks} roughness={0.5} metalness={0.25} /></mesh>
    <mesh position={[0, 2.5, BOARD_Z - 0.12]} castShadow><boxGeometry args={[1.02, 0.12, 0.42]} /><meshStandardMaterial map={wood} roughness={0.5} /></mesh>
    <mesh position={[0, 2.33, BOARD_Z - 0.02]}><boxGeometry args={[0.9, 0.08, 0.02]} /><meshStandardMaterial color="#d8c9a0" roughness={0.6} /></mesh>
    {/* jack lamps blinking (calls coming in) */}
    {lamps.map((l, k) => { const on = ((t + l.ph) % l.per) / l.per < busy * (0.4 + l.duty * 0.6);
      return <mesh key={k} position={[l.x, l.y, BOARD_Z - 0.01]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.014, 0.014, 0.012, 24]} /><meshStandardMaterial color={on ? "#e8a43a" : "#5a4528"} emissive="#ff9a2a" emissiveIntensity={on ? 1.2 : 0} roughness={0.3} /></mesh>; })}
    {/* keyshelf: two rows of brass plugs, key switches */}
    {plugs.map((p, k) => <group key={k} position={[p.x, SHELF_Y + 0.025, SHELF_Z - 0.18]}>
      <mesh position={[0, p.up ? 0.04 : 0.01, 0]}><cylinderGeometry args={[0.012, 0.012, p.up ? 0.08 : 0.02, 24]} /><meshStandardMaterial color="#c9a14a" metalness={0.85} roughness={0.25} /></mesh>
      <mesh position={[0, 0.002, 0.14]}><boxGeometry args={[0.025, 0.012, 0.05]} /><meshStandardMaterial color="#141414" /></mesh>
      <mesh position={[0, 0.03, 0.14]} rotation-x={k % 3 ? 0.4 : -0.4}><cylinderGeometry args={[0.005, 0.005, 0.05, 6]} /><meshStandardMaterial color="#e8e2d0" /></mesh>
    </group>)}
    {/* hanging cord loops under the shelf */}
    {plugs.filter((p) => !p.up).slice(0, 4).map((p, k) => <mesh key={k} position={[p.x, SHELF_Y - 0.22, SHELF_Z + 0.02]}><torusGeometry args={[0.12, 0.006, 4, 16, Math.PI]} /><meshStandardMaterial color={p.c} /></mesh>)}
  </group>);
};
const Stool: React.FC<{ p: [number, number, number] }> = ({ p }) => (<group position={p}>
  <mesh position={[0, 0.66, 0]} castShadow><cylinderGeometry args={[0.18, 0.18, 0.05, 16]} /><meshStandardMaterial color="#5a3420" roughness={0.6} /></mesh>
  {[0, 1, 2].map((k) => <mesh key={k} position={[Math.cos(k * 2.09) * 0.12, 0.33, Math.sin(k * 2.09) * 0.12]} rotation={[Math.sin(k * 2.09) * 0.15, 0, -Math.cos(k * 2.09) * 0.15]} castShadow><cylinderGeometry args={[0.015, 0.015, 0.66, 6]} /><meshStandardMaterial color="#2a1a10" /></mesh>)}
</group>);
const Pendant: React.FC<{ p: [number, number, number]; gas?: boolean }> = ({ p, gas }) => (<group position={p}>
  <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.006, 0.006, 1.0, 4]} /><meshStandardMaterial color="#111" /></mesh>
  <mesh><coneGeometry args={[0.22, 0.14, 18, 1, true]} /><meshStandardMaterial color={gas ? "#c8b48a" : "#e8e4d8"} side={THREE.DoubleSide} roughness={0.4} /></mesh>
  <mesh position={[0, -0.05, 0]}><sphereGeometry args={[0.05, 10, 8]} /><meshStandardMaterial color="#fff4d0" emissive={gas ? "#ffb860" : "#ffe0a0"} emissiveIntensity={4} /></mesh>
  <pointLight position={[0, -0.15, 0]} intensity={gas ? 1.6 : 2.2} distance={6} decay={2} color={gas ? "#ffbf70" : "#ffe2b0"} />
</group>);
/** left wall x = -5 split around windows (z centres -1.8, 1.5, 4.8; opening 1.1 wide, y 1.05–2.95): [zCentre, yCentre, width, height] */
const WIN_Z = [-1.8, 1.5, 4.8], WIN_HALF = 0.55, WIN_Y: [number, number] = [1.05, 2.95];
const WALL_L: [number, number, number, number][] = (() => {
  const out: [number, number, number, number][] = [[2, WIN_Y[0] / 2, 12, WIN_Y[0]], [2, (WIN_Y[1] + 4.2) / 2, 12, 4.2 - WIN_Y[1]]];
  const edges = [-4, ...WIN_Z.flatMap((z) => [z - WIN_HALF, z + WIN_HALF]), 8];
  for (let i = 0; i < edges.length; i += 2) { const a = edges[i], b = edges[i + 1]; out.push([(a + b) / 2, (WIN_Y[0] + WIN_Y[1]) / 2, b - a, WIN_Y[1] - WIN_Y[0]]); }
  return out; })();
const Window: React.FC<{ p: [number, number, number]; rotY: number; snow?: boolean; t: number; night?: boolean }> = ({ p, rotY, snow, t, night }) => (<group position={p} rotation-y={rotY}>
  <mesh position={[0, 0, -0.04]}><planeGeometry args={[1.1, 1.9]} /><meshBasicMaterial color={night ? "#2a3550" : snow ? "#dfe6ee" : "#f6e6c0"} toneMapped={false} /></mesh>
  {[-0.56, 0.56].map((x) => <mesh key={x} position={[x, 0, 0]} castShadow><boxGeometry args={[0.07, 2.0, 0.1]} /><meshStandardMaterial color="#e8e0cc" /></mesh>)}
  {[-0.98, 0, 0.98].map((y) => <mesh key={y} position={[0, y, 0]}><boxGeometry args={[1.2, 0.07, 0.1]} /><meshStandardMaterial color="#e8e0cc" /></mesh>)}
  <mesh position={[0, 0, 0]} castShadow><boxGeometry args={[0.03, 1.9, 0.04]} /><meshStandardMaterial color="#e8e0cc" /></mesh>
  {snow && <Snow p={[0, -0.95, -0.4]} t={t} n={90} box={[1.1, 1.9, 0.4]} />}
  <mesh position={[0, -1.05, 0.1]} castShadow><boxGeometry args={[1.3, 0.06, 0.25]} /><meshStandardMaterial color="#e8e0cc" /></mesh>
</group>);

/** F1 level-up: visible sun shafts from the left windows (additive, fading with distance), daylight eras only.
 * Direction follows the key light of rigs exchange_1878/1900 (sun from -x, high), so beams land on the floor in front of the board. */
const useShaftAlpha = () => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 32; const g = c.getContext("2d")!;
  const h = g.createLinearGradient(0, 0, 256, 0); h.addColorStop(0, "#fff"); h.addColorStop(0.6, "#aaa"); h.addColorStop(1, "#000");
  g.fillStyle = h; g.fillRect(0, 0, 256, 32); const v = g.createLinearGradient(0, 0, 0, 32); v.addColorStop(0, "rgba(0,0,0,0.85)"); v.addColorStop(0.2, "rgba(0,0,0,0)"); v.addColorStop(0.8, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.85)");
  g.fillStyle = v; g.fillRect(0, 0, 256, 32); const t = new THREE.CanvasTexture(c); return t; }, []);
const LightShafts: React.FC<{ zs: number[]; t: number; color: string; strength: number; tilt: number }> = ({ zs, t, color, strength, tilt }) => {
  const alpha = useShaftAlpha(); const L = 6.5;
  return (<group>{zs.map((z, k) => { const flick = 1 + 0.08 * Math.sin(t * 0.7 + k * 1.9);
    return (<group key={z} position={[-4.9, 2.0, z]} rotation={[0, 0.12, -tilt]}>
      {[0, Math.PI / 2].map((rx) => <mesh key={rx} position={[L / 2, 0, 0]} rotation-x={rx} renderOrder={5}>
        <planeGeometry args={[L, rx ? 1.1 : 1.9]} />
        <meshBasicMaterial color={color} alphaMap={alpha} transparent opacity={strength * flick} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} fog={false} />
      </mesh>)}
      {/* sun patch on the floor where the beam lands */}
    </group>); })}
  </group>);
};

export const ExchangeKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const era = (props.era as string) ?? "1900"; const busy = (props.busy as number | undefined) ?? (era === "1900" ? 0.7 : 0.35);
  const small = era === "1878"; const farm = era === "1983"; const auto = era === "auto";
  const xs = (props.positions as number[] | undefined)?.map((i) => BOARD_X[i]) ?? (small ? [-1.0, 0.0, 1.0] : farm ? [-0.5, 0.5] : auto ? [] : BOARD_X);
  const wood = usePlanks([0.07, 0.48, 0.24], seed, 1, 2, true); const floor = usePlanks([0.08, 0.38, 0.32], seed + 1, 6, 8);
  const jacks = useJackField(seed); const paper = useWallpaper(seed, farm ? "#6a4a32" : small ? "#7a5a3e" : "#a39a7c", farm ? "#5a3e28" : small ? "#8a3a2a" : "#7a6e52");
  const wallC = auto ? "#9aa3a8" : "#ffffff"; const day = small || era === "1900";
  return (<group>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2]} receiveShadow><planeGeometry args={[10, 12]} /><meshStandardMaterial map={floor} roughness={0.55} color={auto ? "#9a9a9a" : "#ffffff"} /></mesh>
    {/* runner carpet behind the operators */}
    {!auto && !farm && <mesh rotation-x={-Math.PI / 2} position={[0, 0.003, -1.7]} receiveShadow><planeGeometry args={[8, 0.9]} /><meshStandardMaterial color="#5a1f22" roughness={0.9} /></mesh>}
    <mesh position={[0, 2.1, -4.0]} receiveShadow><boxGeometry args={[10, 4.2, 0.1]} /><meshStandardMaterial map={paper} color={wallC} roughness={0.85} /></mesh>
    {/* right wall solid; left wall built around the window openings and shadow-casting in daylight eras, so the sun key
        enters ONLY through the windows: window-shaped light pools on floor/people, the rest of the room in shade (F1 level-up) */}
    <mesh position={[5, 2.1, 2]} receiveShadow><boxGeometry args={[0.1, 4.2, 12]} /><meshStandardMaterial map={paper} color={wallC} roughness={0.85} /></mesh>
    {(day ? WALL_L : [[2, 2.1, 12, 4.2]]).map(([z, y, w, h], k) => <mesh key={`wl${k}`} position={[-5, y, z]} castShadow={day} receiveShadow><boxGeometry args={[0.1, h, w]} /><meshStandardMaterial map={paper} color={wallC} roughness={0.85} /></mesh>)}
    <mesh position={[0, 2.1, 8]} castShadow={day} receiveShadow><boxGeometry args={[10, 4.2, 0.1]} /><meshStandardMaterial map={paper} color={wallC} roughness={0.85} /></mesh>
    {/* wainscot all round */}
    {[[0, -3.94, 10, 0], [-4.94, 2, 12, 1], [4.94, 2, 12, 1], [0, 7.94, 10, 0]].map(([x, z, w, side], k) => <group key={k}>
      <mesh position={[x, 0.5, z]} rotation-y={side ? Math.PI / 2 : 0}><boxGeometry args={[w, 1.0, 0.04]} /><meshStandardMaterial map={wood} color={auto ? "#8a8f94" : "#ffffff"} roughness={0.6} /></mesh>
      <mesh position={[x, 1.02, z]} rotation-y={side ? Math.PI / 2 : 0}><boxGeometry args={[w, 0.05, 0.07]} /><meshStandardMaterial color="#2a1a10" /></mesh></group>)}
    <mesh position={[0, 4.2, 2]} rotation-x={Math.PI / 2} castShadow={day}><planeGeometry args={[10, 12]} /><meshStandardMaterial color={auto ? "#b8bcbf" : "#d8ccb0"} side={THREE.DoubleSide} roughness={0.8} /></mesh>
    {Array.from({ length: 6 }, (_, k) => <mesh key={k} position={[0, 4.08, -3.2 + k * 2.1]} castShadow><boxGeometry args={[10, 0.2, 0.16]} /><meshStandardMaterial map={wood} /></mesh>)}
    {/* windows on the left wall */}
    {[-1.8, 1.5, 4.8].map((z) => <Window key={z} p={[-4.93, 2.0, z]} rotY={Math.PI / 2} t={t} snow={farm} />)}
    {(small || era === "1900") && <LightShafts zs={[-1.8, 1.5, 4.8]} t={t} color={small ? "#ffc070" : "#ffd89a"} strength={small ? 0.24 : 0.2} tilt={small ? 0.42 : 0.55} />}
    {/* the board */}
    {xs.map((x, i) => <Position key={x} x={x} seed={seed + i * 13} t={t} busy={busy} jacks={jacks} wood={wood} />)}
    {xs.map((x) => <Stool key={x} p={[x, 0, -2.45]} />)}
    {/* cable trunk: bundled cables from the board up into the ceiling */}
    {!auto && <mesh position={[xs.length ? xs[xs.length - 1] + 0.7 : 0, 2.6, -3.7]} castShadow><cylinderGeometry args={[0.12, 0.12, 3.2, 12]} /><meshStandardMaterial color="#3a2a22" roughness={0.8} /></mesh>}
    {/* lights */}
    {!auto && (small || farm ? [[-1, 0], [1.2, 1.5]] : [[-3, -1.5], [0, -1.5], [3, -1.5], [-2, 2.5], [2, 2.5]]).map(([x, z], k) => <Pendant key={k} p={[x, 3.0, z]} gas={small} />)}
    {/* Strowger racks (era auto, R8) */}
    {auto && [-3, -1, 1, 3].map((x) => <group key={x} position={[x, 0, -1.0]}>
      <mesh position={[0, 1.4, 0]} castShadow receiveShadow><boxGeometry args={[0.08, 2.8, 4.8]} /><meshStandardMaterial color="#3a3d41" metalness={0.6} roughness={0.4} /></mesh>
      {Array.from({ length: 4 }, (_, row) => Array.from({ length: 8 }, (_, col) => <Strowger key={`${row}${col}`} p={[0.08, 0.15 + row * 0.66, -2.1 + col * 0.6]} rotY={Math.PI / 2} t={t} at={((row * 8 + col) * 0.37) % 3} scale={0.6} />))}
      {[-0.06, 0.06].map((dx) => <mesh key={dx} position={[dx * 4, 3.3, 0]}><boxGeometry args={[0.05, 0.05, 5]} /><meshStandardMaterial color="#5a5e62" metalness={0.6} /></mesh>)}
    </group>)}
    {auto && [-2, 0, 2].map((x) => [-1, 2.5].map((z) => <group key={`${x}${z}`} position={[x, 3.8, z]}>
      <mesh><boxGeometry args={[0.1, 0.05, 1.6]} /><meshStandardMaterial color="#f4fbff" emissive="#eaf4ff" emissiveIntensity={2.5} /></mesh>
      <pointLight position={[0, -0.2, 0]} intensity={1.4} distance={6} decay={2} color="#e8f2ff" /></group>))}
    {/* dressing: wall clock, supervisor desk, coat rack with hats, rules board, stove (farm) */}
    <WallClock p={[auto ? 0 : 0, 3.25, -3.93]} t={t} hour={small ? 9 : farm ? 23 : 10} minute={10} speed={20} />
    {!auto && !farm && <group position={[3.6, 0, 3.6]}>
      <mesh position={[0, 0.74, 0]} castShadow receiveShadow><boxGeometry args={[1.4, 0.06, 0.7]} /><meshStandardMaterial map={wood} /></mesh>
      {[[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]].map(([x, z], k) => <mesh key={k} position={[x, 0.37, z]} castShadow><boxGeometry args={[0.05, 0.74, 0.05]} /><meshStandardMaterial color="#2a1a10" /></mesh>)}
      <mesh position={[-0.3, 0.8, 0]} castShadow><boxGeometry args={[0.4, 0.06, 0.3]} /><meshStandardMaterial color="#e9dfc6" /></mesh>
      <mesh position={[0.4, 0.86, 0.05]} castShadow><cylinderGeometry args={[0.05, 0.05, 0.18, 10]} /><meshStandardMaterial color="#6a5a3a" metalness={0.5} /></mesh>
    </group>}
    {!auto && <group position={[-4.75, 0, 6.5]}>
      <mesh position={[0, 0.9, 0]} castShadow><cylinderGeometry args={[0.025, 0.04, 1.8, 8]} /><meshStandardMaterial color="#2a1a10" /></mesh>
      {[0, 2.1, 4.2].map((a, k) => <mesh key={k} position={[Math.cos(a) * 0.16, 1.72, Math.sin(a) * 0.16]} castShadow><sphereGeometry args={[0.11, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={["#3a2a3a", "#5a4a3a", "#2a3a4a"][k]} roughness={0.8} /></mesh>)}
    </group>}
    {farm && <group position={[3.4, 0, -1.2]}>
      <mesh position={[0, 0.45, 0]} castShadow><cylinderGeometry args={[0.32, 0.36, 0.9, 18]} /><meshStandardMaterial color="#1c1c1e" metalness={0.6} roughness={0.5} /></mesh>
      <mesh position={[0, 2.4, 0]}><cylinderGeometry args={[0.07, 0.07, 3.0, 10]} /><meshStandardMaterial color="#1c1c1e" metalness={0.6} /></mesh>
      <pointLight position={[0, 0.5, 0.45]} intensity={0.8} distance={2.5} color="#ff8a40" />
    </group>}
    <Scatter seed={seed + 4} n={30} area={[-4.6, 4.6, -2, 7.5]} color="#4a3a2a" size={[0.01, 0.025]} />
    <Motes seed={seed} t={t} n={auto ? 60 : 140} box={[9, 3.5, 9]} center={[0, 2, 2.5]} color={auto ? "#f0f4ff" : "#ffe6b8"} size={0.016} rise={0.03} />
  </group>);
};
