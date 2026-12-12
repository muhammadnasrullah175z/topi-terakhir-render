import { MailSacks, Placard } from "../engine/props/lift";
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { ShotCamera, cameraPosAt } from "../engine/camera";
import { ShotDOF } from "../engine/dof";
import { LightingRig } from "../engine/lighting/rigs";
import { KITS } from "../engine/environments/registry";
import { Character3D } from "../engine/characters/Character3D";
import { CloseFlame } from "./StoryProps";
import { Breath, Chips, Flies, Splash } from "../engine/props/ice";
import { AlleySign, Coins, WallClock } from "../engine/props/bowling";
import { Bottles, Car50s, Carton, DipCan, Doll, HandBell, MilkBottle, MilkBox, MilkCrate, MilkWagon, OrderCard } from "../engine/props/milk";
import { CordPlug, DocumentSheet, Snow, cordTip } from "../engine/props/exchange";
import { Cow, NewsStack, Notice, Pigeons, PlayersStage, RegisterBook, Stall, Tapestry } from "../engine/props/crier";
import type { CharacterDef, Shot, ShotCharacter, Storyboard } from "../types";

const smooth = (x: number) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
/**
 * M-027 (3D rig, M-037): the operator's right hand reaches the real 3D plug tip with arm IK. Before the move the hand blends in
 * from its rest pose (0.2 s); after the plug-in it holds 0.25 s and returns over 0.35 s (blend = undefined -> rest pose).
 */
const handFor = (shot: Shot, c: ShotCharacter, t: number): [number, number, number] | undefined => {
  const hp = (shot.extras ?? []).find((e) => e.type === "hand_path" && e.hand === c.id && e.keys && e.span);
  if (hp) { // operator-lift: lever / gate / button reach, world-space keys (rule 7)
    const [a, b] = hp.span!; const w = Math.min(smooth((t - (a - 0.25)) / 0.25), 1 - smooth((t - b) / 0.3));
    if (w > 0.02) { const k = hp.keys!; let q = k[0];
      if (t >= k[k.length - 1][0]) q = k[k.length - 1]; else for (let i = 0; i < k.length - 1; i++) if (t >= k[i][0] && t <= k[i + 1][0]) { const u = smooth((t - k[i][0]) / Math.max(1e-3, k[i + 1][0] - k[i][0])); q = [t, ...[1, 2, 3].map((j) => k[i][j] + (k[i + 1][j] - k[i][j]) * u)]; break; }
      return [q[1], q[2], q[3]]; } }
  const x = (shot.extras ?? []).find((e) => e.type === "cord_plug" && e.hand === c.id);
  if (!x || !x.span || !x.to) return undefined;
  const [a, b] = x.span; const w = Math.min(smooth((t - (a - 0.2)) / 0.2), 1 - smooth((t - (b + 0.25)) / 0.35));
  if (w <= 0.02) return undefined;
  const tip = cordTip(x.p, x.to, t, [a, b]); return [tip.x, tip.y, tip.z];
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
        gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 1.08, outputColorSpace: THREE.SRGBColorSpace, preserveDrawingBuffer: true }}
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
          if (x.type === "stall") return <Stall key={i} p={x.p} rotY={x.dir ?? 0} seed={(x.size ?? 1) * 17 + i} goods={x.mode} />;
          if (x.type === "cow") return <Cow key={i} p={x.p} to={x.to} t={t} span={x.span} rotY={x.dir ?? 0} />;
          if (x.type === "pigeons") return <Pigeons key={i} p={x.p} t={t} at={x.at} n={x.size ?? 14} seed={i + 9} />;
          if (x.type === "tapestry") return <Tapestry key={i} p={x.p} len={x.size ?? 6} rotY={x.dir ?? 0} t={t} />;
          if (x.type === "register") return <RegisterBook key={i} p={x.p} rot={x.rot} t={t} markAt={x.at} />;
          if (x.type === "players_stage") return <PlayersStage key={i} p={x.p} rotY={x.dir ?? 0} t={t} />;
          if (x.type === "notice") return <Notice key={i} p={x.p} rotY={x.dir ?? 0} t={t} at={x.at ?? 0} text={x.text} hits={x.times ?? []} />;
          if (x.type === "news_stack") return <NewsStack key={i} p={x.p} rotY={x.dir ?? 0} />;
          if (x.type === "mail_sacks") return <MailSacks key={i} p={x.p} n={x.n ?? 9} seed={i + 4} rotY={x.dir ?? 0} />;
          if (x.type === "placard") return <Placard key={i} p={x.p} rotY={x.dir ?? 0} tilt={x.size ?? 0} text={x.text} />;
          if (x.type === "glow") return <pointLight key={i} position={x.p} intensity={x.intensity ?? 3} distance={6} decay={2} color={x.color ?? "#ffb060"} />;
          return null;
        })}
        {shot.characters.map((c) => {
          const def = board.characters.find((d) => d.id === c.id);
          if (!def) throw new Error(`Character "${c.id}" not defined`);
          const talking = Boolean(c.talking) && (c.talkUntil === undefined || t < c.talkUntil) && (c.talkFrom === undefined || t >= c.talkFrom);
          const handWorld = handFor(shot, c, t);
          const cn = cameraPosAt(shot.camera, u, t);
          return <Character3D key={c.id} def={def} shot={{ ...c, talking }} t={t} groundY={kit.groundY} camStart={shot.camera.path[0]} camNow={[cn.x, cn.y, cn.z]} handWorld={handWorld} />;
        })}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
