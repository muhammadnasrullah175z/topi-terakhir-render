import React from "react";
import * as THREE from "three";
import { ArcLamp, ClockTimer, Ladder3D, ramp } from "../engine/props/props";
import { hash } from "../engine/random";
import type { Vec3 } from "../types";

/** Ladder that swings from the carry angle up to rest against the lamp bar over `lift` (shot-local s). */
export const LeanLadder: React.FC<{ p: Vec3; top: Vec3; t: number; lift?: [number, number] }> = ({ p, top, t, lift }) => {
  const k = lift ? ramp(t, lift[0], lift[1]) : 1;
  // carried top: low and in front of the base, interpolated to the resting top
  const carried: Vec3 = [p[0] - 1.8, 1.4, p[2] + 0.2];
  const cur: Vec3 = [0, 1, 2].map((i) => carried[i] + (top[i] - carried[i]) * k) as Vec3;
  if (lift && t < lift[0] - 0.01) return null; // still on the shoulder (drawn by the character)
  return <Ladder3D p={p} top={cur} />;
};

/** Close-up flame: the pole's wick or the burner catching. Window = shot-local [on, off]. */
export const CloseFlame: React.FC<{ p: Vec3; t: number; window?: [number, number]; size?: number; color?: string }> = ({ p, t, window = [0, 99], size = 1, color = "#ffb04a" }) => {
  const on = ramp(t, window[0], window[0] + 0.25) * (1 - ramp(t, window[1], window[1] + 0.4));
  if (on <= 0.001) return null;
  const fl = Math.round(hash(Math.floor(t * 15)) * 4) / 4;
  const h = 0.16 * size * on * (0.9 + 0.2 * fl);
  return (
    <group position={p}>
      <mesh position={[0, h * 0.5, 0]} scale={[0.05 * size * on, h, 0.05 * size * on]}><sphereGeometry args={[1, 14, 12]} /><meshBasicMaterial color="#ffd27a" transparent opacity={0.95} toneMapped={false} /></mesh>
      <mesh position={[0, h * 0.35, 0]} scale={[0.025 * size, h * 0.5, 0.025 * size]}><sphereGeometry args={[1, 10, 8]} /><meshBasicMaterial color="#fffbe8" toneMapped={false} /></mesh>
      <mesh position={[0, h * 0.5, 0]}><sphereGeometry args={[0.22 * size, 14, 10]} /><meshBasicMaterial color={color} transparent opacity={0.18 * on} depthWrite={false} toneMapped={false} side={THREE.BackSide} /></mesh>
      <pointLight position={[0, h, 0.05]} intensity={2.5 * on * size} distance={3} decay={2} color={color} />
    </group>
  );
};

export const TimerProp: React.FC<{ p: Vec3; t: number; trigger?: number; size?: number }> = ({ p, t, trigger, size = 1 }) => <ClockTimer p={p} t={t} trigger={trigger} scale={size} />;
export const ArcProp: React.FC<{ p: Vec3; t: number; on?: number }> = ({ p, t, on }) => <ArcLamp p={p} t={t} on={on} />;

/** Close-up lighting pole: brass rod from the hand end `p` to the wick `top`, rising over `lift`, wick burning in `window`. */
export const Pole3D: React.FC<{ p: Vec3; top: Vec3; t: number; lift?: [number, number]; window?: [number, number] }> = ({ p, top, t, lift, window }) => {
  const k = lift ? ramp(t, lift[0], lift[1]) : 1;
  const tip = new THREE.Vector3(top[0], top[1] - 0.45 * (1 - k), top[2] + 0.12 * (1 - k)); const a = new THREE.Vector3(...p);
  const len = a.distanceTo(tip); const mid = a.clone().add(tip).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(a).normalize());
  return (
    <>
      <group position={mid} quaternion={q}>
        <mesh castShadow><cylinderGeometry args={[0.014, 0.018, len, 10]} /><meshStandardMaterial color="#b08a3e" metalness={0.75} roughness={0.35} /></mesh>
        <mesh position={[0, len / 2 - 0.04, 0]}><cylinderGeometry args={[0.024, 0.02, 0.08, 10]} /><meshStandardMaterial color="#6d5a2c" metalness={0.8} roughness={0.3} /></mesh>
      </group>
      <CloseFlame p={[tip.x, tip.y, tip.z]} t={t} window={window} size={0.7} />
    </>
  );
};
