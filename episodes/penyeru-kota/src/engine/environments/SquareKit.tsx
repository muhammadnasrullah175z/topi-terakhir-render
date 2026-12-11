import React, { useMemo } from "react";
import * as THREE from "three";
import { grain } from "../props/textures";
import { fbm2, hash, mulberry32 } from "../random";
import { Barrel, Crate, GasLamp, Motes, Scatter, Smoke, TerraceHouse } from "../props/props";
import { CROSS_STEPS, MarketCross, PlayersStage, SignBoard, Stall, useStone, vary } from "../props/crier";
import type { KitProps } from "../../types";

/**
 * English market square (library seed/penyeru-kota, seed 89, grown from the pengantar-susu teaser street: same TerraceHouse
 * facades, cobbles and haze). One component, three eras (kit.json → locations):
 *   era "1750"  market day: 9 stalls, sheep pen, hay, cart, the players' wagon stage (props.stage), no lamps
 *   era "1860"  after the stamp duty (R8): stalls thinned, 4 gas lamps, posters, a newsboy pitch
 *   era "1870"  as 1860 + the board school on the north-west corner (R9)
 * Layout: market cross at the origin (steps r 2.0/1.55/1.1, top y 0.60 = groundY). Facades: north z = -13 (facing +Z),
 *   south z = +13 (facing -Z), west x = -13 (facing +X), east x = +13 (facing -X). The inn ("THE CROWN") is north house x = 5.2;
 *   its door at x 3.64, the notice doorpost at INN_POST = [2.85, 0, -12.55]. Church tower far north at z = -42.
 * props: { era, stage?: boolean, windows?: number }
 */
export const INN_POST: [number, number, number] = [2.85, 0, -12.55];
export const squareGroundY = (x: number, z: number) => { const r = Math.hypot(x, z); for (let i = CROSS_STEPS.length - 1; i >= 0; i--) if (r < CROSS_STEPS[i][0]) return CROSS_STEPS[i][1]; return 0; };
export const STALLS: { p: [number, number, number]; r: number; g: string; a: string; b: string }[] = [
  { p: [-6.5, 0, -4.5], r: 0.6, g: "apples", a: "#b8322a", b: "#efe6d2" }, { p: [-7.5, 0, 1.0], r: 1.5, g: "cabbage", a: "#2a5a8a", b: "#efe6d2" },
  { p: [-5.5, 0, 6.0], r: 2.4, g: "bread", a: "#3a6a3a", b: "#e8dcc0" }, { p: [6.5, 0, -4.5], r: -0.6, g: "cheese", a: "#c8962a", b: "#f2ead8" },
  { p: [7.5, 0, 1.2], r: -1.5, g: "eggs", a: "#8a2a4a", b: "#efe6d2" }, { p: [-2.5, 0, -8.0], r: 0.1, g: "apples", a: "#2a5a8a", b: "#f2ead8" },
  { p: [2.8, 0, -8.2], r: -0.1, g: "bread", a: "#b8322a", b: "#e8dcc0" }, { p: [-10.0, 0, -7.5], r: 0.9, g: "cabbage", a: "#c8962a", b: "#efe6d2" },
  { p: [10.0, 0, -7.0], r: -0.9, g: "cheese", a: "#3a6a3a", b: "#f2ead8" }];
export const STAGE_P: [number, number, number] = [5.5, 0, 6.5];

const Cobbles: React.FC<{ seed: number; wet: boolean }> = ({ seed, wet }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(64, 64, 320, 320); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i); const sx = x * 3.6 + (Math.floor(z * 3.6) % 2) * 0.5, sz = z * 3.6;
      const n = fbm2(Math.floor(sx) * 0.7 + seed, Math.floor(sz) * 0.7); const gap = Math.abs(sx % 1) < 0.13 || Math.abs(sz % 1) < 0.13;
      const dirt = Math.max(0, fbm2(x * 0.12 + seed, z * 0.12) - 0.55) * 2.2; const puddle = wet ? Math.max(0, fbm2(x * 0.2 + 3, z * 0.25) - 0.66) * 2.5 : 0;
      p.setY(i, gap ? -0.012 : 0.01 * n);
      // C-01 (CHECK 1): pale grey cobbles made the square murky and colourless next to the references; warm ochre stones, dark joints
      c.setHSL(0.075 + n * 0.04, (wet ? 0.26 : 0.34) + n * 0.12 + dirt * 0.1, (gap ? 0.1 : 0.4 + n * 0.16) - dirt * 0.08 - puddle * 0.1); cols.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
  }, [seed, wet]);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial vertexColors roughnessMap={grain()} roughness={wet ? 0.55 : 0.9} metalness={0.02} /></mesh>;
};

/** Thousands of grass and weed tufts in cobble joints, wall bases and the step corners (instanced, coloured per instance). */
const Tufts: React.FC<{ seed: number; n?: number }> = ({ seed, n = 3200 }) => {
  const mesh = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.035, 0.16, 4); geo.translate(0, 0.08, 0);
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 1 }), n); const r = mulberry32(seed); const o = new THREE.Object3D(); const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      let x = 0, z = 0; const k = r();
      if (k < 0.55) { const side = Math.floor(r() * 4); const along = (r() - 0.5) * 25; const off = 12.4 + r() * 0.5; [x, z] = side === 0 ? [along, -off] : side === 1 ? [along, off] : side === 2 ? [-off, along] : [off, along]; }
      else if (k < 0.7) { const a = r() * 6.28; const rr = 2.0 + r() * 0.15; x = Math.cos(a) * rr; z = Math.sin(a) * rr; }
      else { x = (r() - 0.5) * 24; z = (r() - 0.5) * 24; if (Math.hypot(x, z) < 2.3) x += 3; }
      o.position.set(x, 0, z); o.rotation.set((r() - 0.5) * 0.5, r() * 6.28, (r() - 0.5) * 0.5); const s = 0.5 + r() * 1.2; o.scale.set(s, s * (0.6 + r()), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      c.setHSL(0.2 + r() * 0.08, 0.35 + r() * 0.25, 0.22 + r() * 0.15); m.setColorAt(i, c);
    }
    m.castShadow = true; m.receiveShadow = true; return m;
  }, [seed, n]);
  return <primitive object={mesh} />;
};

const SchoolHouse: React.FC<{ p: [number, number, number] }> = ({ p }) => {
  const brick = useStone(71, 4, 3, true);
  return (<group position={p}>
    <mesh position={[0, 4, -3]} castShadow receiveShadow><boxGeometry args={[10, 8, 6]} /><meshStandardMaterial map={brick} bumpMap={brick} bumpScale={0.02} color="#c07a5a" roughness={0.95} /></mesh>
    <mesh position={[0, 9.4, -3]} rotation-z={Math.PI / 4} castShadow><boxGeometry args={[4.4, 4.4, 6.2]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.02} color="#4a4e58" roughness={0.8} /></mesh>
    {[-3.5, -1.2, 1.2, 3.5].map((x, i) => <group key={i} position={[x, 3.2, 0.02]}>
      <mesh><planeGeometry args={[1.1, 3.0]} /><meshStandardMaterial roughnessMap={grain()} color={vary("#2a3240", i)} roughness={0.15} metalness={0.2} /></mesh>
      <mesh position={[0, 1.6, 0]}><circleGeometry args={[0.55, 16, 0, Math.PI]} /><meshStandardMaterial color={vary("#2a3240", i + 5)} roughness={0.15} /></mesh>
      {[-0.3, 0, 0.3].map((y) => <mesh key={y} position={[0, y * 3, 0.02]}><boxGeometry args={[1.1, 0.04, 0.03]} /><meshStandardMaterial color="#e6dfcf" /></mesh>)}</group>)}
    <mesh position={[0, 1.2, 0.05]}><boxGeometry args={[1.4, 2.4, 0.1]} /><meshStandardMaterial roughnessMap={grain()} color="#3a2a1e" roughness={0.6} /></mesh>
    <SignBoard p={[0, 6.6, 0.08]} text="BOARD SCHOOL 1871" w={4.2} bg="#e8dcc0" fg="#2a1c12" />
    <group position={[0, 11.8, -3]}><mesh castShadow><boxGeometry args={[0.8, 1.2, 0.8]} /><meshStandardMaterial map={brick} color="#c07a5a" /></mesh>
      <mesh position={[0, 0.95, 0]} castShadow><coneGeometry args={[0.7, 0.8, 4]} /><meshStandardMaterial color="#4a4e58" roughness={0.7} /></mesh>
      <mesh position={[0, -0.1, 0.42]}><coneGeometry args={[0.18, 0.25, 12, 1, true]} /><meshStandardMaterial color="#c9a14a" metalness={0.8} roughness={0.3} side={THREE.DoubleSide} /></mesh></group>
    {/* railings + gate */}
    {Array.from({ length: 34 }, (_, k) => k > 14 && k < 19 ? null : <mesh key={k} position={[-5 + k * 0.3, 0.6, 1.4]} castShadow><cylinderGeometry args={[0.015, 0.015, 1.2, 6]} /><meshStandardMaterial color={vary("#1e2420", k)} metalness={0.5} roughness={0.5} /></mesh>)}
  </group>);
};

export const SquareKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const era = (props.era as string) ?? "1750"; const old = era === "1750"; const school = era === "1870";
  const lit = (props.windows as number | undefined) ?? 0;
  const north = useMemo(() => Array.from({ length: 6 }, (_, i) => ({ x: -13 + i * 5.2, s: seed * 10 + i, f: (i % 3 === 1 ? 2 : 3) as 2 | 3 })), [seed]);
  const side = useMemo(() => Array.from({ length: 5 }, (_, i) => ({ z: -10.4 + i * 5.2, s: seed * 20 + i, f: (i % 2 ? 2 : 3) as 2 | 3 })), [seed]);
  const tower = useStone(seed + 3, 3, 6, false);
  return (<group>
    <Cobbles seed={seed} wet={!old} />
    <MarketCross p={[0, 0, 0]} seed={seed} />
    {north.map((h) => school && h.x < -5 ? null : <TerraceHouse key={h.s} p={[h.x, 0, -13]} w={5.2} seed={h.s} lit={lit} t={t} floors={h.f} railings={false} smoke={!old} />)}
    {north.map((h) => <TerraceHouse key={`s${h.s}`} p={[h.x, 0, 13]} w={5.2} seed={h.s + 7} rotY={Math.PI} lit={lit} t={t} floors={h.f} railings={false} />)}
    {side.map((h) => <TerraceHouse key={`w${h.s}`} p={[-13, 0, h.z]} w={5.2} seed={h.s} rotY={Math.PI / 2} lit={lit} t={t} floors={h.f} railings={false} />)}
    {side.map((h) => <TerraceHouse key={`e${h.s}`} p={[13, 0, h.z]} w={5.2} seed={h.s + 3} rotY={-Math.PI / 2} lit={lit} t={t} floors={h.f} railings={false} />)}
    {school && <SchoolHouse p={[-10.4, 0, -13]} />}
    {/* the inn: hanging sign on an iron bracket, timber doorpost for notices, bench + barrels */}
    <group>
      <mesh position={[6.6, 3.7, -12.35]} castShadow><boxGeometry args={[1.4, 0.05, 0.05]} /><meshStandardMaterial color="#1e1e20" metalness={0.6} roughness={0.5} /></mesh>
      <group position={[6.9, 3.15 + Math.sin(t * 1.3) * 0.01, -11.75]} rotation-x={Math.sin(t * 1.1) * 0.05}><SignBoard p={[0, 0, 0]} text="THE CROWN" w={1.3} rotY={Math.PI / 2} /></group>
      <mesh position={[INN_POST[0], 1.35, INN_POST[2]]} castShadow receiveShadow><boxGeometry args={[0.22, 2.7, 0.22]} /><meshStandardMaterial map={grain()} color="#4a3220" roughness={0.85} /></mesh>
      {old ? null : <>
        <mesh position={[INN_POST[0], 1.75, INN_POST[2] + 0.115]}><planeGeometry args={[0.2, 0.28]} /><meshStandardMaterial color="#d8cca8" roughness={0.9} /></mesh>
        <SignBoard p={[-2.6, 2.2, -12.93]} text="DAILY TELEGRAPH 1d" w={2.4} bg="#f2ecdc" fg="#1a1a1a" />
        <SignBoard p={[-13 + 0.06, 2.4, -6.2]} rotY={Math.PI / 2} text="PENNY POST" w={1.8} bg="#7a1e22" fg="#f2e6c8" /></>}
      <mesh position={[8.6, 0.25, -12.3]} castShadow><boxGeometry args={[1.6, 0.08, 0.4]} /><meshStandardMaterial map={grain()} color="#6a4a2c" roughness={0.9} /></mesh>
      <Barrel p={[9.8, 0, -12.2]} /><Barrel p={[10.4, 0, -12.0]} s={0.85} />
    </group>
    {/* distant church tower + rooftops beyond the square: the world never ends in void */}
    <group position={[2, 0, -44]}>
      <mesh position={[0, 11, 0]} castShadow><boxGeometry args={[6, 22, 6]} /><meshStandardMaterial map={tower} bumpMap={tower} bumpScale={0.03} roughness={1} /></mesh>
      <mesh position={[0, 26, 0]} castShadow><coneGeometry args={[3.2, 10, 4]} /><meshStandardMaterial roughnessMap={grain()} color="#5a5e66" roughness={0.8} /></mesh>
      {[-1.6, 1.6].map((x) => <mesh key={x} position={[x, 17, 3.02]}><planeGeometry args={[0.8, 2.2]} /><meshStandardMaterial color={vary("#1a1c22", x * 10)} /></mesh>)}
    </group>
    {Array.from({ length: 14 }, (_, k) => { const a = (k / 14) * Math.PI * 2; const rr = 30 + hash(seed + k) * 6; return <mesh key={k} position={[Math.cos(a) * rr, 5 + hash(k) * 4, Math.sin(a) * rr]} rotation-y={-a}>
      <boxGeometry args={[9, 10 + hash(k + 2) * 8, 5]} /><meshStandardMaterial roughnessMap={grain()} color={vary("#6a5a54", seed + k, 0.1)} roughness={1} /></mesh>; })}
    {/* market day (1750) or the thinned Victorian market (1860/70) */}
    {STALLS.filter((_, i) => old || i % 3 === 0).map((s, i) => <Stall key={i} p={s.p} rotY={s.r} seed={seed + i * 11} goods={s.g} a={s.a} b={s.b} />)}
    {old && <group position={[-9.5, 0, 6.5]}>
      {Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2; return <mesh key={k} position={[Math.cos(a) * 1.4, 0.45, Math.sin(a) * 1.0]} rotation-y={-a + Math.PI / 2} castShadow><boxGeometry args={[1.1, 0.9, 0.05]} /><meshStandardMaterial map={grain()} color={vary("#8a6a40", seed + k)} roughness={1} /></mesh>; })}
      {Array.from({ length: 5 }, (_, k) => <group key={`sh${k}`} position={[(hash(k) - 0.5) * 1.6, 0, (hash(k + 5) - 0.5) * 1.0]} rotation-y={hash(k + 2) * 6}>
        <mesh position={[0, 0.5, 0]} castShadow scale={[0.42, 0.3, 0.26]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial map={grain()} color={vary("#e8e2d2", seed + k, 0.1)} roughness={1} /></mesh>
        <mesh position={[0.42, 0.62 + Math.sin(t * 2 + k) * 0.03, 0]} castShadow scale={[0.14, 0.11, 0.1]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={vary("#2a2420", k)} roughness={0.8} /></mesh>
        {[[-0.2, -0.12], [-0.2, 0.12], [0.2, -0.12], [0.2, 0.12]].map(([x, z], j) => <mesh key={j} position={[x, 0.18, z]}><cylinderGeometry args={[0.025, 0.02, 0.36, 6]} /><meshStandardMaterial color={vary("#2a2420", k * 4 + j)} /></mesh>)}</group>)}
    </group>}
    {old && <><mesh position={[9.5, 0.35, 7.5]} castShadow><boxGeometry args={[1.1, 0.7, 0.6]} /><meshStandardMaterial map={grain()} color="#c8a858" roughness={1} /></mesh>
      <mesh position={[9.9, 0.35, 8.3]} rotation-y={0.4} castShadow><boxGeometry args={[1.1, 0.7, 0.6]} /><meshStandardMaterial map={grain()} color="#c0a050" roughness={1} /></mesh>
      <Crate p={[-3.5, 0, 9.5]} /><Crate p={[-3.0, 0, 9.8]} s={0.5} r={0.4} /><Barrel p={[3.8, 0, -10.5]} /></>}
    {old && props.stage ? <PlayersStage p={STAGE_P} rotY={Math.PI + 0.5} t={t} /> : null}
    {!old && [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]].map(([x, z], i) => <GasLamp key={i} p={[x, 0, z]} level={0} t={t} light={false} seed={i} />)}
    {!old && <Smoke p={[8, 11, -16]} t={t} seed={seed} />}
    <Tufts seed={seed} />
    <Scatter seed={seed + 5} n={160} area={[-12, 12, -12, 12]} color={old ? "#c8a858" : "#4a4038"} size={[0.02, 0.07]} />
    <Motes seed={seed} t={t} n={180} box={[24, 6, 24]} center={[0, 0.3, 0]} color={old ? "#ffe2a8" : "#d8d8e0"} size={0.025} rise={0.03} />
  </group>);
};
