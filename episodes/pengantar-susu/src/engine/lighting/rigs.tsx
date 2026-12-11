import React, { useMemo } from "react";
import * as THREE from "three";

/**
 * Locked lighting rigs for pengantar-susu (kit.json → lighting). Each rig owns its sky, fog and key.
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
    case "route_1884_day": // Potsdam Market Street, summer noon 1884: high warm sun (key), blue sky bounce, warm dust haze
      return (<>
        <SkyDome zenith="#3a6ab0" mid="#8ab0d8" horizon="#e8d8b0" />
        <hemisphereLight args={["#a8c4e8", "#5a4632", 0.7]} />
        <directionalLight castShadow position={[-18, 26, 14]} intensity={3.2} color="#fff0d0" {...shadow(4096, 26)} />
        <directionalLight position={[14, 6, -10]} intensity={0.45} color="#9ab4ff" />
        <fog attach="fog" args={["#d8c8a8", 22, 95]} />
      </>);
    case "route_predawn_1930": // row-house street ~04:30, 1930s: deep blue dome with a thin peach east glow, electric lamps = warm-white keys, cold moon fill
      return (<>
        <SkyDome zenith="#0e1838" mid="#22345e" horizon="#c08a78" glow="#ffb48a" glowDir={[1, 0.05, -0.3]} />
        <hemisphereLight args={["#4a5c9a", "#14100e", 0.6]} />
        <directionalLight castShadow position={[30, 14, -12]} intensity={0.6} color="#ffc8a0" {...shadow(4096, 28)} />
        <directionalLight position={[-20, 30, 20]} intensity={0.28} color="#9fb3ff" />
        <fog attach="fog" args={["#26304a", 12, 70]} />
      </>);
    case "route_morning_1955": // same street 08:30, 1955: low clean sun from the east down the street, long shadows, light haze
      return (<>
        <SkyDome zenith="#3a78c8" mid="#9ac0e8" horizon="#f0e0c0" glow="#fff0d0" glowDir={[1, 0.2, -0.2]} />
        <hemisphereLight args={["#b8d0f0", "#5a5040", 0.7]} />
        <directionalLight castShadow position={[28, 11, -9]} intensity={3.0} color="#ffe2b0" {...shadow(4096, 28)} />
        <directionalLight position={[-12, 6, 12]} intensity={0.5} color="#a8c0ff" />
        <fog attach="fog" args={["#d8dce0", 25, 100]} />
      </>);
    case "kitchen_1930": // kitchen 06:00, 1930s: low warm sun ONLY through the left windows (M-032), dim room, cool bounce from the back door
      return (<>
        <SkyDome zenith="#5a7ab0" mid="#a8b8c8" horizon="#f0c890" />
        <ambientLight color="#ffe2b8" intensity={0.28} />
        <hemisphereLight args={["#c8b8a0", "#2a1e14", 0.6]} />
        <directionalLight castShadow position={[-9, 4.2, 1.5]} intensity={3.0} color="#ffc880" {...shadow(2048, 8)} />
        <directionalLight position={[6, 3, 6]} intensity={0.4} color="#8aa0d0" />
        <fog attach="fog" args={["#4a3a2a", 7, 18]} />
      </>);
    case "kitchen_1955": // kitchen 08:30, 1955: brighter morning sun through the windows, pastel walls, white fridge glow
      return (<>
        <SkyDome zenith="#4a88d0" mid="#a8c8e8" horizon="#f0e6c8" />
        <ambientLight color="#fff4e0" intensity={0.38} />
        <hemisphereLight args={["#e0e8f0", "#5a4a3a", 0.72]} />
        <directionalLight castShadow position={[-9, 5.5, 1]} intensity={3.1} color="#ffe6b8" {...shadow(2048, 8)} />
        <directionalLight position={[6, 3, 6]} intensity={0.5} color="#b0c4ff" />
        <fog attach="fog" args={["#8a8478", 8, 22]} />
      </>);
    case "market_1955": // supermarket 10:00, 1955: cool fluorescent top light + warm low sun through the front windows (+z)
      return (<>
        <SkyDome zenith="#4a88d0" mid="#a8c8e8" horizon="#f0e6c8" />
        <ambientLight color="#f2f6ff" intensity={0.42} />
        <hemisphereLight args={["#f0f4ff", "#6a6050", 0.75]} />
        <directionalLight castShadow position={[4, 6, 18]} intensity={2.4} color="#ffe2b0" {...shadow(4096, 14)} />
        <directionalLight position={[-6, 9, -6]} intensity={0.6} color="#e8f2ff" />
        <fog attach="fog" args={["#c8ccd0", 12, 40]} />
      </>);
    case "town_morning_teaser": // stage-5 teaser: old town street, misty morning, warm sun low from the left, bell and notice post
      return (<>
        <SkyDome zenith="#4a6aa0" mid="#a8b8c8" horizon="#f0d0a0" glow="#ffd8a0" glowDir={[-1, 0.1, 0]} />
        <hemisphereLight args={["#b8c0d8", "#3a2e24", 0.7]} />
        <directionalLight castShadow position={[-30, 12, 10]} intensity={2.4} color="#ffd29a" {...shadow(4096, 30)} />
        <fog attach="fog" args={["#b8a890", 14, 70]} />
      </>);
    default:
      throw new Error(`Unknown lighting rig "${name}"`);
  }
};
