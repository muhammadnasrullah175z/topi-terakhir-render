import React from "react";
import * as THREE from "three";
import { ramp } from "../engine/props/props";
import { hash } from "../engine/random";
import type { Vec3 } from "../types";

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

