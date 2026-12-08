import React from "react";
import * as THREE from "three";
import { EffectComposer, DepthOfField } from "@react-three/postprocessing";
import { ease } from "./easing";
import type { ShotCameraDef } from "../types";

/** M-004: depth of field on medium shots and close-ups. Focus = the camera look target (the subject), from the same path
 * maths as ShotCamera, so it is deterministic per frame. Wide shots stay sharp. */
const at = (pts: [number, number, number][], e: number) =>
  pts.length === 1 ? new THREE.Vector3(...pts[0]) : new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal").getPoint(e);

export const dofStrength = (scale = "") =>
  /wide/i.test(scale) ? 0 : /\b(ECU|CU)\b|close/i.test(scale) ? 4 : /\b(MCU|MS)\b|medium/i.test(scale) ? 2.5 : 0;

export const ShotDOF: React.FC<{ def: ShotCameraDef; u: number; scale?: string }> = ({ def, u, scale }) => {
  const bokeh = dofStrength(scale);
  if (!bokeh) return null;
  const e = ease(def.easing, u);
  const d = at(def.path, e).distanceTo(at(def.target, e));
  return (
    <EffectComposer multisampling={4}>
      <DepthOfField worldFocusDistance={d} worldFocusRange={Math.max(0.5, d * 0.45)} bokehScale={bokeh} />
    </EffectComposer>
  );
};
