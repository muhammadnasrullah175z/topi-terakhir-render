import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ease } from "./easing";
import { noise1 } from "./random";
import type { ShotCameraDef } from "../types";

const curve = (pts: [number, number, number][]) =>
  pts.length === 1 ? null : new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal");

/** Trauma-style impulse shake: decays over 0.6 s after each hit. */
const shakeAt = (t: number, hits: { t: number; strength: number }[] = []) => {
  let x = 0, y = 0;
  for (const h of hits) {
    const dt = t - h.t; if (dt < 0 || dt > 0.6) continue;
    const a = h.strength * Math.pow(1 - dt / 0.6, 2);
    x += (noise1(t * 40 + 1) - 0.5) * a; y += (noise1(t * 40 + 9) - 0.5) * a;
  }
  return [x, y] as const;
};

/** Camera position for a shot at progress u / time t (same maths as ShotCamera; used to aim a 2D hand at a 3D prop). */
export const cameraPosAt = (def: ShotCameraDef, u: number, t: number) => {
  const e = ease(def.easing, u); const pc = curve(def.path);
  const pos = pc ? pc.getPoint(e) : new THREE.Vector3(...def.path[0]); const [sx, sy] = shakeAt(t, def.shake);
  return new THREE.Vector3(pos.x + sx, pos.y + sy, pos.z);
};

/** Drives the R3F default camera from a storyboard camera definition. u = shot progress 0..1. */
export const ShotCamera: React.FC<{ def: ShotCameraDef; u: number; t: number }> = ({ def, u, t }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    const e = ease(def.easing, u);
    const pc = curve(def.path), tc = curve(def.target);
    const pos = pc ? pc.getPoint(e) : new THREE.Vector3(...def.path[0]);
    const tgt = tc ? tc.getPoint(e) : new THREE.Vector3(...def.target[0]);
    const [sx, sy] = shakeAt(t, def.shake);
    camera.position.set(pos.x + sx, pos.y + sy, pos.z);
    camera.lookAt(tgt);
    const cam = camera as THREE.PerspectiveCamera;
    cam.fov = def.fov; cam.near = 0.05; cam.far = 600; cam.updateProjectionMatrix();
  }, [camera, def, u, t]);
  return null;
};
