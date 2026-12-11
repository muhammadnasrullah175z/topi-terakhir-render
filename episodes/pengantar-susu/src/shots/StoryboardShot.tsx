import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { ShotCamera, cameraPosAt } from "../engine/camera";
import { ShotDOF } from "../engine/dof";
import { LightingRig } from "../engine/lighting/rigs";
import { KITS } from "../engine/environments/registry";
import { Character2D, TEX_H, TEX_W } from "../engine/characters/Character2D";
import { CloseFlame } from "./StoryProps";
import { Breath, Chips, Flies, Splash } from "../engine/props/ice";
import { AlleySign, Coins, WallClock } from "../engine/props/bowling";
import { Bottles, Car50s, Carton, DipCan, Doll, HandBell, MilkBottle, MilkBox, MilkCrate, MilkWagon, OrderCard } from "../engine/props/milk";
import { CordPlug, DocumentSheet, Snow, cordTip } from "../engine/props/exchange";
import type { CharacterDef, Shot, ShotCharacter, Storyboard } from "../types";

const smooth = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
/**
 * M-027: the operator's right hand carries the 3D plug. The tip of the linked cord_plug is projected along the camera ray onto the
 * character's billboard plane and turned into canvas pixels, so the drawn hand sits exactly over the plug from the shelf to the jack.
 * Before the move the hand blends in from its rest pose (0.2 s); after the plug-in it holds 0.25 s and returns over 0.35 s.
 */
const handFor = (shot: Shot, c: ShotCharacter, def: CharacterDef, t: number, u: number, groundY?: (x: number, z: number) => number): [number, number] | undefined => {
  const x = (shot.extras ?? []).find((e) => e.type === "cord_plug" && e.hand === c.id);
  if (!x || !x.span || !x.to) return undefined;
  const [a, b] = x.span; const w = Math.min(smooth((t - (a - 0.2)) / 0.2), 1 - smooth((t - (b + 0.25)) / 0.35));
  if (w <= 0) return undefined;
  const cam = cameraPosAt(shot.camera, u, t); const tip = cordTip(x.p, x.to, t, [a, b]);
  const y0 = c.offGround ? c.position[1] : (groundY ? groundY(c.position[0], c.position[2]) : c.position[1]);
  const pos = new THREE.Vector3(c.position[0], y0, c.position[2]);
  const n = new THREE.Vector3(cam.x - pos.x, 0, cam.z - pos.z).normalize(); const right = new THREE.Vector3(n.z, 0, -n.x);
  const ray = tip.clone().sub(cam); const s = pos.clone().sub(cam).dot(n) / ray.dot(n);
  const P = cam.clone().add(ray.multiplyScalar(s)); const ppm = TEX_H / def.height;
  const hx = TEX_W / 2 + P.clone().sub(pos).dot(right) * ppm, hy = TEX_H - (P.y - y0) * ppm;
  const rest: [number, number] = [TEX_W / 2 + 150, 420 + 240];
  const cl = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  return [rest[0] + (cl(hx, 24, TEX_W - 24) - rest[0]) * w, rest[1] + (cl(hy, 24, TEX_H - 24) - rest[1]) * w];
};

/** Generic shot: everything comes from the storyboard entry. Kit time = episode time, extras = shot time. */
export const StoryboardShot: React.FC<{ shot: Shot; board: Storyboard; lead?: number }> = ({ shot, board, lead = 0 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const shotFrames = Math.round(shot.duration * fps);
  const t = (frame - lead) / fps;
  const u = Math.min(1, Math.max(0, shotFrames > 1 ? (frame - lead) / (shotFrames - 1) : 0));
  const kit = KITS[shot.environment.kit];
  if (!kit) throw new Error(`Unknown environment kit "${shot.environment.kit}"`);
  return (
    <AbsoluteFill>
      <ThreeCanvas width={width} height={height} shadows
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, outputColorSpace: THREE.SRGBColorSpace, preserveDrawingBuffer: true }}
        camera={{ fov: shot.camera.fov, position: shot.camera.path[0] }}>
        <ShotCamera def={shot.camera} u={u} t={t} />
        <ShotDOF def={shot.camera} u={u} scale={shot.scale} />
        <LightingRig name={shot.lighting} t={t} />
        <kit.Component seed={shot.environment.seed} t={t + shot.start} props={shot.environment.props} />
        {(shot.extras ?? []).map((x, i) => {
          if (x.type === "milk_bottle") return <MilkBottle key={i} p={x.p} full={x.full ?? true} rotY={x.dir ?? 0} tilt={x.size ?? 0} cap={x.color} />;
          if (x.type === "bottles") return <Bottles key={i} p={x.p} n={x.n ?? 3} full={x.full ?? true} seed={i + 5} rotY={x.dir ?? 0} />;
          if (x.type === "milk_crate") return <MilkCrate key={i} p={x.p} t={t} n={x.n ?? 12} take={x.times} rotY={x.dir ?? 0} wood={x.mode === "wood"} />;
          if (x.type === "milk_box") return <MilkBox key={i} p={x.p} t={t} open={x.open} close={x.close} rotY={x.dir ?? 0} inside={x.n ?? 0} />;
          if (x.type === "dip_can") return <DipCan key={i} p={x.p} t={t} dip={x.span} s={x.size ?? 1} />;
          if (x.type === "doll") return <Doll key={i} p={x.p} to={x.to ?? x.p} t={t} drop={x.span ?? [0, 0.6]} fish={x.open} />;
          if (x.type === "milk_wagon") return <MilkWagon key={i} p={x.p} to={x.to} t={t} span={x.span} rotY={x.dir ?? 0} name={x.name} era={x.mode} truck={x.truck} />;
          if (x.type === "order_card") return <OrderCard key={i} p={x.p} text={x.text ?? "2"} rotY={x.dir ?? 0} t={t} flipAt={x.at} />;
          if (x.type === "carton") return <Carton key={i} p={x.p} rotY={x.dir ?? 0} color={x.color} s={x.size ?? 1} />;
          if (x.type === "car") return <Car50s key={i} p={x.p} to={x.to} t={t} span={x.span} rotY={x.dir ?? 0} color={x.color} />;
          if (x.type === "hand_bell") return <HandBell key={i} p={x.p} t={t} ring={x.span} />;
          if (x.type === "splash") return <Splash key={i} p={x.p} t={t} at={x.at ?? 0} size={x.size} />;
          if (x.type === "flies") return <Flies key={i} p={x.p} t={t} n={x.size ?? 14} />;
          if (x.type === "chips") return <Chips key={i} p={x.p} t={t} span={x.span ?? [0, shot.duration]} />;
          if (x.type === "breath") return <Breath key={i} p={x.p} t={t} every={x.size} dir={x.dir} />;
          if (x.type === "flame") return <CloseFlame key={i} p={x.p} t={t} window={x.window} size={x.size} color={x.color} />;
          if (x.type === "wall_clock") return <WallClock key={i} p={x.p} t={t} hour={x.hour ?? 11} minute={x.at ?? 0} speed={x.size ?? 30} rotY={x.dir ?? 0} />;
          if (x.type === "coins") return <Coins key={i} p={x.p} to={x.to ?? x.p} t={t} times={x.times ?? []} />;
          if (x.type === "sign") return <AlleySign key={i} p={x.p} t={t} text={x.text ?? ""} rotY={x.dir ?? 0} neon={x.mode === "neon"} />;
          if (x.type === "cord_plug") return <CordPlug key={i} p={x.p} to={x.to ?? x.p} t={t} span={x.span ?? [0, 0.6]} color={x.color} />;
          if (x.type === "document") return <DocumentSheet key={i} p={x.p} rot={x.rot} text={x.text ?? ""} kind={x.mode} t={t} size={x.size} />;
          if (x.type === "snow") return <Snow key={i} p={x.p} t={t} n={x.size ?? 160} />;
          if (x.type === "glow") return <pointLight key={i} position={x.p} intensity={x.intensity ?? 3} distance={6} decay={2} color={x.color ?? "#ffb060"} />;
          return null;
        })}
        {shot.characters.map((c) => {
          const def = board.characters.find((d) => d.id === c.id);
          if (!def) throw new Error(`Character "${c.id}" not defined`);
          const talking = Boolean(c.talking) && (c.talkUntil === undefined || t < c.talkUntil) && (c.talkFrom === undefined || t >= c.talkFrom);
          const handCanvas = handFor(shot, c, def, t, u, kit.groundY);
          return <Character2D key={c.id} def={def} shot={{ ...c, talking, handCanvas }} t={t} groundY={kit.groundY} />;
        })}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
