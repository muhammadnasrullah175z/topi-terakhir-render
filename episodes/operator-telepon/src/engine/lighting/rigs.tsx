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
    case "exchange_1878": // Boston exchange, autumn morning 1878: low warm sun through the left windows (key), gas pendants as warm fill, dusty air
      return (<>
        <SkyDome zenith="#5a7ab0" mid="#a8b8c8" horizon="#e8c890" />
        <ambientLight color="#ffe2b8" intensity={0.35} />
        <hemisphereLight args={["#b8a888", "#2a1e14", 0.78]} />
        <directionalLight castShadow position={[-14, 6, 3]} intensity={3.1} color="#ffcf8a" {...shadow(2048, 10)} />
        <directionalLight position={[6, 4, 10]} intensity={0.55} color="#8aa0d0" />
        <directionalLight position={[2, 5, -9]} intensity={0.9} color="#ffd2a0" />{/* F1: warm rim from behind the board separates heads from the dark jack field */}
        <fog attach="fog" args={["#5a4632", 9, 26]} />
      </>);
    case "exchange_1900": // big operating room ~15:00, 1900: hard warm window key from the left, cool sky fill from the right, lamp glow on the board
      return (<>
        <SkyDome zenith="#4a6aa0" mid="#9ab0c8" horizon="#e8d0a0" />
        <hemisphereLight args={["#c0b49a", "#2a2018", 0.75]} />
        <directionalLight castShadow position={[-12, 7.5, 1.5]} intensity={3.0} color="#ffd8a0" {...shadow(2048, 10)} />
        <directionalLight position={[8, 5, 9]} intensity={0.5} color="#9ab4ff" />
        <directionalLight position={[2, 5, -9]} intensity={0.85} color="#ffd8a8" />{/* F1: warm rim */}
        <fog attach="fog" args={["#6a5a46", 10, 30]} />
      </>);
    case "exchange_auto": // automatic exchange: no people, cold fluorescent top light, steel-blue fill, low haze
      return (<>
        <SkyDome zenith="#2a3a4a" mid="#4a5a6a" horizon="#7a8a96" />
        <ambientLight color="#cfe0f0" intensity={0.6} />
        <hemisphereLight args={["#a8c0d8", "#1a1e22", 1.0]} />
        <directionalLight castShadow position={[2, 9, 4]} intensity={2.1} color="#e8f2ff" {...shadow(2048, 10)} />
        <directionalLight position={[-6, 3, -6]} intensity={0.6} color="#ffb070" />
        <fog attach="fog" args={["#2e3a46", 8, 26]} />
      </>);
    case "farm_1983": // Bryant Pond farmhouse office, winter night 1983: warm lamp + stove (practicals), blue snow-light from the window
      return (<>
        <SkyDome zenith="#0e1a34" mid="#1e2e4e" horizon="#3a4a6a" />
        <ambientLight color="#d8c0a8" intensity={0.5} />
        <hemisphereLight args={["#4a5a8a", "#1a120c", 0.75]} />
        <directionalLight castShadow position={[-10, 5, 2]} intensity={0.9} color="#a8c0ff" {...shadow(2048, 10)} />
        <directionalLight position={[5, 4, 6]} intensity={1.3} color="#ffb070" />
        <fog attach="fog" args={["#2a2230", 8, 24]} />
      </>);
    case "street_dusk_1889": // Kansas City street at dusk, 1889: violet-blue dome with an orange west glow, gas lamps warm
      return (<>
        <SkyDome zenith="#1a2450" mid="#3a3a6a" horizon="#c0704a" glow="#ff9a50" glowDir={[-1, 0.1, 0]} />
        <hemisphereLight args={["#6a6aa8", "#181014", 0.6]} />
        <directionalLight castShadow position={[-30, 12, 10]} intensity={0.9} color="#ffb070" {...shadow(4096, 30)} />
        <fog attach="fog" args={["#3a2e3e", 12, 80]} />
      </>);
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
