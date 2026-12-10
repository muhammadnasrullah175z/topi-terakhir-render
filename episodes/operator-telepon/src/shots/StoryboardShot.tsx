import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { ShotCamera } from "../engine/camera";
import { ShotDOF } from "../engine/dof";
import { LightingRig } from "../engine/lighting/rigs";
import { KITS } from "../engine/environments/registry";
import { Character2D } from "../engine/characters/Character2D";
import { CloseFlame } from "./StoryProps";
import { BlockFloat, Breath, Chips, Crack, Flies, HorsePlow, SailShip, Sawdust, Splash, TongLift } from "../engine/props/ice";
import { AlleySign, Ball, Coins, FlashBulbs, FlyingPin, Magazine, PinSet, SpotterDeck, WallClock } from "../engine/props/bowling";
import { Candlestick, CordPlug, DocumentSheet, JackLamp, Snow, Strowger } from "../engine/props/exchange";
import type { Shot, Storyboard } from "../types";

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
          if (x.type === "horse_plow") return <HorsePlow key={i} p={x.p} to={x.to ?? x.p} t={t} span={x.span ?? [0, shot.duration]} />;
          if (x.type === "splash") return <Splash key={i} p={x.p} t={t} at={x.at ?? 0} size={x.size} />;
          if (x.type === "crack") return <Crack key={i} p={x.p} to={x.to ?? x.p} t={t} at={x.at ?? 0} />;
          if (x.type === "block_float") return <BlockFloat key={i} p={x.p} to={x.to} t={t} span={x.span} n={x.size ?? 5} />;
          if (x.type === "tong_lift") return <TongLift key={i} p={x.p} to={x.to ?? x.p} t={t} span={x.span ?? [0, 1]} top={x.top} />;
          if (x.type === "sawdust") return <Sawdust key={i} p={x.p} t={t} span={x.span ?? [0, shot.duration]} dir={x.dir} scale={x.size} floor={x.to ? x.to[1] : undefined} />;
          if (x.type === "flies") return <Flies key={i} p={x.p} t={t} n={x.size ?? 14} />;
          if (x.type === "ship") return <SailShip key={i} p={x.p} to={x.to} t={t} span={x.span} rotY={x.dir ?? 0} />;
          if (x.type === "chips") return <Chips key={i} p={x.p} t={t} span={x.span ?? [0, shot.duration]} />;
          if (x.type === "breath") return <Breath key={i} p={x.p} t={t} every={x.size} dir={x.dir} />;
          if (x.type === "flame") return <CloseFlame key={i} p={x.p} t={t} window={x.window} size={x.size} color={x.color} />;
          if (x.type === "pins") return <PinSet key={i} p={x.p} t={t} mode={x.mode} at={x.at} span={x.span} keep={x.keep} omit={x.omit} seed={i + 3} />;
          if (x.type === "ball") return <Ball key={i} p={x.p} to={x.to} t={t} span={x.span ?? [0, shot.duration]} easing={x.dir === 1 ? "easeOutCubic" : x.dir === -1 ? "easeInCubic" : "linear"} color={x.color} />;
          if (x.type === "flying_pin") return <FlyingPin key={i} p={x.p} to={x.to ?? x.p} t={t} span={x.span ?? [0, 1]} arc={x.size} />;
          if (x.type === "flash") return <FlashBulbs key={i} p={x.p} t={t} times={x.times ?? []} />;
          if (x.type === "wall_clock") return <WallClock key={i} p={x.p} t={t} hour={x.hour ?? 11} minute={x.at ?? 0} speed={x.size ?? 30} rotY={x.dir ?? 0} />;
          if (x.type === "coins") return <Coins key={i} p={x.p} to={x.to ?? x.p} t={t} times={x.times ?? []} />;
          if (x.type === "magazine") return <Magazine key={i} p={x.p} rot={x.rot} headline={x.text ?? ""} t={t} />;
          if (x.type === "spotter") return <SpotterDeck key={i} p={x.p} t={t} at={x.at ?? 0} />;
          if (x.type === "sign") return <AlleySign key={i} p={x.p} t={t} text={x.text ?? ""} rotY={x.dir ?? 0} neon={x.mode === "neon"} />;
          if (x.type === "cord_plug") return <CordPlug key={i} p={x.p} to={x.to ?? x.p} t={t} span={x.span ?? [0, 0.6]} color={x.color} />;
          if (x.type === "jack_lamp") return <JackLamp key={i} p={x.p} t={t} at={x.at ?? 0} off={x.stopAt} color={x.color} />;
          if (x.type === "candlestick") return <Candlestick key={i} p={x.p} t={t} ring={x.ring} rotY={x.dir ?? 0} />;
          if (x.type === "strowger") return <Strowger key={i} p={x.p} t={t} at={x.at ?? 0} rotY={x.dir ?? 0} scale={x.size ?? 1} />;
          if (x.type === "document") return <DocumentSheet key={i} p={x.p} rot={x.rot} text={x.text ?? ""} kind={x.mode} t={t} size={x.size} />;
          if (x.type === "snow") return <Snow key={i} p={x.p} t={t} n={x.size ?? 160} />;
          if (x.type === "glow") return <pointLight key={i} position={x.p} intensity={x.intensity ?? 3} distance={6} decay={2} color={x.color ?? "#ffb060"} />;
          return null;
        })}
        {shot.characters.map((c) => {
          const def = board.characters.find((d) => d.id === c.id);
          if (!def) throw new Error(`Character "${c.id}" not defined`);
          const talking = Boolean(c.talking) && (c.talkUntil === undefined || t < c.talkUntil) && (c.talkFrom === undefined || t >= c.talkFrom);
          return <Character2D key={c.id} def={def} shot={{ ...c, talking }} t={t} groundY={kit.groundY} />;
        })}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
