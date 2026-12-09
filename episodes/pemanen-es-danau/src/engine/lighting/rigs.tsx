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
    case "winter_morning": // frozen lake: low golden sun, blue shadows on snow, pale blue → apricot sky (never white)
      return (<>
        <SkyDome zenith="#3d6db0" mid="#8fb4dc" horizon="#f0c49a" glow="#ffd09a" glowDir={[0.8, 0, -1]} />
        <hemisphereLight args={["#a8c4ec", "#5a6a80", 0.55]} />
        <directionalLight castShadow position={[30, 9, -30]} intensity={2.0} color="#ffcf98" {...shadow(4096, 30)} />
        <directionalLight position={[-20, 12, 25]} intensity={0.3} color="#8fa8ff" />
        <fog attach="fog" args={["#c8d4e4", 25, 140]} />
      </>);
    case "summer_noon": // hot market: high warm sun (golden, not neutral – M-003), hazy amber fog, cool sky fill
      return (<>
        <SkyDome zenith="#2f6ab8" mid="#86b4e0" horizon="#f2d3a0" glow="#ffe0a8" glowDir={[1, 0, 0.3]} />
        <hemisphereLight args={["#b8d0f0", "#6a4a30", 0.55]} />
        <directionalLight castShadow position={[18, 26, 14]} intensity={2.4} color="#ffd9a0" {...shadow(4096, 24)} />
        <directionalLight position={[-15, 8, 20]} intensity={0.25} color="#9ab4ff" />
        <fog attach="fog" args={["#e8cfa4", 18, 90]} />
      </>);
    case "icehouse_dim": // inside the ice house: dark warm wood, hard golden shafts from +x gaps, lantern
      return (<>
        <SkyDome zenith="#2a1c12" mid="#3a2618" horizon="#4a3020" />
        <hemisphereLight args={["#8a6a4a", "#1a120c", 0.4]} />
        <directionalLight castShadow position={[14, 10, 1]} intensity={2.4} color="#ffc878" {...shadow(2048, 8)} />
        <pointLight position={[3, 3.5, 0]} intensity={1.0} distance={8} decay={2} color="#ffd9a0" />
        <fog attach="fog" args={["#3a2a1c", 8, 26]} />
      </>);
    case "harbor_morning": // sunrise over the sea (+z): saturated peach horizon, long warm key, cool water fill
      return (<>
        <SkyDome zenith="#35589a" mid="#8a8fc0" horizon="#f0a878" glow="#ffc080" glowDir={[0.4, 0, 1]} />
        <hemisphereLight args={["#a8b4e0", "#3a3040", 0.6]} />
        <directionalLight castShadow position={[18, 10, 40]} intensity={1.9} color="#ffb882" {...shadow(4096, 30)} />
        <fog attach="fog" args={["#c8a8a0", 30, 220]} />
      </>);
    case "kitchen_day": // 1930s kitchen in winter: cool daylight from the window (-z), warm pendant lamp, cream walls
      return (<>
        <SkyDome zenith="#7a9cc8" mid="#b8cce4" horizon="#e8eef4" />
        <hemisphereLight args={["#e6e2d6", "#5a4a3a", 0.6]} />
        <directionalLight castShadow position={[-1, 4, -8]} intensity={1.5} color="#dfeaff" {...shadow(2048, 5)} />
        <pointLight position={[-0.2, 1.8, -2.2]} intensity={0.8} distance={5} decay={2} color="#d8e6ff" />
        <fog attach="fog" args={["#d8d0c0", 8, 30]} />
      </>);
    case "winter_dusk": // abandoned lake at dusk: violet zenith, rose-orange horizon, low red sun, long blue shadows
      return (<>
        <SkyDome zenith="#2a2a5e" mid="#7a6a9a" horizon="#f0946a" glow="#ff9a5a" glowDir={[0.8, 0, -1]} />
        <hemisphereLight args={["#7a86c0", "#3a3448", 0.55]} />
        <directionalLight castShadow position={[30, 5, -30]} intensity={1.5} color="#ff9a62" {...shadow(4096, 30)} />
        <directionalLight position={[-20, 12, 25]} intensity={0.25} color="#7d8cff" />
        <fog attach="fog" args={["#8a7a9a", 20, 120]} />
      </>);
    default:
      throw new Error(`Unknown lighting rig "${name}"`);
  }
};
