import React, { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "../random";
import { Motes } from "../props/props";
import { useTiles, grain } from "../props/textures";
import { useSignTexture } from "../props/ice";
import type { KitProps } from "../../types";

/**
 * 1950s supermarket (R8–R9): long aisles of instanced packets (thousands, per-instance colour), a refrigerated dairy case of gable-top
 * cartons along the back wall with the DAIRY sign, a chrome checkout with a till near the big front windows, rows of fluorescent tubes.
 * Layout: floor x ∈ [-9, 9], z ∈ [-10, 7]; dairy case front face z = -9.0 (shelves y 0.4–1.9); aisles (gondolas) along Z at x = -5, -2, 1
 *   from z -6.5 to 1.5; checkout at [5, 0, 3.5]; front windows z = 7 (sun from +z low morning). Ceiling 4.0.
 * props: { busy?: number of shoppers handled by the storyboard (none here) }
 */
export const DAIRY_Z = -9.0;
const Packets: React.FC<{ seed: number; n: number; place: (i: number, r: () => number, o: THREE.Object3D) => void; size: [number, number, number]; palette: string[] }> = ({ seed, n, place, size, palette }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ roughness: 0.55 }), n);
    const r = mulberry32(seed); const o = new THREE.Object3D(); const c = new THREE.Color();
    for (let i = 0; i < n; i++) { place(i, r, o); o.updateMatrix(); m.setMatrixAt(i, o.matrix); c.set(palette[Math.floor(r() * palette.length)]); c.offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.08); m.setColorAt(i, c); }
    m.castShadow = true; m.receiveShadow = true; return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, n]);
  return <primitive object={mesh} />;
};
const Gondola: React.FC<{ x: number; seed: number }> = ({ x, seed }) => (<group>
  <mesh position={[x, 0.9, -2.5]} castShadow receiveShadow><boxGeometry args={[0.5, 1.8, 8]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#d8d4c8" roughness={0.6} /></mesh>
  {[0.15, 0.6, 1.05, 1.5].map((y) => [-1, 1].map((s) => <mesh key={`${y}${s}`} position={[x + s * 0.4, y, -2.5]} castShadow receiveShadow><boxGeometry args={[0.32, 0.03, 8]} /><meshStandardMaterial color="#e8e6de" metalness={0.3} roughness={0.4} /></mesh>))}
  <Packets seed={seed} n={720} size={[0.16, 0.24, 0.07]} palette={["#c84a3a", "#e8b83a", "#3a6ab8", "#f2efe6", "#3a8a5a", "#e87a3a", "#8a3a6a"]}
    place={(i, r, o) => { const shelf = i % 4, side = (i >> 2) % 2 ? 1 : -1, k = Math.floor(i / 8); o.position.set(x + side * 0.4 + (r() - 0.5) * 0.06, [0.15, 0.6, 1.05, 1.5][shelf] + 0.135, -6.4 + k * 0.087 + (r() - 0.5) * 0.01); o.rotation.set(0, (r() - 0.5) * 0.12, 0); o.scale.set(1, 0.8 + r() * 0.4, 1); }} />
  {[-1, 1].map((s) => <mesh key={s} position={[x, 2.05, -2.5 + s * 4.05]}><boxGeometry args={[0.55, 0.3, 0.04]} /><meshStandardMaterial color="#c84a3a" roughness={0.5} /></mesh>)}
</group>);
const Cart: React.FC<{ p: [number, number, number]; rotY: number }> = ({ p, rotY }) => (<group position={p} rotation-y={rotY}>
  {[[0, 0.75, 0, 0.9, 0.02, 0.55], [0, 0.55, 0.27, 0.9, 0.4, 0.02], [0, 0.55, -0.27, 0.9, 0.4, 0.02], [0.45, 0.55, 0, 0.02, 0.4, 0.55], [-0.45, 0.55, 0, 0.02, 0.4, 0.55], [0, 0.36, 0, 0.9, 0.02, 0.55]].map(([x, y, z, w, h, d], k) =>
    <mesh key={k} position={[x, y, z]} castShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial color="#c9ccd0" metalness={0.9} roughness={0.25} wireframe={k > 0 && k < 5} /></mesh>)}
  <mesh position={[-0.6, 0.95, 0]} castShadow><cylinderGeometry args={[0.02, 0.02, 0.55, 8]} /><meshStandardMaterial color="#c84a3a" /></mesh>
  {[[-0.4, -0.22], [-0.4, 0.22], [0.4, -0.22], [0.4, 0.22]].map(([x, z], k) => <mesh key={k} position={[x, 0.06, z]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.06, 0.06, 0.03, 10]} /><meshStandardMaterial color="#222" /></mesh>)}
</group>);

export const MarketKit: React.FC<KitProps> = ({ seed, t }) => {
  const floor = useTiles("#efe8d8", "#4a8a8a", 18, 17); const sign = useSignTexture("DAIRY", "#1d4a7a", "#f2efe6", 1024, 256);
  const sale = useSignTexture("MILK 23c QT", "#f2e2a8", "#b8322a", 1024, 256);
  return (<group>
    <mesh rotation-x={-Math.PI / 2} position={[0, 0, -1.5]} receiveShadow><planeGeometry args={[18, 17]} /><meshStandardMaterial map={floor} roughness={0.3} metalness={0.05} /></mesh>
    <mesh position={[0, 2, -10]} receiveShadow><boxGeometry args={[18, 4, 0.1]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#e8e2d0" roughness={0.8} /></mesh>
    {[-1, 1].map((s) => <mesh key={s} position={[s * 9, 2, -1.5]} receiveShadow><boxGeometry args={[0.1, 4, 17]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#e8e2d0" roughness={0.8} /></mesh>)}
    {/* front wall: big windows (openings) between piers, shadow-casting so the low sun only enters through the glass */}
    {[-8.5, -4.5, -0.5, 3.5, 7.5].map((x) => <mesh key={x} position={[x, 2, 7]} castShadow receiveShadow><boxGeometry args={[1.0, 4, 0.2]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#d8d0bc" /></mesh>)}
    <mesh position={[0, 3.5, 7]} castShadow><boxGeometry args={[18, 1, 0.2]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#d8d0bc" /></mesh>
    <mesh position={[0, 0.25, 7]} castShadow><boxGeometry args={[18, 0.5, 0.2]} /><meshStandardMaterial color="#b8322a" /></mesh>
    <mesh position={[0, 4, -1.5]} rotation-x={Math.PI / 2}><planeGeometry args={[18, 17]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#f2efe6" side={THREE.DoubleSide} roughness={0.9} /></mesh>
    {/* fluorescent tube rows */}
    {[-6, -2, 2, 6].map((x) => [-7, -3, 1, 5].map((z) => <group key={`${x}${z}`} position={[x, 3.85, z]}>
      <mesh><boxGeometry args={[0.14, 0.06, 2.4]} /><meshStandardMaterial color="#ffffff" emissive="#f4fbff" emissiveIntensity={2.2} /></mesh></group>))}
    {[-4, 4].map((x) => [-6, 2].map((z) => <pointLight key={`${x}${z}`} position={[x, 3.4, z]} intensity={6} distance={11} decay={1.8} color="#f2f8ff" />))}
    {/* dairy case along the back wall: refrigerated, glowing interior, thousands of cartons (R9) */}
    <group>
      <mesh position={[0, 1.15, DAIRY_Z - 0.45]} castShadow receiveShadow><boxGeometry args={[14, 2.3, 0.9]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#f2efe6" roughness={0.4} /></mesh>
      <mesh position={[0, 1.2, DAIRY_Z - 0.02]}><planeGeometry args={[13.6, 1.75]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#e8f0f4" emissive="#eaf6ff" emissiveIntensity={0.55} /></mesh>
      {[0.4, 0.8, 1.2, 1.6].map((y) => <mesh key={y} position={[0, y, DAIRY_Z - 0.25]}><boxGeometry args={[13.6, 0.025, 0.5]} /><meshStandardMaterial color="#c9ccd0" metalness={0.7} roughness={0.3} /></mesh>)}
      <Packets seed={seed + 7} n={1100} size={[0.075, 0.2, 0.075]} palette={["#f4f1ea", "#f4f1ea", "#f4f1ea", "#e8e2d4"]}
        place={(i, r, o) => { const shelf = i % 4, k = Math.floor(i / 8), row = (i >> 2) % 2; o.position.set(-6.7 + k * 0.1 + (r() - 0.5) * 0.008, [0.4, 0.8, 1.2, 1.6][shelf] + 0.112, DAIRY_Z - 0.12 - row * 0.16); o.rotation.set(0, (r() - 0.5) * 0.15, 0); }} />
      <Packets seed={seed + 8} n={1100} size={[0.073, 0.07, 0.003]} palette={["#2a6ab8", "#c84a3a", "#3a8a5a", "#e8b83a"]}
        place={(i, r, o) => { const shelf = i % 4, k = Math.floor(i / 8), row = (i >> 2) % 2; r(); o.position.set(-6.7 + k * 0.1, [0.4, 0.8, 1.2, 1.6][shelf] + 0.13, DAIRY_Z - 0.12 - row * 0.16 + 0.039); }} />
      <mesh position={[0, 2.7, DAIRY_Z - 0.85]}><planeGeometry args={[4, 1]} /><meshStandardMaterial map={sign} emissiveMap={sign} emissive="#ffffff" emissiveIntensity={0.4} /></mesh>
      <mesh position={[4.8, 2.55, DAIRY_Z - 0.85]}><planeGeometry args={[2.4, 0.6]} /><meshStandardMaterial map={sale} roughness={0.6} /></mesh>
    </group>
    {[-5, -2, 1].map((x, k) => <Gondola key={x} x={x} seed={seed + k * 11} />)}
    {/* checkout */}
    <group position={[5, 0, 3.5]}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow><boxGeometry args={[2.4, 0.9, 0.7]} /><meshStandardMaterial color="#c9ccd0" metalness={0.8} roughness={0.25} /></mesh>
      <mesh position={[0, 0.92, 0]}><boxGeometry args={[2.4, 0.04, 0.7]} /><meshStandardMaterial color="#2a2a2a" roughness={0.6} /></mesh>
      <mesh position={[0.8, 1.12, 0]} castShadow><boxGeometry args={[0.45, 0.35, 0.4]} /><meshStandardMaterial color="#5a4a3a" metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[0.8, 1.35, -0.12]} rotation-x={-0.6}><boxGeometry args={[0.4, 0.15, 0.02]} /><meshStandardMaterial color="#e8e2d0" /></mesh>
    </group>
    <Cart p={[3.2, 0, 1.6]} rotY={0.4} /><Cart p={[6.8, 0, 5.2]} rotY={-0.2} /><Cart p={[-3.4, 0, -7.6]} rotY={1.4} />
    {/* produce bins near the windows */}
    {[-6.5, -3.5].map((x, k) => <group key={x} position={[x, 0, 4.5]}>
      <mesh position={[0, 0.4, 0]} castShadow receiveShadow rotation-x={-0.25}><boxGeometry args={[2.4, 0.8, 1.2]} /><meshStandardMaterial roughnessMap={grain()} bumpMap={grain()} bumpScale={0.012} color="#7a5a3a" roughness={0.8} /></mesh>
      <Packets seed={seed + 30 + k} n={260} size={[0.09, 0.09, 0.09]} palette={k ? ["#e8a03a", "#f0b84a"] : ["#c8322a", "#a82a22", "#d84a2a"]}
        place={(i, r, o) => { o.position.set((r() - 0.5) * 2.2, 0.85 + r() * 0.12 - 0.1 * ((i % 10) / 10), (r() - 0.5) * 1.0); o.rotation.set(r() * 3, r() * 3, r() * 3); }} />
    </group>)}
    <Motes seed={seed} t={t} n={140} box={[16, 3.5, 15]} center={[0, 1.8, -1.5]} color="#fff6e0" size={0.014} rise={0.015} />
  </group>);
};
