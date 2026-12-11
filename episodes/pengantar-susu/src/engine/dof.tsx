import React from "react";
import * as THREE from "three";
import { EffectComposer, DepthOfField, N8AO } from "@react-three/postprocessing";
import { ease } from "./easing";
import type { ShotCameraDef } from "../types";

/** M-004: depth of field + N8AO ambient occlusion (all shots). M-004: depth of field on medium shots and close-ups. Focus = the camera look target (the subject), from the same path
 * maths as ShotCamera, so it is deterministic per frame. Wide shots stay sharp.
 * pengantar-susu CHECK putaran 2 (target F2): bokeh 4/2.5 + range d*0.45 left MCU backgrounds sharp -> CU 6, MCU 4.5, medium 3, range d*0.25. */
const at = (pts: [number, number, number][], e: number) =>
  pts.length === 1 ? new THREE.Vector3(...pts[0]) : new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal").getPoint(e);

export const dofStrength = (scale = "") =>
  /wide/i.test(scale) ? 0 : /\b(ECU|CU)\b|close/i.test(scale) ? 6 : /\b(MCU|MS)\b/i.test(scale) ? 4.5 : /medium/i.test(scale) ? 3 : 0;

export const ShotDOF: React.FC<{ def: ShotCameraDef; u: number; scale?: string }> = ({ def, u, scale }) => {
  const bokeh = dofStrength(scale);
  const e = ease(def.easing, u);
  const d = at(def.path, e).distanceTo(at(def.target, e));
  const wide = !bokeh;
  // CAHAYA layer (2026-12-11): screen-space ambient occlusion on every shot, contact darkening where feet, bottles, crates and
  // walls meet the ground. Radius scales with the shot (larger in wides). N8AO uses a fixed noise pattern -> deterministic per frame.
  return (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={wide ? 1.2 : 0.45} distanceFalloff={wide ? 1.0 : 0.4} intensity={wide ? 2.2 : 1.8} quality="medium" halfRes={wide} color="#1a1410" />
      {bokeh ? <DepthOfField worldFocusDistance={d} worldFocusRange={Math.max(0.35, d * 0.25)} bokehScale={bokeh} /> : <></>}
    </EffectComposer>
  );
};
