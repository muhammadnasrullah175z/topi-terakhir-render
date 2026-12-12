import React, { useMemo } from "react";
import * as THREE from "three";

/**
 * Locked lighting rigs (penyeru-kota rigs kept for the library; operator-lift rigs below) (kit.json → lighting). Each rig owns its sky, fog and key.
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
    case "square_1750": // market day, late morning 1750s: warm sun high from the south-east, blue sky bounce, straw-dust haze
      return (<>
        <SkyDome zenith="#3a6ab0" mid="#9ab8d8" horizon="#efdcb4" glow="#fff0d0" glowDir={[0.6, 0.3, 0.8]} />
        <hemisphereLight args={["#a8c4e8", "#5a4632", 0.7]} />
        <directionalLight castShadow position={[16, 22, 14]} intensity={3.1} color="#fff0d0" {...shadow(4096, 24)} />
        <directionalLight position={[-12, 6, -10]} intensity={0.45} color="#9ab4ff" />
        <fog attach="fog" args={["#d8caa8", 24, 90]} />
      </>);
    case "square_dawn_1750": // 06:30 market morning: low golden sun from the east between the roofs, long shadows, cool haze
      return (<>
        <SkyDome zenith="#3a66b0" mid="#a4bcd8" horizon="#f2c890" glow="#ffcf90" glowDir={[1, 0.1, 0.1]} />
        <hemisphereLight args={["#b8c8e8", "#6a5440", 1.05]} />
        <directionalLight castShadow position={[30, 9, 6]} intensity={3.4} color="#ffcf90" {...shadow(4096, 26)} />
        <directionalLight position={[-14, 10, -8]} intensity={0.4} color="#9fb3ff" />
        <fog attach="fog" args={["#e2cca4", 22, 85]} />
      </>);
    case "square_1860": // 1855–1870 afternoon: paler sun through coal-smoke haze, cooler bounce, wet cobbles
      return (<>
        <SkyDome zenith="#4a72b0" mid="#a0b8d4" horizon="#d8ccb8" glow="#f0e0c0" glowDir={[-0.6, 0.3, 0.6]} />
        <hemisphereLight args={["#b8c4d8", "#5e5040", 1.0]} />
        <directionalLight castShadow position={[-14, 18, 12]} intensity={2.9} color="#f6e6c8" {...shadow(4096, 24)} />
        <directionalLight position={[12, 6, -10]} intensity={0.5} color="#a8b4d0" />
        <fog attach="fog" args={["#c8bca8", 20, 80]} />
      </>);
    case "vestry_1843": // parish vestry: warm sun only through the left window (M-032), candles on the desk
      return (<>
        <SkyDome zenith="#5a7ab0" mid="#a8b8c8" horizon="#f0c890" />
        <ambientLight color="#ffe2b8" intensity={0.55} />
        <hemisphereLight args={["#e0d0b8", "#5a4430", 0.85]} />
        <directionalLight castShadow position={[-9, 5.5, 0.5]} intensity={3.0} color="#ffd29a" {...shadow(2048, 8)} />
        <directionalLight position={[6, 3, 6]} intensity={0.35} color="#8aa0d0" />
        <fog attach="fog" args={["#b89a78", 14, 34]} />
      </>);
    case "gallery_bayeux": // museum gallery: dim, picture lights on the tapestry, soft daylight through the left window
      return (<>
        <SkyDome zenith="#5a7ab0" mid="#a8b8c8" horizon="#e8d0a8" />
        <ambientLight color="#f0e0c8" intensity={0.55} />
        <hemisphereLight args={["#d8d8e0", "#544a40", 0.85]} />
        <directionalLight castShadow position={[-9, 5, 1]} intensity={2.2} color="#fff0d8" {...shadow(2048, 8)} />
        <directionalLight position={[5, 3, 6]} intensity={0.3} color="#9ab0d8" />
        <fog attach="fog" args={["#a8988a", 14, 32]} />
      </>);
    case "inn_1870": // taproom afternoon: low sun through the leaded windows, fire glow, bright open street door
      return (<>
        <SkyDome zenith="#5a7ab0" mid="#a8b8c8" horizon="#f0c890" />
        <ambientLight color="#ffe2b8" intensity={0.6} />
        <hemisphereLight args={["#e0d0b8", "#5a4430", 0.95]} />
        <directionalLight castShadow position={[-10, 4.5, 1.5]} intensity={2.9} color="#ffc880" {...shadow(2048, 9)} />
        <directionalLight position={[3, 3, -8]} intensity={0.5} color="#c8d0e0" />
        <fog attach="fog" args={["#c8a880", 16, 40]} />
      </>);
    case "lobby_1930": // teaser lobby late 1930s: warm low sun through the tall left window, brass glow, sconces
      return (<>
        <SkyDome zenith="#4a78c0" mid="#a8c0e0" horizon="#f0dcb8" />
        <ambientLight color="#fff0dc" intensity={0.5} />
        <hemisphereLight args={["#e8e8f0", "#6a5a48", 0.9]} />
        <directionalLight castShadow position={[-10, 4, 3]} intensity={2.8} color="#ffd8a0" {...shadow(2048, 9)} />
        <directionalLight position={[5, 4, 6]} intensity={0.4} color="#b0c0e0" />
        <fog attach="fog" args={["#c0b098", 14, 34]} />
      </>);
    // ---- operator-lift rigs (one castShadow sun key each, fills <= 50 %, hemisphere bounce + fog)
    case "palace_1854": // NY Crystal Palace, July 1854 midday: sun through the glass vault, iron ribs throw striped shadows, dust haze
      return (<>
        <SkyDome zenith="#3c6cb4" mid="#a0bede" horizon="#f2e2c0" glow="#fff2d8" glowDir={[0.4, 0.5, 0.7]} />
        <hemisphereLight args={["#c8dcf0", "#7a6040", 0.75]} />
        <directionalLight castShadow position={[10, 24, 8]} intensity={3.0} color="#fff2d6" {...shadow(4096, 20)} />
        <directionalLight position={[-8, 6, -10]} intensity={0.5} color="#b8c8f0" />
        <fog attach="fog" args={["#e2d6bc", 18, 60]} />
      </>);
    case "office_1900": // ±1900 office lobby: cool morning daylight through the tall window, gas-to-electric sconces
      return (<>
        <SkyDome zenith="#5a80b8" mid="#b0c4dc" horizon="#e8dcc4" />
        <ambientLight color="#f0eadc" intensity={0.45} />
        <hemisphereLight args={["#dce4f0", "#5a4a3a", 0.85]} />
        <directionalLight castShadow position={[-10, 5, 2]} intensity={2.4} color="#fff0dc" {...shadow(2048, 9)} />
        <directionalLight position={[5, 4, 6]} intensity={0.35} color="#b8c4e0" />
        <fog attach="fog" args={["#b8b0a0", 14, 34]} />
      </>);
    case "car_1930": // inside the manual car: warm bulb + corridor lamps; the only daylight comes in low through the landing opening
      return (<>
        <SkyDome zenith="#2a2a34" mid="#3a3640" horizon="#4a4038" />
        <ambientLight color="#ffe8c8" intensity={0.55} />
        <hemisphereLight args={["#f0dcc0", "#3a2a1e", 0.8]} />
        <directionalLight castShadow position={[0.5, 3.5, 9]} intensity={1.4} color="#ffd8a8" {...shadow(2048, 6)} />
        <directionalLight position={[-3, 2, -4]} intensity={0.3} color="#9ab0d8" />
        <fog attach="fog" args={["#2e2622", 6, 22]} />
      </>);
    case "car_1950": // 1950 automatic car (Dallas): cool fluorescent light box, stainless walls, daylight only through the open doors
      return (<>
        <SkyDome zenith="#2a3038" mid="#384048" horizon="#48505a" />
        <ambientLight color="#eef4ff" intensity={0.6} />
        <hemisphereLight args={["#f0f4ff", "#40444a", 0.85]} />
        <directionalLight castShadow position={[0.4, 3.2, 9]} intensity={1.5} color="#fff4e0" {...shadow(2048, 6)} />
        <directionalLight position={[-3, 2, -4]} intensity={0.3} color="#a8c0e0" />
        <fog attach="fog" args={["#3a4048", 6, 22]} />
      </>);
    case "shaft_1930": // looking up the shaft from the pit: dark brick, bands of warm light falling out of each landing opening
      return (<>
        <SkyDome zenith="#1a1816" mid="#24201c" horizon="#2a2420" />
        <ambientLight color="#ffe0c0" intensity={0.4} />
        <hemisphereLight args={["#e8d0b0", "#1a1410", 0.6]} />
        <directionalLight castShadow position={[0.3, 9, 8]} intensity={1.6} color="#ffd8a0" {...shadow(2048, 12)} />
        <directionalLight position={[-2, 4, -3]} intensity={0.25} color="#8aa0c8" />
        <fog attach="fog" args={["#1e1a16", 4, 26]} />
      </>);
    case "lobby_1930b": // 1930s office lobby (the operator's daily shift): warm low sun through the tall left window
      return (<>
        <SkyDome zenith="#4a78c0" mid="#a8c0e0" horizon="#f0dcb8" />
        <ambientLight color="#fff0dc" intensity={0.55} />
        <hemisphereLight args={["#e8e8f0", "#6a5a48", 0.95]} />
        <directionalLight castShadow position={[-10, 4, 3]} intensity={2.8} color="#ffd8a0" {...shadow(2048, 9)} />
        <directionalLight position={[5, 4, 6]} intensity={0.4} color="#b0c0e0" />
        <fog attach="fog" args={["#c0b098", 14, 34]} />
      </>);
    case "street_1900": // office street ±1900, clear 09:00: low sun from the east between the facades, warm key, blue shade, light dust haze
      return (<>
        <SkyDome zenith="#3468b4" mid="#a2bedc" horizon="#f0dcb8" glow="#fff0cc" glowDir={[0.8, 0.25, -0.16]} />
        <hemisphereLight args={["#b4cbea", "#5a4a3a", 0.85]} />
        <directionalLight castShadow position={[32, 24, -6.4]} intensity={3.1} color="#ffe8c4" {...shadow(4096, 30)} />
        <directionalLight position={[-10, 8, 10]} intensity={0.5} color="#a8bce0" />
        <fog attach="fog" args={["#d4cab8", 34, 150]} />
      </>);
    case "street_1945": // New York, 24 Sept 1945, morning: low sun from the east slicing between towers, cool shade, exhaust haze
      return (<>
        <SkyDome zenith="#3a64a8" mid="#9cb4d4" horizon="#e8d4b4" glow="#ffe0b0" glowDir={[1, 0.2, -0.3]} />
        <hemisphereLight args={["#b8cce8", "#4a4038", 0.8]} />
        <directionalLight castShadow position={[30, 22, -6]} intensity={3.0} color="#ffe0b8" {...shadow(4096, 30)} />
        <directionalLight position={[-10, 8, 10]} intensity={0.55} color="#a8bce0" />
        <fog attach="fog" args={["#c8c0b4", 30, 140]} />
      </>);
    case "lobby_1945": // the same lobby during the strike: overcast grey through the window, sconces off, mail piling up
      return (<>
        <SkyDome zenith="#6a7488" mid="#9aa2b0" horizon="#c0bcb4" />
        <ambientLight color="#e4e6ec" intensity={0.5} />
        <hemisphereLight args={["#d0d6e0", "#4a4440", 0.85]} />
        <directionalLight castShadow position={[-10, 5, 2]} intensity={2.2} color="#e8ecf4" {...shadow(2048, 9)} />
        <directionalLight position={[5, 4, 6]} intensity={0.35} color="#c0c8d8" />
        <fog attach="fog" args={["#a8a8a8", 14, 34]} />
      </>);
    case "lobby_1950": // Dallas 1950, bright Texas noon through the window, polished stone
      return (<>
        <SkyDome zenith="#3a78d0" mid="#a8c8ec" horizon="#f4e4c8" />
        <ambientLight color="#fff6e8" intensity={0.55} />
        <hemisphereLight args={["#e0ecff", "#6a5a48", 0.95]} />
        <directionalLight castShadow position={[-10, 6, 3]} intensity={3.0} color="#fff0d8" {...shadow(2048, 9)} />
        <directionalLight position={[5, 4, 6]} intensity={0.45} color="#b8c8e8" />
        <fog attach="fog" args={["#d0c8b8", 14, 36]} />
      </>);
    case "lighthouse_dusk": // teaser: headland at dusk, sun just above the sea horizon (warm rim), purple sky, lantern lit
      return (<>
        <SkyDome zenith="#2a3a78" mid="#a87aa8" horizon="#ffb070" glow="#ffd090" glowDir={[-0.8, 0.1, -0.6]} />
        <hemisphereLight args={["#b0a0d0", "#3a3040", 0.8]} />
        <directionalLight castShadow position={[-30, 6, -20]} intensity={2.6} color="#ffb878" {...shadow(4096, 24)} />
        <directionalLight position={[10, 8, 10]} intensity={0.5} color="#8a9ad8" />
        <fog attach="fog" args={["#a888a0", 30, 160]} />
      </>);
    default:
      throw new Error(`Unknown lighting rig "${name}"`);
  }
};
