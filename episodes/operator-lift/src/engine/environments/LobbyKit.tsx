import React from "react";
import * as THREE from "three";
import { Motes } from "../props/props";
import { grain, useTiles } from "../props/textures";
import { ramp } from "../props/props";
import { SignBoard, useStone, vary } from "../props/crier";
import { MailSacks, Placard, TextPanel } from "../props/lift";
import type { KitProps } from "../../types";

/**
 * operator-lift: grown from the teaser seed (library/seed/operator-lift); props.sign, props.sacks, props.placards, props.notice added.
 * Teaser for the next profession (library/seed/operator-lift): office-building lobby, New York, late 1930s.
 * Layout: floor x ∈ [-4, 4], z ∈ [-3, 5]; back wall z = -3 with the lift at x = 0 (opening 1.3 x 2.3, brass doors slide apart
 *   between props.open = [from, to] episode s and close again from props.close), car interior lit, floor-indicator dial above
 *   (needle sweeps with props.dial = [from, to]). Tall window on the left wall x = -4 (z 1.5, door-height opening): the low sun
 *   enters only through it (M-032). Marble checker floor, two fluted columns, palms, bench, sconces.
 */
export const LobbyKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const floor = useTiles("#e8e2d4", "#2a2a2e", 8, 8, "#c8c0b0"); const marble = useStone(seed, 2, 2, true);
  const op = props.open as [number, number] | undefined; const cl = props.close as number | undefined; const dial = props.dial as [number, number] | undefined;
  const o = op ? ramp(t, op[0], op[1]) * (1 - (cl !== undefined ? ramp(t, cl, cl + 0.9) : 0)) : 0;
  const ang = dial ? -1.2 + 2.4 * ramp(t, dial[0], dial[1]) : -1.2;
  return (<group>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, 1]} receiveShadow><planeGeometry args={[8, 8]} /><meshPhysicalMaterial map={floor} roughness={0.25} clearcoat={0.6} /></mesh>
    {/* back wall around the lift opening */}
    <mesh position={[-2.33, 1.6, -3]} castShadow receiveShadow><boxGeometry args={[3.35, 3.2, 0.2]} /><meshStandardMaterial map={marble} color="#e8d8c0" roughness={0.4} /></mesh>
    <mesh position={[2.33, 1.6, -3]} castShadow receiveShadow><boxGeometry args={[3.35, 3.2, 0.2]} /><meshStandardMaterial map={marble} color="#e8d8c0" roughness={0.4} /></mesh>
    <mesh position={[0, 2.75, -3]} castShadow><boxGeometry args={[1.3, 0.9, 0.2]} /><meshStandardMaterial map={marble} color="#e8d8c0" roughness={0.4} /></mesh>
    {/* car interior: wood panels, warm bulb, lever controller */}
    <group position={[0, 0, -3.8]}>
      <mesh position={[0, 1.15, -0.65]}><boxGeometry args={[1.3, 2.3, 0.05]} /><meshStandardMaterial map={grain()} color="#7a4a2a" roughness={0.5} /></mesh>
      {[-1, 1].map((s) => <mesh key={`cw${s}`} position={[s * 0.66, 1.15, 0]} castShadow receiveShadow><boxGeometry args={[0.04, 2.3, 1.36]} /><meshStandardMaterial map={grain()} color={vary("#7a4a2a", s + 7)} roughness={0.5} /></mesh>)}
      <mesh position={[0, 0.01, 0]} rotation-x={-Math.PI / 2}><planeGeometry args={[1.3, 1.4]} /><meshStandardMaterial map={grain()} color="#3a2a1e" /></mesh>
      <mesh position={[0, 2.28, 0]} rotation-x={Math.PI / 2}><planeGeometry args={[1.3, 1.4]} /><meshBasicMaterial color="#ffe2a8" toneMapped={false} side={THREE.DoubleSide} /></mesh>
      <pointLight position={[0, 2.0, 0.2]} intensity={2.5 * (0.3 + o)} distance={4} color="#ffd8a0" />
      {Boolean(props.auto) && <group position={[0.55, 1.2, -0.3]}><mesh castShadow><boxGeometry args={[0.04, 0.4, 0.16]} /><meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.25} /></mesh>
        {[0, 1, 2, 3].map((k) => <mesh key={k} position={[-0.025, 0.12 - k * 0.08, 0]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.018, 0.018, 0.01, 14]} /><meshStandardMaterial color={vary("#f0e8d8", k + seed)} roughness={0.4} /></mesh>)}</group>}
      {!props.auto && <group position={[0.5, 1.1, -0.3]}><mesh castShadow><cylinderGeometry args={[0.1, 0.1, 0.04, 20]} /><meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.25} /></mesh>
        <mesh position={[0, 0.02, 0.06]} rotation-x={0.4 + Math.sin(t * 0.8) * 0.3}><boxGeometry args={[0.02, 0.02, 0.16]} /><meshStandardMaterial color="#1a1a1a" /></mesh></group>}
    </group>
    {/* brass doors */}
    {[-1, 1].map((s) => <mesh key={s} position={[s * (0.33 + o * 0.62), 1.15, -2.9]} castShadow><boxGeometry args={[0.65, 2.3, 0.05]} /><meshPhysicalMaterial map={grain()} color="#c9a14a" metalness={0.9} roughness={0.28} clearcoat={0.4} /></mesh>)}
    {[-1, 1].map((s) => <mesh key={`f${s}`} position={[s * 0.7, 1.15, -2.88]}><boxGeometry args={[0.06, 2.4, 0.08]} /><meshStandardMaterial color={vary("#9a7a3a", s + seed)} metalness={0.9} roughness={0.3} /></mesh>)}
    {/* floor indicator dial */}
    <group position={[0, 2.75, -2.88]}>
      <mesh><circleGeometry args={[0.32, 32, 0, Math.PI]} /><meshStandardMaterial color="#efe6d0" roughness={0.6} /></mesh>
      {Array.from({ length: 9 }, (_, k) => { const a = Math.PI - (k / 8) * Math.PI; return <mesh key={k} position={[Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0.005]}><circleGeometry args={[0.022, 10]} /><meshStandardMaterial color={vary("#1a1a1a", k)} /></mesh>; })}
      <mesh position={[0, 0, 0.012]} rotation-z={-ang}><boxGeometry args={[0.015, 0.5, 0.005]} /><meshStandardMaterial color="#9a1a1a" /></mesh>
      <mesh position={[0, 0, -0.01]} rotation-x={Math.PI / 2}><torusGeometry args={[0.34, 0.025, 6, 30, Math.PI]} /><meshStandardMaterial color="#c9a14a" metalness={0.9} roughness={0.3} /></mesh>
    </group>
    <SignBoard p={[0, 3.35, -2.88]} text={(props.sign as string) ?? "ELEVATOR"} w={1.4} bg="#1a1a1a" fg="#e8c870" />
    {/* side walls: left wall around the tall window, right wall plain marble */}
    <mesh position={[-4, 1.6, -1.25]} castShadow receiveShadow><boxGeometry args={[0.2, 3.2, 3.5]} /><meshStandardMaterial map={marble} color="#d8c8b0" roughness={0.45} /></mesh>
    <mesh position={[-4, 1.6, 3.75]} castShadow receiveShadow><boxGeometry args={[0.2, 3.2, 2.5]} /><meshStandardMaterial map={marble} color="#d8c8b0" roughness={0.45} /></mesh>
    <mesh position={[-4, 2.9, 1.5]} castShadow><boxGeometry args={[0.2, 0.6, 1.5]} /><meshStandardMaterial map={marble} color="#d8c8b0" /></mesh>
    <mesh position={[-4.1, 1.3, 1.5]} rotation-y={Math.PI / 2}><planeGeometry args={[1.5, 2.6]} /><meshBasicMaterial color="#f8ecd0" toneMapped={false} /></mesh>
    <mesh position={[4, 1.6, 1]} castShadow receiveShadow><boxGeometry args={[0.2, 3.2, 8]} /><meshStandardMaterial map={marble} color="#d8c8b0" roughness={0.45} /></mesh>
    <mesh position={[0, 1.6, 5]} castShadow receiveShadow><boxGeometry args={[8, 3.2, 0.2]} /><meshStandardMaterial map={marble} color="#d8c8b0" roughness={0.45} /></mesh>
    <mesh position={[0, 3.2, 1]} rotation-x={Math.PI / 2} castShadow><planeGeometry args={[8, 8]} /><meshStandardMaterial map={grain()} color="#efe6d4" side={THREE.DoubleSide} /></mesh>
    {[-2.4, 2.4].map((x, i) => <group key={i} position={[x, 0, -1.6]}>
      <mesh position={[0, 1.6, 0]} castShadow receiveShadow><cylinderGeometry args={[0.22, 0.24, 3.2, 16]} /><meshStandardMaterial map={marble} color={vary("#e8dcc8", seed + i)} roughness={0.35} /></mesh>
      <mesh position={[0, 3.1, 0]} castShadow><boxGeometry args={[0.6, 0.2, 0.6]} /><meshStandardMaterial color="#c9a14a" metalness={0.7} roughness={0.35} /></mesh>
      <group position={[x > 0 ? 1.0 : -1.0, 0, 0.6]}><mesh position={[0, 0.25, 0]} castShadow><cylinderGeometry args={[0.22, 0.17, 0.5, 14]} /><meshStandardMaterial map={grain()} color="#6a4a3a" /></mesh>
        {Array.from({ length: 7 }, (_, k) => <mesh key={k} position={[0, 0.9, 0]} rotation={[0.9, k * 0.9, 0]} castShadow><boxGeometry args={[0.08, 0.02, 0.9]} /><meshStandardMaterial color={vary("#3a6a2a", seed + k + i * 7, 0.15)} roughness={0.8} /></mesh>)}</group>
    </group>)}
    {[-1.4, 1.4].map((x, i) => <group key={`sc${i}`} position={[x, 2.2, -2.85]}><mesh><cylinderGeometry args={[0.08, 0.05, 0.18, 12]} /><meshBasicMaterial color="#ffe2a8" toneMapped={false} /></mesh>
      <pointLight position={[0, 0, 0.2]} intensity={0.8} distance={3} color="#ffcf8a" /></group>)}
    <mesh position={[2.6, 0.45, 2.6]} castShadow><boxGeometry args={[1.6, 0.08, 0.5]} /><meshStandardMaterial map={grain()} color="#5a3a24" roughness={0.6} /></mesh>
    {/* operator-lift extensions: strike 1945 (R7) mail sacks + placards + notice; 1950 automatic notice */}
    {Boolean(props.sacks) && <><MailSacks p={[2.6, 0, 0.6]} seed={seed + 2} n={11} /><MailSacks p={[-2.4, 0, 3.2]} seed={seed + 8} n={7} rotY={0.6} /></>}
    {Boolean(props.placards) && <><Placard p={[1.2, 0, -2.6]} rotY={-0.2} tilt={0.18} /><Placard p={[-1.3, 0, -2.6]} rotY={0.25} tilt={-0.15} text="NO LIFTS|TODAY" /></>}
    {Boolean(props.notice) && <TextPanel p={[1.6, 1.6, -2.88]} text={props.notice as string} w={0.8} h={0.6} bg="#f2ecd8" fg="#1a1a1a" />}
    <Motes seed={seed} t={t} n={120} box={[7.6, 3, 7.6]} center={[0, 1.5, 1]} color="#ffe8c0" size={0.01} rise={0.015} />
  </group>);
};
