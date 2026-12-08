import React from "react";
import { Sky, Stars } from "@react-three/drei";

/**
 * Locked lighting rigs for penyala-lampu-gas (kit.json → lighting). Each rig owns its sky, fog and key.
 * Golden/blue-hour logic from the style profile (M-003: never flat neutral daylight):
 * warm low key + cool fill at dusk, gas lamps as practicals at night, cold white after the twist.
 */
const shadow = (size: number, ext: number) => ({
  "shadow-mapSize": [size, size] as [number, number], "shadow-camera-left": -ext, "shadow-camera-right": ext,
  "shadow-camera-top": ext, "shadow-camera-bottom": -ext, "shadow-camera-far": 220, "shadow-normalBias": 0.04, "shadow-bias": -0.0004,
});

export const LightingRig: React.FC<{ name: string; t: number }> = ({ name }) => {
  switch (name) {
    case "dusk_gaslight": // 18:10 London, sun just down behind -X: amber horizon, violet zenith, warm rim, cool fill
      return (<>
        <Sky sunPosition={[-80, 3, -20]} turbidity={10} rayleigh={3.2} mieCoefficient={0.01} mieDirectionalG={0.92} />
        <hemisphereLight args={["#8d8fc8", "#3a2a24", 0.55]} />
        <directionalLight castShadow position={[-40, 9, -10]} intensity={1.7} color="#ffa25a" {...shadow(4096, 32)} />
        <directionalLight position={[20, 15, 30]} intensity={0.25} color="#7d8cff" />
        <fog attach="fog" args={["#8a7a8e", 14, 95]} />
      </>);
    case "moonlit_dark": // before gas: moon only, deep blue, candles + torches are the only warm points
      return (<>
        <color attach="background" args={["#070b1a"]} />
        <Stars radius={160} depth={40} count={2500} factor={4} saturation={0} fade speed={0} />
        <hemisphereLight args={["#34447a", "#0b0d16", 0.45]} />
        <directionalLight castShadow position={[25, 40, 18]} intensity={0.6} color="#9fb3ff" {...shadow(4096, 30)} />
        <mesh position={[70, 75, -110]}><sphereGeometry args={[5, 24, 16]} /><meshBasicMaterial color="#f1eedb" fog={false} /></mesh>
        <fog attach="fog" args={["#0a1022", 8, 60]} />
      </>);
    case "night_gaslit": // 21:00 deep blue night, gas lamps (kit practicals) are the key, warm fog halos
      return (<>
        <color attach="background" args={["#0d1530"]} />
        <Stars radius={160} depth={40} count={1800} factor={3.5} saturation={0} fade speed={0} />
        <hemisphereLight args={["#3c4f9a", "#120e12", 0.55]} />
        <directionalLight castShadow position={[25, 40, 18]} intensity={0.45} color="#9fb3ff" {...shadow(4096, 30)} />
        <fog attach="fog" args={["#1c1c30", 10, 75]} />
      </>);
    case "dawn_mist": // 05:40, pale peach low sun from +X through river mist, lamps still burning
      return (<>
        <Sky sunPosition={[80, 4, 25]} turbidity={11} rayleigh={2.4} mieCoefficient={0.014} mieDirectionalG={0.9} />
        <hemisphereLight args={["#cbb9d6", "#3b3238", 0.7]} />
        <directionalLight castShadow position={[40, 8, 12]} intensity={1.6} color="#ffbe8c" {...shadow(4096, 32)} />
        <fog attach="fog" args={["#c9b3b0", 8, 70]} />
      </>);
    case "electric_night": // after the twist: same night, the arc lamps are cold white keys; gas glow gone
      return (<>
        <color attach="background" args={["#0a1124"]} />
        <Stars radius={160} depth={40} count={1200} factor={3} saturation={0} fade speed={0} />
        <hemisphereLight args={["#5d6fa8", "#101218", 0.6]} />
        <directionalLight castShadow position={[-20, 40, 15]} intensity={0.5} color="#c9d6ff" {...shadow(4096, 30)} />
        <fog attach="fog" args={["#1a2236", 12, 80]} />
      </>);
    default:
      throw new Error(`Unknown lighting rig "${name}"`);
  }
};
