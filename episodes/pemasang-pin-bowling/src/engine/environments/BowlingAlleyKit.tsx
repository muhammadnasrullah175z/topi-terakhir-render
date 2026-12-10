import React, { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "../random";
import { Motes, Scatter } from "../props/props";
import { usePlanks } from "../props/textures";
import { Ball, PinSet } from "../props/bowling";
import type { KitProps } from "../../types";

/**
 * Basement bowling alley (docs/research.md R2–R7), one component for both eras (kit.json → locations):
 *   bowling_alley (seed 79) props.era "1910": four maple lanes, gutters, pin decks, the dark pit, kickback walls, the
 *     pin boy's ledge over the pit, padded back cushion, return rails, green-shade lamps, brick walls, tin ceiling, smoke;
 *   props.era "1952": same room, cream masking units + grey AMF-style machines instead of ledges, fluorescent tubes.
 * Layout: lanes along Z. Foul line z = 12, head pin z = -5.2, pin deck to z = -6.4, pit z ∈ [-7.75, -6.6] (floor y = -0.4),
 *   ledge top y = 0.75 at z ∈ [-8.1, -7.8], back wall z = -8.35, side walls x = ±4.4, ceiling y = 3.5.
 *   Lane centres LANE_X; dividers (return rails) at x = -1.8, 0, 1.8; bowlers' area z ∈ [12, 17.5].
 * props: { era, standing?: number[] lanes whose pins stand (default all), noPins?: number[] lanes drawn by the shot,
 *          racks?: boolean ball racks with balls (default true), smoke?: number 0..1 }
 */
export const LANE_X = [-2.7, -0.9, 0.9, 2.7];
export const HEAD_Z = -5.2, PIT_Z: [number, number] = [-7.75, -6.6], PIT_Y = -0.4, LEDGE_Y = 0.75, LEDGE_Z = -7.95;
export const alleyGroundY = (x: number, z: number) => (Math.abs(x) < 3.65 && z > PIT_Z[0] && z < PIT_Z[1] ? PIT_Y : 0);

const useBrickTexture = (seed: number, rx: number, ry: number) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512; const g = c.getContext("2d")!; const r = mulberry32(seed);
  g.fillStyle = "#6b5a4c"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) {
    g.fillStyle = `hsl(${10 + r() * 12},${38 + r() * 14}%,${26 + r() * 12}%)`; g.fillRect(x + 3, y + 3, 58, 26);
    g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x + 3, y + 24, 58, 5); if (r() < 0.25) { g.fillStyle = "rgba(255,240,220,0.08)"; g.fillRect(x + 8, y + 6, 20, 8); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}, [seed, rx, ry]);
const useMaskTexture = () => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = "#eadfc4"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#b8322a"; g.beginPath(); g.moveTo(256, 40); g.lineTo(380, 220); g.lineTo(132, 220); g.closePath(); g.fill();
  g.fillStyle = "#eadfc4"; g.beginPath(); g.moveTo(256, 90); g.lineTo(335, 200); g.lineTo(177, 200); g.closePath(); g.fill();
  g.fillStyle = "#2d4a6a"; g.fillRect(0, 0, 512, 22); g.fillRect(0, 234, 512, 22);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}, []);

const ShadeLamp: React.FC<{ p: [number, number, number]; on: boolean; light?: boolean; hidden?: boolean }> = ({ p, on, light = true, hidden = false }) => (
  <group position={p}>
    {!hidden && <>
    <mesh position={[0, 0.6, 0]}><cylinderGeometry args={[0.006, 0.006, 1.2, 4]} /><meshStandardMaterial color="#111" /></mesh>
    <mesh castShadow><coneGeometry args={[0.26, 0.18, 20, 1, true]} /><meshStandardMaterial color="#2f5a3a" roughness={0.4} metalness={0.3} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, -0.06, 0]}><sphereGeometry args={[0.06, 12, 8]} /><meshStandardMaterial color="#fff2c8" emissive="#ffd890" emissiveIntensity={on ? 4 : 0.2} /></mesh>
    </>}
    {on && light && <pointLight position={[0, -0.15, 0]} intensity={2.6} distance={7} decay={2} color="#ffd59a" />}
  </group>
);

const usePosterTexture = (lines: string[], bg: string, fg: string, accent: string) => useMemo(() => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 384; const g = c.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, 256, 384); g.strokeStyle = accent; g.lineWidth = 10; g.strokeRect(12, 12, 232, 360);
  g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  lines.forEach((l, k) => { g.font = `bold ${k === 0 ? 46 : 30}px Georgia, serif`; g.fillText(l, 128, 90 + k * 70); });
  g.fillStyle = accent; [0, 1, 2].forEach((k) => { g.beginPath(); g.ellipse(88 + k * 40, 318, 9, 24, 0, 0, Math.PI * 2); g.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}, [lines.join("|"), bg, fg, accent]);

const FrontWall: React.FC<{ brick: THREE.Texture; dark: THREE.Texture; modern: boolean; t: number }> = ({ brick, dark, modern }) => {
  const posterA = usePosterTexture(modern ? ["LEAGUE", "NIGHT", "TUES 8 PM"] : ["BOWLING", "5¢ A GAME", "PIN BOYS", "WANTED"], modern ? "#e9e1cc" : "#d8c49a", modern ? "#8a2a24" : "#3a2414", modern ? "#2d4a6a" : "#8a3a2a");
  const posterB = usePosterTexture(modern ? ["NEW!", "AUTOMATIC", "PINSPOTTER"] : ["NO", "SPITTING", "ON FLOOR"], modern ? "#2d4a6a" : "#cdb88c", modern ? "#f4ecd8" : "#2a1c12", modern ? "#b8322a" : "#5a1f1c");
  return (
    <group position={[0, 0, 17.55]}>
      <mesh position={[0, 1.6, 0]} receiveShadow><boxGeometry args={[8.8, 4.2, 0.1]} /><meshStandardMaterial map={brick} color={modern ? "#d9cfc0" : "#ffffff"} roughness={0.9} /></mesh>
      <mesh position={[0, 0.55, -0.06]} receiveShadow><boxGeometry args={[8.8, 1.1, 0.04]} /><meshStandardMaterial map={dark} roughness={0.7} /></mesh>
      <mesh position={[0, 1.12, -0.09]}><boxGeometry args={[8.8, 0.05, 0.06]} /><meshStandardMaterial color="#2a1c12" roughness={0.6} /></mesh>
      {/* entrance door with frame and small window */}
      <group position={[-1.0, 0, -0.07]}>
        <mesh position={[0, 1.1, 0]}><boxGeometry args={[1.05, 2.2, 0.05]} /><meshStandardMaterial color="#3a1f14" roughness={0.6} /></mesh>
        <mesh position={[0, 1.6, -0.03]}><boxGeometry args={[0.55, 0.5, 0.01]} /><meshStandardMaterial color="#e8c88a" emissive="#ffcf80" emissiveIntensity={modern ? 0.4 : 0.8} /></mesh>
        <mesh position={[0.38, 1.0, -0.04]}><sphereGeometry args={[0.04, 10, 8]} /><meshStandardMaterial color="#c8a050" metalness={0.8} roughness={0.3} /></mesh>
        {[-0.56, 0.56].map((dx) => <mesh key={dx} position={[dx, 1.12, 0]}><boxGeometry args={[0.07, 2.3, 0.08]} /><meshStandardMaterial color="#20140c" /></mesh>)}
        <mesh position={[0, 2.28, 0]}><boxGeometry args={[1.2, 0.08, 0.08]} /><meshStandardMaterial color="#20140c" /></mesh>
      </group>
      {/* posters behind the benches */}
      <mesh position={[2.2, 1.95, -0.08]} rotation-y={Math.PI}><planeGeometry args={[0.62, 0.93]} /><meshStandardMaterial map={posterA} roughness={0.8} /></mesh>
      <mesh position={[3.4, 1.85, -0.08]} rotation-y={Math.PI}><planeGeometry args={[0.5, 0.75]} /><meshStandardMaterial map={posterB} roughness={0.8} /></mesh>
      <mesh position={[-2.6, 1.9, -0.08]} rotation-y={Math.PI}><planeGeometry args={[0.62, 0.93]} /><meshStandardMaterial map={posterB} roughness={0.8} /></mesh>
      {/* wall sconces: warm practicals so the wall reads when the camera faces +z */}
      {[0.6, 3.0, -3.0].map((x) => <group key={x} position={[x, 2.35, -0.1]}>
        <mesh><cylinderGeometry args={[0.07, 0.11, 0.16, 12, 1, true]} /><meshStandardMaterial color={modern ? "#f2f2ee" : "#e8c070"} emissive={modern ? "#ffffff" : "#ffcf80"} emissiveIntensity={1.6} side={THREE.DoubleSide} /></mesh>
        <pointLight position={[0, -0.05, -0.25]} intensity={modern ? 0.9 : 1.4} distance={3.2} decay={2} color={modern ? "#f4f8ff" : "#ffcf90"} />
      </group>)}
      {/* hat shelf + umbrella stand by the door */}
      <mesh position={[-2.0, 1.75, -0.18]} castShadow><boxGeometry args={[0.7, 0.04, 0.22]} /><meshStandardMaterial map={dark} /></mesh>
      {[-2.2, -1.85].map((x, k) => <mesh key={x} position={[x, 1.84, -0.18]} castShadow><sphereGeometry args={[0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={["#2a2420", "#4d4436"][k]} roughness={0.8} /></mesh>)}
      <mesh position={[-1.85, 0.3, -0.25]} castShadow><cylinderGeometry args={[0.13, 0.11, 0.6, 14, 1, true]} /><meshStandardMaterial color="#5a4632" metalness={0.4} roughness={0.5} side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

export const BowlingAlleyKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const era = (props.era as string) ?? "1910"; const modern = era === "1952";
  const standing = (props.standing as number[] | undefined) ?? [0, 1, 2, 3]; const noPins = new Set((props.noPins ?? []) as number[]);
  const hideLamps = new Set((props.hideLamps ?? []) as number[]);
  const racks = (props.racks as boolean | undefined) ?? true; const smoke = (props.smoke as number | undefined) ?? (modern ? 0.2 : 0.8);
  const maple = usePlanks([0.09, 0.5, 0.62], seed, 1, 6, true); const boards = usePlanks([0.07, 0.35, 0.3], seed + 1, 4, 4);
  const dark = usePlanks([0.06, 0.4, 0.2], seed + 2, 2, 1, true); const brick = useBrickTexture(seed, 6, 2); const mask = useMaskTexture();
  const laneLen = 12 - PIT_Z[1], laneZ = (12 + PIT_Z[1]) / 2;
  return (
    <group>
      {/* floors: bowlers' area, plain boards between lanes, the pit floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.002, 14.8]} receiveShadow><planeGeometry args={[8.8, 5.6]} /><meshStandardMaterial map={boards} roughness={0.6} /></mesh>
      <mesh position={[0, PIT_Y - 0.02, (PIT_Z[0] + PIT_Z[1]) / 2]} receiveShadow><boxGeometry args={[7.4, 0.04, PIT_Z[1] - PIT_Z[0]]} /><meshStandardMaterial color="#2a1f17" roughness={0.95} /></mesh>
      <mesh position={[0, PIT_Y / 2, PIT_Z[1] - 0.02]} receiveShadow><boxGeometry args={[7.4, -PIT_Y, 0.04]} /><meshStandardMaterial map={dark} roughness={0.8} /></mesh>
      <mesh position={[0, 0.25, 12]}><boxGeometry args={[8.8, 0.004, 0.05]} /><meshBasicMaterial color="#111" /></mesh>
      {LANE_X.map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          {/* glossy maple lane + pin deck (lighter), arrows, gutters */}
          <mesh position={[0, -0.02, laneZ]} receiveShadow><boxGeometry args={[1.05, 0.04, laneLen]} /><meshPhysicalMaterial map={maple} roughness={0.18} clearcoat={0.9} clearcoatRoughness={0.12} /></mesh>
          <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, -5.85]}><planeGeometry args={[1.05, 1.3]} /><meshStandardMaterial color="#e7c48e" transparent opacity={0.35} roughness={0.3} /></mesh>
          {[-2, -1, 0, 1, 2].map((k) => <mesh key={k} rotation-x={-Math.PI / 2} position={[k * 0.2, 0.002, 7.6 - Math.abs(k) * 0.25]}><circleGeometry args={[0.03, 3]} /><meshBasicMaterial color="#3a2414" /></mesh>)}
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.635, -0.005, laneZ]} rotation-x={-Math.PI / 2}><cylinderGeometry args={[0.11, 0.11, laneLen, 14, 1, true, Math.PI / 2, Math.PI]} /><meshStandardMaterial color="#3b2b1f" roughness={0.6} side={THREE.DoubleSide} /></mesh>)}
          {/* pins (kit-level standing sets; shots draw animated ones with noPins) */}
          {!noPins.has(i) && standing.includes(i) && <PinSet p={[0, 0, HEAD_Z]} t={0} mode="standing" />}
          {!noPins.has(i) && !standing.includes(i) && <PinSet p={[0, 0, HEAD_Z]} t={0} mode="fallen" seed={seed + i} />}
          {!modern && <>
            {/* padded back cushion, the pin boy's ledge over the pit */}
            <mesh position={[0, 0.25, PIT_Z[0] - 0.02]} castShadow receiveShadow><boxGeometry args={[1.6, 1.3, 0.12]} /><meshStandardMaterial color="#5a1f1c" roughness={0.75} /></mesh>
            {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[-0.6 + (k % 4) * 0.4, -0.1 + Math.floor(k / 4) * 0.35, PIT_Z[0] + 0.05]}><sphereGeometry args={[0.025, 8, 6]} /><meshStandardMaterial color="#2a0d0b" /></mesh>)}
            <mesh position={[0, LEDGE_Y - 0.03, LEDGE_Z]} castShadow receiveShadow><boxGeometry args={[1.62, 0.06, 0.32]} /><meshStandardMaterial map={dark} roughness={0.7} /></mesh>
            {[-0.7, 0.7].map((s) => <mesh key={s} position={[s, LEDGE_Y / 2 + 0.1, LEDGE_Z - 0.1]} castShadow><boxGeometry args={[0.06, LEDGE_Y + 0.2, 0.06]} /><meshStandardMaterial color="#2a1c12" /></mesh>)}
            <ShadeLamp p={[0, 2.1, -5.8]} on light={Math.abs(x) < 2} hidden={hideLamps.has(i)} />
          </>}
          {modern && <>
            {/* masking unit + machine (1952) */}
            <mesh position={[0, 1.25, -6.7]} castShadow><boxGeometry args={[1.62, 0.9, 0.05]} /><meshStandardMaterial map={mask} roughness={0.6} /></mesh>
            <mesh position={[0, 1.05, -8.0]} castShadow receiveShadow><boxGeometry args={[1.5, 2.9, 1.9]} /><meshStandardMaterial color="#6e7378" metalness={0.55} roughness={0.4} /></mesh>
            <mesh position={[0, 1.9, -7.04]} rotation-x={Math.PI / 2}><torusGeometry args={[0.32, 0.05, 8, 24]} /><meshStandardMaterial color="#3a3d41" metalness={0.8} roughness={0.3} /></mesh>
            <mesh position={[0, 0.5, -7.03]}><boxGeometry args={[1.3, 0.25, 0.02]} /><meshStandardMaterial color="#8a2a24" roughness={0.5} /></mesh>
            <mesh position={[0, 3.2, -4.5]}><boxGeometry args={[0.08, 0.04, 2.4]} /><meshStandardMaterial color="#f4fbff" emissive="#eaf4ff" emissiveIntensity={3} /></mesh>
          </>}
        </group>))}
      {/* dividers / kickback walls / return rails */}
      {[-3.6, -1.8, 0, 1.8, 3.6].map((x) => <group key={x} position={[x, 0, 0]}>
        <mesh position={[0, 0.01, laneZ]} receiveShadow><boxGeometry args={[0.32, 0.02, laneLen]} /><meshStandardMaterial map={dark} roughness={0.6} /></mesh>
        <mesh position={[0, 0.35, -6.5]} castShadow receiveShadow><boxGeometry args={[0.12, 1.5, 2.6]} /><meshStandardMaterial map={dark} roughness={0.7} /></mesh>
        {Math.abs(x) < 3 && [-0.06, 0.06].map((dx) => <mesh key={dx} position={[dx, 0.42, 2.7]} rotation-x={Math.PI / 2 - 0.012}><cylinderGeometry args={[0.012, 0.012, 19.6, 6]} /><meshStandardMaterial color="#8a6a3e" metalness={0.3} roughness={0.5} /></mesh>)}
        {Math.abs(x) < 3 && racks && <group position={[0, 0, 13.0]}>
          <mesh position={[0, 0.35, 0]} castShadow><boxGeometry args={[0.36, 0.08, 1.2]} /><meshStandardMaterial map={dark} /></mesh>
          {[-0.4, 0, 0.4].map((z, k) => <Ball key={k} p={[0, 0.39, z]} t={0} color={k === 1 ? "#3a1a12" : "#16130f"} />)}
        </group>}
      </group>)}
      {/* room: back wall (dark wainscot + brick), side brick walls, tin ceiling with beams */}
      <mesh position={[0, 1.6, -8.35]} receiveShadow><boxGeometry args={[8.8, 4.2, 0.1]} /><meshStandardMaterial map={brick} roughness={0.9} /></mesh>
      {[-4.4, 4.4].map((x) => <group key={x}>
        <mesh position={[x, 1.6, 4.5]} receiveShadow><boxGeometry args={[0.1, 4.2, 26]} /><meshStandardMaterial map={brick} roughness={0.9} /></mesh>
        <mesh position={[x - Math.sign(x) * 0.06, 0.55, 4.5]}><boxGeometry args={[0.04, 1.1, 26]} /><meshStandardMaterial map={dark} roughness={0.7} /></mesh>
        {Array.from({ length: 4 }, (_, k) => <mesh key={k} position={[x - Math.sign(x) * 0.07, 2.0, -2 + k * 4.5]}><boxGeometry args={[0.02, 0.8, 0.6]} /><meshStandardMaterial color={["#a8763e", "#5a6e4a", "#8a3a2a", "#3a4a6a"][k]} roughness={0.8} /></mesh>)}
      </group>)}
      <mesh position={[0, 3.52, 4.5]} rotation-x={Math.PI / 2}><planeGeometry args={[8.8, 26]} /><meshStandardMaterial color={modern ? "#cfc8b8" : "#6a5a44"} roughness={0.7} metalness={modern ? 0 : 0.3} side={THREE.DoubleSide} /></mesh>
      {Array.from({ length: 12 }, (_, k) => <mesh key={k} position={[0, 3.38, -7.5 + k * 2.2]} castShadow><boxGeometry args={[8.8, 0.22, 0.18]} /><meshStandardMaterial map={dark} roughness={0.8} /></mesh>)}
      {!modern && [-2.5, 2.5].map((x) => [3, 9].map((z) => <ShadeLamp key={`${x}${z}`} p={[x, 2.4, z]} on light={z === 9} />))}
      {modern && [-1.8, 1.8].map((x) => [2, 8, 13].map((z) => <mesh key={`${x}${z}`} position={[x, 3.3, z]}><boxGeometry args={[0.1, 0.05, 2.0]} /><meshStandardMaterial color="#f4fbff" emissive="#eaf4ff" emissiveIntensity={3} /></mesh>))}
      {/* bowlers' area dressing: benches, chalk score board, spittoons, coat rack with hats */}
      {[-2.2, 2.2].map((x) => <group key={x} position={[x, 0, 16.2]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow><boxGeometry args={[2.6, 0.06, 0.45]} /><meshStandardMaterial map={dark} /></mesh>
        {[-1.1, 1.1].map((s) => <mesh key={s} position={[s, 0.21, 0]} castShadow><boxGeometry args={[0.06, 0.42, 0.4]} /><meshStandardMaterial color="#2a1c12" /></mesh>)}
      </group>)}
      <group position={[4.32, 0, 13.6]} rotation-y={-Math.PI / 2}>
        <mesh position={[0, 1.55, 0]} castShadow><boxGeometry args={[1.5, 0.9, 0.05]} /><meshStandardMaterial color={modern ? "#1f3a2c" : "#1c2420"} roughness={0.9} /></mesh>
        {Array.from({ length: 10 }, (_, k) => <mesh key={k} position={[-0.68 + k * 0.15, 1.55, -0.03]}><boxGeometry args={[0.006, 0.8, 0.002]} /><meshBasicMaterial color="#cfcabb" /></mesh>)}
        {[0, 1, 2].map((k) => <mesh key={k} position={[0, 1.3 + k * 0.25, -0.03]}><boxGeometry args={[1.4, 0.006, 0.002]} /><meshBasicMaterial color="#cfcabb" /></mesh>)}
      </group>
      {!modern && [[-3.9, 13.4], [3.9, 15.0], [1.0, 16.8]].map(([x, z], k) => <mesh key={k} position={[x, 0.14, z]} castShadow><cylinderGeometry args={[0.12, 0.09, 0.28, 16]} /><meshStandardMaterial color="#b08a3e" metalness={0.8} roughness={0.3} /></mesh>)}
      <group position={[-4.25, 0, 15.5]}>
        <mesh position={[0, 1.7, 0]}><boxGeometry args={[0.06, 0.06, 1.6]} /><meshStandardMaterial color="#2a1c12" /></mesh>
        {[-0.5, 0, 0.5].map((z, k) => <mesh key={k} position={[0.1, 1.82, z]} castShadow><sphereGeometry args={[0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={["#2a2420", "#5d5446", "#1c1c1c"][k]} roughness={0.8} /></mesh>)}
      </group>
      {/* front wall behind the bowlers' benches (closes the room when the camera looks toward +z) */}
      <FrontWall brick={brick} dark={dark} modern={modern} t={t} />
      <Scatter seed={seed + 4} n={40} area={[-4.2, 4.2, 12.2, 17.3]} color="#4a3a2a" size={[0.01, 0.03]} />
      {smoke > 0 && <Motes seed={seed} t={t} n={Math.round(220 * smoke)} box={[8, 3, 20]} center={[0, 1.6, 4]} color={modern ? "#f0f4ff" : "#ffe2b0"} size={0.02} rise={0.04} />}
    </group>
  );
};
