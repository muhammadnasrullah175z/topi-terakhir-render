import React, { useMemo } from "react";
import * as THREE from "three";
import { hash, mulberry32 } from "../random";
import { grain, useStripes } from "./textures";
import { ramp } from "./props";
import type { Vec3 } from "../../types";

/**
 * Props for penyeru-kota (town crier, England 1066 – 1870s). Every repeated object varies per instance from a seed
 * (BAHAN layer), every large surface carries a texture / roughness / bump map, held props live on hand bones (Character3D).
 */
export const vary = (hex: string, s: number, amt = 0.08) => { const c = new THREE.Color(hex); c.offsetHSL((hash(s) - 0.5) * amt * 0.2, (hash(s + 3) - 0.5) * amt, (hash(s + 7) - 0.5) * amt); return `#${c.getHexString()}`; };
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t;
};

/** Weathered limestone texture with lichen and chisel marks (market cross, chapel walls). */
export const useStone = (seed: number, rx = 1, ry = 1, warm = true) => useMemo(() => canvasTex(512, 512, (g) => {
  const r = mulberry32(seed); g.fillStyle = warm ? "#b8ab92" : "#9a978e"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = (y / 64) % 2 ? -48 : 0; x < 512; x += 96) {
    const l = 50 + r() * 26; // C3-01 (CHECK 3 detail .143 < .148): wider per-stone value spread g.fillStyle = warm ? `hsl(${32 + r() * 10},${28 + r() * 12}%,${l}%)` : `hsl(38,${10 + r() * 6}%,${l - 6}%)`; g.fillRect(x + 2, y + 2, 92, 60);
    for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(60,50,40,${r() * 0.12})`; g.fillRect(x + r() * 90, y + r() * 58, 2 + r() * 6, 1 + r() * 2); } }
  g.strokeStyle = "rgba(34,26,20,1)"; g.lineWidth = 6; for (let y = 0; y <= 512; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
    for (let x = (y / 64) % 2 ? -48 : 0; x < 512; x += 96) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); } }
  for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(${110 + r() * 40},${130 + r() * 30},70,${0.15 + r() * 0.2})`; g.beginPath(); g.arc(r() * 512, r() * 512, 4 + r() * 18, 0, 6.28); g.fill(); }
}, rx, ry), [seed, rx, ry, warm]);

/** Octagonal medieval market cross on three steps (the crier's platform). Top step y = 0.60 (SquareKit groundY). */
export const CROSS_STEPS: [number, number][] = [[2.0, 0.2], [1.55, 0.4], [1.1, 0.6]];
export const MarketCross: React.FC<{ p: Vec3; seed?: number }> = ({ p, seed = 5 }) => {
  const stone = useStone(seed, 2, 1); const shaft = useStone(seed + 1, 1, 3);
  return (<group position={p}>
    {CROSS_STEPS.map(([rad, top], i) => <mesh key={i} position={[0, top - 0.1, 0]} castShadow receiveShadow rotation-y={Math.PI / 8}>
      <cylinderGeometry args={[rad, rad + 0.02, 0.2, 8]} /><meshStandardMaterial map={stone} bumpMap={stone} bumpScale={0.02} color={vary("#d8ccb4", seed + i)} roughness={0.95} /></mesh>)}
    <mesh position={[0, 0.6 + 0.25, 0]} castShadow receiveShadow rotation-y={Math.PI / 8}><cylinderGeometry args={[0.42, 0.48, 0.5, 8]} /><meshStandardMaterial map={stone} bumpMap={stone} bumpScale={0.02} roughness={0.95} /></mesh>
    <mesh position={[0, 0.6 + 0.5 + 1.9, 0]} castShadow receiveShadow rotation-y={Math.PI / 8}><cylinderGeometry args={[0.16, 0.24, 3.8, 8]} /><meshStandardMaterial map={shaft} bumpMap={shaft} bumpScale={0.02} roughness={0.95} /></mesh>
    <mesh position={[0, 5.15, 0]} castShadow><boxGeometry args={[0.5, 0.22, 0.5]} /><meshStandardMaterial map={stone} roughness={0.9} /></mesh>
    <mesh position={[0, 5.6, 0]} castShadow><boxGeometry args={[0.12, 0.7, 0.12]} /><meshStandardMaterial map={stone} roughness={0.9} /></mesh>
    <mesh position={[0, 5.68, 0]} castShadow><boxGeometry args={[0.46, 0.12, 0.12]} /><meshStandardMaterial map={stone} roughness={0.9} /></mesh>
    {/* worn edges + moss in the joints */}
    {Array.from({ length: 16 }, (_, k) => { const a = k / 16 * Math.PI * 2; const rr = 1.98 - (k % 3) * 0.44;
      return <mesh key={k} position={[Math.cos(a) * rr, 0.02 + (k % 3) * 0.22, Math.sin(a) * rr]} scale={[0.25 + hash(seed + k) * 0.3, 0.03, 0.12]}><sphereGeometry args={[1, 8, 4]} /><meshStandardMaterial color={vary("#5a6a34", seed + k, 0.2)} roughness={1} /></mesh>; })}
  </group>);
};

/** Market stall: trestle table, striped awning on four posts, seeded goods (apples, cabbages, cheese, bread, eggs). */
export const Stall: React.FC<{ p: Vec3; rotY?: number; seed: number; goods?: string; a?: string; b?: string }> = ({ p, rotY = 0, seed, goods = "apples", a = "#b8322a", b = "#efe6d2" }) => {
  const stripes = useStripes(a, b, 10); const r = useMemo(() => mulberry32(seed), [seed]);
  const items = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ x: (r() - 0.5) * 1.7, z: (r() - 0.5) * 0.6, s: 0.8 + r() * 0.4, k: i })), [r]);
  const col = goods === "apples" ? "#b8322a" : goods === "cabbage" ? "#6a9a3a" : goods === "cheese" ? "#e8c050" : goods === "bread" ? "#b8803a" : "#efe6d2";
  return (<group position={p} rotation-y={rotY}>
    <mesh position={[0, 0.82, 0]} castShadow receiveShadow><boxGeometry args={[2.0, 0.06, 0.9]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.02} color={vary("#7a5634", seed)} roughness={0.9} /></mesh>
    {[[-0.85, -0.35], [0.85, -0.35], [-0.85, 0.35], [0.85, 0.35]].map(([x, z], i) => <mesh key={i} position={[x, 0.4, z]} castShadow><boxGeometry args={[0.06, 0.8, 0.06]} /><meshStandardMaterial color={vary("#5a3e24", seed + i)} roughness={0.9} /></mesh>)}
    {[[-1.0, -0.5], [1.0, -0.5], [-1.0, 0.55], [1.0, 0.55]].map(([x, z], i) => <mesh key={`p${i}`} position={[x, z > 0 ? 1.0 : 1.15, z]} castShadow><cylinderGeometry args={[0.03, 0.035, z > 0 ? 2.0 : 2.3, 6]} /><meshStandardMaterial color={vary("#4a3420", seed + 10 + i)} roughness={0.9} /></mesh>)}
    <mesh position={[0, 2.18, 0.02]} rotation-x={-0.2} castShadow receiveShadow><boxGeometry args={[2.2, 0.03, 1.25]} /><meshStandardMaterial map={stripes} roughness={0.95} side={THREE.DoubleSide} /></mesh>
    {Array.from({ length: 10 }, (_, i) => <mesh key={`f${i}`} position={[-1.0 + i * 0.22, 2.02, 0.64]} castShadow><boxGeometry args={[0.2, 0.18 + hash(seed + i) * 0.04, 0.01]} /><meshStandardMaterial color={vary(i % 2 ? a : b, seed + i)} roughness={0.95} side={THREE.DoubleSide} /></mesh>)}
    {/* baskets */}
    {[-0.55, 0.05, 0.6].map((x, i) => <mesh key={`b${i}`} position={[x, 0.93, 0]} castShadow><cylinderGeometry args={[0.24, 0.18, 0.16, 14, 1, true]} /><meshStandardMaterial map={grain()} color={vary("#a0783a", seed + 20 + i)} roughness={1} side={THREE.DoubleSide} /></mesh>)}
    {items.map((it) => goods === "bread"
      ? <mesh key={it.k} position={[it.x, 0.9, it.z]} rotation-y={it.k} scale={[0.12 * it.s, 0.06 * it.s, 0.07 * it.s]} castShadow><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={vary(col, seed + it.k, 0.12)} roughness={0.8} /></mesh>
      : goods === "cheese"
      ? <mesh key={it.k} position={[it.x, 0.89 + (it.k % 3) * 0.06, it.z]} castShadow><cylinderGeometry args={[0.1 * it.s, 0.1 * it.s, 0.06, 16]} /><meshStandardMaterial color={vary(col, seed + it.k, 0.12)} roughness={0.6} /></mesh>
      : <mesh key={it.k} position={[it.x, 0.9 + (it.k % 4) * 0.025, it.z]} castShadow><sphereGeometry args={[(goods === "cabbage" ? 0.08 : goods === "eggs" ? 0.03 : 0.04) * it.s, 10, 8]} /><meshStandardMaterial color={vary(col, seed + it.k, 0.14)} roughness={goods === "apples" ? 0.35 : 0.8} /></mesh>)}
    {/* crates + a sack underneath */}
    <mesh position={[0.5, 0.18, -0.1]} castShadow rotation-y={0.2}><boxGeometry args={[0.5, 0.36, 0.4]} /><meshStandardMaterial map={grain()} color={vary("#8a6a40", seed + 30)} roughness={0.9} /></mesh>
    <mesh position={[-0.5, 0.22, 0.05]} castShadow scale={[0.25, 0.22, 0.2]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial map={grain()} color={vary("#b8a078", seed + 31)} roughness={1} /></mesh>
  </group>);
};

/** Low-poly cow (R4 "cows not to run the streets by night"): walks p → to over span, legs swing, tail swishes, head bobs. */
export const Cow: React.FC<{ p: Vec3; to?: Vec3; t: number; span?: [number, number]; rotY?: number; seed?: number }> = ({ p, to, t, span = [0, 1], rotY = 0, seed = 3 }) => {
  const u = to ? ramp(t, span[0], span[1]) : 0; const pos = to ? p.map((v, i) => v + (to[i] - v) * u) as Vec3 : p;
  const moving = to && u > 0 && u < 1; const ph = moving ? t * 6 : 0; const dir = to ? Math.atan2(to[0] - p[0], to[2] - p[2]) - Math.PI / 2 : rotY;
  const hide = useMemo(() => canvasTex(256, 128, (g) => { const r = mulberry32(seed); g.fillStyle = "#f2ece0"; g.fillRect(0, 0, 256, 128);
    for (let k = 0; k < 9; k++) { g.fillStyle = "#2a2018"; g.beginPath(); g.ellipse(r() * 256, r() * 128, 14 + r() * 26, 10 + r() * 18, r() * 3, 0, 6.28); g.fill(); } }), [seed]);
  const leg = (x: number, z: number, k: number) => <group key={k} position={[x, 0.78, z]} rotation-z={Math.sin(ph + k * Math.PI / 2 + (k > 1 ? Math.PI : 0)) * 0.35}>
    <mesh position={[0, -0.38, 0]} castShadow><cylinderGeometry args={[0.06, 0.05, 0.76, 8]} /><meshStandardMaterial map={hide} roughness={0.9} /></mesh>
    <mesh position={[0, -0.76, 0]} castShadow><cylinderGeometry args={[0.055, 0.06, 0.06, 8]} /><meshStandardMaterial color={vary("#2a2420", seed + k)} roughness={0.6} /></mesh></group>;
  return (<group position={pos} rotation-y={dir}>
    <mesh position={[0, 1.05, 0]} castShadow receiveShadow scale={[0.85, 0.42, 0.38]}><sphereGeometry args={[1, 20, 14]} /><meshStandardMaterial map={hide} roughness={0.85} /></mesh>
    <mesh position={[0.15, 0.68, 0]} scale={[0.14, 0.08, 0.12]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#e8b8a8" roughness={0.6} /></mesh>
    {[[0.55, 0.22, 0], [0.55, -0.22, 1], [-0.55, 0.22, 2], [-0.55, -0.22, 3]].map(([x, z, k]) => leg(x, z, k))}
    <group position={[0.92, 1.25 + Math.sin(ph * 0.5) * 0.03, 0]} rotation-z={-0.35 + Math.sin(t * 1.7) * 0.06}>
      <mesh castShadow scale={[0.3, 0.2, 0.18]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial map={hide} roughness={0.85} /></mesh>
      <mesh position={[0.26, -0.06, 0]} scale={[0.1, 0.11, 0.14]} castShadow><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#d8a898" roughness={0.6} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[-0.05, 0.17, s * 0.12]} rotation-x={s * 0.6} castShadow><coneGeometry args={[0.025, 0.16, 8]} /><meshStandardMaterial color={vary("#e8e0c8", seed + s)} roughness={0.4} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`e${s}`} position={[-0.1, 0.07, s * 0.2]} rotation-x={s * 1.2} scale={[0.04, 0.08, 0.02]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={vary("#2a2018", seed + 5 + s)} roughness={0.8} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`y${s}`} position={[0.12, 0.05, s * 0.15]}><sphereGeometry args={[0.022, 8, 6]} /><meshStandardMaterial color="#0a0a0a" roughness={0.2} /></mesh>)}
    </group>
    <group position={[-0.85, 1.2, 0]} rotation-x={Math.sin(t * 3.1) * 0.4}><mesh position={[0, -0.32, 0]} castShadow><cylinderGeometry args={[0.012, 0.012, 0.64, 6]} /><meshStandardMaterial color="#3a2a1e" /></mesh>
      <mesh position={[0, -0.66, 0]} scale={[0.04, 0.09, 0.04]}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#2a2018" roughness={1} /></mesh></group>
  </group>);
};

/** Pigeons pecking on the cobbles; at `at` (shot-local s) they burst up and away (the crier's first "Oyez"). */
export const Pigeons: React.FC<{ p: Vec3; t: number; at?: number; n?: number; seed?: number }> = ({ p, t, at = 99, n = 14, seed = 9 }) => {
  const birds = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: n }, (_, i) => ({ x: (r() - 0.5) * 3, z: (r() - 0.5) * 2, a: r() * 6.28, d: r() * 0.25, sp: 2 + r() * 2, k: i })); }, [n, seed]);
  return (<group position={p}>{birds.map((b) => {
    const f = Math.max(0, t - at - b.d); const fly = f > 0; const up = fly ? Math.min(6, f * b.sp * 1.4 + f * f * 2) : 0;
    const peck = fly ? 0 : Math.max(0, Math.sin(t * 5 + b.k * 1.7)) * 0.5; const flap = fly ? Math.sin(t * 40 + b.k) * 0.9 : 0.05;
    const x = b.x + (fly ? Math.cos(b.a) * f * b.sp : 0), z = b.z + (fly ? Math.sin(b.a) * f * b.sp : 0);
    return <group key={b.k} position={[x, 0.09 + up, z]} rotation-y={b.a}>
      <mesh castShadow scale={[0.13, 0.08, 0.07]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={vary("#7a7e88", seed + b.k, 0.18)} roughness={0.7} /></mesh>
      <mesh position={[0.1, 0.06 - peck * 0.08, 0]} castShadow><sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color={vary("#5a6a72", seed + 30 + b.k, 0.2)} roughness={0.6} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[-0.01, 0.03, s * 0.06]} rotation-x={s * flap} castShadow><boxGeometry args={[0.14, 0.01, 0.12]} /><meshStandardMaterial color={vary("#8a8e98", seed + b.k + s, 0.15)} roughness={0.7} /></mesh>)}
    </group>; })}</group>);
};

/** Bayeux Tapestry strip (R2, funeral of Edward the Confessor): linen with embroidered border bands, bier procession with two
 *  bell-ringers, the original Latin caption. Drawn procedurally; no copied image. */
export const Tapestry: React.FC<{ p: Vec3; len?: number; rotY?: number; t: number }> = ({ p, len = 6, rotY = 0, t }) => {
  const tex = useMemo(() => canvasTex(2048, 340, (g) => {
    const r = mulberry32(1066); g.fillStyle = "#e3d6b4"; g.fillRect(0, 0, 2048, 340);
    for (let k = 0; k < 4000; k++) { g.fillStyle = `rgba(120,100,60,${r() * 0.06})`; g.fillRect(r() * 2048, r() * 340, 3, 1); }
    const band = (y: number) => { g.fillStyle = "#e9dcbc"; g.fillRect(0, y, 2048, 54); g.strokeStyle = "#5a6a3a"; g.lineWidth = 4; g.strokeRect(0, y + 2, 2048, 50);
      for (let x = 20; x < 2048; x += 70) { g.strokeStyle = ["#a8452a", "#3a5a6a", "#b88a2a"][Math.floor(x / 70) % 3]; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + 30, y + 46); g.stroke();
        g.beginPath(); g.ellipse(x + 48, y + 26, 10, 16, 0.4, 0, 6.28); g.stroke(); } };
    band(0); band(286);
    g.fillStyle = "#2c3a5a"; g.font = "bold 30px Georgia"; g.fillText("HIC PORTATVR CORPVS EADWARDI REGIS AD ECCLESIAM S(AN)C(T)I PETRI AP(OSTO)LI", 260, 92);
    const fig = (x: number, col: string, bell = false, lean = 0) => { g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); g.arc(x, 140, 13, 0, 6.28); g.stroke();
      g.beginPath(); g.moveTo(x, 153); g.lineTo(x + lean, 215); g.lineTo(x - 14, 272); g.moveTo(x + lean, 215); g.lineTo(x + 16, 272); g.stroke();
      g.fillStyle = col; g.beginPath(); g.moveTo(x - 18, 165); g.lineTo(x + 18, 165); g.lineTo(x + 24, 225); g.lineTo(x - 24, 225); g.fill();
      if (bell) { g.strokeStyle = "#b88a2a"; g.lineWidth = 5; g.beginPath(); g.moveTo(x + 18, 175); g.lineTo(x + 40, 150); g.stroke(); g.fillStyle = "#b88a2a"; g.beginPath(); g.moveTo(x + 32, 146); g.lineTo(x + 54, 146); g.lineTo(x + 43, 128); g.fill(); g.beginPath(); g.arc(x + 43, 150, 4, 0, 6.28); g.fill(); } };
    // bier carried by eight men, two bell-ringers walk beside it (the detail R2 refers to)
    g.fillStyle = "#a8452a"; g.fillRect(820, 150, 420, 36); g.fillStyle = "#3a5a6a"; for (let x = 830; x < 1230; x += 40) g.fillRect(x, 150, 18, 36);
    g.strokeStyle = "#5a3a1a"; g.lineWidth = 6; g.beginPath(); g.moveTo(800, 192); g.lineTo(1260, 192); g.stroke();
    [840, 920, 1000, 1080, 1160, 1230].forEach((x, i) => fig(x, ["#3a5a6a", "#a8452a", "#5a6a3a", "#b88a2a"][i % 4]));
    fig(960, "#5a6a3a", true, 6); fig(1110, "#a8452a", true, 6);
    // church (Westminster) at the right, hand of God above
    g.fillStyle = "#3a5a6a"; g.fillRect(1500, 150, 230, 120); g.fillStyle = "#a8452a"; g.beginPath(); g.moveTo(1490, 150); g.lineTo(1615, 100); g.lineTo(1740, 150); g.fill();
    g.fillStyle = "#b88a2a"; for (let x = 1520; x < 1720; x += 40) { g.beginPath(); g.arc(x, 200, 12, Math.PI, 0); g.fill(); g.fillRect(x - 12, 200, 24, 40); }
    g.strokeStyle = "#5a3a1a"; g.lineWidth = 5; g.beginPath(); g.moveTo(1860, 100); g.lineTo(1900, 260); g.stroke(); g.beginPath(); g.moveTo(1660, 100); g.quadraticCurveTo(1700, 60, 1740, 100); g.stroke();
    [380, 520, 640].forEach((x, i) => fig(x, ["#5a6a3a", "#3a5a6a", "#a8452a"][i]));
  }), []);
  const wave = Math.sin(t * 0.8) * 0.01;
  return (<group position={p} rotation-y={rotY}>
    <mesh castShadow receiveShadow rotation-x={wave}><planeGeometry args={[len, len * 340 / 2048, 40, 4]} /><meshStandardMaterial map={tex} bumpMap={grain()} bumpScale={0.004} roughness={0.95} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, len * 170 / 2048 + 0.03, 0.02]} rotation-z={Math.PI / 2}><cylinderGeometry args={[0.02, 0.02, len + 0.2, 8]} /><meshStandardMaterial color="#5a3a1e" roughness={0.6} /></mesh>
  </group>);
};

/** Parish marriage register (R1): open book, ruled entries; the bride's "X" mark is drawn stroke by stroke from `markAt`. */
export const RegisterBook: React.FC<{ p: Vec3; rot?: Vec3; t: number; markAt?: number }> = ({ p, rot = [0, 0, 0], t, markAt = 99 }) => {
  const k = Math.max(0, Math.min(8, Math.floor((t - markAt) / 0.12)));
  const tex = useMemo(() => canvasTex(1024, 680, (g) => {
    const r = mulberry32(1843); g.fillStyle = "#efe4c8"; g.fillRect(0, 0, 1024, 680); g.fillStyle = "rgba(120,90,50,0.15)"; g.fillRect(500, 0, 24, 680);
    g.fillStyle = "#2a1c12"; g.font = "bold 30px Georgia"; g.fillText("MARRIAGES solemnized 1843", 80, 60); g.fillText("in the Parish of St. Mary", 590, 60);
    g.strokeStyle = "rgba(90,60,40,0.6)"; g.lineWidth = 2; for (let y = 100; y < 660; y += 44) { g.beginPath(); g.moveTo(40, y); g.lineTo(480, y); g.moveTo(544, y); g.lineTo(990, y); g.stroke(); }
    g.font = "italic 26px Georgia"; const names = ["Thos. Hartley", "his mark", "Wm. Cooper", "Jas. Ward", "John Pike", "her mark"];
    for (let i = 0; i < 9; i++) { g.fillStyle = "#3a2a1a"; g.fillText(names[i % names.length], 60 + r() * 30, 136 + i * 44); if (i % 3 === 1) { g.font = "bold 30px Georgia"; g.fillText("X", 330, 136 + i * 44); g.font = "italic 26px Georgia"; } }
    for (let i = 0; i < 7; i++) { g.fillText(["Mary Ann Brook", "Sarah Lee", "Eliza Webb", "Ann Taylor"][i % 4], 580 + r() * 30, 136 + i * 44); if (i % 2 === 0) { g.font = "bold 30px Georgia"; g.fillText("X", 880, 136 + i * 44); g.font = "italic 26px Georgia"; } }
    if (k > 0) { g.strokeStyle = "#1a120a"; g.lineWidth = 7; g.lineCap = "round"; const c = [860, 470]; const s = 26; const q = Math.min(1, k / 4), q2 = Math.max(0, Math.min(1, (k - 4) / 4));
      g.beginPath(); g.moveTo(c[0] - s, c[1] - s); g.lineTo(c[0] - s + 2 * s * q, c[1] - s + 2 * s * q); g.stroke();
      if (q2 > 0) { g.beginPath(); g.moveTo(c[0] + s, c[1] - s); g.lineTo(c[0] + s - 2 * s * q2, c[1] - s + 2 * s * q2); g.stroke(); }
      g.font = "italic 22px Georgia"; g.fillStyle = "#3a2a1a"; g.fillText("Hannah Cole, her mark", 600, 500); }
  }), [k]);
  return (<group position={p} rotation={rot}>
    <mesh castShadow receiveShadow position={[0, -0.02, 0]}><boxGeometry args={[0.66, 0.04, 0.46]} /><meshStandardMaterial color="#5a2a1a" roughness={0.6} /></mesh>
    <mesh position={[0, 0.002, 0]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[0.62, 0.42]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>
  </group>);
};

/** Travelling players' wagon stage (R5: Hamlet's jibe at actors who bellow like the town crier). */
export const PlayersStage: React.FC<{ p: Vec3; rotY?: number; t: number }> = ({ p, rotY = 0, t }) => {
  const curtain = useStripes("#9a2a4a", "#c8445e", 14); // C2-05 (CHECK 2): S20 brightness .16, the curtain was near-black
  return (<group position={p} rotation-y={rotY}>
    <mesh position={[0, 0.6, 0]} castShadow receiveShadow><boxGeometry args={[3.2, 0.12, 2.0]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.02} color="#8a6a44" roughness={0.9} /></mesh>
    <mesh position={[0, 0.3, 1.0]} castShadow><boxGeometry args={[3.2, 0.6, 0.04]} /><meshStandardMaterial map={curtain} roughness={0.95} /></mesh>
    {[-1.3, 1.3].map((x, i) => [-0.7, 0.7].map((z, j) => <mesh key={`${i}${j}`} position={[x, 0.3, z]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.34, 0.34, 0.08, 14]} /><meshStandardMaterial color={vary("#4a3420", i * 2 + j)} roughness={0.8} /></mesh>))}
    {[-1.55, 1.55].map((x, i) => <mesh key={`m${i}`} position={[x, 1.85, -0.9]} castShadow><boxGeometry args={[0.1, 2.5, 0.1]} /><meshStandardMaterial color={vary("#5a3e24", 40 + i)} roughness={0.9} /></mesh>)}
    <mesh position={[0, 2.9, -0.9]} castShadow><boxGeometry args={[3.3, 0.14, 0.12]} /><meshStandardMaterial color="#5a3e24" roughness={0.9} /></mesh>
    <mesh position={[0, 1.8, -0.92]} rotation-y={Math.sin(t * 0.7) * 0.02} castShadow receiveShadow><planeGeometry args={[3.0, 2.1, 12, 2]} /><meshStandardMaterial map={curtain} bumpMap={grain()} bumpScale={0.01} roughness={0.95} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 3.2, -0.88]}><planeGeometry args={[1.6, 0.36]} /><meshStandardMaterial map={useSignTex("THE PLAYERS")} roughness={0.8} side={THREE.DoubleSide} /></mesh>
  </group>);
};
const useSignTex = (text: string, bg = "#2a1e14", fg = "#e8c870") => useMemo(() => canvasTex(512, 128, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112); g.fillStyle = fg; g.font = "bold 56px Georgia"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 68); }), [text, bg, fg]);
export const SignBoard: React.FC<{ p: Vec3; text: string; rotY?: number; w?: number; bg?: string; fg?: string }> = ({ p, text, rotY = 0, w = 1.4, bg, fg }) => {
  const tex = useSignTex(text, bg, fg);
  // C-02 (CHECK 1): one map on every box face printed the text mirrored on the back ("SREYA"); text only on the front face
  const plain = <meshStandardMaterial color={bg ?? "#e8dcc0"} roughness={0.8} />;
  return <mesh position={p} rotation-y={rotY} castShadow>{[0, 1, 2, 3].map((k) => React.cloneElement(plain, { key: k, attach: `material-${k}` }))}<meshStandardMaterial attach="material-4" map={tex} roughness={0.7} /><meshStandardMaterial attach="material-5" color="#5a4430" roughness={0.9} /><boxGeometry args={[w, w / 4, 0.04]} /></mesh>;
};

/** Notice nailed to the inn doorpost (R6): the sheet slides from the hand to the post at `at`, nail heads appear on the hammer hits. */
export const Notice: React.FC<{ p: Vec3; rotY?: number; t: number; at?: number; text?: string; hits?: number[] }> = ({ p, rotY = 0, t, at = 0, text = "BY THE KING|PROCLAMATION", hits = [] }) => {
  const tex = useMemo(() => canvasTex(300, 400, (g) => { const r = mulberry32(text.length); g.fillStyle = "#ecdfbc"; g.fillRect(0, 0, 300, 400);
    g.fillStyle = "rgba(120,90,50,0.15)"; for (let i = 0; i < 30; i++) g.fillRect(r() * 300, r() * 400, 30, 2);
    g.fillStyle = "#2a1c12"; g.textAlign = "center"; const L = text.split("|"); L.forEach((l, k) => { g.font = `bold ${k === 0 ? 30 : 22}px Georgia`; g.fillText(l, 150, 60 + k * 40); });
    g.strokeStyle = "#3a2a1a"; g.lineWidth = 2; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(40, 170 + k * 24); g.lineTo(260 - r() * 50, 170 + k * 24); g.stroke(); }
    g.fillStyle = "#9a1a1a"; g.beginPath(); g.arc(150, 370, 16, 0, 6.28); g.fill(); }), [text]);
  const u = ramp(t, at, at + 0.3);
  return (<group position={p} rotation-y={rotY}>
    <mesh position={[0, -0.05 * (1 - u), 0.12 * (1 - u)]} rotation-x={(1 - u) * 0.3} castShadow receiveShadow><planeGeometry args={[0.3, 0.4]} /><meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} /></mesh>
    {hits.map((h, i) => t >= h && <mesh key={i} position={[(i % 2 ? 0.12 : -0.12), 0.17, 0.005]}><sphereGeometry args={[0.008, 6, 6]} /><meshStandardMaterial color={vary("#2a2a2c", i)} metalness={0.8} roughness={0.4} /></mesh>)}
  </group>);
};

/** Bundle of penny dailies + an "1d" board for the newsboy (R8). */
export const NewsStack: React.FC<{ p: Vec3; rotY?: number }> = ({ p, rotY = 0 }) => (
  <group position={p} rotation-y={rotY}>
    {Array.from({ length: 14 }, (_, i) => <mesh key={i} position={[(hash(i) - 0.5) * 0.02, 0.012 + i * 0.022, (hash(i + 9) - 0.5) * 0.02]} rotation-y={(hash(i + 4) - 0.5) * 0.1} castShadow><boxGeometry args={[0.42, 0.02, 0.3]} /><meshStandardMaterial color={vary("#e2dccb", i, 0.06)} roughness={0.95} /></mesh>)}
    <mesh position={[0, 0.17, 0.155]} rotation-x={Math.PI / 2}><torusGeometry args={[0.16, 0.004, 4, 20]} /><meshStandardMaterial color="#8a6a3a" /></mesh>
    <group position={[0.45, 0, 0.1]} rotation-y={-0.3}>
      <mesh position={[0, 0.45, 0]} rotation-x={-0.12} castShadow><boxGeometry args={[0.5, 0.7, 0.03]} /><meshStandardMaterial map={useSignTex("DAILY 1d", "#f2ecdc", "#1a1a1a")} roughness={0.8} /></mesh>
      <mesh position={[0, 0.45, -0.1]} rotation-x={0.25} castShadow><boxGeometry args={[0.5, 0.7, 0.03]} /><meshStandardMaterial map={grain()} color="#6a5034" roughness={0.9} /></mesh>
    </group>
  </group>);
