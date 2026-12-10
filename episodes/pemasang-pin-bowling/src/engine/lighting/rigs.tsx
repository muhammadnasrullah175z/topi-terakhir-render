import React, { useMemo } from "react";
import * as THREE from "three";

/**
 * Locked lighting rigs for pemanen-es-danau (kit.json → lighting). Each rig owns its sky, fog and key.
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
    case "alley_1910": // basement alley ~22:00, 1910: warm tungsten shade lamps (kit practicals), cigar-smoke haze, dark brick; key from the pin-deck lamps (-z)
      return (<>
        <SkyDome zenith="#1c140e" mid="#2a1d14" horizon="#3a281a" />
        <hemisphereLight args={["#8a6a48", "#1a120c", 0.45]} />
        <directionalLight castShadow position={[1.5, 6, -9]} intensity={1.6} color="#ffcf8a" {...shadow(2048, 12)} />
        <directionalLight position={[-3, 4, 14]} intensity={0.35} color="#ffb070" />
        <fog attach="fog" args={["#3a2a1e", 7, 30]} />
      </>);
    case "alley_1952": // same alley 1952: fluorescent tubes, cool-white key from above, warm wood bounce, little haze
      return (<>
        <SkyDome zenith="#d8dde4" mid="#e6e6e0" horizon="#efe6d6" />
        <hemisphereLight args={["#f0f4ff", "#6a5440", 0.85]} />
        <directionalLight castShadow position={[1, 9, -4]} intensity={1.7} color="#f2f6ff" {...shadow(2048, 12)} />
        <directionalLight position={[-3, 4, 14]} intensity={0.4} color="#ffd8a8" />
        <fog attach="fog" args={["#d9d6cf", 14, 45]} />
      </>);
    case "street_night_1910": // Brooklyn street 21:30, 1910: deep blue dome (never black), gas lamps + the alley sign are the warm keys
      return (<>
        <SkyDome zenith="#0e1634" mid="#1e2a52" horizon="#4a3a52" glow="#6a4a5a" glowDir={[-1, 0, 0]} />
        <hemisphereLight args={["#3c4f9a", "#120e12", 0.55]} />
        <directionalLight castShadow position={[25, 40, 18]} intensity={0.45} color="#9fb3ff" {...shadow(4096, 30)} />
        <fog attach="fog" args={["#1c1c30", 10, 75]} />
      </>);
    case "street_night_1952": // same street 1952: cold electric street lights, neon-warm sign, a little less haze
      return (<>
        <SkyDome zenith="#0c1430" mid="#1c2a50" horizon="#3a4a6a" />
        <hemisphereLight args={["#5d6fa8", "#101218", 0.6]} />
        <directionalLight castShadow position={[-20, 40, 15]} intensity={0.55} color="#c9d6ff" {...shadow(4096, 30)} />
        <fog attach="fog" args={["#1a2236", 12, 80]} />
      </>);
    default:
      throw new Error(`Unknown lighting rig "${name}"`);
  }
};
