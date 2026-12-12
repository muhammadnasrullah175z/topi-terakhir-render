import React from "react";
import * as THREE from "three";
import { grain, usePlanks } from "../props/textures";
import { ramp } from "../props/props";
import { vary } from "../props/crier";
import { ButtonPanel, CarSwitch, ScissorGate, Speaker, TextPanel, keyLerp, useBrushed, useGrime } from "../props/lift";
import { Shaft, ShaftKit } from "./ShaftKit";
import type { KitProps } from "../../types";
import { Wild, wildSides } from "./Wild";

/**
 * Lift car (new, operator-lift); the shaft lives in ShaftKit. Interior: the car walls and ceiling cast shadows, light comes from
 * the car bulb and through the gate / door opening from the landings.
 * Car-local: floor y = 0, x ∈ [-0.75, 0.75], z ∈ [-0.8, 0.8], ceiling 2.3, gate at z = 0.76.
 * Shaft-local: ground floor sill at y = 0, landings every FLOOR_H; landing openings in the front wall z = 0.95 (x ±0.7, 2.2 high),
 * each lintel carries a big painted floor number (F7). Floor 3 (y = 7.2) is the department store (hats & gloves counter).
 * props.ride = [[episode t, car y]] (car height in the shaft). view "inside" (registry `car`): the car stays at the origin and the
 * shaft slides by -y, so the camera rides with the car; view "shaft" (registry `shaft`): the shaft is fixed and the car rises.
 * props: mode manual|auto, gate [[t, g 0 open..1 closed]], lever [[t, rad]], gloves (on the lever), empty (lever removed),
 * flicker [a, b] (bulb stutters, car jolts), speaker [a, b], buttons [a, b], alarm t. Sun only through the landing openings
 * (M-032): car walls + shaft walls cast shadows.
 */
const Car: React.FC<{ seed: number; t: number; props: Record<string, unknown>; carY: number }> = ({ seed, t, props, carY }) => {
  const auto = props.mode === "auto";
  const wood = usePlanks([0.07, 0.45, 0.3], seed, 1, 1, true); const floorT = usePlanks([0.06, 0.3, 0.18], seed + 4, 1, 1);
  const steel = useBrushed(seed);
  const grime = useGrime(seed + 51, 1, 1, false);
  const g = keyLerp(props.gate as [number, number][] | undefined, t, auto ? 1 : 0);
  const ang = keyLerp(props.lever as [number, number][] | undefined, t, 0);
  const fl = props.flicker as [number, number] | undefined;
  const flick = fl && t > fl[0] && t < fl[1] ? (Math.sin(t * 47) > 0.2 ? 0.25 : 1) : 1;
  const jolt = fl ? Math.sin(Math.max(0, Math.min(1, (t - fl[0]) / 0.25)) * Math.PI) * 0.015 : 0;
  const wild = wildSides(props); const side = (sx: number) => wild.has(sx < 0 ? "left" : "right");
  const wallM = auto ? <meshStandardMaterial map={steel} metalness={0.85} roughness={0.28} /> : <meshStandardMaterial map={wood} roughness={0.55} />;
  return (<group position={[0, carY - jolt, 0]}>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, 0]} receiveShadow><planeGeometry args={[1.5, 1.6]} /><meshStandardMaterial map={floorT} roughness={0.6} /></mesh>
    <mesh position={[0, -0.08, 0]} castShadow><boxGeometry args={[1.56, 0.16, 1.66]} /><meshStandardMaterial color="#2a2622" metalness={0.5} roughness={0.5} roughnessMap={grime} bumpMap={grime} bumpScale={0.015} /></mesh>
    {[-1, 1].map((s) => <Wild key={s} hide={side(s)}><mesh position={[s * 0.77, 1.15, 0]} castShadow receiveShadow><boxGeometry args={[0.04, 2.3, 1.6]} />{wallM}</mesh></Wild>)}
    <Wild hide={wild.has("back")}><mesh position={[0, 1.15, -0.82]} castShadow receiveShadow><boxGeometry args={[1.58, 2.3, 0.04]} />{wallM}</mesh></Wild>
    <mesh position={[0, 2.32, 0]} castShadow><boxGeometry args={[1.58, 0.05, 1.66]} /><meshStandardMaterial map={grain()} color={auto ? "#d8dcdc" : "#e8d8b8"} roughness={0.6} /></mesh>
    {/* panel mouldings (per-panel variation) + brass hand rails */}
    {!auto && [-1, 1].flatMap((s) => [0, 1, 2].map((k) => <Wild key={`${s}${k}`} hide={side(s)}><mesh position={[s * 0.745, 1.2, -0.5 + k * 0.5]}><boxGeometry args={[0.01, 1.5, 0.38]} /><meshStandardMaterial map={wood} color={vary("#c89868", seed + k + s * 5, 0.14)} roughness={0.5} /></mesh></Wild>))}
    {[-1, 1].map((s) => <Wild key={`h${s}`} hide={side(s)}><mesh position={[s * 0.72, 0.95, -0.05]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.015, 0.015, 1.3, 10]} /><meshStandardMaterial color={auto ? "#d0d4d8" : "#c9a14a"} metalness={0.9} roughness={0.25} /></mesh></Wild>)}
    {/* ceiling bulb / light box */}
    <mesh position={[0, 2.27, 0]}><sphereGeometry args={[auto ? 0.2 : 0.09, 16, 10]} /><meshBasicMaterial color={auto ? "#f4f8ff" : "#ffe2a0"} toneMapped={false} /></mesh>
    <pointLight position={[0, 2.05, 0.1]} intensity={(auto ? 5 : 4) * flick} distance={4.5} decay={2} color={auto ? "#f0f4ff" : "#ffd49a"} />
    <Wild hide={wild.has("back")}><TextPanel p={[0, 1.95, -0.79]} text={auto ? "AUTOMATIC|NO ATTENDANT" : "CAPACITY|10 PERSONS"} w={0.42} h={0.18} bg={auto ? "#202428" : "#2a1a10"} fg="#e8d090" /></Wild>
    {auto ? (<group>
      {[-1, 1].map((s) => <mesh key={`d${s}`} position={[s * (0.36 + (1 - g) * 0.62), 1.1, 0.8]} castShadow><boxGeometry args={[0.72, 2.2, 0.03]} /><meshStandardMaterial map={steel} metalness={0.9} roughness={0.25} /></mesh>)}
      <Wild hide={wild.has("right")}><ButtonPanel p={[0.745, 1.15, 0.5]} rotY={-Math.PI / 2} t={t} lit={props.buttons as [number, number] | undefined} alarm={props.alarm as number | undefined} /></Wild>
      <Wild hide={wild.has("back")}><Speaker p={[0, 2.05, -0.79]} t={t} on={props.speaker as [number, number] | undefined} /></Wild>
    </group>) : (<group>
      <ScissorGate g={g} />
      <CarSwitch ang={ang} gloves={Boolean(props.gloves)} empty={Boolean(props.empty)} />
    </group>)}
    {/* car top: crosshead + cables up the shaft */}
    <mesh position={[0, 2.6, 0]} castShadow><boxGeometry args={[1.6, 0.12, 0.2]} /><meshStandardMaterial color="#3a3632" metalness={0.6} roughness={0.5} /></mesh>
    {[-0.06, 0, 0.06].map((x) => <mesh key={x} position={[x, 2.6 + 15, 0]}><cylinderGeometry args={[0.008, 0.008, 30, 6]} /><meshStandardMaterial color="#2a2a2a" metalness={0.8} /></mesh>)}
  </group>);
};

export const CarKit: React.FC<KitProps & { view?: "inside" | "shaft" }> = ({ seed, t, props = {}, view = "inside" }) => {
  const carY = keyLerp(props.ride as [number, number][] | undefined, t, 0);
  if (view === "shaft") return <ShaftKit seed={seed} t={t} props={props} Car={Car} />;
  return (<group><group position={[0, -carY, 0]}><Shaft seed={seed} carY={carY} t={t} wild={wildSides(props)} /></group><Car seed={seed} t={t} props={props} carY={0} /></group>);
};
export const ShaftViewKit: React.FC<KitProps> = (p) => <CarKit {...p} view="shaft" />;
void THREE; void ramp;
