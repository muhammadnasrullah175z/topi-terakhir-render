import React, { useMemo } from "react";
import * as THREE from "three";
import { grain } from "../props/textures";
import { fbm2, mulberry32 } from "../random";
import { ArcLamp, Barrel, Crate, Motes, Scatter, TerraceHouse } from "../props/props";
import { Bottles, Car50s, MilkBox } from "../props/milk";
import type { KitProps, Vec3 } from "../../types";

/**
 * Milk round street (docs/research.md R1–R10), one component, three eras (kit.json → locations):
 *   era "1884": Market Street, Potsdam NY, summer midday: rutted dirt road, shopfront row, hitching posts, no street lights.
 *   era "1930": American row-house street before dawn: asphalt, electric street lamps lit, few windows lit, porch milk boxes,
 *               empty bottles on the steps of the houses that ordered (R5).
 *   era "1955": same street on a sunny morning: parked family cars (R8), TV aerials, lamps off, milk boxes left empty.
 * Layout: road along X, z ∈ [-3.4, 3.4]; pavements z ∈ [-5.8, -3.4] and [3.4, 5.8] (y 0.12, kerb); house fronts at z = -6 (facing +Z)
 *   and z = +6 (facing -Z), 6 m wide, centres HOUSE_X. North door i: doorX(i) = HOUSE_X[i] - 1.8; its milk box at boxPos(i).
 *   Street trees in the pavement at z = ±4.7 between houses; lamps at z = ±3.8.
 * props: { era, empties?: number[] north houses with empty bottles on the step, boxOpen?: {i, open:[a,b], close?} (episode time),
 *          hideBox?: number[] boxes drawn by the shot, windows?: 0..1 lit share, cars?: boolean }
 */
export const PAVE_Y = 0.12;
export const HOUSE_X = Array.from({ length: 13 }, (_, i) => -36 + i * 6);
export const doorX = (i: number) => HOUSE_X[i] - 1.8;
export const boxPos = (i: number): Vec3 => [doorX(i) + 0.5, PAVE_Y, -5.5]; // inside the railing gap (M-035)
export const routeGroundY = (_x: number, z: number) => (Math.abs(z) > 3.45 ? PAVE_Y : 0);

const useRoad = (seed: number, dirt: boolean) => useMemo(() => {
  const g = new THREE.PlaneGeometry(110, 6.8, 330, 34); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = []; const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); const n = fbm2(x * 0.35 + seed, z * 0.6); const fine = fbm2(x * 3.1, z * 3.1 + seed);
    const rut = dirt ? Math.exp(-(((Math.abs(z) - 0.9) / 0.22) ** 2)) : 0;
    const crack = !dirt && fbm2(x * 1.4 + 9, z * 1.4) > 0.68 ? 1 : 0;
    p.setY(i, dirt ? n * 0.06 - rut * 0.05 : 0.004 * fine - (Math.abs(z) / 3.4) * 0.02);
    if (dirt) c.setHSL(0.08 + n * 0.02, 0.32, 0.36 + n * 0.12 - rut * 0.08 + fine * 0.05);
    else c.setHSL(0.6, 0.04, 0.17 + n * 0.06 + fine * 0.03 - crack * 0.05);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); g.computeVertexNormals(); return g;
}, [seed, dirt]);

const Slabs: React.FC<{ z: number; seed: number; dirt: boolean }> = ({ z, seed, dirt }) => {
  const mesh = useMemo(() => {
    const geo = new THREE.BoxGeometry(1.46, 0.12, 2.36); const mat = new THREE.MeshStandardMaterial({ roughness: 0.92, color: "#ffffff" });
    const m = new THREE.InstancedMesh(geo, mat, 74); const r = mulberry32(seed); const o = new THREE.Object3D(); const c = new THREE.Color();
    for (let i = 0; i < 74; i++) { o.position.set(-55 + i * 1.5 + 0.75, PAVE_Y / 2 - r() * 0.008, z); o.rotation.y = (r() - 0.5) * 0.01; o.updateMatrix(); m.setMatrixAt(i, o.matrix);
      c.setHSL(dirt ? 0.08 : 0.1, dirt ? 0.25 : 0.05, (dirt ? 0.42 : 0.6) + (r() - 0.5) * 0.08); m.setColorAt(i, c); }
    m.castShadow = false; m.receiveShadow = true; return m;
  }, [z, seed, dirt]);
  return <primitive object={mesh} />;
};

/** Street tree: trunk + 30 small leaf clusters (lesson farm-sample F3), per-instance colour variation */
const Tree: React.FC<{ p: Vec3; seed: number; autumn?: boolean }> = ({ p, seed, autumn }) => {
  const cl = useMemo(() => { const r = mulberry32(seed); return Array.from({ length: 30 }, () => ({ v: [(r() - 0.5) * 2.4, 3.2 + r() * 2.6, (r() - 0.5) * 2.4] as Vec3, s: 0.45 + r() * 0.45, h: r() })); }, [seed]);
  return (<group position={p}>
    <mesh position={[0, 1.7, 0]} castShadow><cylinderGeometry args={[0.1, 0.16, 3.4, 8]} /><meshStandardMaterial color="#4a3a2c" roughness={1} /></mesh>
    {cl.map((c, k) => <mesh key={k} position={c.v} castShadow><icosahedronGeometry args={[c.s, 0]} /><meshStandardMaterial color={new THREE.Color().setHSL(autumn ? 0.08 + c.h * 0.05 : 0.24 + c.h * 0.06, 0.45, 0.24 + c.h * 0.1)} roughness={0.9} flatShading /></mesh>)}
  </group>);
};
const Hitch: React.FC<{ x: number; z: number }> = ({ x, z }) => (<group position={[x, PAVE_Y, z]}>
  {[-0.6, 0.6].map((d) => <mesh key={d} position={[d, 0.5, 0]} castShadow><cylinderGeometry args={[0.05, 0.06, 1.0, 8]} /><meshStandardMaterial color="#5a4030" roughness={1} /></mesh>)}
  <mesh position={[0, 0.95, 0]} rotation-z={Math.PI / 2} castShadow><cylinderGeometry args={[0.035, 0.035, 1.3, 8]} /><meshStandardMaterial color="#6a4a34" /></mesh></group>);
const Hydrant: React.FC<{ p: Vec3 }> = ({ p }) => (<group position={p}>
  <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.12, 0.14, 0.6, 12]} /><meshStandardMaterial color="#b8322a" roughness={0.5} /></mesh>
  <mesh position={[0, 0.66, 0]} castShadow><sphereGeometry args={[0.13, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#b8322a" /></mesh></group>);
const Fence: React.FC<{ x: number; z: number; w: number }> = ({ x, z, w }) => (<group position={[x, PAVE_Y, z]}>
  {Array.from({ length: Math.floor(w / 0.16) }, (_, k) => <mesh key={k} position={[-w / 2 + k * 0.16, 0.35, 0]} castShadow><boxGeometry args={[0.07, 0.7, 0.025]} /><meshStandardMaterial color="#efece2" roughness={0.8} /></mesh>)}
  <mesh position={[0, 0.5, -0.02]}><boxGeometry args={[w, 0.06, 0.03]} /><meshStandardMaterial color="#efece2" /></mesh></group>);

export const RouteKit: React.FC<KitProps> = ({ seed, t, props = {} }) => {
  const era = (props.era as string) ?? "1930"; const old = era === "1884"; const late = era === "1955";
  const empties = new Set((props.empties ?? [3, 5, 6, 8]) as number[]); const hideBox = new Set((props.hideBox ?? []) as number[]);
  const bo = props.boxOpen as { i: number; open: [number, number]; close?: number } | undefined;
  const windows = (props.windows as number | undefined) ?? (old ? 0 : late ? 0.05 : 0.22);
  const road = useRoad(seed, old);
  const lampsOn = era === "1930";
  return (<group>
    <mesh geometry={road} receiveShadow><meshStandardMaterial vertexColors roughness={old ? 1 : 0.82} metalness={0} /></mesh>
    {!old && [-1, 1].map((s) => <mesh key={s} position={[0, 0.002, s * 1.9]} rotation-x={-Math.PI / 2}><planeGeometry args={[110, 0.1]} /><meshStandardMaterial color={late ? "#e8e2c8" : "#8a8670"} roughness={0.9} /></mesh>)}
    <Slabs z={-4.6} seed={seed + 1} dirt={old} /><Slabs z={4.6} seed={seed + 2} dirt={old} />
    {[-1, 1].map((s) => <mesh key={`k${s}`} position={[0, PAVE_Y / 2, s * 3.42]} receiveShadow castShadow><boxGeometry args={[110, PAVE_Y + 0.02, 0.14]} /><meshStandardMaterial color="#a9a497" roughness={0.9} /></mesh>)}
    {/* houses: 2-storey brick row, front steps; porch milk boxes (R5) on the north side */}
    {HOUSE_X.map((x, i) => <TerraceHouse key={`n${i}`} p={[x, PAVE_Y, -6]} w={6} seed={seed * 10 + i} lit={windows} t={t} floors={2} railings={!old} aerial={late} smoke={!late} />)}
    {HOUSE_X.map((x, i) => <TerraceHouse key={`s${i}`} p={[x + 3, PAVE_Y, 6]} w={6} seed={seed * 10 + 50 + i} rotY={Math.PI} lit={windows} t={t} floors={2} railings={!old} aerial={late} smoke={!late} />)}
    {!old && HOUSE_X.map((_, i) => hideBox.has(i) ? null : <MilkBox key={`b${i}`} p={boxPos(i)} t={t} open={bo && bo.i === i ? bo.open : undefined} close={bo && bo.i === i ? bo.close : undefined} />)}
    {era === "1930" && HOUSE_X.map((_, i) => empties.has(i) ? <Bottles key={`e${i}`} p={[doorX(i) - 0.5, PAVE_Y + 0.32, -5.62]} n={1 + (i % 3)} full={false} seed={i} /> : null)}
    {/* street trees + lamps + hydrants */}
    {HOUSE_X.map((x, i) => <Tree key={`t${i}`} p={[x + 3, PAVE_Y, -4.7]} seed={seed + i * 7} autumn={late} />)}
    {HOUSE_X.filter((_, i) => i % 2).map((x, i) => <Tree key={`ts${i}`} p={[x, PAVE_Y, 4.7]} seed={seed + 300 + i * 7} autumn={late} />)}
    {!old && HOUSE_X.filter((_, i) => i % 2 === 0).map((x, i) => <group key={`l${i}`} position={[0, PAVE_Y, 0]}><ArcLamp p={[x + 1.5, 0, -3.8]} t={lampsOn ? t + 10 : -10} on={lampsOn ? 0 : 1e9} /></group>)}
    {!old && [-21, 9, 27].map((x) => <Hydrant key={x} p={[x, PAVE_Y, 3.8]} />)}
    {old && HOUSE_X.map((x, i) => i % 2 ? <Hitch key={`h${i}`} x={x + 1} z={-3.8} /> : null)}
    {old && <><Barrel p={[-8.5, PAVE_Y, -5.3]} /><Barrel p={[-7.8, PAVE_Y, -5.4]} s={0.85} /><Crate p={[5.2, PAVE_Y, -5.3]} /><Crate p={[5.7, PAVE_Y, -5.5]} s={0.5} r={0.4} /></>}
    {late && HOUSE_X.map((x, i) => i % 3 === 1 ? <Fence key={`f${i}`} x={x + 1.4} z={-5.0} w={2.6} /> : null)}
    {late && (props.cars ?? true) && <><Car50s p={[-14, 0, 2.5]} t={t} color="#7ab0b8" /><Car50s p={[4, 0, 2.5]} t={t} color="#d88a6a" rotY={Math.PI} /><Car50s p={[19, 0, -2.5]} t={t} color="#e8d8a8" /></>}
    {/* far ends: hazy blocks + a water tower so the street never ends in void */}
    {[-1, 1].map((s) => <group key={s} position={[s * 60, 0, 0]}>
      <mesh position={[0, 6, 0]}><boxGeometry args={[6, 12, 26]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color={old ? "#8a7a68" : late ? "#9aa4ae" : "#2c3448"} roughness={1} /></mesh>
      <group position={[s * 6, 0, -8]}><mesh position={[0, 14, 0]}><cylinderGeometry args={[2.2, 2.2, 3, 16]} /><meshStandardMaterial color={old ? "#7a6a58" : "#3a4050"} /></mesh>
        {[0, 1, 2, 3].map((k) => <mesh key={k} position={[Math.cos(k * 1.57) * 1.6, 6.5, Math.sin(k * 1.57) * 1.6]}><cylinderGeometry args={[0.1, 0.1, 13, 6]} /><meshStandardMaterial color="#3a4050" /></mesh>)}</group>
    </group>)}
    <Scatter seed={seed + 5} n={old ? 140 : 80} area={[-40, 40, -3.2, 3.2]} color={old ? "#5a4632" : "#3a3a3e"} size={[0.02, 0.07]} />
    <Scatter seed={seed + 6} n={60} area={[-40, 40, 3.6, 5.6]} y={() => PAVE_Y} color="#6a6a5a" size={[0.02, 0.05]} />
    <Motes seed={seed} t={t} n={old ? 140 : 180} box={[40, 5, 10]} center={[0, 0.4, 0]} color={old ? "#ffe2a8" : late ? "#fff2d0" : "#c8d4ff"} size={0.022} rise={0.02} />
  </group>);
};
