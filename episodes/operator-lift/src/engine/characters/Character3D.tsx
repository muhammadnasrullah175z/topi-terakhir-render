import React, { useMemo } from "react";
import * as THREE from "three";
import { hash, mulberry32 } from "../random";
import { ease } from "../easing";
import { MilkBottle } from "../props/milk";
import type { Accessory, CharacterDef, Expression, HatKind, ShotCharacter, Vec3 } from "../../types";

/**
 * Channel character system v2 (guide 04, M-037): REAL 3D stickman. Replaces the Character2D canvas billboard.
 * - Head: lit sphere (~0.146 h radius, centre 0.756 h) with an inverted-hull ink outline; the face (eyes, brows, mouth, mustache)
 *   is an equirectangular canvas texture on the sphere front, so it turns with the head and is shaded by the scene light.
 * - Body: lathe-turned coat mesh (+ frock tails, pinafore, belt) on a hip pivot that can bend forward (deliver / pick).
 * - Limbs: thin ink tubes between joints solved with analytic 2-bone IK (shoulder-elbow-hand, hip-knee-foot), so hands reach
 *   real targets (bottle on the step, plug tip, bell) and feet stay planted; walk phase follows travelled distance (no foot slide).
 * - Held props are parented to the hand joint (carrier, bottle, ladle, bell, doll). Hats are 3D meshes and can lift + spin.
 * - Every mesh casts and receives real shadows; a soft contact disc stays under the feet. Crowds reuse the same rig.
 * Units: metres, origin = feet, body faces +Z before the yaw is applied.
 */
const INK = "#1a1a1a";
const Y = new THREE.Vector3(0, 1, 0);
const UNIT_CYL = new THREE.CylinderGeometry(1, 1, 1, 10, 1);
const UNIT_SPH = new THREE.SphereGeometry(1, 20, 14);
const inkMat = new THREE.MeshStandardMaterial({ color: INK, roughness: 0.7 });
const hullMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

type Eye = "dot" | "wide" | "closed" | "half";
type Face = { browL: number; browR: number; eyeL: Eye; eyeR: Eye; mouth: "line" | "smile" | "grin" | "o" | "frown" | "smirk" | "open" };
const FACES: Record<Expression, Face> = {
  neutral: { browL: 0, browR: 0, eyeL: "dot", eyeR: "dot", mouth: "line" },
  smirk: { browL: -0.1, browR: 0.25, eyeL: "half", eyeR: "half", mouth: "smirk" },
  wink: { browL: 0, browR: 0.2, eyeL: "dot", eyeR: "closed", mouth: "smile" },
  shocked: { browL: 0.5, browR: 0.5, eyeL: "wide", eyeR: "wide", mouth: "o" },
  angry: { browL: -0.5, browR: -0.5, eyeL: "dot", eyeR: "dot", mouth: "frown" },
  sad: { browL: 0.4, browR: 0.4, eyeL: "dot", eyeR: "dot", mouth: "frown" },
  smug: { browL: 0.1, browR: 0.1, eyeL: "half", eyeR: "half", mouth: "smile" },
  scared: { browL: 0.6, browR: 0.6, eyeL: "wide", eyeR: "wide", mouth: "open" },
  laughing: { browL: 0.2, browR: 0.2, eyeL: "closed", eyeR: "closed", mouth: "grin" },
  thinking: { browL: -0.2, browR: 0.35, eyeL: "dot", eyeR: "dot", mouth: "line" },
  deadpan: { browL: -0.05, browR: -0.05, eyeL: "half", eyeR: "half", mouth: "line" },
  tired: { browL: 0.25, browR: 0.25, eyeL: "half", eyeR: "half", mouth: "frown" },
  asleep: { browL: 0.05, browR: 0.05, eyeL: "closed", eyeR: "closed", mouth: "o" },
};

/** Face on an equirect canvas (1024x512). Sphere UV u = 0.25 is +Z (front); 2D-guide face pixels (head radius 150) map ~1:1. */
const FW = 1024, FH = 512;
function drawFace(ctx: CanvasRenderingContext2D, f: Face, blink: boolean, mouthOpen: number, mustache: boolean, look: number) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = "#f6f3ec"; ctx.fillRect(0, 0, FW, FH);
  ctx.setTransform(1.087, 0, 0, 1.087, FW * 0.25, FH * 0.5 + 10); // origin = face centre, slightly below the equator
  ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = INK; ctx.fillStyle = INK;
  const lx = look * 10;
  const eye = (x: number, kind: Eye) => {
    const k = blink ? "closed" : kind; ctx.fillStyle = INK; ctx.strokeStyle = INK;
    if (k === "closed") { ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, -5, 16, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); return; }
    if (k === "wide") { ctx.fillStyle = "#fff"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, -10, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + lx, -10, 8, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.beginPath(); ctx.ellipse(x + lx * 0.4, -8, 11, k === "half" ? 8 : 15, 0, 0, Math.PI * 2); ctx.fill();
    if (k === "half") { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x - 18, -16); ctx.lineTo(x + 18, -16); ctx.stroke(); }
  };
  eye(-50, f.eyeL); eye(50, f.eyeR);
  ctx.lineWidth = 8;
  const brow = (x: number, a: number, side: number) => { ctx.beginPath(); ctx.moveTo(x - 22, -45 - a * 20 + (a < 0 ? side * a * 22 : 0)); ctx.lineTo(x + 22, -45 - a * 20 + (a < 0 ? -side * a * 22 : 0)); ctx.stroke(); };
  brow(-50, f.browL, 1); brow(50, f.browR, -1);
  const my = 70; ctx.fillStyle = "#3a1414"; const m = mouthOpen > 0.15 ? "talk" : f.mouth; ctx.beginPath();
  if (m === "talk") { ctx.ellipse(0, my, 26, 6 + 22 * mouthOpen, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (m === "smile") { ctx.arc(0, my - 25, 38, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
  else if (m === "grin") { ctx.moveTo(-50, my - 10); ctx.quadraticCurveTo(0, my + 60, 50, my - 10); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (m === "o") { ctx.ellipse(0, my, 18, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (m === "open") { ctx.ellipse(0, my, 32, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  else if (m === "frown") { ctx.arc(0, my + 30, 34, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke(); }
  else if (m === "smirk") { ctx.moveTo(-30, my + 4); ctx.quadraticCurveTo(10, my + 10, 38, my - 14); ctx.stroke(); }
  else { ctx.moveTo(-28, my); ctx.lineTo(28, my); ctx.stroke(); }
  if (mustache) { ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0, my - 22); ctx.quadraticCurveTo(-40, my - 40, -85, my - 2); ctx.quadraticCurveTo(-40, my - 18, 0, my - 8); ctx.quadraticCurveTo(40, my - 18, 85, my - 2); ctx.quadraticCurveTo(40, my - 40, 0, my - 22); ctx.fill(); }
}

/** Tube between two points (unit cylinder scaled), with round joint caps. */
const Seg: React.FC<{ a: THREE.Vector3; b: THREE.Vector3; r: number; mat?: THREE.Material }> = ({ a, b, r, mat = inkMat }) => {
  const d = b.clone().sub(a); const len = Math.max(1e-4, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(Y, d.normalize());
  const m = a.clone().add(b).multiplyScalar(0.5);
  return <mesh geometry={UNIT_CYL} material={mat} position={m} quaternion={q} scale={[r, len, r]} castShadow receiveShadow />;
};
const Ball: React.FC<{ p: THREE.Vector3 | Vec3; r: number | Vec3; mat?: THREE.Material; hull?: boolean }> = ({ p, r, mat = inkMat }) =>
  <mesh geometry={UNIT_SPH} material={mat} position={p as any} scale={(typeof r === "number" ? [r, r, r] : r) as any} castShadow receiveShadow />;

/** Analytic 2-bone IK: joint between root and target for bone lengths a, b, bending towards `pole`. */
function ik2(root: THREE.Vector3, target: THREE.Vector3, a: number, b: number, pole: THREE.Vector3) {
  const d = target.clone().sub(root); let L = d.length();
  const maxL = (a + b) * 0.999; const tgt = L > maxL ? root.clone().add(d.clone().setLength(maxL)) : target.clone(); L = Math.min(L, maxL);
  const dir = d.normalize();
  const x = (a * a - b * b + L * L) / (2 * L); const hgt = Math.sqrt(Math.max(0, a * a - x * x));
  const pp = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))); if (pp.lengthSq() < 1e-8) pp.set(0, 0, 1);
  return { joint: root.clone().add(dir.clone().multiplyScalar(x)).add(pp.normalize().multiplyScalar(hgt)), end: tgt };
}

const MAT_CACHE = new Map<string, THREE.MeshStandardMaterial>();
/** Shared, cached materials (no hooks: safe inside conditionals and loops). */
const mat = (color: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
  const key = color + JSON.stringify(extra); let m = MAT_CACHE.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }); MAT_CACHE.set(key, m); } return m;
};

/** 3D hats in head-local space (head radius r, origin = head centre). */
const Hat3D: React.FC<{ kind: HatKind; color: string; r: number }> = ({ kind, color, r }) => {
  const m = mat(color, { emissive: color, emissiveIntensity: 0.32 }); const dark = mat("#111111", { roughness: 0.45 });
  const gold = mat("#d9a93c", { metalness: 0.8, roughness: 0.3 });
  const band = mat("#2a2a2a");
  const C = (rt: number, rb: number, hh: number, y: number, mm: THREE.Material, seg = 28, z = 0) =>
    <mesh position={[0, y, z]} material={mm} castShadow receiveShadow><cylinderGeometry args={[rt, rb, hh, seg]} /></mesh>;
  const hullC = (rt: number, rb: number, hh: number, y: number) => <mesh position={[0, y, 0]} material={hullMat} scale={1.04}><cylinderGeometry args={[rt, rb, hh, 28]} /></mesh>;
  switch (kind) {
    case "peaked_cap": return (<group position={[0, r * 0.62, 0]} rotation-x={-0.12}>
      {C(r * 1.06, r * 0.92, r * 0.5, r * 0.25, m)}{hullC(r * 1.06, r * 0.92, r * 0.5, r * 0.25)}
      {C(r * 0.935, r * 0.925, r * 0.13, r * 0.06, band)}
      <mesh position={[0, 0, r * 0.62]} rotation-x={0.42} material={dark} castShadow scale={[1, 1, 0.95]}><cylinderGeometry args={[r * 0.92, r * 0.92, r * 0.06, 24, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
      <mesh position={[0, 0, r * 0.62]} rotation-x={0.42} material={hullMat} scale={[1.03, 1.6, 0.98]}><cylinderGeometry args={[r * 0.92, r * 0.92, r * 0.06, 24, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
      <Ball p={[0, r * 0.3, r * 0.99]} r={[r * 0.12, r * 0.12, r * 0.05]} mat={gold} />
    </group>);
    case "flat_cap": return (<group position={[0, r * 0.7, r * 0.06]} rotation-x={-0.18}>
      <mesh material={m} scale={[r * 1.05, r * 0.42, r * 1.12]} castShadow><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, 0, r * 0.95]} material={m} rotation-x={0.25} scale={[1, 1, 0.55]} castShadow><cylinderGeometry args={[r * 0.75, r * 0.75, r * 0.05, 20, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
    </group>);
    case "top_hat": return (<group position={[0, r * 0.78, 0]}>
      {C(r * 0.66, r * 0.62, r * 1.15, r * 0.6, m)}{hullC(r * 0.66, r * 0.62, r * 1.15, r * 0.6)}{C(r * 0.635, r * 0.635, r * 0.18, r * 0.14, band)}{C(r * 1.08, r * 1.08, r * 0.05, 0, m)}
    </group>);
    case "tricorn": { // C-13 (CHECK 1): three tilted flat boxes read as broken shards; now one closed triangular cocked brim
      const mD = mat(color, { emissive: color, emissiveIntensity: 0.32, side: THREE.DoubleSide }); const goldD = mat("#d9a93c", { metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide });
      return (<group position={[0, r * 0.6, 0]}>
      <mesh material={m} scale={[r * 0.92, r * 0.55, r * 0.92]} castShadow><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, r * 0.2, 0]} material={mD} castShadow receiveShadow><cylinderGeometry args={[r * 1.32, r * 1.0, r * 0.46, 3, 1, true]} /></mesh>
      <mesh position={[0, r * 0.2, 0]} material={hullMat} scale={1.04}><cylinderGeometry args={[r * 1.32, r * 1.0, r * 0.46, 3, 1, true]} /></mesh>
      <mesh position={[0, -r * 0.02, 0]} material={m}><cylinderGeometry args={[r * 1.0, r * 1.0, r * 0.04, 3]} /></mesh>
      <mesh position={[0, r * 0.43, 0]} material={goldD}><cylinderGeometry args={[r * 1.335, r * 1.32, r * 0.05, 3, 1, true]} /></mesh>
      <Ball p={[r * 0.55, r * 0.3, r * 0.7]} r={r * 0.11} mat={mat("#f2efe6")} />
    </group>); }
    case "pillbox": return (<group position={[0, r * 0.74, r * 0.04]} rotation-z={0.12} rotation-x={-0.1}>
      {C(r * 0.6, r * 0.62, r * 0.42, r * 0.12, m)}{hullC(r * 0.6, r * 0.62, r * 0.42, r * 0.12)}
      {C(r * 0.625, r * 0.635, r * 0.07, r * 0.3, gold)}{C(r * 0.625, r * 0.635, r * 0.05, -r * 0.04, gold)}
      <Ball p={[0, r * 0.15, r * 0.62]} r={[r * 0.08, r * 0.08, r * 0.03]} mat={gold} />
      <mesh position={[0, -r * 0.35, r * 0.25]} rotation-x={0.3} material={dark}><torusGeometry args={[r * 0.7, r * 0.012, 4, 20, Math.PI]} /></mesh>
    </group>);
    case "cloche": return (<group position={[0, r * 0.42, 0]}>
      <mesh material={m} scale={[r * 1.06, r * 0.86, r * 1.08]} castShadow><sphereGeometry args={[1, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh material={hullMat} scale={[r * 1.1, r * 0.9, r * 1.12]}><sphereGeometry args={[1, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, r * 0.02, 0]} material={m} rotation-x={-0.08}><cylinderGeometry args={[r * 1.2, r * 1.25, r * 0.05, 28]} /></mesh>
      <mesh position={[0, r * 0.14, 0]} material={mat("#efe6d4")}><cylinderGeometry args={[r * 1.075, r * 1.08, r * 0.1, 28, 1, true]} /></mesh>
      <Ball p={[r * 0.75, r * 0.2, r * 0.68]} r={r * 0.12} mat={mat("#c8484a")} /></group>);
    case "keeper_cap": return (<group position={[0, r * 0.66, 0]} rotation-x={-0.06}>
      {C(r * 0.82, r * 0.72, r * 0.36, r * 0.12, m)}{hullC(r * 0.82, r * 0.72, r * 0.36, r * 0.12)}
      {C(r * 0.725, r * 0.725, r * 0.08, -r * 0.02, dark)}
      <mesh position={[0, -r * 0.04, r * 0.62]} rotation-x={0.35} material={dark}><cylinderGeometry args={[r * 0.5, r * 0.5, r * 0.04, 20, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
      <Ball p={[0, r * 0.12, r * 0.74]} r={[r * 0.12, r * 0.09, r * 0.03]} mat={gold} /></group>);
    case "fedora": return (<group position={[0, r * 0.7, 0]} rotation-z={-0.06}>
      {C(r * 0.6, r * 0.78, r * 0.62, r * 0.3, m)}{hullC(r * 0.6, r * 0.78, r * 0.62, r * 0.3)}{C(r * 0.79, r * 0.8, r * 0.14, r * 0.07, band)}{C(r * 1.25, r * 1.25, r * 0.045, 0, m)}
    </group>);
    case "bowler": return (<group position={[0, r * 0.7, 0]}>
      <mesh material={m} scale={[r * 0.82, r * 0.7, r * 0.82]} castShadow><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>{C(r * 1.1, r * 1.1, r * 0.05, 0, m)}
    </group>);
    case "cap": return (<group position={[0, r * 0.7, 0]}>
      <mesh material={m} scale={[r * 0.98, r * 0.55, r * 0.98]} castShadow><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, 0, r * 0.9]} material={m} scale={[1, 1, 0.6]}><cylinderGeometry args={[r * 0.7, r * 0.7, r * 0.04, 20, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
    </group>);
    case "knit_cap": return (<group position={[0, r * 0.55, 0]}>
      <mesh material={m} scale={[r * 1.02, r * 0.85, r * 1.02]} castShadow><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      {C(r * 1.04, r * 1.04, r * 0.3, r * 0.05, m)}<Ball p={[0, r * 0.95, 0]} r={r * 0.22} mat={mat("#e9e2d2")} />
    </group>);
    case "bonnet": return (<group position={[0, r * 0.3, -r * 0.1]} rotation-x={-0.35}>
      <mesh material={m} scale={[r * 1.15, r * 1.12, r * 1.15]} castShadow><sphereGeometry args={[1, 24, 14, Math.PI * 0.05, Math.PI * 1.9, 0, Math.PI * 0.6]} /></mesh>
    </group>);
    case "helmet": return <mesh position={[0, r * 0.25, 0]} material={m} scale={[r * 1.1, r * 1.05, r * 1.1]} castShadow><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>;
    case "chef": return <group position={[0, r * 0.7, 0]}>{C(r * 0.9, r * 0.8, r * 0.9, r * 0.45, m)}<Ball p={[0, r * 1.0, 0]} r={r * 0.95} mat={m} /></group>;
    case "cowboy": return <group position={[0, r * 0.72, 0]}>{C(r * 0.6, r * 0.75, r * 0.6, r * 0.3, m)}<mesh material={m} scale={[1, 0.25, 1]}><torusGeometry args={[r * 1.1, r * 0.25, 8, 28]} /></mesh></group>;
    case "headset": return (<group>
      <mesh rotation-z={Math.PI / 2} material={dark}><torusGeometry args={[r * 1.04, r * 0.06, 8, 24, Math.PI]} /></mesh>
      <Ball p={[-r * 1.02, 0, 0]} r={[r * 0.12, r * 0.3, r * 0.3]} mat={m} />
      <Seg a={new THREE.Vector3(-r * 1.0, -r * 0.2, 0)} b={new THREE.Vector3(-r * 0.4, -r * 0.6, r * 0.85)} r={r * 0.04} mat={dark} />
      <Ball p={[-r * 0.38, -r * 0.62, r * 0.9]} r={r * 0.12} mat={dark} />
    </group>);
    default: return null;
  }
};

type Props = { def: CharacterDef; shot: ShotCharacter; t: number; groundY?: (x: number, z: number) => number;
  /** camera at the shot start (body orientation) and now (head / eye turn) */ camStart?: Vec3; camNow?: Vec3;
  /** world-space target the right hand must reach (plug tip, M-027) */ handWorld?: Vec3; lod?: boolean };

const Character3DSingle: React.FC<Props> = ({ def, shot, t, groundY, camStart, camNow, handWorld, lod }) => {
  const h = def.height; const r = 0.146 * h;
  let expr = shot.expression; for (const c of shot.expressionChanges ?? []) if (t >= c.t) expr = c.expression;
  let pose = shot.pose ?? "stand"; for (const c of shot.poseChanges ?? []) if (t >= c.t) pose = c.pose;
  const seed = def.id.length * 13.7;
  const cycle = 2 + 3 * hash(Math.floor(t / 3.5) + seed); const blink = (t % cycle) < 0.13;
  const mouthOpen = shot.talking ? Math.max(0, Math.sin(t * 17) * 0.6 + Math.sin(t * 7.1) * 0.4) : 0;
  const acc = new Set<Accessory>(shot.accessories ?? def.accessories ?? []);
  // ---- root motion: walk with phase from travelled distance (feet do not slide), hop arc
  let pos: Vec3 = shot.position, moving = false, phase = 0, hopY = 0; let walkDir: number | null = null;
  if (shot.walk) {
    const W = shot.walk; const dx = W.to[0] - shot.position[0], dz = W.to[2] - shot.position[2];
    if (Math.hypot(dx, dz) > 0.05) walkDir = Math.atan2(dx, dz);
    const u = t >= W.start ? ease("easeInOutCubic", Math.min(1, (t - W.start) / (W.end - W.start))) : 0;
    pos = [0, 1, 2].map((i) => shot.position[i] + (W.to[i] - shot.position[i]) * u) as Vec3;
    moving = u > 0 && u < 1;
    const dist = Math.hypot(dx, W.to[1] - shot.position[1], dz) * u;
    phase = (dist / (0.62 * h)) * Math.PI; // one step (half cycle) per 0.62 h of travel
    if (shot.hop) hopY = Math.sin(u * Math.PI) * shot.hop;
  }
  const rideAt = (keys: [number, number][], tt: number) => { if (tt <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i++) { const [a, va] = keys[i], [b, vb] = keys[i + 1]; if (tt <= b) { const u = Math.min(1, Math.max(0, (tt - a) / (b - a))); return va + (vb - va) * u * u * (3 - 2 * u); } } return keys[keys.length - 1][1]; };
  const y0 = (shot.rideY && shot.rideY.length ? rideAt(shot.rideY, t) : shot.offGround ? pos[1] : (groundY ? groundY(pos[0], pos[2]) : pos[1])) + hopY;
  // ---- orientation: walk direction while walking a path, otherwise a 3/4 turn towards the opening camera
  const cs = camStart ?? [pos[0], 1.6, pos[2] + 5];
  const toCam = Math.atan2(cs[0] - pos[0], cs[2] - pos[2]);
  const yaw = (walkDir ?? toCam + 0.38) + (shot.facing ?? 0);
  const cn = camNow ?? cs; let headYaw = Math.atan2(cn[0] - pos[0], cn[2] - pos[2]) - yaw;
  headYaw = Math.atan2(Math.sin(headYaw), Math.cos(headYaw)); headYaw = Math.max(-0.65, Math.min(0.65, headYaw)) * (moving ? 0.5 : 0.85);
  // ---- action cycle (same timing as Character2D so storyboards keep their meaning)
  const st = shot.state ?? ""; const ramp = (d: number) => Math.min(1, Math.max(0, (t - (shot.actFrom ?? 0)) / d));
  const act = st === "deliver" || st === "pick" || st === "ladle" ? ramp(0.7) * 2 - 1 : st === "ring" ? Math.sin(t * 16) : st === "wave" ? Math.sin(t * 9)
    : st === "saw" ? Math.sin(t * 14) : st === "push" ? Math.sin(t * 7) : st === "lift" || st === "plug" ? ramp(0.7) * 2 - 1 : st === "clap" ? Math.sin(t * 13) : st === "nail" ? Math.sin(t * 14) : st === "fist" ? Math.sin(t * 6) : st === "placard" ? Math.sin(t * 3) : st === "chop" ? (ramp(0.35) * 2 - 1) : 0;
  const k = (act + 1) / 2;
  const bendK = st === "deliver" ? Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.5) : st === "pick" ? 1 - k : 0; // bend down to the step / back up
  const crouch = pose === "crouch", reach = pose === "reach", sit = pose === "sit";
  // ---- skeleton (body-local, faces +Z)
  const hipH = 0.31 * h; const thigh = 0.165 * h, shin = 0.165 * h, upper = 0.165 * h, fore = 0.16 * h;
  const drop = (crouch ? 0.13 : 0) * h + bendK * 0.11 * h + (moving ? Math.abs(Math.sin(phase)) * -0.012 * h : 0);
  const pitch = bendK * 0.42 + (crouch ? 0.25 : 0) + (moving ? 0.06 : 0);
  const pelvis = new THREE.Vector3(0, hipH - drop, sit ? -0.05 * h : 0);
  const up = new THREE.Matrix4().makeTranslation(pelvis.x, pelvis.y, pelvis.z).multiply(new THREE.Matrix4().makeRotationX(pitch)).multiply(new THREE.Matrix4().makeTranslation(0, -hipH, 0));
  const U = (x: number, yy: number, z: number) => new THREE.Vector3(x, yy, z).applyMatrix4(up);
  const shL = U(-0.098 * h, 0.578 * h, 0), shR = U(0.098 * h, 0.578 * h, 0);
  // legs
  const swing = moving ? Math.sin(phase) : 0; const lift = (s: number) => (moving ? Math.max(0, Math.sin(phase + (s > 0 ? 0 : Math.PI) + Math.PI / 2)) * 0.05 * h : 0);
  const foot = (s: number): THREE.Vector3 => {
    if (sit) return new THREE.Vector3(s * 0.05 * h, hipH - thigh - shin * 0.95, 0.17 * h + Math.sin(t * 3.2 + s) * 0.02 * h);
    const stride = 0.13 * h * swing * (s > 0 ? -1 : 1);
    return new THREE.Vector3(s * (crouch || bendK > 0.3 ? 0.075 : 0.045) * h, 0.02 * h + lift(s), stride + (bendK > 0.3 && s < 0 ? 0.05 * h : 0));
  };
  const legs = [-1, 1].map((s) => { const hp = new THREE.Vector3(s * 0.04 * h, pelvis.y, pelvis.z); const f = foot(s);
    const pole = sit ? new THREE.Vector3(0, 1, 1) : new THREE.Vector3(s * 0.15, 0, 1);
    if (sit) { const knee = new THREE.Vector3(s * 0.05 * h, hp.y, hp.z + thigh); return { hp, knee, f: new THREE.Vector3(knee.x, knee.y - shin, knee.z + 0.02 * h) }; }
    const s2 = ik2(hp, f, thigh, shin, pole); return { hp, knee: s2.joint, f: s2.end }; });
  // hands (body-local targets)
  const armSw = moving ? Math.sin(phase) * 0.09 * h : 0;
  let hR = new THREE.Vector3(0.15 * h, 0.31 * h - drop * 0.5, -armSw + 0.02 * h); let hL = new THREE.Vector3(-0.15 * h, 0.31 * h - drop * 0.5, armSw + 0.02 * h);
  if (reach) { hR = new THREE.Vector3(0.12 * h, 0.95 * h, 0.12 * h); hL = new THREE.Vector3(-0.1 * h, 0.92 * h, 0.1 * h); }
  if (acc.has("milk_carrier")) hR = new THREE.Vector3(0.17 * h, 0.33 * h, -armSw * 0.4 + 0.03 * h);
  if (st === "deliver") hL = new THREE.Vector3(-0.08 * h, 0.33 * h - k * 0.27 * h, 0.06 * h + k * 0.2 * h);
  if (st === "pick") hL = new THREE.Vector3(-0.08 * h, 0.06 * h + k * 0.27 * h, 0.26 * h - k * 0.2 * h);
  if (st === "ladle") hR = new THREE.Vector3(0.15 * h, 0.4 * h + Math.sin(k * Math.PI) * 0.17 * h, 0.16 * h);
  if (st === "ring") hR = new THREE.Vector3(0.2 * h + act * 0.03 * h, 0.66 * h - Math.abs(act) * 0.03 * h, 0.12 * h);
  if (st === "wave") hR = new THREE.Vector3(0.2 * h + act * 0.04 * h, 0.8 * h, 0.06 * h);
  if (st === "clap") { hR = new THREE.Vector3(0.03 * h + k * 0.09 * h, 0.5 * h, 0.17 * h); hL = new THREE.Vector3(-0.03 * h - k * 0.09 * h, 0.5 * h, 0.17 * h); }
  // ---- penyeru-kota states (rule 7: hands touch the world / held props on hand bones)
  if (st === "proclaim") { const o = ramp(0.6); hL = new THREE.Vector3(-0.06 * h - o * 0.08 * h, 0.5 * h + o * 0.12 * h, 0.2 * h); hR = new THREE.Vector3(0.06 * h + o * 0.08 * h, 0.5 * h + o * 0.12 * h, 0.2 * h); }
  if (st === "read") { hL = new THREE.Vector3(-0.12 * h, 0.5 * h + Math.sin(t * 1.3) * 0.006 * h, 0.2 * h); hR = new THREE.Vector3(0.12 * h, 0.5 * h + Math.sin(t * 1.3) * 0.006 * h, 0.2 * h); }
  if (st === "nail") { hL = new THREE.Vector3(-0.04 * h, 0.6 * h, 0.25 * h); hR = new THREE.Vector3(0.08 * h, 0.63 * h + Math.max(0, act) * 0.08 * h, 0.2 * h); }
  if (st === "write") hR = new THREE.Vector3(0.06 * h + Math.sin(t * 9) * 0.025 * h, 0.44 * h, 0.24 * h + Math.cos(t * 9) * 0.02 * h);
  if (st === "point") hR = new THREE.Vector3(0.18 * h, 0.6 * h, 0.26 * h);
  if (st === "cover_ears") { hL = new THREE.Vector3(-0.15 * h, 0.75 * h, 0.0); hR = new THREE.Vector3(0.15 * h, 0.75 * h, 0.0); }
  if (st === "fist") hR = new THREE.Vector3(0.12 * h, 0.78 * h + Math.max(0, act) * 0.04 * h, 0.06 * h);
  if (st === "hat_raise") hR = new THREE.Vector3(0.14 * h, 0.95 * h, 0.08 * h);
  if (st === "offer") hR = new THREE.Vector3(0.12 * h, 0.5 * h, 0.28 * h);
  // ---- operator-lift states (rule 7: hands on the lever / gate / buttons come from hand_path; these are the free poses)
  if (st === "lever") hR = new THREE.Vector3(0.13 * h, 0.5 * h + Math.sin(t * 2) * 0.01 * h, 0.2 * h);
  if (st === "announce") { hR = new THREE.Vector3(0.2 * h, 0.6 * h + Math.sin(t * 2.4) * 0.015 * h, 0.22 * h); hL = new THREE.Vector3(-0.13 * h, 0.36 * h, 0.08 * h); }
  if (st === "calm") { const d = Math.sin(t * 2.2) * 0.03 * h; hR = new THREE.Vector3(0.12 * h, 0.58 * h + d, 0.24 * h); hL = new THREE.Vector3(-0.12 * h, 0.58 * h + d, 0.24 * h); }
  if (st === "glove_tug") { const g2 = Math.sin(t * 5) * 0.02 * h; hR = new THREE.Vector3(0.0 * h, 0.44 * h + g2, 0.2 * h); hL = new THREE.Vector3(0.05 * h, 0.42 * h, 0.21 * h); }
  if (st === "grip") { hR = new THREE.Vector3(0.19 * h, 0.5 * h, -0.02 * h); hL = new THREE.Vector3(-0.19 * h, 0.5 * h, -0.02 * h); }
  if (st === "placard") { const b2 = Math.max(0, act) * 0.03 * h; hL = new THREE.Vector3(-0.07 * h, 0.95 * h + b2, 0.08 * h); hR = new THREE.Vector3(0.07 * h, 0.95 * h + b2, 0.08 * h); }
  if (st === "chop") hR = new THREE.Vector3(0.12 * h, 0.7 * h - Math.max(0, act) * 0.3 * h, 0.22 * h);
  if (st === "bow") hR = new THREE.Vector3(0.1 * h, 0.85 * h, 0.12 * h);
  if (acc.has("doll_hand")) hL = new THREE.Vector3(-0.13 * h, 0.42 * h, 0.12 * h);
  if (shot.talking && !st) hL = new THREE.Vector3(-0.15 * h, 0.4 * h + Math.sin(t * 3) * 0.02 * h, 0.12 * h);
  if (handWorld) { // world -> body-local
    const v = new THREE.Vector3(handWorld[0] - pos[0], handWorld[1] - y0, handWorld[2] - pos[2]).applyAxisAngle(Y, -yaw); hR = v;
  }
  const armR = ik2(shR, hR, upper, fore, new THREE.Vector3(0.5, -0.3, -1)); const armL = ik2(shL, hL, upper, fore, new THREE.Vector3(-0.5, -0.3, -1));
  const handAng = (sh: THREE.Vector3, el: THREE.Vector3, hd: THREE.Vector3) => hd.clone().sub(el).normalize();
  // ---- hat swap (real 3D lift + spin)
  let hat = shot.hat ?? def.hat, hatColor = shot.hatColor ?? def.hatColor, hatLift = 0, hatSpin = 0;
  if (shot.hatSwap) { const s = shot.hatSwap, u = Math.max(0, Math.min(1, (t - s.at) / s.dur));
    if (u > 0 && u < 1) { hatLift = Math.sin(u * Math.PI) * 0.33 * h * 0.67; hatSpin = ease("easeInOutCubic", u) * Math.PI * 6; }
    if (u >= 0.5) { hat = s.to; hatColor = s.toColor; } }
  // ---- materials + face texture
  const coatM = mat(def.outfitColor, { emissive: def.outfitColor, emissiveIntensity: 0.35 });
  const headM = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.75, emissive: "#ffffff", emissiveIntensity: 0.3 }), []);
  const look = Math.max(-1, Math.min(1, headYaw * 0.8));
  const fkey = `${expr}|${blink}|${Math.round(mouthOpen * 6)}|${acc.has("mustache")}|${Math.round(look * 4)}`;
  const faceTex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = FW; c.height = FH; drawFace(c.getContext("2d")!, FACES[expr], blink, mouthOpen, acc.has("mustache"), look);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fkey]);
  useMemo(() => { headM.map = faceTex; headM.emissiveMap = faceTex; headM.needsUpdate = true; }, [faceTex, headM]);
  const coatGeo = useMemo(() => {
    const frock = acc.has("frock_coat"); const pts = [[0.001, 0.625], [0.06, 0.62], [0.098, 0.595], [0.104, 0.55], [0.1, 0.47], [0.104, 0.4], [0.114, 0.33], [0.12, frock ? 0.18 : 0.29]]
      .map(([x, yy]) => new THREE.Vector2(x * h, yy * h)).reverse(); // bottom -> top = outward normals
    const g = new THREE.LatheGeometry(pts, lod ? 12 : 28); g.scale(1, 1, 0.66); return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [h, lod, acc.has("frock_coat")]);
  const lr = 0.012 * h; // limb radius (~2 cm): thin ink tubes like the reference line weight
  const headC = U(0, 0.756 * h, 0);
  const toUp = new THREE.Matrix4().copy(up); const upPos = new THREE.Vector3(), upQ = new THREE.Quaternion(), upS = new THREE.Vector3(); toUp.decompose(upPos, upQ, upS);
  const placardTex = useMemo(() => { const c = document.createElement("canvas"); c.width = 512; c.height = 320; const g = c.getContext("2d")!; g.fillStyle = "#f2ecd8"; g.fillRect(0, 0, 512, 320);
    g.fillStyle = "#1a1a1a"; g.font = "bold 96px Arial Black, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("ON", 256, 100); g.fillText("STRIKE", 256, 220);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx; }, []);
  const white = mat("#f8f6f0"); const brass = mat("#c9ccd0", { metalness: 0.85, roughness: 0.3 });
  const wire = mat("#8a9094", { metalness: 0.8, roughness: 0.35 });
  const hairM = mat(def.hatColor && def.hat === "none" ? def.hatColor : "#4a2e1a");
  // ---- held props (hand-parented)
  const held = (hd: THREE.Vector3, dir: THREE.Vector3, node: React.ReactNode, key: string) => {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir); return <group key={key} position={hd} quaternion={q}>{node}</group>;
  };
  const dR = handAng(shR, armR.joint, armR.end), dL = handAng(shL, armL.joint, armL.end);
  const hangR = new THREE.Vector3(0, -1, 0); // carriers hang plumb from the fist
  const fire = acc.has("torch");
  const body = (
    <group rotation-y={yaw}>
      {!shot.offGround && !shot.lying && <mesh rotation-x={-Math.PI / 2} position={[0, 0.012 - y0 + (groundY ? groundY(pos[0], pos[2]) : y0), 0]}>
        <circleGeometry args={[0.2 * h, 32]} /><meshBasicMaterial color="#000" transparent opacity={0.42} depthWrite={false} /></mesh>}
      {/* legs + shoes */}
      {legs.map((L, i) => <group key={i}>
        <Seg a={L.hp} b={L.knee} r={lr} /><Seg a={L.knee} b={L.f} r={lr} /><Ball p={L.knee} r={lr} />
        <Ball p={new THREE.Vector3(L.f.x, Math.max(0.012 * h, L.f.y - 0.008 * h), L.f.z + 0.025 * h)} r={[0.03 * h, 0.017 * h, 0.05 * h]} />
      </group>)}
      {acc.has("breeches_boots") && legs.map((L, i) => { const mid = L.knee.clone().lerp(L.f, 0.25);
        return <group key={`bb${i}`}><Seg a={L.hp} b={L.knee} r={lr * 2.4} mat={mat("#efe9dc")} /><Seg a={mid} b={L.f} r={lr * 2.1} mat={mat("#141416", { roughness: 0.35 })} />
          <Ball p={L.knee} r={lr * 2.4} mat={mat("#efe9dc")} /></group>; })}
      {acc.has("long_skirt") && <mesh position={[0, pelvis.y * 0.5, 0]} material={mat("#2b2a36")} castShadow><cylinderGeometry args={[0.1 * h, 0.15 * h, pelvis.y, 20, 1, true]} /></mesh>}
      {/* upper body on the hip pivot */}
      <group position={upPos} quaternion={upQ}>
        <mesh geometry={coatGeo} material={coatM} castShadow receiveShadow />
        <mesh geometry={coatGeo} material={hullMat} scale={[1.035, 1.012, 1.05]} />
        {/* buttons */}
        {!acc.has("pinafore") && [0, 1, 2, 3].map((j) => <Ball key={j} p={[0.022 * h, (0.54 - j * 0.06) * h, 0.069 * h + j * 0.0012 * h]} r={0.0075 * h} mat={mat("#d9a93c", { metalness: 0.7, roughness: 0.35 })} />)}
        {acc.has("pinafore") && <mesh position={[0, 0.43 * h, 0.04 * h]} material={white} scale={[1, 1, 0.5]} castShadow><cylinderGeometry args={[0.075 * h, 0.122 * h, 0.27 * h, 20, 1, true, -Math.PI * 0.42, Math.PI * 0.84]} /></mesh>}
        {acc.has("apron") && <mesh position={[0, 0.42 * h, 0.04 * h]} material={mat("#efe9dc")} scale={[1, 1, 0.5]}><cylinderGeometry args={[0.085 * h, 0.12 * h, 0.24 * h, 20, 1, true, -Math.PI * 0.4, Math.PI * 0.8]} /></mesh>}
        {acc.has("change_belt") && <group>
          <mesh position={[0, 0.335 * h, 0]} scale={[1, 1, 0.66]} material={mat("#1c1c1e")}><cylinderGeometry args={[0.117 * h, 0.117 * h, 0.028 * h, 24]} /></mesh>
          <group position={[0.06 * h, 0.33 * h, 0.075 * h]}><mesh material={brass} castShadow><boxGeometry args={[0.07 * h, 0.05 * h, 0.03 * h]} /></mesh>
            {[0, 1, 2, 3].map((j) => <mesh key={j} position={[(-0.026 + j * 0.0175) * h, 0, 0.017 * h]} rotation-x={Math.PI / 2} material={brass}><cylinderGeometry args={[0.007 * h, 0.007 * h, 0.006 * h, 10]} /></mesh>)}</group>
        </group>}
        {acc.has("frock_coat") && [-1, 1].map((s) => <mesh key={s} position={[s * 0.06 * h, 0.22 * h, -0.05 * h]} rotation-x={0.12} material={mat("#18181c")} castShadow><boxGeometry args={[0.09 * h, 0.2 * h, 0.012 * h]} /></mesh>)}
        {acc.has("bow_tie") && <group position={[0, 0.6 * h, 0.06 * h]}>
          <mesh material={white} rotation-x={-0.35} position={[0, -0.005 * h, -0.01 * h]}><coneGeometry args={[0.05 * h, 0.04 * h, 3]} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.022 * h, 0, 0.012 * h]} rotation-z={s * Math.PI / 2} material={inkMat}><coneGeometry args={[0.018 * h, 0.04 * h, 4]} /></mesh>)}
          <Ball p={[0, 0, 0.014 * h]} r={0.01 * h} />
        </group>}
        {acc.has("crier_sash") && <group position={[0, 0.45 * h, 0]} rotation-z={0.62} scale={[1, 1, 0.68]}>
          <mesh material={mat("#d9a93c", { metalness: 0.55, roughness: 0.35 })} castShadow><torusGeometry args={[0.115 * h, 0.012 * h, 6, 28]} /></mesh></group>}
        {acc.has("crier_sash") && [0, 1, 2].map((j) => <mesh key={`lace${j}`} position={[0, 0.58 * h - j * 0.012 * h, 0.066 * h]} rotation-x={0.25} material={white}><coneGeometry args={[0.022 * h - j * 0.004 * h, 0.03 * h, 10]} /></mesh>)}
        {acc.has("epaulettes") && [-1, 1].map((s) => <group key={`ep${s}`} position={[s * 0.088 * h, 0.588 * h, 0]}>
          <mesh material={mat("#d9a93c", { metalness: 0.7, roughness: 0.3 })} castShadow scale={[1, 0.35, 0.8]}><sphereGeometry args={[0.036 * h, 14, 8]} /></mesh>
          {[0, 1, 2, 3, 4].map((j) => <mesh key={j} position={[s * 0.02 * h, -0.012 * h, (-0.024 + j * 0.012) * h]} material={mat("#e8b84a", { metalness: 0.6, roughness: 0.35 })}><cylinderGeometry args={[0.003 * h, 0.003 * h, 0.022 * h, 5]} /></mesh>)}</group>)}
        {acc.has("aiguillette") && <group position={[0.06 * h, 0.53 * h, 0.06 * h]} rotation-z={0.5}>
          <mesh material={mat("#d9a93c", { metalness: 0.7, roughness: 0.3 })}><torusGeometry args={[0.045 * h, 0.004 * h, 6, 20, Math.PI * 1.4]} /></mesh>
          <mesh position={[0.012 * h, -0.006 * h, 0.004 * h]} material={mat("#d9a93c", { metalness: 0.7, roughness: 0.3 })}><torusGeometry args={[0.035 * h, 0.004 * h, 6, 20, Math.PI * 1.3]} /></mesh></group>}
        {acc.has("high_collar") && <mesh position={[0, 0.615 * h, 0]} material={white}><cylinderGeometry args={[0.04 * h, 0.045 * h, 0.04 * h, 16, 1, true]} /></mesh>}
        {acc.has("scarf") && <mesh position={[0, 0.61 * h, 0]} rotation-x={Math.PI / 2} material={mat("#a33a2c")}><torusGeometry args={[0.055 * h, 0.022 * h, 8, 20]} /></mesh>}
        {(acc.has("shawl") || acc.has("shawl_knit")) && <mesh position={[0, 0.56 * h, 0]} scale={[1, 1, 0.7]} material={mat(acc.has("shawl") ? "#7b3b4a" : "#5a6e4a")}><cylinderGeometry args={[0.07 * h, 0.115 * h, 0.12 * h, 20, 1, true]} /></mesh>}
        {acc.has("suspenders") && [-1, 1].map((s) => <mesh key={s} position={[s * 0.05 * h, 0.46 * h, 0.071 * h]} material={mat("#3a2a1a")}><boxGeometry args={[0.014 * h, 0.27 * h, 0.006 * h]} /></mesh>)}
        {/* neck + head (head turns towards the camera, face texture on the sphere) */}
        <Seg a={new THREE.Vector3(0, 0.6 * h, 0)} b={new THREE.Vector3(0, 0.64 * h, 0)} r={0.022 * h} />
        <group position={[0, 0.756 * h, 0]} rotation-y={headYaw} rotation-x={-pitch * 0.75 + (st === "deliver" || st === "pick" ? 0.12 : 0)}>
          <mesh geometry={UNIT_SPH} material={headM} scale={r} castShadow receiveShadow />
          <mesh geometry={UNIT_SPH} material={hullMat} scale={r * 1.035} />
          {acc.has("hair_bun") && <group><mesh material={hairM} scale={r * 1.03} position={[0, r * 0.05, -r * 0.06]}><sphereGeometry args={[1, 24, 12, Math.PI * 0.85, Math.PI * 1.3, 0, Math.PI * 0.42]} /></mesh>
            <Ball p={[0, r * 0.75, -r * 0.65]} r={r * 0.42} mat={hairM} /></group>}
          {acc.has("beard") && <mesh material={hairM} scale={r * 1.04} position={[0, -r * 0.04, r * 0.04]}><sphereGeometry args={[1, 24, 12, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.58, Math.PI * 0.36]} /></mesh>}
          <group position={[0, hatLift, 0]} rotation-y={hatSpin}><Hat3D kind={hat} color={hatColor} r={r} /></group>
        </group>
      </group>
      {/* arms (IK) */}
      {[[shL, armL], [shR, armR]].map(([sh, a]: any, i) => <group key={i}>
        <Seg a={sh} b={a.joint} r={lr} /><Seg a={a.joint} b={a.end} r={lr} /><Ball p={a.joint} r={lr} /><Ball p={sh} r={lr * 1.3} mat={coatM} />{acc.has("white_gloves") ? <Ball p={a.end} r={0.027 * h} mat={white} /> : <Ball p={a.end} r={0.022 * h} />}
        {acc.has("service_stripes") && [0, 1].map((j) => { const q = a.joint.clone().lerp(a.end, 0.62 + j * 0.12); return <Ball key={`ss${j}`} p={q} r={lr * 1.6} mat={mat("#d9a93c", { metalness: 0.7, roughness: 0.3 })} />; })}
      </group>)}
      {acc.has("milk_carrier") && held(armR.end, hangR, <group position={[0, -0.02 * h, 0]}>
        <mesh material={wire} rotation-y={Math.PI / 2}><torusGeometry args={[0.07, 0.004, 6, 20, Math.PI]} /></mesh>
        <group position={[0, -0.33, 0]}>
          {[-1, 1].map((s) => <mesh key={s} position={[0, 0.06, s * 0.065]} material={wire}><boxGeometry args={[0.24, 0.006, 0.006]} /></mesh>)}
          {[-1, 1].map((s) => <mesh key={`x${s}`} position={[s * 0.12, 0.13, 0]} material={wire}><boxGeometry args={[0.006, 0.26, 0.006]} /></mesh>)}
          <mesh position={[0, 0.005, 0]} material={wire}><boxGeometry args={[0.25, 0.006, 0.14]} /></mesh>
          {[0, 1, 2, 3].map((j) => (st === "deliver" && j === 2 && k > 0.05) ? null : <MilkBottle key={j} p={[-0.09 + j * 0.06, 0.008, 0]} s={0.82} />)}
        </group>
      </group>, "carrier")}
      {(acc.has("bottle_hand") || st === "deliver" || st === "pick") && held(armL.end, new THREE.Vector3(0, -1, 0), <MilkBottle p={[0, -0.13, 0.0]} full={st !== "pick"} s={0.9} />, "bottle")}
      {acc.has("ladle") && held(armR.end, dR, <group><Seg a={new THREE.Vector3(0, 0.02, 0)} b={new THREE.Vector3(0, -0.32, 0.02)} r={0.008} mat={wire} />
        <mesh position={[0, -0.34, 0.05]} material={wire} rotation-x={Math.PI}><sphereGeometry args={[0.055, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh></group>, "ladle")}
      {acc.has("placard_hand") && st === "placard" && (() => { const c = armL.end.clone().lerp(armR.end, 0.5); return <group position={[c.x, c.y, c.z]}>
        <mesh position={[0, -0.25 * h, 0.01]} material={mat("#7a5a3a")}><boxGeometry args={[0.02 * h, 0.5 * h, 0.02 * h]} /></mesh>
        <mesh position={[0, 0.13 * h, 0.012]} castShadow material={mat("#f2ecd8")}><boxGeometry args={[0.36 * h, 0.22 * h, 0.01 * h]} /></mesh>
        <mesh position={[0, 0.13 * h, 0.02]}><planeGeometry args={[0.34 * h, 0.2 * h]} /><meshStandardMaterial map={placardTex} /></mesh></group>; })()}
      {acc.has("axe_hand") && held(armR.end, new THREE.Vector3(0, 0.3, 1).normalize(), <group>
        <mesh position={[0, 0.2 * h * 0.5, 0]} material={mat("#7a5434")}><cylinderGeometry args={[0.008 * h, 0.009 * h, 0.2 * h, 8]} /></mesh>
        <mesh position={[0.02 * h, 0.19 * h, 0]} material={brass} castShadow><boxGeometry args={[0.06 * h, 0.035 * h, 0.006 * h]} /></mesh></group>, "axe")}
      {acc.has("bell_hand") && held(armR.end, new THREE.Vector3(0, -1, 0), <group rotation-x={st === "ring" ? act * 0.6 : 0}>
        <mesh position={[0, 0.04, 0]} castShadow material={mat("#3a2414")}><cylinderGeometry args={[0.018, 0.022, 0.12, 10]} /></mesh>
        <mesh position={[0, -0.07, 0]} castShadow material={mat("#c9a14a", { metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide })}><coneGeometry args={[0.07, 0.11, 20, 1, true]} /></mesh></group>, "bell")}
      {acc.has("scroll_hand") && st !== "proclaim" && held(armL.end, new THREE.Vector3(0, -1, 0.3).normalize(), <group rotation-z={Math.PI / 2}>
        <mesh castShadow material={mat("#ead9b0", { roughness: 0.9 })}><cylinderGeometry args={[0.022, 0.022, 0.26, 12]} /></mesh>
        <mesh material={mat("#8a1c22")} position={[0, 0, 0]}><torusGeometry args={[0.024, 0.005, 6, 14]} /></mesh></group>, "scroll")}
      {(acc.has("scroll_hand") && st === "proclaim") && (() => { const o = ramp(0.6); const a = armL.end, b2 = armR.end; const w = Math.max(0.05, a.distanceTo(b2));
        const c = a.clone().lerp(b2, 0.5); const len = 0.06 + o * 0.34;
        return <group key="sheet" position={[c.x, c.y, c.z + 0.02]}>
          <mesh position={[0, -len / 2, 0]} castShadow><planeGeometry args={[w, len]} /><meshStandardMaterial color="#efe2bc" roughness={0.9} side={THREE.DoubleSide} /></mesh>
          {Array.from({ length: Math.floor(o * 7) }, (_, j) => <mesh key={j} position={[0, -0.05 - j * 0.045, -0.002]}><planeGeometry args={[w * 0.7, 0.008]} /><meshBasicMaterial color="#3a2a1a" side={THREE.DoubleSide} /></mesh>)}
          <mesh position={[0, 0.01, 0]} rotation-z={Math.PI / 2} material={mat("#ead9b0")}><cylinderGeometry args={[0.02, 0.02, w + 0.04, 10]} /></mesh>
          <mesh position={[0, -len - 0.01, 0]} rotation-z={Math.PI / 2} material={mat("#ead9b0")}><cylinderGeometry args={[0.02, 0.02, w + 0.04, 10]} /></mesh>
          {o > 0.5 && <mesh position={[0, -len + 0.05, -0.004]}><circleGeometry args={[0.028, 16]} /><meshStandardMaterial color="#9a1a1a" roughness={0.4} side={THREE.DoubleSide} /></mesh>}
        </group>; })()}
      {acc.has("newspaper_hand") && st === "read" && (() => { const a = armL.end, b2 = armR.end; const c = a.clone().lerp(b2, 0.5); const w = Math.max(0.2, a.distanceTo(b2) + 0.12);
        return <group key="paper" position={[c.x, c.y + 0.02, c.z + 0.02]} rotation-x={-0.2}>
          <mesh castShadow><planeGeometry args={[w, w * 0.72]} /><meshStandardMaterial color="#e6e0cf" roughness={0.9} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, w * 0.27, 0.003]}><planeGeometry args={[w * 0.8, 0.03]} /><meshBasicMaterial color="#1a1a1a" side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, w * 0.27, -0.003]}><planeGeometry args={[w * 0.8, 0.03]} /><meshBasicMaterial color="#1a1a1a" side={THREE.DoubleSide} /></mesh>
          {[-1, 0, 1].map((cx) => Array.from({ length: 6 }, (_, j) => <mesh key={`${cx}${j}`} position={[cx * w * 0.28, w * 0.18 - j * 0.035, -0.003]}><planeGeometry args={[w * 0.24, 0.008]} /><meshBasicMaterial color="#555" side={THREE.DoubleSide} /></mesh>))}
        </group>; })()}
      {acc.has("newspaper_hand") && st !== "read" && held(armL.end, new THREE.Vector3(0.2, -1, 0.2).normalize(), <group>
        <mesh position={[0, -0.12, 0]} castShadow rotation-y={0.3}><boxGeometry args={[0.24, 0.3, 0.03]} /><meshStandardMaterial color="#e6e0cf" roughness={0.9} /></mesh>
        <mesh position={[0, -0.04, 0.017]} rotation-y={0.3}><planeGeometry args={[0.2, 0.025]} /><meshBasicMaterial color="#1a1a1a" /></mesh></group>, "paperheld")}
      {acc.has("news_bag") && <group position={[0.12 * h, 0.3 * h, -0.02 * h]} rotation-z={0.1}>
        <mesh castShadow material={mat("#7a6a4a", { roughness: 0.95 })}><boxGeometry args={[0.08 * h, 0.12 * h, 0.14 * h]} /></mesh>
        {[0, 1, 2, 3].map((j) => <mesh key={j} position={[0, 0.065 * h, -0.05 * h + j * 0.03 * h]} material={mat(j % 2 ? "#e6e0cf" : "#d8d0bc")}><boxGeometry args={[0.07 * h, 0.03 * h, 0.006 * h]} /></mesh>)}
        <mesh position={[-0.09 * h, 0.17 * h, 0]} rotation-z={0.6} material={mat("#3a2a1a")}><boxGeometry args={[0.008 * h, 0.32 * h, 0.01 * h]} /></mesh></group>}
      {acc.has("hammer_hand") && held(armR.end, dR, <group>
        <mesh position={[0, -0.08, 0]} castShadow material={mat("#6a4a2a")}><cylinderGeometry args={[0.012, 0.014, 0.2, 8]} /></mesh>
        <mesh position={[0, -0.18, 0.02]} rotation-x={Math.PI / 2} castShadow material={mat("#3a3c40", { metalness: 0.8, roughness: 0.35 })}><cylinderGeometry args={[0.02, 0.02, 0.1, 10]} /></mesh></group>, "hammer")}
      {acc.has("staff_hand") && held(armR.end, new THREE.Vector3(0, -1, 0), <group>
        <mesh position={[0, -0.25, 0]} castShadow material={mat("#3a2414", { roughness: 0.6 })}><cylinderGeometry args={[0.016, 0.02, 1.5, 10]} /></mesh>
        <mesh position={[0, 0.52, 0]} castShadow material={mat("#c9a14a", { metalness: 0.85, roughness: 0.3 })}><sphereGeometry args={[0.035, 12, 10]} /></mesh></group>, "staff")}
      {acc.has("quill_hand") && held(armR.end, new THREE.Vector3(0.3, 1, -0.2).normalize(), <group>
        <mesh position={[0, 0.1, 0]} castShadow material={mat("#f4f0e6")} scale={[0.25, 1, 0.06]}><sphereGeometry args={[0.09, 10, 8]} /></mesh>
        <mesh position={[0, -0.02, 0]} material={mat("#2a2a2a")}><cylinderGeometry args={[0.003, 0.001, 0.06, 6]} /></mesh></group>, "quill")}
      {acc.has("doll_hand") && held(armL.end, new THREE.Vector3(0, -1, 0), <group position={[0, -0.04, 0.03]}>
        <mesh material={mat("#b0403a")} position={[0, -0.05, 0]} castShadow><cylinderGeometry args={[0.025, 0.04, 0.09, 10]} /></mesh>
        <Ball p={[0, 0.02, 0]} r={0.028} mat={mat("#e8c9a8")} /></group>, "doll")}
      {fire && <pointLight position={[armR.end.x, armR.end.y + 0.2, armR.end.z]} intensity={2.2} distance={4.5} decay={2} color="#ffb04a" />}
    </group>);
  if (shot.lying) return <group position={[pos[0], y0 + 0.2 * h * 0.5, pos[2]]} rotation-z={Math.PI / 2}>{body}</group>;
  return <group position={[pos[0], y0, pos[2]]}>{body}</group>;
};

/** Public entry: one character, or a seeded crowd of the SAME 3D rig (low-poly lathe) when def.crowd > 1. */
export const Character3D: React.FC<Props> = (p) => {
  const { def, shot } = p; const n = def.crowd ?? 1; const spread = def.crowdSpread ?? [6, 3];
  const members = useMemo(() => {
    const rnd = mulberry32(def.id.length * 101 + n);
    const hats: HatKind[] = def.crowdHats ?? ["top_hat", "bonnet", "bowler", "top_hat", "cap"];
    const coats = ["#2c2f3a", "#5a2a2e", "#3b4a3a", "#4a3b2c", "#262626", "#6a5a3c"];
    return Array.from({ length: n }, (_, i) => ({ dx: i === 0 ? 0 : (rnd() - 0.5) * spread[0], dz: i === 0 ? 0 : -rnd() * spread[1], h: 0.92 + rnd() * 0.14, dt: rnd() * 3,
      hat: hats[Math.floor(rnd() * hats.length)], coat: coats[Math.floor(rnd() * coats.length)] }));
  }, [def.id, def.crowdHats, n, spread]);
  if (n <= 1) return <Character3DSingle {...p} />;
  return (<>{members.map((m, i) => {
    const pp: Vec3 = [shot.position[0] + m.dx, shot.position[1], shot.position[2] + m.dz];
    const walk = shot.walk ? { ...shot.walk, to: [shot.walk.to[0] + m.dx, shot.walk.to[1], shot.walk.to[2] + m.dz] as Vec3 } : undefined;
    const accessories = m.hat === "bonnet" ? ["shawl" as Accessory] : (shot.accessories ?? def.accessories);
    return <Character3DSingle key={i} {...p} lod={i > 0} def={{ ...def, id: `${def.id}_${i}`, height: def.height * m.h, outfitColor: m.coat }}
      shot={{ ...shot, position: pp, walk, hat: m.hat, hatColor: m.hat === "bonnet" ? "#8a6a4a" : m.hat === "flat_cap" ? "#5d5446" : "#1c1c1c", accessories }} t={p.t + m.dt} />;
  })}</>);
};

/** Accessories of earlier episodes that the 3D rig does not model yet (ladder, poles, ice tools, bowling, exchange). Used by M-037. */
export const NOT_PORTED_3D: Accessory[] = ["ladder_shoulder", "lighting_pole", "knocker_pole", "pea_shooter", "ice_saw", "pole_shoulder", "pike_pole", "ice_tongs", "tongs_block", "shovel", "fan", "pin_hand", "bowling_ball", "magazine", "flash_camera", "coins_hand", "plug_hand", "sleeve_garters", "lamp_badge"];
