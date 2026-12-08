import React, { useMemo } from "react";
import * as THREE from "three";
import { Stars } from "@react-three/drei";

/**
 * Locked lighting rigs for knocker-up (kit.json → lighting). Each rig owns its sky, fog and key.
 * Skies are vertex-coloured gradient domes, not drei <Sky>: penyala-lampu-gas QC found the dawn background
 * blown out to white (S25). The dome keeps a saturated horizon colour at every hour (M-003: never flat neutral light).
 */
const shadow = (size: number, ext: number) => ({
  "shadow-mapSize": [size, size] as [number, number], "shadow-camera-left": -ext, "shadow-camera-right": ext,
  "shadow-camera-top": ext, "shadow-camera-bottom": -ext, "shadow-camera-far": 220, "shadow-normalBias": 0.04, "shadow-bias": -0.0004,
});

/** Gradient sky: zenith → mid → horizon (with an optional warm glow toward glowDir). Never pure white. */
export const SkyDome: React.FC<{ zenith: string; mid: string; horizon: string; glow?: string; glowDir?: [number, number, number] }> = ({ zenith, mid, horizon, glow, glowDir = [1, 0, 0] }) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(400, 48, 24); const p = g.attributes.position as THREE.BufferAttribute; const cols: number[] = [];
    const cz = new THREE.Color(zenith), cm = new THREE.Color(mid), ch = new THREE.Color(horizon), cg = new THREE.Color(glow ?? horizon), c = new THREE.Color();
    const gd = new THREE.Vector3(...glowDir).normalize(); const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); const h = Math.max(0, v.y);
      if (h < 0.18) c.copy(ch).lerp(cm, h / 0.18); else c.copy(cm).lerp(cz, Math.min(1, (h - 0.18) / 0.6));
      if (glow) { const k = Math.max(0, v.dot(gd)) ** 6 * Math.max(0, 1 - h * 3); c.lerp(cg, k); }
      cols.push(c.r, c.g, c.b); }
    g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3)); return g;
  }, [zenith, mid, horizon, glow, glowDir]);
  return <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} /></mesh>;
};

export const LightingRig: React.FC<{ name: string; t: number }> = ({ name }) => {
  switch (name) {
    case "predawn_blue": // 05:00 mill town: deep blue sky with a faint violet-peach line in the east (+X), gas lamps as practicals
      return (<>
        <SkyDome zenith="#0b1433" mid="#1d2d5c" horizon="#4a4a78" glow="#8a5f6e" glowDir={[1, 0, 0.2]} />
        <Stars radius={300} depth={40} count={1400} factor={3} saturation={0} fade speed={0} />
        <hemisphereLight args={["#4a5ea8", "#15121a", 0.6]} />
        <directionalLight castShadow position={[-25, 40, 18]} intensity={0.5} color="#a8b8ff" {...shadow(4096, 34)} />
        <fog attach="fog" args={["#1f2442", 14, 90]} />
      </>);
    case "dusk_gaslight": // pay day evening: amber low sun behind -X, violet zenith, warm rim, cool fill
      return (<>
        <SkyDome zenith="#3a3a78" mid="#8a6a9a" horizon="#e89a5a" glow="#ffb36a" glowDir={[-1, 0, -0.2]} />
        <hemisphereLight args={["#8d8fc8", "#3a2a24", 0.55]} />
        <directionalLight castShadow position={[-40, 9, -10]} intensity={1.7} color="#ffa25a" {...shadow(4096, 32)} />
        <directionalLight position={[20, 15, 30]} intensity={0.25} color="#7d8cff" />
        <fog attach="fog" args={["#7a6a86", 14, 95]} />
      </>);
    case "first_light": // 06:15 dawn: saturated peach/rose horizon (never white), blue zenith, low warm key from +X
      return (<>
        <SkyDome zenith="#2c4a86" mid="#7a7fb0" horizon="#e8a07a" glow="#f2b07a" glowDir={[1, 0, 0.1]} />
        <hemisphereLight args={["#9aa6d8", "#2e2630", 0.6]} />
        <directionalLight castShadow position={[45, 7, 10]} intensity={1.4} color="#ffae78" {...shadow(4096, 34)} />
        <fog attach="fog" args={["#8c7f9a", 16, 95]} />
      </>);
    case "bedroom_night": // inside before dawn: cold moon/blue through the window, warm spill from the lamp across the street
      return (<>
        <SkyDome zenith="#0b1433" mid="#1d2d5c" horizon="#40406c" />
        <hemisphereLight args={["#3a4a86", "#120e10", 0.35]} />
        <directionalLight castShadow position={[2.5, 6, -9]} intensity={0.9} color="#8fa6ff" {...shadow(2048, 6)} />
        <pointLight position={[-1.2, 2.2, 1.6]} intensity={0.6} distance={6} decay={2} color="#6b7cc8" />
        <fog attach="fog" args={["#141a30", 9, 30]} />
      </>);
    case "bedroom_day": // afternoon: he sleeps while the town works; low golden sun shafts through the sash window
      return (<>
        <SkyDome zenith="#4a78c0" mid="#8fb0de" horizon="#e8c49a" />
        <hemisphereLight args={["#d8d2c0", "#3a2a20", 0.55]} />
        <directionalLight castShadow position={[3.5, 5, -9]} intensity={2.6} color="#ffcf8a" {...shadow(2048, 6)} />
        <pointLight position={[0.5, 1.6, 1.4]} intensity={0.5} distance={6} decay={2} color="#ffd9a8" />
        <fog attach="fog" args={["#c9b08a", 10, 40]} />
      </>);
    case "sodium_night": // 1970s: same street, orange sodium practicals, TV aerials, cold blue sky
      return (<>
        <SkyDome zenith="#0a1230" mid="#1f2a52" horizon="#5a3e4a" glow="#a0603a" glowDir={[-1, 0, 0]} />
        <Stars radius={300} depth={40} count={600} factor={3} saturation={0} fade speed={0} />
        <hemisphereLight args={["#3f4f8a", "#1a120c", 0.5]} />
        <directionalLight castShadow position={[-25, 40, 18]} intensity={0.35} color="#9fb3ff" {...shadow(4096, 34)} />
        <fog attach="fog" args={["#2a2230", 14, 85]} />
      </>);
    case "winter_morning": // frozen lake: low golden sun, blue shadows on snow, pale blue → apricot sky
      return (<>
        <SkyDome zenith="#3d6db0" mid="#8fb4dc" horizon="#f0c49a" glow="#ffd09a" glowDir={[0.8, 0, -1]} />
        <hemisphereLight args={["#a8c4ec", "#5a6a80", 0.55]} />
        <directionalLight castShadow position={[30, 9, -30]} intensity={2.0} color="#ffcf98" {...shadow(4096, 30)} />
        <fog attach="fog" args={["#c8d4e4", 25, 140]} />
      </>);
    default:
      throw new Error(`Unknown lighting rig "${name}"`);
  }
};
